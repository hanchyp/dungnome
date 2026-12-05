package dungnome

import (
	"strings"
	"testing"

	"gno.land/p/nt/testutils/v0"
	"gno.land/p/nt/uassert/v0"
)

// Pemanggilan langsung dari wallet (EOA) harus ditolak.
func TestDirectEOARejected(cur realm, t *testing.T) {
	alice := testutils.TestAddress("alice")
	testing.SetRealm(testing.NewUserRealm(alice))
	uassert.AbortsWithMessage(t, cur, "submit from your own deployed realm", func() {
		Submit(cross(cur), "f1", nil)
	})
}

func TestOwnerFromPkgPath(t *testing.T) {
	uassert.Equal(t, "g1abc", ownerFromPkgPath("gno.land/r/g1abc/f1"))
	uassert.Equal(t, "", ownerFromPkgPath("gno.land/r/alice/f1")) // nama terdaftar: belum didukung di spike
	uassert.Equal(t, "", ownerFromPkgPath("gno.land/p/g1abc/x"))
	uassert.Equal(t, "", ownerFromPkgPath("gno.land/r/g1abc"))
}

func TestRenderHasSprite(t *testing.T) {
	out := Render("")
	uassert.True(t, strings.Contains(out, "![hero](data:image/svg+xml;base64,"))
	svg := spriteSVG(heroSprite, heroPalette, 8)
	uassert.True(t, len(svg) < 6000) // sprite 16x16 harus tetap kecil
	println("svg bytes:", len(svg), "render bytes:", len(out))
}
