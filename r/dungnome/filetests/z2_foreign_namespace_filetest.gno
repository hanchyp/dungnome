// PKGPATH: gno.land/r/g1mj5203l3h7dzvgkw56c4f2r8z2c3m6m5hsg5mt/quest
// Realm di namespace alamat lain, tx ditandatangani penandatangan default → ditolak. AC-SUB-3
package quest

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1"

type greeter struct{}

func (greeter) Greet(name string) string { return "Hello, " + name + "!" }

func main(cur realm) {
	println(dungnome.Submit(cross(cur), "f1", greeter{}))
}

// Error:
// namespace owner (g1mj5203l3h7dzvgkw56c4f2r8z2c3m6m5hsg5mt) must be the signer (g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm)
