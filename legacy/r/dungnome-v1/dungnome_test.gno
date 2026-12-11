package dungnome

import (
	"testing"

	"gno.land/p/nt/avl/v0"
	"gno.land/p/nt/ownable/v0"
	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
)

var (
	alice  = testutils.TestAddress("alice")
	bob    = testutils.TestAddress("bob")
	boss   = testutils.TestAddress("boss")
	nobody = testutils.TestAddress("nobody")
)

// reset mengembalikan state global ke kondisi awal (subtests tidak me-reset global).
// Catatan: SetRealm TIDAK boleh dipanggil di helper (hanya berlaku di frame pemanggil).
func reset() {
	heroes = avl.NewTree()
	totalClears = 0
	paused = false
	admin = ownable.NewWithAddress(boss)
	for _, f := range floors {
		f.FirstBlood = ""
		f.Clears = 0
		f.Recent = nil
	}
}

func realmOf(a address, name string) string { return "gno.land/r/" + a.String() + "/" + name }

// ---------- solusi palsu untuk menguji pemeriksa ----------

type goodGreeter struct{}

func (goodGreeter) Greet(n string) string { return "Hello, " + n + "!" }

type rudeGreeter struct{}

func (rudeGreeter) Greet(n string) string { return "Hi " + n }

type goodShrine struct{}

func (goodShrine) Page(title string, items []string) string {
	out := "# " + title + "\n\nIntro line.\n\n"
	for _, it := range items {
		out += "- " + it + "\n"
	}
	return out
}

type flatShrine struct{} // judul tanpa "# "

func (flatShrine) Page(title string, items []string) string { return title }

type goodVault struct{ t *avl.Tree }

func newGoodVault() *goodVault           { return &goodVault{t: avl.NewTree()} }
func (v *goodVault) Set(k string, x int) { v.t.Set(k, x) }
func (v *goodVault) Size() int           { return v.t.Size() }
func (v *goodVault) Get(k string) (int, bool) {
	x := v.t.Get(k)
	if x == nil {
		return 0, false
	}
	return x.(int), true
}
func (v *goodVault) Keys(offset, limit int) []string {
	var out []string
	v.t.IterateByOffset(offset, limit, func(k string, _ any) bool {
		out = append(out, k)
		return false
	})
	return out
}

type backwardsVault struct{ *goodVault } // Keys terbalik

func (v backwardsVault) Keys(offset, limit int) []string {
	ks := v.goodVault.Keys(0, v.Size())
	for i, j := 0, len(ks)-1; i < j; i, j = i+1, j-1 {
		ks[i], ks[j] = ks[j], ks[i]
	}
	return ks
}

type goodHerald struct{}

func (goodHerald) Announce(m string) string { return Seal(m) }

type echoHerald struct{}

func (echoHerald) Announce(m string) string { return m }

// ---------- fungsi murni ----------

func TestOwnerFromPkgPath(t *testing.T) {
	a := alice.String()
	uassert.Equal(t, a, ownerFromPkgPath("gno.land/r/"+a+"/f1"))
	uassert.Equal(t, a, ownerFromPkgPath("gno.land/r/"+a+"/deep/path"))
	uassert.Equal(t, "", ownerFromPkgPath("gno.land/r/alice/f1")) // nama, bukan alamat (AC-SUB-4)
	uassert.Equal(t, "", ownerFromPkgPath("gno.land/p/"+a+"/f1")) // package, bukan realm
	uassert.Equal(t, "", ownerFromPkgPath("gno.land/r/"+a))       // tanpa subpath
	uassert.Equal(t, "", ownerFromPkgPath("gno.land/r/g1notanaddress/f1"))
}

func TestLevelFor(t *testing.T) {
	uassert.Equal(t, 1, levelFor(0))
	uassert.Equal(t, 1, levelFor(99))
	uassert.Equal(t, 2, levelFor(100))
	uassert.Equal(t, 3, levelFor(250))
	uassert.Equal(t, 4, levelFor(500))
	uassert.Equal(t, 5, levelFor(700))
	uassert.Equal(t, 5, levelFor(9999))
}

