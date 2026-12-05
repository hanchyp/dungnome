package dungnome

// SPIKE S4: sprite pixel → SVG → data URI, untuk ditampilkan gnoweb sebagai gambar.

import (
	"encoding/base64"
	"strconv"
	"strings"
)

// Satu karakter = satu pixel; '.' = transparan.
var heroSprite = []string{
	".......rr.......",
	"......rrrr......",
	".....rrrrrr.....",
	"....rrrrrrrr....",
	"...rrrrrrrrrr...",
	"...hhhhhhhhhh...",
	"....ffkffkff....",
	"....ffffffff....",
	"...wwwffffwww...",
	"...wwwwwwwwww...",
	"..bbwwwwwwwwbb..",
	"..bbbwwwwwwbbb..",
	"..bbbbwwwwbbbb..",
	"...bbbbbbbbbb...",
	"....nn....nn....",
	"...nnn....nnn...",
}

var heroPalette = map[byte]string{
	'r': "#b13e53", 'h': "#5d275d", 'f': "#ffcd75", 'k': "#1a1c2c",
	'w': "#f4f4f4", 'b': "#3b5dc9", 'n': "#333c57",
}

// spriteSVG menggabungkan pixel bersebelahan yang warnanya sama menjadi satu
// <rect> (run-length per baris) supaya SVG tetap kecil.
func spriteSVG(rows []string, pal map[byte]string, scale int) string {
	w, h := len(rows[0]), len(rows)
	var sb strings.Builder
	sb.WriteString(`<svg xmlns="http://www.w3.org/2000/svg" width="` + strconv.Itoa(w*scale) +
		`" height="` + strconv.Itoa(h*scale) + `" viewBox="0 0 ` + strconv.Itoa(w) + " " + strconv.Itoa(h) +
		`" shape-rendering="crispEdges">`)
	for y, row := range rows {
		for x := 0; x < len(row); {
			c := row[x]
			run := 1
			for x+run < len(row) && row[x+run] == c {
				run++
			}
			if col, ok := pal[c]; ok {
				sb.WriteString(`<rect x="` + strconv.Itoa(x) + `" y="` + strconv.Itoa(y) +
					`" width="` + strconv.Itoa(run) + `" height="1" fill="` + col + `"/>`)
			}
			x += run
		}
	}
	sb.WriteString(`</svg>`)
	return sb.String()
}

func dataURI(svg string) string {
	return "data:image/svg+xml;base64," + base64.StdEncoding.EncodeToString([]byte(svg))
}
