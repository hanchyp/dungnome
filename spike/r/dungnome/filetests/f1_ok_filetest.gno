// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/f1
package f1

import (

	"gno.land/r/spike/dungnome"
)

type greeter struct{}

func (greeter) Greet(name string) string { return "Hello, " + name + "!" }

func main(cur realm) {
	println(dungnome.Submit(cross(cur), "f1", greeter{}))
	println(dungnome.Clears("g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm"))
}

// Output:
// cleared f1 for g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm
// 1