// AC-SEED-1, AC-SEED-2
func TestSeedDistinct(t *testing.T) {
	a1 := string(newSeed(alice.String(), "f1").buf[:])
	b1 := string(newSeed(bob.String(), "f1").buf[:])
	a2 := string(newSeed(alice.String(), "f2").buf[:])
	uassert.NotEqual(t, a1, b1)
	uassert.NotEqual(t, a1, a2)
	testing.SkipHeights(1)
	a1Later := string(newSeed(alice.String(), "f1").buf[:])
	uassert.NotEqual(t, a1, a1Later)
}

// ---------- pemeriksa lantai (AC-F*) ----------

func TestCheckers(cur realm, t *testing.T) {
	s := func(id string) *seed { return newSeed(alice.String(), id) }

	uassert.NotPanics(t, cur, func() { runTrial(floorByID("f1"), goodGreeter{}, s("f1")) })
	uassert.PanicsContains(t, cur, "trial failed: Greet(", func() { runTrial(floorByID("f1"), rudeGreeter{}, s("f1")) })

	uassert.NotPanics(t, cur, func() { runTrial(floorByID("f2"), goodShrine{}, s("f2")) })
	uassert.PanicsContains(t, cur, "trial failed: first line must be", func() { runTrial(floorByID("f2"), flatShrine{}, s("f2")) })

	uassert.NotPanics(t, cur, func() { runTrial(floorByID("f3"), newGoodVault(), s("f3")) })
	uassert.PanicsContains(t, cur, "trial failed: Keys(0,", func() {
		runTrial(floorByID("f3"), backwardsVault{newGoodVault()}, s("f3"))
	})
	used := newGoodVault()
	used.Set("old", 1)
	uassert.PanicsContains(t, cur, "vault must be empty", func() { runTrial(floorByID("f3"), used, s("f3")) })

	uassert.NotPanics(t, cur, func() { runTrial(floorByID("f4"), goodHerald{}, s("f4")) })
	uassert.PanicsContains(t, cur, "trial failed: Announce(", func() { runTrial(floorByID("f4"), echoHerald{}, s("f4")) })

	uassert.PanicsWithMessage(t, cur, "solution does not implement Vault", func() {
		runTrial(floorByID("f3"), goodGreeter{}, s("f3"))
	})
}

func TestSealDeterministic(t *testing.T) {
	uassert.Equal(t, Seal("hello"), Seal("hello"))
	uassert.NotEqual(t, Seal("hello"), Seal("hello!"))
	uassert.Equal(t, 12, len(Seal("x")))
}

// ---------- Submit: identitas & aturan (AC-SUB-*, AC-PROG-2) ----------

func TestSubmitRejectsEOA(cur realm, t *testing.T) {
	reset()
	testing.SetRealm(testing.NewUserRealm(alice))
	uassert.AbortsWithMessage(t, cur, "submit from your own deployed realm", func() {
		Submit(cross(cur), "f1", goodGreeter{})
	})
}

func TestSubmitRejectsNameNamespace(cur realm, t *testing.T) {
	reset()
	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm("gno.land/r/alice/f1"))
	uassert.AbortsContains(t, cur, "address namespace", func() {
		Submit(cross(cur), "f1", goodGreeter{})
	})
}

func TestSubmitRejectsForeignNamespace(cur realm, t *testing.T) {
	reset()
	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(bob, "f1")))
	uassert.AbortsContains(t, cur, "must be the signer", func() {
		Submit(cross(cur), "f1", goodGreeter{})
	})
	uassert.Equal(t, 0, HeroCount())
}

func TestSubmitBadInput(cur realm, t *testing.T) {
	reset()
	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(alice, "quest")))
	uassert.AbortsWithMessage(t, cur, "unknown floor f9", func() { Submit(cross(cur), "f9", goodGreeter{}) })
	uassert.AbortsWithMessage(t, cur, "solution does not implement Greeter", func() { Submit(cross(cur), "f1", "nope") })
	uassert.AbortsWithMessage(t, cur, "floor locked", func() { Submit(cross(cur), "f2", goodShrine{}) })
}

