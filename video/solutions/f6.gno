package f6

import (
	"chain/runtime/unsafe"

	"gno.land/p/nt/grc20/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"
)

var (
	Token  *grc20.Token
	ledger *grc20.PrivateLedger
)

func init(cur realm) {
	Token, ledger = grc20.NewToken("Gnome Gold", "GNOME", 0, 0, cur)
	if err := ledger.Mint(unsafe.OriginCaller(), 1000); err != nil {
		panic(err)
	}
}

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f6", Token)
}
