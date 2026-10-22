#!/usr/bin/env python3
"""The gallery fixture's images: flat bands and shapes with a little text, a
few KB each. They stand in for real screenshots and for the hard cases: a tall
full-page capture, a phone screen and a very wide screen (as starscape.biz's
tests/fixtures/gallery/make.mjs does for its lab page).

Each source is cut the way a server-side binding would cut it, with the
arithmetic of packages/css/src/gallery-plan.js: full sizes at 960, 1600 and
2400 below the source's width, then the source width (never wider), and
thumbnails cover-cropped to 240 x 180 from the top at 1x and up to 2x. So the
lightbox has several widths to choose from. Every size is drawn afresh at its
scale rather than resampled, so it stays flat colour and lossless WebP holds it
in a few KB.

Rerun after a change (needs Pillow), then paste the markup it prints into
../gallery.html:

    python3 test/browser/fixtures/gallery/make.py
"""
from math import floor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

DIR = Path(__file__).resolve().parent
LADDER = (960, 1600, 2400)
THUMB = (240, 180)
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def rnd(x):
    """JavaScript's Math.round, which gallery-plan.js uses (Python rounds half to even)."""
    return floor(x + 0.5)


def full_widths(source_width):
    """gallery-plan.js fullWidths()."""
    top = min(source_width, LADDER[-1])
    return [w for w in LADDER if w < top] + [top]


def thumb_plan(sw, sh, width, height):
    """gallery-plan.js thumbPlan(): 1x, and a second density up to 2x if it adds a quarter."""
    most = 1 / max(width / sw, height / sh)
    at = lambda d: (rnd(width * d), rnd(height * d), rnd(d * 1000) / 1000)
    sizes = [at(min(1, most))]
    if most >= 1.25:
        sizes.append(at(min(2, most)))
    return sizes


class Canvas:
    """Draws in the source's coordinates at scale k, shifted left by dx (a centred crop)."""

    def __init__(self, w, h, k, dx=0):
        self.k, self.dx = k, dx
        self.im = Image.new('RGB', (w, h))
        self.d = ImageDraw.Draw(self.im)
        # Crisp text, like the shapes: a handful of colours, so the files stay small.
        self.d.fontmode = '1'

    def box(self, x0, y0, x1, y1):
        k, dx = self.k, self.dx
        left, top = rnd(x0 * k - dx), rnd(y0 * k)
        return [left, top, max(left, rnd(x1 * k - dx) - 1), max(top, rnd(y1 * k) - 1)]

    def rect(self, x0, y0, x1, y1, fill):
        self.d.rectangle(self.box(x0, y0, x1, y1), fill=fill)

    def round(self, x0, y0, x1, y1, r, fill=None, outline=None, width=1):
        self.d.rounded_rectangle(self.box(x0, y0, x1, y1), max(1, rnd(r * self.k)), fill=fill, outline=outline, width=max(1, rnd(width * self.k)))

    def circle(self, cx, cy, r, fill):
        self.d.ellipse(self.box(cx - r, cy - r, cx + r, cy + r), fill=fill)

    def text(self, x, y, size, fill, words, anchor='ls'):
        px = max(4, rnd(size * self.k))
        try:
            font = ImageFont.truetype(BOLD, px)
        except OSError:
            font = ImageFont.load_default(px)
        self.d.text((x * self.k - self.dx, y * self.k), words, font=font, fill=fill, anchor=anchor)


def tall(c):
    w, h = 1440, 6000
    c.rect(0, 0, w, h, '#0d1428')
    c.rect(0, 0, w, 96, '#0a0f20')
    c.text(64, 62, 30, '#eaefff', 'Tall page')
    c.round(1180, 30, 1376, 70, 20, fill='#a8c0ff')
    # The hero band: a thumbnail cropped from the top shows it (the crop test reads #16213e here).
    c.rect(0, 96, w, 856, '#16213e')
    c.text(w / 2, 400, 96, '#eaefff', 'Top of the page', 'ms')
    c.circle(w / 2, 640, 60, '#f0b26e')
    y = 856
    for i, fill in enumerate(['#1b2a4a', '#f2e6c9', '#2f6f6a', '#f7f1e3', '#7a4b2a', '#e8d9b4', '#203a5c', '#f2e6c9', '#3d2d55', '#14203a']):
        ink = '#1d2528' if fill[1] in 'ef' else '#eaefff'
        c.rect(0, y, w, y + 500, fill)
        c.text(120, y + 120, 56, ink, f'Section {i + 1}')
        c.round(120, y + 180, 680, y + 400, 18, outline=ink, width=4)
        c.round(760, y + 180, 1320, y + 400, 18, outline=ink, width=2)
        y += 500
    c.rect(0, y, w, h, '#0a0f20')
    c.text(w / 2, y + (h - y) / 2 + 30, 72, '#eaefff', 'Bottom of the page', 'ms')


def phone(c):
    w, h = 390, 844
    c.rect(0, 0, w, h, '#f5ecd6')
    c.rect(0, 0, w, 120, '#1d2528')
    c.text(24, 86, 26, '#f5ecd6', 'Phone screen')
    c.circle(350, 76, 16, '#f0b26e')
    for i, tone in enumerate(['#0f766e', '#a8c0ff', '#bf6b21', '#3d2d55']):
        y = 150 + i * 168
        c.round(20, y, 370, y + 144, 16, fill='#fffbf1', outline='#c9c2b2')
        c.round(40, y + 24, 136, y + 120, 12, fill=tone)
        c.text(156, y + 64, 22, '#1d2528', f'Card {i + 1}')
        c.round(156, y + 84, 336, y + 96, 6, fill='#b9b3a5')
    c.rect(0, h - 70, w, h, '#1d2528')


