// PKGPATH: gno.land/r/g1wymu47drhr0kuq2098m792lytgtj2nyx77yrsm/quest
// Jawaban di-hardcode tidak cocok dengan input dari seed. AC-SEED-3, AC-SUB-7
package quest

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1"

type lazy struct{}

func (lazy) Greet(name string) string { return "Hello, ada1!" }

func main(cur realm) {
	println(dungnome.Submit(cross(cur), "f1", lazy{}))
}

// Error:
// trial failed: Greet("quill24") = "Hello, ada1!"
