// Package core adalah spike Dungnome v2 (Sprint 0). Sekali pakai.
//
// Yang dibuktikan:
//   - S6  registry floor pack: realm checker di .../floors/<id> mendaftarkan
//     dirinya di init(cur) lewat RegisterFloor; core menyimpan nilai Trial
//     milik realm lain dan memanggilnya di transaksi berikutnya.
//   - S7  Enter/Answer: hanya boleh dipanggil langsung dari wallet (MsgCall).
//   - S9  handshake familiar: agent mengikat diri ke hero, hero menerima.
package core

import (
	"chain/runtime"
	"chain/runtime/unsafe"
	"strconv"
	"strings"

	"gno.land/p/nt/avl/v0"
)

// Trial diimplementasikan oleh realm floor pack. Method-nya crossing
// (parameter pertama `cur realm`), jadi core memanggilnya dengan cross(cur):
// di dalam Run, cur.Previous() = realm core, dan checker punya `cur` sendiri
// untuk cross ke method crossing milik pemain.
// Mengembalikan "" kalau lulus, atau alasan gagal.
type Trial interface {
	Run(cur realm, hero string, solution any) string
}

type floor struct {
	ID    string
	Pack  string // pkgpath realm floor pack
	trial Trial
}

var (
	floors     = avl.NewTree() // floorID → *floor
	cleared    = avl.NewTree() // hero + "/" + floorID → height
	entered    = avl.NewTree() // hero → height saat Enter
	bindings   = avl.NewTree() // agent → hero (diajukan agent)
	familiars  = avl.NewTree() // hero → agent (diterima hero)
	packPrefix string          // ".../dnspike/floors/"
	corePath   string
)

func init() {
	corePath = unsafe.CurrentRealm().PkgPath() // ".../dnspike/core"
	packPrefix = corePath[:strings.LastIndex(corePath, "/")] + "/floors/"
}

// CorePath dipakai floor pack untuk memastikan Run hanya dipanggil core.
func CorePath() string { return corePath }

// ---------------- S6: registry floor pack ----------------

// RegisterFloor dipanggil oleh realm floor pack (biasanya dari init(cur)).
// Otoritasnya dari path: hanya pemilik namespace yang bisa men-deploy realm
// di bawah packPrefix, jadi tidak perlu kunci admin.
func RegisterFloor(cur realm, id string, t Trial) {
	pack := cur.Previous().PkgPath()
	if !strings.HasPrefix(pack, packPrefix) {
		panic("only floor packs under " + packPrefix + " may register")
	}
	if t == nil {
		panic("nil trial")
	}
	floors.Set(id, &floor{ID: id, Pack: pack, trial: t})
}

func FloorPack(id string) string {
	v := floors.Get(id)
	if v == nil {
		return ""
	}
	return v.(*floor).Pack
}

// Submit sama seperti v1: dipanggil dari realm pemain, identitas dari namespace.
func Submit(cur realm, id string, solution any) string {
	caller := cur.Previous()
	if !caller.IsCode() {
		panic("submit from your own deployed realm")
	}
	owner := ownerFromPkgPath(caller.PkgPath())
	if owner == "" || owner != unsafe.OriginCaller().String() {
		panic("realm must live in your own namespace and be submitted by you")
	}
	v := floors.Get(id)
	if v == nil {
		panic("unknown floor " + id)
	}
	f := v.(*floor)
	if msg := f.trial.Run(cross(cur), owner, solution); msg != "" {
		panic("trial failed: " + msg)
	}
	cleared.Set(owner+"/"+id, runtime.ChainHeight())
	return "cleared " + id
}

func Cleared(hero address, id string) bool { return cleared.Has(hero.String() + "/" + id) }

// ---------------- S7: lantai quiz ----------------

// Enter: tx pertama pemain. Harus MsgCall langsung dari wallet.
func Enter(cur realm) string {
	p := cur.Previous()
	if !p.IsUserCall() {
		panic("call Enter directly from your wallet")
	}
	who := p.Address().String()
	if !entered.Has(who) {
		entered.Set(who, runtime.ChainHeight())
	}
	return "welcome, " + who
}

func EnteredAt(hero address) int64 {
	v := entered.Get(hero.String())
	if v == nil {
		return 0
	}
	return v.(int64)
}

// Answer: jawaban on-chain untuk lantai quiz. Di spike hanya "o3"
// (jawaban = nomor block saat Enter milik pemain sendiri).
func Answer(cur realm, id, answer string) string {
	p := cur.Previous()
	if !p.IsUserCall() {
		panic("answer directly from your wallet")
	}
	who := p.Address()
	h := EnteredAt(who)
	if h == 0 {
		panic("enter the dungeon first")
	}
	switch id {
	case "o3":
		if answer != strconv.FormatInt(h, 10) {
			panic("wrong answer")
		}
	default:
		panic("unknown quiz floor " + id)
	}
	cleared.Set(who.String()+"/"+id, runtime.ChainHeight())
	return "cleared " + id
}

// ---------------- S9: handshake familiar ----------------

// BindFamiliar dipanggil AI agent (key agent sendiri, MsgCall) untuk
// mengajukan diri sebagai familiar milik hero.
func BindFamiliar(cur realm, hero address) {
	p := cur.Previous()
	if !p.IsUserCall() {
		panic("bind from the agent's own wallet")
	}
	agent := p.Address()
	if agent == hero {
		panic("an agent cannot be its own hero")
	}
	bindings.Set(agent.String(), hero.String())
}

// AcceptFamiliar dipanggil hero. Hanya berhasil kalau agent itu memang
// sudah mengikat diri ke hero ini, jadi dua kunci berbeda ikut menandatangani.
func AcceptFamiliar(cur realm, agent address) {
	p := cur.Previous()
	if !p.IsUserCall() {
		panic("accept from your own wallet")
	}
	hero := p.Address().String()
	v := bindings.Get(agent.String())
	if v == nil || v.(string) != hero {
		panic("that agent has not bound itself to you")
	}
	familiars.Set(hero, agent.String())
}

func FamiliarOf(hero address) string {
	v := familiars.Get(hero.String())
	if v == nil {
		return ""
	}
	return v.(string)
}

func ownerFromPkgPath(pkgPath string) string {
	const prefix = "gno.land/r/"
	if !strings.HasPrefix(pkgPath, prefix) {
		return ""
	}
	rest := pkgPath[len(prefix):]
	i := strings.Index(rest, "/")
	if i <= 0 || !address(rest[:i]).IsValid() {
		return ""
	}
	return rest[:i]
}
