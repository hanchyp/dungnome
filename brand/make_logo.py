"""Generate the Dungnome logo set from pixel grids.

Everything is drawn from the same pixel art and palette as the game:
a gnome standing in a stone dungeon gate (the mark) and a stone-carved
pixel wordmark. Run from this folder:

    python make_logo.py

Outputs go to ./out (SVG for the web and README, PNG for DoraHacks and the
video, ICO for the favicon).
"""

import os

from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "out")

# Palette shared with the game (web/src/game/sprites.ts and the realm art).
C = {
    "K": "#1a1c2c",  # outline / night
    "D": "#29366f",  # gate interior (deep blue)
    "d": "#333c57",  # interior shadow
    "S": "#94b0c2",  # stone
    "s": "#566c86",  # stone shadow
    "L": "#c2d3e0",  # stone light
    "r": "#b13e53",  # hat
    "R": "#ef7d57",  # hat highlight
    "h": "#5d275d",  # hat brim
    "f": "#ffcd75",  # face
    "k": "#1a1c2c",  # eyes
    "w": "#f4f4f4",  # beard
    "W": "#c2d3e0",  # beard shade
    "g": "#ffcd75",  # gold
}

# The gnome head, from the game's gnome sprite, with a fuller beard.
GNOME = [
    ".......rR.......",
    "......rrRR......",
    ".....rrrrRR.....",
    "....rrrrrrRR....",
    "...rrrrrrrrrR...",
    "...hhhhhhhhhh...",
    "....ffkffkff....",
    "....ffffffff....",
    "...wwwffffwww...",
    "...wwwwwwwwww...",
    "..wwwwwwwwwwww..",
    "..Wwwwwwwwwwww..",
    "...Wwwwwwwwww...",
    "....WWwwwwww....",
    "......WWww......",
]


def gate_mark(size=24):
    """A round-topped stone gate with the gnome standing in it."""
    g = [["." for _ in range(size)] for _ in range(size)]
    cx = (size - 1) / 2
    cy = cx  # centre of the arch's half circle
    r_out = size / 2 - 0.05
    for y in range(size):
        for x in range(size):
            dx = x - cx
            if y < cy:
                dist = (dx * dx + (y - cy) ** 2) ** 0.5
            else:
                dist = abs(dx)
            if dist > r_out:
                continue
            if dist > r_out - 1:
                g[y][x] = "K"
            elif dist > r_out - 4:
                # Stone band, lit from the upper left.
                if dx < 0:
                    g[y][x] = "L" if y < cy else "S"
                else:
                    g[y][x] = "S" if y < cy else "s"
            elif dist > r_out - 5:
                g[y][x] = "K"
            else:
                g[y][x] = "d" if dist > r_out - 6 else "D"
    # Block joints on the straight sides of the band.
    for y in range(int(cy) + 3, size - 1, 4):
        for x in range(size):
            if g[y][x] in "LSs":
                g[y][x] = "s" if g[y][x] != "s" else "d"
    # Keystone with a gold rune.
    kx = int(cx)
    for x in (kx - 1, kx, kx + 1, kx + 2):
        for y in (1, 2, 3):
            if g[y][x] in "LSs":
                g[y][x] = "L"
    g[2][kx] = g[2][kx + 1] = "g"
    # Bottom edge: a stone sill.
    for x in range(size):
        if g[size - 1][x] != ".":
            g[size - 1][x] = "K"
    # The gnome, standing in the doorway.
    ox, oy = (size - len(GNOME[0])) // 2, size - len(GNOME) - 1
    for y, row in enumerate(GNOME):
        for x, ch in enumerate(row):
            if ch != ".":
                g[oy + y][ox + x] = ch
    return ["".join(r) for r in g]


