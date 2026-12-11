// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// S6 + S10: pack f5 terdaftar lewat init(cur); core memanggil Trial milik
// realm lain; checker cross ke method crossing milik pemain.
package quest

import (
	"errors"

	"gno.land/p/nt/avl/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/core"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/floors/f5"
)

type vault struct{ bal *avl.Tree }

func (v *vault) get(who string) int {
	x := v.bal.Get(who)
	if x == nil {
		return 0
	}
	return x.(int)
}

func (v *vault) BalanceOf(who address) int { return v.get(who.String()) }

func (v *vault) Deposit(cur realm, amt int) {
	who := cur.Previous().Address().String() // pemanggil langsung
	v.bal.Set(who, v.get(who)+amt)
}

func (v *vault) Withdraw(cur realm, amt int) error {
	who := cur.Previous().Address().String()
	if v.get(who) < amt {
		return errors.New("insufficient balance")
	}
	v.bal.Set(who, v.get(who)-amt)
	return nil
}

var myVault = &vault{bal: avl.NewTree()}

func main(cur realm) {
	println(core.FloorPack("f5"))
	println(core.Submit(cross(cur), "f5", myVault))
	println(core.Cleared("g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm", "f5"))
}

// Output:
// gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/floors/f5
// cleared f5
// true
