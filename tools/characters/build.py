"""Render every character sprite into public/characters.

Needs gcc and Pillow (with WebP). From the project root:
    gcc -O3 -march=native -ffast-math -fopenmp tools/characters/render.c -lm -o render
    python3 tools/characters/build.py ./render
Pass names after the renderer to rebuild only some, e.g. "milo kit thumbs".
"""
import pathlib
import subprocess
import sys
from PIL import Image

NAMES = ['milo', 'ember', 'bodo', 'moss', 'zuri', 'toru', 'tara', 'bolt']
HELMETS = ['oni', 'skull', 'titan', 'drake', 'gladiator', 'warlord', 'nitro', 'magma', 'sentinel', 'shark', 'knight']
# Must match MOOD_ROWS, YAWS and POSES in src/game/characters.ts.
MOODS = 7
YAWS = [-0.7, -0.35, 0, 0.35, 0.7]
POSES = 17
CELL = 208

renderer = sys.argv[1]
only = sys.argv[2:]
out = pathlib.Path(__file__).resolve().parents[2] / 'public' / 'characters'
out.mkdir(parents=True, exist_ok=True)


def shot(kind, a, b, yaw, size, samples):
    width = size * 4 // 5 if kind.startswith('hero') else size
    raw = subprocess.run([renderer, kind, str(a), str(b), str(yaw), str(size), str(samples)], stdout=subprocess.PIPE, check=True).stdout
    return Image.frombytes('RGBA', (width, size), raw)


def wanted(name):
    return not only or name in only


def portrait(kind, index, name):
    shot(kind, index, 0, 0.2, 900, 9).save(out / f'{name}.webp', quality=86, alpha_quality=92, method=6)


# Helmets follow the characters in the renderer's list and use the same layout.
cast = NAMES + [f'helm-{name}' for name in HELMETS]
for index, name in enumerate(cast):
    if wanted(name):
        sheet = Image.new('RGBA', (CELL * len(YAWS), CELL * MOODS))
        for mood in range(MOODS):
            for column, yaw in enumerate(YAWS):
                sheet.paste(shot('head', index, mood, yaw, CELL, 9), (column * CELL, mood * CELL))
        sheet.save(out / f'{name}.webp', quality=84, alpha_quality=90, method=6)
    if wanted('hero'):
        if index < len(NAMES):
            portrait('hero', index, f'{name}-full')
            portrait('hero-body', index, f'{name}-body')
        else:
            portrait('hero-helm', index, f'{name}-full')

for file, first, count in [('thumbs', 0, len(NAMES)), ('helm-thumbs', len(NAMES), len(HELMETS))]:
    if wanted(file):
        thumbs = Image.new('RGBA', (160 * count, 160 * 3))
        for index in range(count):
            for row, mood in enumerate([0, 4, 5]):
                thumbs.paste(shot('head', first + index, mood, 0.2, 160, 16), (index * 160, row * 160))
        thumbs.save(out / f'{file}.webp', quality=86, alpha_quality=92, method=6)

if wanted('kit'):
    kit = Image.new('RGBA', (CELL * POSES, CELL * 2))
    for side in range(2):
        for pose in range(POSES):
            kit.paste(shot('body', side, pose, 0, CELL, 9), (pose * CELL, side * CELL))
    kit.save(out / 'kit.webp', quality=86, alpha_quality=92, method=6)
