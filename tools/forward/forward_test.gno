package forward

import (
	"chain"
	"chain/banker"
	"testing"
)

func TestForward(cur realm, t *testing.T) {
	user := testing.NewUserRealm(address("g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd"))
	dest := address("g1rgj0uqsqyuj32vp47s6d3ttysfpcyf0ugs04n6")
	self := chain.PackageAddress("gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/tools/forward")
	coins := chain.NewCoins(chain.NewCoin("ugnot", 1000))
	testing.IssueCoins(self, coins)
	testing.SetRealm(user)
	testing.SetOriginSend(coins)
	Forward(cross(cur), dest)
	got := banker.NewReadonlyBanker().GetCoins(dest).AmountOf("ugnot")
	if got != 1000 {
		t.Fatalf("dest got %d", got)
	}
}
