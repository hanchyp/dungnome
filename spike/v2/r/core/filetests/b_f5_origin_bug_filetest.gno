// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// S10: vault yang mencatat saldo atas nama penandatangan tx ditolak.
package quest

import (
	"chain/runtime/unsafe"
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
	who := unsafe.OriginCaller().String() // BUG: penandatangan, bukan pemanggil
	v.bal.Set(who, v.get(who)+amt)
}

func (v *vault) Withdraw(cur realm, amt int) error {
	who := unsafe.OriginCaller().String()
	if v.get(who) < amt {
		return errors.New("insufficient balance")
	}
	v.bal.Set(who, v.get(who)-amt)
	return nil
}

var myVault = &vault{bal: avl.NewTree()}

func main(cur realm) {
	println(core.Submit(cross(cur), "f5", myVault))
}

// Error:
// trial failed: deposit was not credited to the caller; use cur.Previous().Address(), not the tx signer
