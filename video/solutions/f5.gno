package f5

import (
	"errors"

	"gno.land/p/nt/avl/v0"
	"gno.land/r/g1cm582jrnd0kskqqw0mnjhfs9evx7d23na9e5zd/dungnome/v2"
)

type vault struct{ bal *avl.Tree }

func (v *vault) get(who string) int {
	x := v.bal.Get(who)
	if x == nil {
		return 0
	}
	return x.(int)
}

func (v *vault) BalanceOf(who address) int { return v.get(who.String()) }

func (v *vault) Deposit(cur realm, amount int) {
	who := cur.Previous().Address().String()
	v.bal.Set(who, v.get(who)+amount)
}

func (v *vault) Withdraw(cur realm, amount int) error {
	who := cur.Previous().Address().String()
	if v.get(who) < amount {
		return errors.New("insufficient balance")
	}
	v.bal.Set(who, v.get(who)-amount)
	return nil
}

var myVault = &vault{bal: avl.NewTree()}

func Submit(cur realm) string {
	return dungnome.Submit(cross(cur), "f5", myVault)
}
