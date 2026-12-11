package core

import (
	"strconv"
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
)

var (
	hero  = testutils.TestAddress("hero")
	agent = testutils.TestAddress("agent")
	other = testutils.TestAddress("other")
)

// S7: Enter mencatat block; Answer o3 hanya lulus dengan block milik sendiri.
func TestEnterAnswer(cur realm, t *testing.T) {
	testing.SkipHeights(5)
	testing.SetRealm(testing.NewUserRealm(hero))
	Enter(cross(cur))
	h := EnteredAt(hero)
	uassert.True(t, h > 0)

	uassert.AbortsWithMessage(t, cur, "wrong answer", func() {
		Answer(cross(cur), "o3", "1")
	})
	Answer(cross(cur), "o3", strconv.FormatInt(h, 10))
	uassert.True(t, Cleared(hero, "o3"))

	// Pemain lain yang belum Enter tidak bisa menyalin jawaban hero.
	testing.SetRealm(testing.NewUserRealm(other))
	uassert.AbortsWithMessage(t, cur, "enter the dungeon first", func() {
		Answer(cross(cur), "o3", strconv.FormatInt(h, 10))
	})
}

// S9: familiar butuh dua tanda tangan: agent mengikat, hero menerima.
func TestFamiliarHandshake(cur realm, t *testing.T) {
	// hero tidak bisa menerima agent yang belum mengikat diri
	testing.SetRealm(testing.NewUserRealm(hero))
	uassert.AbortsWithMessage(t, cur, "that agent has not bound itself to you", func() {
		AcceptFamiliar(cross(cur), agent)
	})

	testing.SetRealm(testing.NewUserRealm(agent))
	BindFamiliar(cross(cur), hero)

	// orang lain tidak bisa mengklaim agent milik hero
	testing.SetRealm(testing.NewUserRealm(other))
	uassert.AbortsWithMessage(t, cur, "that agent has not bound itself to you", func() {
		AcceptFamiliar(cross(cur), agent)
	})

	testing.SetRealm(testing.NewUserRealm(hero))
	AcceptFamiliar(cross(cur), agent)
	uassert.Equal(t, agent.String(), FamiliarOf(hero))
}
