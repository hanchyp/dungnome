package p3

import (
	"chain"
	"errors"

	"gno.land/p/nt/avl/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"
)

type treasury struct {
	owner  address
	paused bool
	bal    *avl.Tree
}

func (t *treasury) get(who string) int {
	x := t.bal.Get(who)
	if x == nil {
		return 0
	}
	return x.(int)
}

func (t *treasury) BalanceOf(who address) int { return t.get(who.String()) }

func (t *treasury) Deposit(cur realm, amount int) error {
	if t.paused || amount <= 0 {
		return errors.New("refused")
	}
	who := cur.Previous().Address().String()
	t.bal.Set(who, t.get(who)+amount)
	return nil
}

func (t *treasury) Withdraw(cur realm, amount int) error {
	who := cur.Previous().Address().String()
	if t.paused || amount <= 0 || amount > t.get(who) {
		return errors.New("refused")
	}
	t.bal.Set(who, t.get(who)-amount)
	return nil
}

func (t *treasury) SetPaused(cur realm, paused bool) error {
	if cur.Previous().Address() != t.owner {
		return errors.New("only the owner")
	}
	t.paused = paused
	return nil
}

func Submit(cur realm) string {
	owner := chain.PackageAddress("gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/floors/p3")
	return dungnome.Submit(cross(cur), "p3", &treasury{owner: owner, bal: avl.NewTree()})
}
