package f7

import (
	"chain"
	"errors"

	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"
)

type keeper struct {
	owner address
	motto string
}

func (k *keeper) Motto() string { return k.motto }

func (k *keeper) SetMotto(cur realm, motto string) error {
	if cur.Previous().Address() != k.owner {
		return errors.New("only the owner may change the motto")
	}
	k.motto = motto
	return nil
}

func Submit(cur realm) string {
	owner := chain.PackageAddress("gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/f7")
	return dungnome.Submit(cross(cur), "f7", &keeper{owner: owner, motto: "silence"})
}
