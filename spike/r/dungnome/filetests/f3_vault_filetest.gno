// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/f3
// S1 bagian 2: metode pointer milik pemain mengubah state MILIK PEMAIN.
package f3

import (

	"gno.land/r/spike/dungnome"
)

type vault struct{ m map[string]int }

func (v *vault) Set(k string, x int)       { v.m[k] = x }
func (v *vault) Get(k string) (int, bool) { x, ok := v.m[k]; return x, ok }
func (v *vault) Size() int                { return len(v.m) }

var myVault = &vault{m: map[string]int{}}

func main(cur realm) {
	println(dungnome.Submit(cross(cur), "f3", myVault))
	println("size seen by player realm:", myVault.Size())
}

// Output:
// cleared f3 for g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm
// size seen by player realm: 2
