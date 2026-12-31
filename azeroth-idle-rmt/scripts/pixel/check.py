import json
from pathlib import Path
from PIL import Image
out=Path('client/public/pixel')
rigs=json.load(open('client/render/actors.json'))
assert set(map(int,rigs))==set(range(-1,92))
for rig in rigs.values():
 for alt in ['','-astral']:
  for ally in (['','-ally'] if rig['size']>=96 else ['']):
   n=48 if ally else rig['size']
   path=out/(rig['file']+ally+alt+'.png')
   im=Image.open(path)
   assert im.size==(6*n,5*n),path
   assert not sum(im.getchannel('A').histogram()[1:255]),path
   for row,count in enumerate([4,6,6,2,6]):
    frames=[im.crop((f*n,row*n,(f+1)*n,(row+1)*n)) for f in range(count)]
    assert all(frame.getbbox() for frame in frames),(path,row)
    assert len({frame.tobytes() for frame in frames})>1,(path,row)
print('93 rigs verified, five actions, two palettes')
zones=set()
for i in range(23):
 sheet=Image.open(out/f'zone-{i}.png')
 assert sheet.size==(512,1350)
 scene=sheet.crop((0,0,512,270))
 for j in range(1,5):
  layer=sheet.crop((0,j*270,512,(j+1)*270))
  assert layer.getbbox()
  scene.alpha_composite(layer)
 assert scene.getchannel('A').getextrema()==(255,255)
 zones.add(hash(scene.tobytes()))
assert len(zones)==23
for key,size in dict(border=(24,24),effects=(512,256),icons=(384,16),portraits=(576,768),maps=(192,1840),gate=(512,270),crest=(16,16)).items():
 assert Image.open(out/f'{key}.png').size==size,key
print('23 distinct zones and seven shared textures verified')
