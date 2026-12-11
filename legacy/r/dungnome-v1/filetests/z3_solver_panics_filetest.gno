// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// Kode pemain sendiri yang panic → transaksi gagal, Dungnome tidak berubah. AC-SUB-8
package quest

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1"

type grumpy struct{}

func (grumpy) Greet(name string) string { panic("boom") }

func main(cur realm) {
	println(dungnome.Submit(cross(cur), "f1", grumpy{}))
}

// Error:
// boom
