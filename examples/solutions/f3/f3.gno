// Solusi referensi F3 (The AVL Vault). State vault tersimpan di realm ini,
// bukan di Dungnome: metode pointer berjalan dengan storage realm pemain.
package f3

import (
	"gno.land/p/nt/avl/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1"
)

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

// Keys: avl.Tree sudah terurut leksikografis, tinggal paginasi.
func (v *vault) Keys(offset, limit int) []string {
	var out []string
	v.t.IterateByOffset(offset, limit, func(k string, _ any) bool {
		out = append(out, k)
		return false
	})
	return out
}

var myVault = &vault{t: avl.NewTree()}

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f3", myVault)
}
