"""Read the built atlases without changing source art. Emit a review board per actor."""
import json
import sys
from pathlib import Path
from PIL import Image, ImageDraw

root = Path(__file__).resolve().parents[1]
out = Path(sys.argv[1])
out.mkdir(exist_ok=True, parents=True)
catalog = json.loads((root / 'shared/data/azeroth-catalog.json').read_text())
actors = [h for h in catalog['heroes'] if h.get('sprite')]
assert len(actors) == 44
edges = []
for h in actors:
    actor = h['id']
    board = Image.new('RGB', (1120, 400), '#172135')
    draw = ImageDraw.Draw(board)
    sheet = Image.open(root / f'dist/gallery/{actor}-cel.webp').convert('RGBA')
    assert sheet.size == (448, 560)
    for i in range(20):
        x, y = i % 4 * 112, i // 4 * 112
        tile = sheet.crop((x, y, x + 112, y + 112))
        col, row = i % 10 * 112, i // 10 * 200
        for size in [112, 56]:
            frame = tile.resize((size, size), Image.Resampling.NEAREST)
            rect = frame.getchannel('A').getbbox()
            assert rect, (actor, i, size)
            if size == 112 and (0 in rect[:2] or size in rect[2:]):
                edges.append((actor, i))
            board.paste(frame, (col + (112-size)//2, row + (16 if size==112 else 135)), frame)
        draw.text((col+4, row+2), f'{actor} / {i:02}', '#efc78a')
    board.save(out / f'{actor}.png')
print(len(actors)*20, 'cels / frames touching edge:', len(edges), edges[:12])
