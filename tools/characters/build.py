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
    width = size * 4 // 5 if kind == 'hero' else size
    raw = subprocess.run([renderer, kind, str(a), str(b), str(yaw), str(size), str(samples)], stdout=subprocess.PIPE, check=True).stdout
    return Image.frombytes('RGBA', (width, size), raw)


def wanted(name):
    return not only or name in only


for index, name in enumerate(NAMES):
    if wanted(name):
        sheet = Image.new('RGBA', (CELL * len(YAWS), CELL * MOODS))
        for mood in range(MOODS):
            for column, yaw in enumerate(YAWS):
                sheet.paste(shot('head', index, mood, yaw, CELL, 9), (column * CELL, mood * CELL))
        sheet.save(out / f'{name}.webp', quality=84, alpha_quality=90, method=6)
    if wanted('hero'):
        shot('hero', index, 0, 0.2, 900, 9).save(out / f'{name}-full.webp', quality=86, alpha_quality=92, method=6)

if wanted('thumbs'):
    thumbs = Image.new('RGBA', (160 * len(NAMES), 160 * 3))
    for index in range(len(NAMES)):
        for row, mood in enumerate([0, 4, 5]):
            thumbs.paste(shot('head', index, mood, 0.2, 160, 16), (index * 160, row * 160))
    thumbs.save(out / 'thumbs.webp', quality=86, alpha_quality=92, method=6)

if wanted('kit'):
    kit = Image.new('RGBA', (CELL * POSES, CELL * 2))
    for side in range(2):
        for pose in range(POSES):
            kit.paste(shot('body', side, pose, 0, CELL, 9), (pose * CELL, side * CELL))
    kit.save(out / 'kit.webp', quality=86, alpha_quality=92, method=6)