// AC-SUB-7: gagal = tidak ada state berubah.
func TestFailedTrialChangesNothing(cur realm, t *testing.T) {
	reset()
	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(alice, "quest")))
	uassert.AbortsContains(t, cur, "trial failed:", func() { Submit(cross(cur), "f1", rudeGreeter{}) })
	uassert.Equal(t, 0, XP(alice))
	uassert.Equal(t, 0, HeroCount())
	uassert.Equal(t, 0, floors[0].Clears)
	uassert.Equal(t, "", floors[0].FirstBlood)
}

// ---------- progres hero (AC-PROG-*, AC-READ-1) ----------

func TestProgression(cur realm, t *testing.T) {
	reset()

	// AC-READ-1: pemain baru
	uassert.False(t, Cleared(nobody, "f1"))
	uassert.Equal(t, 0, XP(nobody))
	uassert.Equal(t, 1, Level(nobody))

	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(alice, "quest")))

	uassert.Equal(t, "cleared f1", Submit(cross(cur), "f1", goodGreeter{}))
	uassert.Equal(t, 150, XP(alice)) // 100 + first blood 50
	uassert.Equal(t, 2, Level(alice))
	uassert.True(t, Cleared(alice, "f1"))
	uassert.Equal(t, alice.String(), floors[0].FirstBlood)

	// AC-PROG-3: submit ulang tidak menambah XP
	uassert.Equal(t, "already cleared", Submit(cross(cur), "f1", goodGreeter{}))
	uassert.Equal(t, 150, XP(alice))

	uassert.Equal(t, "cleared f2", Submit(cross(cur), "f2", goodShrine{}))
	uassert.Equal(t, "cleared f3", Submit(cross(cur), "f3", newGoodVault()))
	uassert.Equal(t, "cleared f4", Submit(cross(cur), "f4", goodHerald{}))
	uassert.Equal(t, 150+200+300+250, XP(alice))
	uassert.Equal(t, 5, Level(alice))

	// Pemain kedua: tidak dapat first blood (AC-PROG-4)
	testing.SetOriginCaller(bob)
	testing.SetRealm(testing.NewCodeRealm(realmOf(bob, "quest")))
	uassert.Equal(t, "cleared f1", Submit(cross(cur), "f1", goodGreeter{}))
	uassert.Equal(t, 100, XP(bob))
	uassert.Equal(t, alice.String(), floors[0].FirstBlood)
	uassert.Equal(t, 2, floors[0].Clears)
	uassert.Equal(t, bob.String(), floors[0].Recent[0]) // terbaru di depan
	uassert.Equal(t, 2, HeroCount())
	uassert.Equal(t, 5, TotalClears())
}

// ---------- admin (AC-ADM-*, AC-SUB-9) ----------

func TestPause(cur realm, t *testing.T) {
	reset()
	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(alice, "quest")))
	Submit(cross(cur), "f1", goodGreeter{})

	testing.SetRealm(testing.NewUserRealm(bob))
	uassert.AbortsContains(t, cur, "caller is not owner", func() { SetPaused(cross(cur), true) })

	testing.SetRealm(testing.NewUserRealm(boss))
	SetPaused(cross(cur), true)
	uassert.True(t, IsPaused())

	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(alice, "quest")))
	uassert.AbortsWithMessage(t, cur, "dungeon is closed", func() { Submit(cross(cur), "f2", goodShrine{}) })
	uassert.Equal(t, 150, XP(alice)) // progres tetap

	testing.SetRealm(testing.NewUserRealm(boss))
	SetPaused(cross(cur), false)
	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(alice, "quest")))
	uassert.Equal(t, "cleared f2", Submit(cross(cur), "f2", goodShrine{}))
}
