"""Produce machine-readable asset inventory and a replaceable-art index."""
from pathlib import Path
import json
from PIL import Image
catalog=json.load(open('shared/data/azeroth-catalog.json'))
heroes={str(h['id']):h['name'] for h in catalog['heroes']}
heroes['recruit']=catalog['starter']
zones=catalog['zones']
roles={'border':'Moldura (fatias de 8 px)','gate':'Fundo de entrada','effects':'Efeitos 8 × 4, células de 64 px','maps':'23 recortes de 192 × 80','portraits':'Retratos de 48 px, linhas 0–7 normais e 8–15 astrais','icons':'24 ícones de 16 px','crest':'Ícone da página'}
rows=[]
for p in sorted(Path('client/public/pixel').glob('*.png')):
 name=p.stem
 w,h=Image.open(p).size
 if name in roles:role=roles[name]
 elif name.startswith('zone-'):role=zones[int(name[5:])]['name']+' · 5 planos de 512 × 270'
 else:
  role=heroes[name.split('-')[0]]+(' · aliado' if '-ally' in name else '')+(' · astral' if '-astral' in name else '')+f' · célula {w//6} × {h//5}'
 rows.append(f'| `{p.name}` | {w} × {h} | {role} |')
Path('PIXEL_ASSETS.md').write_text(f"""# Arquivos de arte substituíveis

São {len(rows)} PNGs distribuídos em `client/public/pixel/`. Preserve caminho, dimensões, ordem e transparência. Os nomes numéricos são IDs internos, não IDs de NPC. Consulte [o guia de produção](VISUAL.md) antes de regenerar.

| PNG | Largura × altura (px) | Uso |
|---|---|---|
"""+'\n'.join(rows)+'\n')
