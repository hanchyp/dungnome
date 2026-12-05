// PKGPATH: gno.land/r/g1mj5203l3h7dzvgkw56c4f2r8z2c3m6m5hsg5mt/f1
// Realm berada di namespace alamat LAIN (bukan penandatangan default filetest g1wymu…) → harus ditolak.
package f1

import "gno.land/r/spike/dungnome"

type greeter struct{}

func (greeter) Greet(name string) string { return "Hello, " + name + "!" }

func main(cur realm) {
	println(dungnome.Submit(cross(cur), "f1", greeter{}))
}

// Error:
// namespace owner (g1mj5203l3h7dzvgkw56c4f2r8z2c3m6m5hsg5mt) must be the signer (g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm)
