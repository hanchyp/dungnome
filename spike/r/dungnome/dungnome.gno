// Package dungnome (SPIKE) — membuktikan S1 dan S2:
//   S1: realm ini bisa menerima objek milik realm pemain (lewat `any`) dan
//       memanggil metodenya lewat type assertion ke interface.
//   S2: identitas pemain bisa diturunkan dari path realm pemanggil, dan
//       harus sama dengan penandatangan transaksi.
// Kode ini dibuang setelah spike; versi final ditulis ulang di r/dungnome.
package dungnome

import (
	"chain/runtime/unsafe"
	"strings"
)

// Greeter: interface lantai 1. Pemain tidak perlu meng-import ini —
// interface Go/Gno bersifat struktural: cukup punya metode yang sama.
type Greeter interface {
	Greet(name string) string
}

// Vault: interface lantai 3. Metodenya mengubah state milik pemain.
type Vault interface {
	Set(k string, v int)
	Get(k string) (int, bool)
	Size() int
}

var (
	clears  = map[string]int{} // owner address → jumlah clear (cukup untuk spike)
	lastPkg string             // path realm terakhir yang submit
)

// Submit adalah crossing function (parameter pertama `cur realm`).
// Dipanggil dari realm pemain: dungnome.Submit(cross(cur), "f1", solusi).
func Submit(cur realm, floorID string, sol any) string {
	caller := cur.Previous() // realm yang memanggil kita = realm pemain
	if !caller.IsCode() {
		panic("submit from your own deployed realm")
	}
	pkg := caller.PkgPath()
	owner := ownerFromPkgPath(pkg)
	signer := unsafe.OriginCaller().String() // wallet yang menandatangani tx
	if owner == "" || owner != signer {
		panic("namespace owner (" + owner + ") must be the signer (" + signer + ")")
	}

	switch floorID {
	case "f1":
		g, ok := sol.(Greeter)
		if !ok {
			panic("solution does not implement Greeter")
		}
		for _, n := range []string{"Ada", "Linus", "Grace"} {
			if got := g.Greet(n); got != "Hello, "+n+"!" {
				panic("trial failed: Greet(" + n + ") = " + got)
			}
		}
	case "f3":
		v, ok := sol.(Vault)
		if !ok {
			panic("solution does not implement Vault")
		}
		v.Set("a", 1)
		v.Set("b", 2)
		v.Set("a", 3) // overwrite
		if x, found := v.Get("a"); !found || x != 3 {
			panic("trial failed: Get(a)")
		}
		if v.Size() != 2 {
			panic("trial failed: Size")
		}
	default:
		panic("unknown floor " + floorID)
	}

	// State diubah hanya SETELAH semua pengecekan lulus.
	clears[owner]++
	lastPkg = pkg
	return "cleared " + floorID + " for " + owner
}

// ownerFromPkgPath: "gno.land/r/g1abc.../f1" → "g1abc...". "" kalau bukan namespace alamat.
func ownerFromPkgPath(pkg string) string {
	const prefix = "gno.land/r/"
	if !strings.HasPrefix(pkg, prefix) {
		return ""
	}
	rest := pkg[len(prefix):]
	i := strings.Index(rest, "/")
	if i <= 0 {
		return ""
	}
	ns := rest[:i]
	if !strings.HasPrefix(ns, "g1") {
		return ""
	}
	return ns
}

// Clears: read API untuk realm lain / tes.
func Clears(owner string) int { return clears[owner] }

func Render(path string) string {
	hero := dataURI(spriteSVG(heroSprite, heroPalette, 8))
	return "# Dungnome spike\n\n![hero](" + hero + ")\n\nlast submit from: `" + lastPkg + "`\n"
}
