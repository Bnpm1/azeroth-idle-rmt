"""Measure body support, extent and change in each delivered cell without altering art."""
import csv
import json
import sys
from pathlib import Path
from PIL import Image, ImageChops

root = Path(__file__).resolve().parents[1]
actors = json.loads((root/'shared/data/azeroth-catalog.json').read_text())['heroes']
phases = ['repouso']*4 + ['preparação']*8 + ['impacto'] + ['retorno']*3 + ['reação']*4 + ['elevação', 'vitória', 'queda', 'derrota']
with open(sys.argv[1], 'w', encoding='utf-8-sig') as out:
    rows = csv.writer(out, delimiter=';')
    rows.writerow(['id','personagem','quadro','fase','x_min','y_min','largura','altura','base_y','centro_x',
                   'mudança_contorno_px','mudança_faixa_inferior_px','mudança_tronco_px','mudança_topo_px'])
    for hero in actors:
        if not hero.get('sprite'):
            continue
        actor = hero['id']
        atlas = Image.open(root/f'art/combat/normal/{actor}-{hero["sprite"]}.png').convert('RGBA')
        ending = Image.open(root/f'client/public/finales/{actor}.png').convert('RGBA')
        passage = Image.open(root/f'client/public/passage/{actor}.png').convert('RGBA')
        for i, phase in enumerate(phases):
            sheet, cell = {11:(passage,0),12:(passage,1),20:(passage,2),21:(ending,0),
                           22:(passage,3),23:(ending,1)}.get(i,(atlas,i))
            x, y = 112*(cell%4), 112*(cell//4)
            mask = sheet.getchannel('A').crop((x,y,x+112,y+112))
            left, top, right, bottom = mask.getbbox()
            assert min(left,top,112-right,112-bottom)>0, (actor,i)
            if not i:
                rest = previous = mask
            base = rest if i in [4,16,20,22] else previous
            diff = ImageChops.difference(base, mask)
            def changed(a,b):
                return 112*(b-a)-diff.crop((0,a,112,b)).histogram()[0]
            points = [j%112 for j,v in enumerate(mask.get_flattened_data() if hasattr(mask,'get_flattened_data') else mask.getdata()) if v]
            rows.writerow([actor,hero['name'],i+1,phase,left,top,right-left,bottom-top,bottom-1,
                           round(sum(points)/len(points),2),changed(0,112),changed(78,112),changed(40,78),changed(0,40)])
            previous = mask