# A 5x7 pixel font (uppercase, digits and a little punctuation).
FONT = {
    "A": ["01110", "10001", "10001", "11111", "10001", "10001", "10001"],
    "B": ["11110", "10001", "10001", "11110", "10001", "10001", "11110"],
    "C": ["01111", "10000", "10000", "10000", "10000", "10000", "01111"],
    "D": ["11110", "10001", "10001", "10001", "10001", "10001", "11110"],
    "E": ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
    "F": ["11111", "10000", "10000", "11110", "10000", "10000", "10000"],
    "G": ["01111", "10000", "10000", "10111", "10001", "10001", "01111"],
    "H": ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
    "I": ["11111", "00100", "00100", "00100", "00100", "00100", "11111"],
    "J": ["00111", "00010", "00010", "00010", "00010", "10010", "01100"],
    "K": ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
    "L": ["10000", "10000", "10000", "10000", "10000", "10000", "11111"],
    "M": ["10001", "11011", "10101", "10101", "10001", "10001", "10001"],
    "N": ["10001", "11001", "10101", "10011", "10001", "10001", "10001"],
    "O": ["01110", "10001", "10001", "10001", "10001", "10001", "01110"],
    "P": ["11110", "10001", "10001", "11110", "10000", "10000", "10000"],
    "Q": ["01110", "10001", "10001", "10001", "10101", "10010", "01101"],
    "R": ["11110", "10001", "10001", "11110", "10100", "10010", "10001"],
    "S": ["01111", "10000", "10000", "01110", "00001", "00001", "11110"],
    "T": ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
    "U": ["10001", "10001", "10001", "10001", "10001", "10001", "01110"],
    "V": ["10001", "10001", "10001", "10001", "10001", "01010", "00100"],
    "W": ["10001", "10001", "10001", "10101", "10101", "11011", "10001"],
    "X": ["10001", "10001", "01010", "00100", "01010", "10001", "10001"],
    "Y": ["10001", "10001", "01010", "00100", "00100", "00100", "00100"],
    "Z": ["11111", "00001", "00010", "00100", "01000", "10000", "11111"],
    "0": ["01110", "10011", "10101", "10101", "10101", "11001", "01110"],
    "1": ["00100", "01100", "00100", "00100", "00100", "00100", "01110"],
    "2": ["01110", "10001", "00001", "00110", "01000", "10000", "11111"],
    "3": ["11110", "00001", "00001", "01110", "00001", "00001", "11110"],
    "4": ["00010", "00110", "01010", "10010", "11111", "00010", "00010"],
    "5": ["11111", "10000", "11110", "00001", "00001", "10001", "01110"],
    "6": ["01110", "10000", "10000", "11110", "10001", "10001", "01110"],
    "7": ["11111", "00001", "00010", "00100", "01000", "01000", "01000"],
    "8": ["01110", "10001", "10001", "01110", "10001", "10001", "01110"],
    "9": ["01110", "10001", "10001", "01111", "00001", "00001", "01110"],
    ".": ["00000", "00000", "00000", "00000", "00000", "01100", "01100"],
    ",": ["00000", "00000", "00000", "00000", "01100", "00100", "01000"],
    "'": ["00100", "00100", "01000", "00000", "00000", "00000", "00000"],
    "-": ["00000", "00000", "00000", "11111", "00000", "00000", "00000"],
    ":": ["00000", "01100", "01100", "00000", "01100", "01100", "00000"],
    "/": ["00001", "00010", "00010", "00100", "01000", "01000", "10000"],
    " ": ["00000"] * 7,
}


# Hand-drawn bold capitals for the wordmark (2-pixel strokes, 8 rows).
BOLD = {
    "D": ["11110.", "111111", "11..11", "11..11", "11..11", "11..11", "111111", "11110."],
    "U": ["11..11", "11..11", "11..11", "11..11", "11..11", "11..11", "111111", ".1111."],
    "N": ["11..11", "111.11", "111111", "111111", "11.111", "11..11", "11..11", "11..11"],
    "G": [".11111", "111111", "11....", "11.111", "11.111", "11..11", "111111", ".11111"],
    "O": [".1111.", "111111", "11..11", "11..11", "11..11", "11..11", "111111", ".1111."],
    "M": ["11...11", "111.111", "1111111", "11.1.11", "11...11", "11...11", "11...11", "11...11"],
    "E": ["111111", "111111", "11....", "11111.", "11111.", "11....", "111111", "111111"],
}


