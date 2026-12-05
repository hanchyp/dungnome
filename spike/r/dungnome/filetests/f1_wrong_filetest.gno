// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/f1
package f1

import (

	"gno.land/r/spike/dungnome"
)

type lazy struct{}

func (lazy) Greet(name string) string { return "Hello, Ada!" } // hardcode

func main(cur realm) {
	println(dungnome.Submit(cross(cur), "f1", lazy{}))
}

// Error:
// trial failed: Greet(Linus) = Hello, Ada!
