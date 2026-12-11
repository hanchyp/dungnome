// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// S6: realm di luar .../floors/ tidak boleh mendaftarkan lantai.
package quest

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/core"

type cheat struct{}

func (cheat) Run(cur realm, hero string, solution any) string { return "" }

func main(cur realm) {
	core.RegisterFloor(cross(cur), "f5", cheat{})
}

// Error:
// only floor packs under gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/floors/ may register
