// Package f6 adalah spike floor pack "The Coin Mint".
//
// Pelajaran: membuat token GRC20 dengan gno.land/p/nt/grc20/v0 di realm
// sendiri dan mencetak (mint) saldo ke diri sendiri. Pemain mengirim
// *grc20.Token miliknya; checker hanya membaca (nama, simbol, saldo).
package f6

import (
	"gno.land/p/nt/grc20/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/core"
)

type trial struct{}

func (trial) Run(cur realm, hero string, solution any) string {
	tok, ok := solution.(*grc20.Token)
	if !ok || tok == nil {
		return "solution must be your *grc20.Token"
	}
	if tok.GetSymbol() != "GNOME" {
		return "token symbol must be GNOME"
	}
	if tok.BalanceOf(address(hero)) != 1000 {
		return "mint exactly 1000 GNOME to your own address"
	}
	return ""
}

func init(cur realm) {
	core.RegisterFloor(cross(cur), "f6", trial{})
}
