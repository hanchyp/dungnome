// Package f5 adalah spike floor pack "The Warden's Gate".
//
// Pelajaran: identitas pemanggil diambil dari cur.Previous(), BUKAN dari
// unsafe.OriginCaller() (penandatangan tx) dan bukan dari argumen alamat.
// Checker memanggil vault pemain sebagai realm f5; kalau vault mencatat
// saldo atas nama penandatangan tx, checker melihat saldonya hilang.
package f5

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dnspike/core"

// Vault: interface yang harus diimplementasikan pemain. Method Deposit dan
// Withdraw crossing, jadi di dalamnya pemain punya cur sendiri.
// Withdraw mengembalikan error (bukan panic): panic yang melewati batas
// realm membatalkan seluruh tx, jadi checker tidak bisa menguji kasus gagal.
type Vault interface {
	Deposit(cur realm, amount int)
	Withdraw(cur realm, amount int) error
	BalanceOf(who address) int
}

type trial struct{}

func (trial) Run(cur realm, hero string, solution any) string {
	if cur.Previous().PkgPath() != corePath {
		return "trials are run by the dungeon core only"
	}
	v, ok := solution.(Vault)
	if !ok {
		return "solution does not implement Vault"
	}
	me := cur.Address() // alamat realm f5: pemanggil yang harus dikreditkan

	v.Deposit(cross(cur), 30)
	if v.BalanceOf(me) != 30 {
		return "deposit was not credited to the caller; use cur.Previous().Address(), not the tx signer"
	}
	if err := v.Withdraw(cross(cur), 50); err == nil {
		return "withdrawing more than the balance must return an error"
	}
	if err := v.Withdraw(cross(cur), 20); err != nil {
		return "valid withdraw failed: " + err.Error()
	}
	if v.BalanceOf(me) != 10 {
		return "balance after withdraw should be 10"
	}
	return ""
}

var corePath string

// init(cur): pack mendaftarkan dirinya ke core saat di-deploy.
func init(cur realm) {
	core.RegisterFloor(cross(cur), "f5", trial{})
	corePath = core.CorePath()
}
