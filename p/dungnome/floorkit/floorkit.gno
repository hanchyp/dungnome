// Package floorkit is the contract between the Dungnome core realm and its
// floor packs.
//
// A floor pack is a realm deployed under gno.land/r/<ns>/dungnome/floors/<id>.
// It implements Trial and registers itself with the core from its init:
//
//	func init(cur realm) {
//		dungnome.RegisterFloor(cross(cur), trial{})
//	}
//
// The types live in a pure package so any realm can build them: a realm may
// not allocate a struct declared by another realm, but anyone may build a
// struct declared in /p/.
package floorkit

// Trial is implemented by every floor pack.
type Trial interface {
	// Info describes the floor. The core calls it once, when the pack
	// registers, and keeps a copy.
	Info() Info

	// Run tests a player's solution. hero is the player's address. Return ""
	// when the solution passes, or a short reason when it fails.
	//
	// Run is a crossing method: the core calls it with cross(cur), so inside
	// Run cur.Address() is the pack realm and cur.Previous() is the core.
	// Report failures by returning a reason, not by panicking: a panic that
	// crosses a realm boundary aborts the whole transaction.
	Run(cur realm, hero string, solution any) string
}

// Format of a coding floor, shown to the player.
const (
	FormatTodo = "todo" // fill in the TODO lines
	FormatFix  = "fix"  // fix the bug in a given realm
)

// CorePlaceholder in Starter is replaced with the core realm path when the
// floor is shown, so a pack does not hard-code which core version it serves.
const CorePlaceholder = "{{CORE}}"

// Info describes one floor.
type Info struct {
	ID      string // short id, e.g. "f5"; must match the pack path .../floors/<id>
	Title   string // e.g. "The Warden's Gate"
	Concept string // one line: what the player learns
	Act     int    // 1 Workshop, 2 Inner Halls, 3 The Deep
	Order   int    // position inside the act, lowest first
	XP      int    // reward for clearing the floor
	Format  string // FormatTodo or FormatFix

	Interface string // name of the interface the solution implements
	Lore      string // one paragraph of story (Markdown)
	Lesson    string // short lesson for gnoweb (Markdown); the web has the full chapter
	Iface     string // Go source of the interface
	Starter   string // starter realm source; may contain CorePlaceholder
	Hint      string // one hint (Markdown)

	// Badge is a pixel sprite (rows of equal length, at most 16x16). Each
	// character is a color from BadgePalette; other characters are transparent.
	Badge []string
}

// BadgePalette is the color set for badges, shared so every floor looks like
// it belongs to the same tower.
var BadgePalette = map[byte]string{
	'k': "#1a1c2c", // ink
	'x': "#333c57", // slate dark
	'b': "#566c86", // slate
	's': "#94b0c2", // stone
	'w': "#f4f4f4", // white
	'y': "#f4e4c1", // parchment
	'p': "#b06c3a", // leather
	'n': "#7a4a2a", // wood
	'g': "#ffcd75", // gold
	'o': "#ef7d57", // ember
	'r': "#b13e53", // red
	'e': "#38b764", // green
	'a': "#41a6f6", // water
	'v': "#5d275d", // violet
}
