// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// A player clears O1, then takes the skip path into Act II and clears F1-F7
// against the real floor packs. Each solution is what a player would deploy.
package quest

import (
	"chain"
	"errors"
	"testing"

	"gno.land/p/nt/avl/v0"
	"gno.land/p/nt/grc20/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f1"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f2"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f3"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f4"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f5"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f6"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f7"
)

const hero = "g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm"

// F1
type greeter struct{}

func (greeter) Greet(n string) string { return "Hello, " + n + "!" }

// F2
type shrine struct{}

func (shrine) Page(title string, items []string) string {
	out := "# " + title + "\n"
	for _, it := range items {
		out += "- " + it + "\n"
	}
	return out
}

// F3
type vault struct{ t *avl.Tree }

func (v *vault) Set(k string, x int) { v.t.Set(k, x) }
func (v *vault) Size() int           { return v.t.Size() }
func (v *vault) Get(k string) (int, bool) {
	x := v.t.Get(k)
	if x == nil {
		return 0, false
	}
	return x.(int), true
}
func (v *vault) Keys(offset, limit int) []string {
	var out []string
	v.t.IterateByOffset(offset, limit, func(k string, _ any) bool {
		out = append(out, k)
		return false
	})
	return out
}

// F4
type herald struct{}

func (herald) Announce(m string) string { return dungnome.Seal(m) }

// F5
type bank struct{ bal *avl.Tree }

func (b *bank) get(who string) int {
	x := b.bal.Get(who)
	if x == nil {
		return 0
	}
	return x.(int)
}
func (b *bank) BalanceOf(who address) int { return b.get(who.String()) }
func (b *bank) Deposit(cur realm, amount int) {
	who := cur.Previous().Address().String()
	b.bal.Set(who, b.get(who)+amount)
}
func (b *bank) Withdraw(cur realm, amount int) error {
	who := cur.Previous().Address().String()
	if b.get(who) < amount {
		return errors.New("insufficient balance")
	}
	b.bal.Set(who, b.get(who)-amount)
	return nil
}

// F7
type keeper struct {
	owner address
	motto string
}

func (k *keeper) Motto() string { return k.motto }
func (k *keeper) SetMotto(cur realm, motto string) error {
	if cur.Previous().Address() != k.owner {
		return errors.New("only the owner may change the motto")
	}
	k.motto = motto
	return nil
}

func main(cur realm) {
	// O1: enter from the wallet.
	testing.SetRealm(testing.NewUserRealm(address(hero)))
	println(dungnome.Enter(cross(cur)))

	// Back in the player's realm for the coding floors.
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/" + hero + "/quest"))
	println(dungnome.Submit(cross(cur), "f1", greeter{}))
	println(dungnome.Submit(cross(cur), "f2", shrine{}))
	println(dungnome.Submit(cross(cur), "f3", &vault{t: avl.NewTree()}))
	println(dungnome.Submit(cross(cur), "f4", herald{}))
	println(dungnome.Submit(cross(cur), "f5", &bank{bal: avl.NewTree()}))

	tok, ledger := grc20.NewToken("Gnome Gold", "GNOME", 0, 0, cur)
	if err := ledger.Mint(address(hero), 1000); err != nil {
		panic(err)
	}
	println(dungnome.Submit(cross(cur), "f6", tok))

	owner := chain.PackageAddress("gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f7")
	println(dungnome.Submit(cross(cur), "f7", &keeper{owner: owner, motto: "silence"}))

	println(dungnome.Cleared(hero, "o2"), dungnome.Cleared(hero, "f7"), dungnome.XP(hero), dungnome.Level(hero))
}

// Output:
// welcome to the tower, g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm
// cleared f1
// cleared f2
// cleared f3
// cleared f4
// cleared f5
// cleared f6
// cleared f7
// false true 1250 5
