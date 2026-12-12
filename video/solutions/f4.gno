package f4

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"

type herald struct{}

func (herald) Announce(m string) string { return dungnome.Seal(m) }

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f4", herald{})
}
