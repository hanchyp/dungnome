package dungnome

// Tes read API terstruktur (task 6.2, AC-API-*).

import (
	"strings"
	"testing"

	"gno.land/p/nt/uassert/v0"
)

// AC-API-1: Floors berisi semua lantai lengkap dengan konten & badge.
func TestFloorsView(t *testing.T) {
	reset()
	fs := Floors()
	uassert.Equal(t, len(floors), len(fs))
	for i, f := range fs {
		uassert.Equal(t, i, f.Index)
		uassert.Equal(t, floors[i].ID, f.ID)
		uassert.True(t, f.Title != "" && f.Lore != "" && f.Lesson != "" && f.Iface != "" && f.Hint != "")
		uassert.True(t, strings.Contains(f.Starter, realmPath), "starter must import this realm")
		uassert.True(t, strings.Contains(f.Starter, `"`+f.ID+`"`), "starter must submit its own floor")
		uassert.True(t, strings.HasPrefix(f.Badge, "data:image/svg+xml;base64,"))
		uassert.Equal(t, 0, len(f.Recent))
	}
}

// AC-API-2: alamat yang belum bermain → Exists=false, Level 1, XP 0.
func TestHeroCardUnknown(t *testing.T) {
	reset()
	c := HeroCard(nobody)
	uassert.False(t, c.Exists)
	uassert.Equal(t, nobody.String(), c.Addr)
	uassert.Equal(t, 0, c.XP)
	uassert.Equal(t, 1, c.Level)
	uassert.Equal(t, "Apprentice", c.LevelName)
	uassert.Equal(t, 100, c.NextLevelXP)
	uassert.Equal(t, 0, len(c.Cleared))
	uassert.Equal(t, heroImg[0], c.Sprite)
}

// AC-API-3..5: setelah ada yang lulus, HeroCard/Hall/Stats/Floors ikut berubah,
// dan Recent adalah salinan (mengubahnya tidak mengubah state realm).
func TestViewsAfterClears(cur realm, t *testing.T) {
	reset()
	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(alice, "quest")))
	Submit(cross(cur), "f1", goodGreeter{})
	Submit(cross(cur), "f2", goodShrine{})

	testing.SetOriginCaller(bob)
	testing.SetRealm(testing.NewCodeRealm(realmOf(bob, "quest")))
	Submit(cross(cur), "f1", goodGreeter{})

	c := HeroCard(alice)
	uassert.True(t, c.Exists)
	uassert.Equal(t, 350, c.XP) // 150 + 200
	uassert.Equal(t, 3, c.Level)
	uassert.Equal(t, "Rune Keeper", c.LevelName)
	uassert.Equal(t, 500, c.NextLevelXP)
	uassert.Equal(t, 2, c.FirstBloods)
	uassert.Equal(t, 2, len(c.Cleared))
	uassert.Equal(t, "f1", c.Cleared[0].Floor)
	uassert.Equal(t, "f2", c.Cleared[1].Floor)
	uassert.Equal(t, heroImg[2], c.Sprite)

	hall := Hall(10)
	uassert.Equal(t, 2, len(hall))
	uassert.Equal(t, 1, hall[0].Rank)
	uassert.Equal(t, alice.String(), hall[0].Addr)
	uassert.Equal(t, 2, hall[0].Floors)
	uassert.Equal(t, bob.String(), hall[1].Addr)
	uassert.Equal(t, 1, len(Hall(1)))
	uassert.Equal(t, 2, len(Hall(0))) // limit di luar batas → hallSize

	s := Stats()
	uassert.Equal(t, 2, s.Heroes)
	uassert.Equal(t, 3, s.TotalClears)
	uassert.Equal(t, 4, s.Floors)
	uassert.False(t, s.Paused)

	fs := Floors()
	uassert.Equal(t, 2, fs[0].Clears)
	uassert.Equal(t, alice.String(), fs[0].FirstBlood)
	uassert.Equal(t, bob.String(), fs[0].Recent[0])
	fs[0].Recent[0] = "tampered"
	uassert.Equal(t, bob.String(), floors[0].Recent[0], "Floors() must return a copy of Recent")
}

// AC-API-6: Art berisi semua sprite dan salinannya terpisah dari state.
func TestArtView(t *testing.T) {
	a := Art()
	uassert.Equal(t, 5, len(a.HeroSprites))
	uassert.Equal(t, 5, len(a.LevelNames))
	uassert.Equal(t, 5, len(a.LevelThresholds))
	uassert.Equal(t, len(floors), len(a.Badges))
	uassert.True(t, strings.HasPrefix(a.Lock, "data:image/svg+xml;base64,"))
	a.LevelNames[0] = "tampered"
	uassert.Equal(t, "Apprentice", levelNames[0])
}