def wide(c):
    w, h = 3200, 900
    c.rect(0, 0, w, h, '#0a0f20')
    for i, fill in enumerate(['#16213e', '#203a5c', '#2f6f6a', '#3d2d55']):
        x = i * 800
        c.rect(x, 0, x + 800, h, fill)
        c.circle(x + 400, 420, 120 + i * 30, '#5a6f9c')
        c.text(x + 400, 760, 64, '#eaefff', f'Panel {i + 1}', 'ms')
    c.text(80, 140, 96, '#eaefff', 'A very wide screen')


def board(night):
    """A kanban board, by night or by day: columns of cards under a top bar."""
    ground, bar, column, card, ink, line = (
        ('#0d1428', '#0a0f20', '#16213e', '#203a5c', '#eaefff', '#5a6f9c') if night else
        ('#f5ecd6', '#e8d9b4', '#efe3c4', '#fffbf1', '#1d2528', '#b9b3a5'))

    def draw(c):
        w, h = 1832, 938
        c.rect(0, 0, w, h, ground)
        c.rect(0, 0, w, 64, bar)
        c.text(32, 44, 28, ink, 'Orbit')
        cols = ['Backlog', 'Ready', 'Doing', 'Review', 'Done']
        cw = (w - 64 - 24 * (len(cols) - 1)) // len(cols)
        for i, title in enumerate(cols):
            x = 32 + i * (cw + 24)
            c.round(x, 96, x + cw, h - 32, 14, fill=column)
            c.text(x + 20, 140, 24, ink, title)
            for k in range(5 - i % 3):
                y = 170 + k * 128
                if y + 104 > h - 48:
                    break
                c.round(x + 16, y, x + cw - 16, y + 104, 10, fill=card)
                c.round(x + 32, y + 22, x + cw - 64, y + 36, 7, fill=line)
                c.circle(x + cw - 42, y + 72, 10, ['#0f766e', '#bf6b21', '#a8c0ff'][(i + k) % 3])
    return draw


def studio(c):
    w, h = 1882, 1014
    c.rect(0, 0, w, h, '#f7f1e3')
    c.rect(0, 0, 360, h, '#1d2528')
    c.text(32, 64, 30, '#f5ecd6', 'UI Studio')
    for k, step in enumerate(['Brief', 'Layout', 'Tokens', 'Render', 'Review']):
        y = 120 + k * 72
        c.round(24, y, 336, y + 52, 10, fill='#2f6f6a' if k == 2 else '#2a3438')
        c.text(48, y + 35, 22, '#f5ecd6', step)
    for r in range(3):
        for col in range(4):
            x, y = 400 + col * 366, 48 + r * 318
            c.round(x, y, x + 342, y + 294, 14, fill='#fffbf1', outline='#c9c2b2', width=2)
            c.rect(x + 16, y + 16, x + 326, y + 56, ['#16213e', '#0f766e', '#bf6b21', '#3d2d55'][(r + col) % 4])
            c.round(x + 16, y + 76, x + 220, y + 92, 8, fill='#b9b3a5')
            c.round(x + 16, y + 108, x + 300, y + 124, 8, fill='#d8d1c0')


# name, source size, drawing. The order is the fixture's: index 2 is the tall
# capture, 3 the phone, 4 the wide screen (gallery.spec.ts: TALL, PHONE, WIDE).
SOURCES = [
    ('studio', (1882, 1014), studio),
    ('night', (1832, 938), board(True)),
    ('tall', (1440, 6000), tall),
    ('phone', (390, 844), phone),
    ('wide', (3200, 900), wide),
    ('day', (1832, 938), board(False)),
]


def save(im, path):
    # Lossless WebP holds flat colour in a few KB; Pillow writes no EXIF, XMP or ICC unless asked.
    im.save(path, 'WEBP', lossless=True, quality=100, method=6)


def main():
    for old in DIR.glob('*.webp'):
        old.unlink()
    total = 0
    for name, (sw, sh), draw in SOURCES:
        fulls = []
        for w in full_widths(sw):
            h = rnd(sh * w / sw)
            c = Canvas(w, h, w / sw)
            draw(c)
            save(c.im, DIR / f'{name}-{w}.webp')
            fulls.append((f'{name}-{w}.webp', w, h))
        thumbs = []
        for tw, th, density in thumb_plan(sw, sh, *THUMB):
            # Cover: scale to fill both sides, centre across, keep the top.
            k = max(tw / sw, th / sh)
            c = Canvas(tw, th, k, dx=(sw * k - tw) / 2)
            draw(c)
            save(c.im, DIR / f'{name}-thumb-{tw}.webp')
            thumbs.append((f'{name}-thumb-{tw}.webp', density))
        files = [f for f, *_ in fulls] + [f for f, _ in thumbs]
        size = sum((DIR / f).stat().st_size for f in files)
        total += size
        f, w, h = fulls[-1]
        srcset = ', '.join(f'gallery/{f} {w}w' for f, w, _ in fulls)
        thumbset = ', '.join(f'gallery/{f} {d:g}x' for f, d in thumbs[1:])
        print(f'<!-- {name}: {sw} x {sh}, {len(files)} files, {size / 1024:.1f} KB -->')
        print(f'<a class="gallery-link" href="gallery/{f}" data-width="{w}" data-height="{h}"')
        print(f'   data-srcset="{srcset}">')
        print(f'  <img src="gallery/{thumbs[0][0]}" srcset="{thumbset}" width="240" height="180" alt="…" loading="lazy" decoding="async">')
    print(f'<!-- {total / 1024:.1f} KB in all -->')


if __name__ == '__main__':
    main()
