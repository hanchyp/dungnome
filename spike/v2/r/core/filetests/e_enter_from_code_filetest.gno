// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// S7: Enter harus langsung dari wallet, bukan lewat realm.
package quest

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/core"

func main(cur realm) {
	println(core.Enter(cross(cur)))
}

// Error:
// call Enter directly from your wallet
