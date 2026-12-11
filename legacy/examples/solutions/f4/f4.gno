// Solusi referensi F4 (The Herald's Bridge): import realm lain dan panggil
// fungsi publiknya (Seal), bukan menyalin rumusnya.
package f4

import "gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v1"

type herald struct{}

func (herald) Announce(msg string) string { return dungnome.Seal(msg) }

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f4", herald{})
}
