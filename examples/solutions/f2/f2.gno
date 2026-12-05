// Solusi referensi F2 (The Render Shrine).
package f2

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1"

type shrine struct{}

// Page: baris pertama "# title", lalu tiap item sebagai "- item".
func (shrine) Page(title string, items []string) string {
	out := "# " + title + "\n\n"
	for _, it := range items {
		out += "- " + it + "\n"
	}
	return out
}

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f2", shrine{})
}
