package p2

import (
	"errors"
	"strings"

	"gno.land/p/nt/avl/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"
)

type book struct{ entries *avl.Tree }

func (b *book) Count() int { return b.entries.Size() }

func (b *book) Sign(cur realm, msg string) error {
	if strings.TrimSpace(msg) == "" || len(msg) > 140 {
		return errors.New("bad message")
	}
	b.entries.Set(cur.Previous().Address().String(), msg)
	return nil
}

func (b *book) Page(path string) string {
	out := "# Guestbook\n\n"
	b.entries.Iterate("", "", func(k string, v any) bool {
		out += "- " + k + ": " + v.(string) + "\n"
		return false
	})
	return out
}

var guestbook = &book{entries: avl.NewTree()}

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "p2", guestbook)
}
