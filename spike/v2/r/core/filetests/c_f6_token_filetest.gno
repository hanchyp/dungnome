// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// S8: pemain membuat token GRC20 di realm sendiri, checker membacanya.
package quest

import (
	"gno.land/p/nt/grc20/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/core"
	_ "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/floors/f6"
)

var (
	Token  *grc20.Token
	ledger *grc20.PrivateLedger
)

func init(cur realm) {
	Token, ledger = grc20.NewToken("Gnome Gold", "GNOME", 0, 0, cur)
	ledger.Mint("g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm", 1000)
}

func main(cur realm) {
	println(core.Submit(cross(cur), "f6", Token))
}

// Output:
// cleared f6
