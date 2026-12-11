// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// Pemain menaklukkan keempat lantai dari realm miliknya sendiri.
// AC-SUB-1, AC-PROG-1/4, AC-F1-1, AC-F2-1, AC-F3-1, AC-F3-3, AC-F4-1
package quest

import (
	"gno.land/p/nt/avl/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1"
)

const me = address("g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm")

// --- Lantai 1 ---
type greeter struct{}

func (greeter) Greet(name string) string { return "Hello, " + name + "!" }

// --- Lantai 2 ---
type shrine struct{}

func (shrine) Page(title string, items []string) string {
	out := "# " + title + "\n\n"
	for _, it := range items {
		out += "- " + it + "\n"
	}
	return out
}

// --- Lantai 3: state disimpan di realm pemain ---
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

var myVault = &vault{t: avl.NewTree()}

// --- Lantai 4: memanggil fungsi publik realm lain ---
type herald struct{}

func (herald) Announce(msg string) string { return dungnome.Seal(msg) }

func main(cur realm) {
	println(dungnome.Submit(cross(cur), "f1", greeter{}))
	println(dungnome.Submit(cross(cur), "f2", shrine{}))
	println(dungnome.Submit(cross(cur), "f3", myVault))
	println(dungnome.Submit(cross(cur), "f4", herald{}))
	println("xp:", dungnome.XP(me), "level:", dungnome.Level(me))
	println("vault keys kept in player realm:", myVault.Size() > 0)
	println("cleared f4:", dungnome.Cleared(me, "f4"))
}

// Output:
// cleared f1
// cleared f2
// cleared f3
// cleared f4
// xp: 900 level: 5
// vault keys kept in player realm: true
// cleared f4: true
