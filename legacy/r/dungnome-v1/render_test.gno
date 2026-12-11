package dungnome

import (
	"strings"
	"testing"

	"gno.land/p/nt/uassert/v0"
)

func has(t *testing.T, out, sub string) {
	t.Helper()
	if !strings.Contains(out, sub) {
		t.Errorf("output does not contain %q", sub)
	}
}

func hasNot(t *testing.T, out, sub string) {
	t.Helper()
	if strings.Contains(out, sub) {
		t.Errorf("output must not contain %q", sub)
	}
}

// AC-VIEW-1
func TestRenderHome(t *testing.T) {
	reset()
	out := Render("")
	has(t, out, "# Dungnome")
	for _, f := range floors {
		has(t, out, f.Title)
	}
	has(t, out, "data:image/svg+xml;base64,")
	has(t, out, "("+webPath()+":floor/f1)")
	has(t, out, "**0** heroes")
	uassert.Equal(t, "/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1", webPath())
}

// AC-VIEW-2
func TestRenderFloor(t *testing.T) {
	reset()
	out := Render("floor/f1")
	has(t, out, "F1 · The Greeting Hall")
	has(t, out, "type Greeter interface")
	has(t, out, `import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1"`)
	has(t, out, `dungnome.Submit(cross(cur), "f1", greeter{})`)
	has(t, out, "Nobody has cleared this floor yet")
	hasNot(t, out, "{{REALM}}")

	out = Render("floor/f3")
	has(t, out, "**Requires:** F2")
	has(t, out, `"gno.land/p/nt/avl/v0"`)

	has(t, Render("floor/f9"), "Lost in the dungeon")
}

// AC-VIEW-3 + AC-VIEW-5: halaman hero & Hall setelah ada progres.
func TestRenderHeroAndHall(cur realm, t *testing.T) {
	reset()
	has(t, Render("hero/"+alice.String()), "has not entered the dungeon yet")
	has(t, Render("hall"), "The hall is empty")

	testing.SetOriginCaller(alice)
	testing.SetRealm(testing.NewCodeRealm(realmOf(alice, "quest")))
	Submit(cross(cur), "f1", goodGreeter{})
	Submit(cross(cur), "f2", goodShrine{})

	testing.SetOriginCaller(bob)
	testing.SetRealm(testing.NewCodeRealm(realmOf(bob, "quest")))
	Submit(cross(cur), "f1", goodGreeter{})

	hero := Render("hero/" + alice.String())
	has(t, hero, "### Level 3 · Rune Keeper") // 150 + 200 = 350 XP
	has(t, hero, "350 XP / 500 for next level")
	has(t, hero, "First blood on **2** floor(s)")
	has(t, hero, "![locked](") // F3 & F4 belum

	hall := Render("hall")
	ia := strings.Index(hall, shortAddr(alice.String()))
	ib := strings.Index(hall, shortAddr(bob.String()))
	uassert.True(t, ia > 0 && ib > ia, "alice (350 XP) must rank above bob (100 XP)")

	floor := Render("floor/f1")
	has(t, floor, "🩸 First blood: ["+shortAddr(alice.String()))
}

// AC-VIEW-4: teks dari URL disanitasi.
func TestRenderSanitized(t *testing.T) {
	reset()
	out := Render("hero/[click](javascript:alert)")
	has(t, out, "Unknown hero")
	hasNot(t, out, "[click](javascript")

	out = Render("<gno-button href=x label=y />")
	has(t, out, "Lost in the dungeon")
	hasNot(t, out, "<gno-button href=x")
}

// AC-VIEW-6
func TestRenderNotFound(t *testing.T) {
	has(t, Render("nope"), "Lost in the dungeon")
	has(t, Render("floor"), "Lost in the dungeon")
	has(t, Render("help"), "How to play")
	has(t, Render("?x=1"), "# Dungnome") // query diabaikan
}

func TestXPBar(t *testing.T) {
	uassert.Equal(t, "░░░░░░░░░░", xpBar(0))
	uassert.Equal(t, "█████░░░░░", xpBar(50))
	uassert.Equal(t, "██████████", xpBar(900))
}

func TestArtReady(t *testing.T) {
	uassert.Equal(t, 5, len(heroImg))
	uassert.Equal(t, len(floors), len(badgeImg))
	uassert.True(t, strings.HasPrefix(heroImage(9), "![Champion](data:image/svg+xml;base64,"))
	uassert.True(t, strings.HasPrefix(heroImage(0), "![Apprentice]("))
}
