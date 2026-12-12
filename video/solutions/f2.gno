package f2

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"

type shrine struct{}

func (shrine) Page(title string, items []string) string {
	out := "# " + title + "\n"
	for _, it := range items {
		out += "- " + it + "\n"
	}
	return out
}

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f2", shrine{})
}