def text_mask(text, gap=1, bold=False):
    """Return the lit pixels of text in the 5x7 font as a set of (x, y).

    bold doubles every vertical stroke (glyphs become 6 pixels wide).
    """
    pts, x0 = set(), 0
    for ch in text.upper():
        if bold and ch in BOLD:
            glyph, double = BOLD[ch], False
        else:
            glyph, double = FONT.get(ch, FONT[" "]), bold
        for y, row in enumerate(glyph):
            for x, bit in enumerate(row):
                if bit == "1":
                    pts.add((x0 + x, y))
                    if double:
                        pts.add((x0 + x + 1, y))
        x0 += len(glyph[0]) + (1 if double else 0) + gap
    return pts, x0 - gap, 8 if bold else 7


def layers_to_grid(layers):
    xs = [p[0] for p in layers]
    ys = [p[1] for p in layers]
    minx, miny = min(xs), min(ys)
    W, H = max(xs) - minx + 1, max(ys) - miny + 1
    grid = [["." for _ in range(W)] for _ in range(H)]
    for (x, y), c in layers.items():
        grid[y - miny][x - minx] = c
    return ["".join(r) for r in grid]


def carved(text, depth=3, gap=2):
    """Stone-carved text: light face, stepped shadow below, dark outline.

    Matches the .logo style of the web menu.
    """
    face, _, _ = text_mask(text, gap, bold=True)
    shades = ["S", "s", "d"][:depth]
    body = set()
    for i in range(depth + 1):
        body |= {(x, y + i) for (x, y) in face}
    layers = {}
    for (x, y) in body:
        for dx, dy in ((1, 0), (-1, 0), (0, 1), (0, -1), (1, 1), (-1, 1)):
            p = (x + dx, y + dy)
            if p not in body:
                layers[p] = "K"
    for i in range(depth, 0, -1):
        for (x, y) in face:
            layers[(x, y + i)] = shades[i - 1]
    for p in face:
        layers[p] = "L"
    return layers_to_grid(layers)


def plain(text, color, gap=1):
    """Flat text in one palette key, with a dark outline and drop shadow."""
    face, _, _ = text_mask(text, gap)
    layers = {}
    for (x, y) in face:
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1, 2):
                layers.setdefault((x + dx, y + dy), "K")
    for p in face:
        layers[p] = color
    return layers_to_grid(layers)


# ---------------- composition ----------------


def compose(parts, W, H):
    """parts: list of (grid, x, y). Returns a WxH grid."""
    g = [["." for _ in range(W)] for _ in range(H)]
    for grid, ox, oy in parts:
        for y, row in enumerate(grid):
            for x, ch in enumerate(row):
                if ch != "." and 0 <= oy + y < H and 0 <= ox + x < W:
                    g[oy + y][ox + x] = ch
    return ["".join(r) for r in g]


def upscale(grid, k):
    return ["".join(ch * k for ch in row) for row in grid for _ in range(k)]


def to_svg(grid, scale=1, bg=None):
    """Pixel grid → SVG, merging horizontal runs of the same color."""
    H, W = len(grid), len(grid[0])
    out = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W * scale}" height="{H * scale}" shape-rendering="crispEdges">'
    ]
    if bg:
        out.append(f'<rect width="{W}" height="{H}" fill="{bg}"/>')
    for y, row in enumerate(grid):
        x = 0
        while x < W:
            ch = row[x]
            if ch == ".":
                x += 1
                continue
            run = 1
            while x + run < W and row[x + run] == ch:
                run += 1
            out.append(f'<rect x="{x}" y="{y}" width="{run}" height="1" fill="{C[ch]}"/>')
            x += run
    out.append("</svg>")
    return "\n".join(out) + "\n"


def hexrgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i : i + 2], 16) for i in (0, 2, 4))


def to_png(grid, scale, bg=None):
    H, W = len(grid), len(grid[0])
    img = Image.new("RGBA", (W, H), (hexrgb(bg) + (255,)) if bg else (0, 0, 0, 0))
    px = img.load()
    for y, row in enumerate(grid):
        for x, ch in enumerate(row):
            if ch != ".":
                px[x, y] = hexrgb(C[ch]) + (255,)
    return img.resize((W * scale, H * scale), Image.NEAREST)


def night_background(w, h):
    """Dark vertical gradient with a few pixel stars, in banner pixels."""
    top, bottom = hexrgb("#1a1c2c"), hexrgb("#29366f")
    img = Image.new("RGBA", (w, h))
    px = img.load()
    for y in range(h):
        t = y / (h - 1)
        col = tuple(int(top[i] + (bottom[i] - top[i]) * t) for i in range(3)) + (255,)
        for x in range(w):
            px[x, y] = col
    seed = 7  # deterministic stars
    for _ in range(int(w * h / 900)):
        seed = (seed * 1103515245 + 12345) % 2**31
        x = seed % w
        seed = (seed * 1103515245 + 12345) % 2**31
        y = seed % int(h * 0.7)
        seed = (seed * 1103515245 + 12345) % 2**31
        c = ["#f4f4f4", "#94b0c2", "#ffcd75", "#73eff7"][seed % 4]
        px[x, y] = hexrgb(c) + (255,)
    return img


def write(name, text):
    with open(os.path.join(OUT, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def main():
    os.makedirs(OUT, exist_ok=True)
    mark = gate_mark(24)
    word = carved("DUNGNOME")
    tag = plain("EVERY FLOOR IS A REALM YOU DEPLOY", "g")

    # 1. Mark (transparent square).
    write("logo-mark.svg", to_svg(mark, 16))
    to_png(mark, 22).resize((512, 512), Image.NEAREST).save(os.path.join(OUT, "logo-mark-512.png"))

    # 2. Square logo on a night background (DoraHacks logo, avatars).
    pad = 4
    sq = compose([(mark, pad, pad)], 24 + 2 * pad, 24 + 2 * pad)
    write("logo-square.svg", to_svg(sq, 16, bg=C["K"]))
    to_png(sq, 32, bg=C["K"]).save(os.path.join(OUT, "logo-square-1024.png"))

    # 3. Wordmark alone.
    write("logo-wordmark.svg", to_svg(word, 8))
    to_png(word, 12).save(os.path.join(OUT, "logo-wordmark.png"))

    # 4. Horizontal lockup: mark + wordmark (README header).
    gap = 5
    W = len(mark[0]) + gap + len(word[0])
    H = max(len(mark), len(word))
    full = compose([(mark, 0, 0), (word, len(mark[0]) + gap, (H - len(word)) // 2)], W, H)
    write("logo-full.svg", to_svg(full, 8))
    to_png(full, 10).save(os.path.join(OUT, "logo-full.png"))

    # 5. Banner 1600x800 (DoraHacks cover, video title card).
    bw, bh = 320, 160  # in pixel units, scaled x5
    bg = night_background(bw, bh)
    lock = upscale(full, 2)
    lock_y = (bh - (len(lock) + 14 + len(tag))) // 2
    layer = compose(
        [
            (lock, (bw - len(lock[0])) // 2, lock_y),
            (tag, (bw - len(tag[0])) // 2, lock_y + len(lock) + 14),
        ],
        bw,
        bh,
    )
    bg.alpha_composite(to_png(layer, 1))
    bg.resize((bw * 5, bh * 5), Image.NEAREST).convert("RGB").save(os.path.join(OUT, "banner-1600x800.png"))

    # 6. Favicon (16, 32, 48) and touch icon from the mark.
    # At 16px the gate is too detailed, so the smallest icon is the gnome alone.
    head = compose([(GNOME, 0, 0)], 16, 16)
    to_png(mark, 2).save(
        os.path.join(OUT, "favicon.ico"),
        sizes=[(16, 16), (24, 24), (48, 48)],
        append_images=[to_png(head, 1), to_png(mark, 1)],
    )
    to_png(mark, 8).save(os.path.join(OUT, "apple-touch-icon.png"))  # 192x192

    print("wrote", sorted(os.listdir(OUT)))


if __name__ == "__main__":
    main()
