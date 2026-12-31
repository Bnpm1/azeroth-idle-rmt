"""Build integer-grid animation sheets and portraits from the supplied atlas and procedural rigs."""
import json, math
from pathlib import Path
from PIL import Image,ImageDraw,ImageOps
from functools import lru_cache
out=Path('client/public/pixel')
catalog=json.load(open('shared/data/azeroth-catalog.json'))
atlas=Image.open('public/assets/tileset.png').convert('RGBA')
tiles={t['id']:atlas.crop((t['x'],t['y'],t['x']+48,t['y']+48)) for t in json.load(open('public/assets/tileset.json'))['tiles']}
assert set(tiles)=={h['id'] for h in catalog['heroes'] if h.get('sprite')}
poses={'idle':4,'attack':6,'cast':6,'hit':2,'death':6}
casters={7,14,22,26,36,37,39,50,54,58,61,62,64,65,74,75,76,77,78,79,81,82,84,86,87,89,90,91}
beasts={3,4,5,6,9,14,16,17,18}
big={66,80,81,82,83,84,85,88,89,90,91}
def rgb(s):return tuple(bytes.fromhex(s.lstrip('#')))
def mix(a,b,t):return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
ink=rgb('110f20');ivory=rgb('fff4cc');gold=rgb('efb652');steel=rgb('a6c8d5')
def box(x,y,w,h,k):d.rectangle((x,y,x+w-1,y+h-1),k)
def poly(k,*pts):d.polygon(pts,k,outline=ink)
def rod(x,y,X,Y,k,n=1):
 d.line((x,y,X,Y),ink,n+2);d.line((x,y,X,Y),k,n)
def joint(x,y,a,n):
 return x+round(math.sin(a)*n),y-round(math.cos(a)*n)
def humanoid():
 # Separate cloak, boots, cuirass, pauldrons, helmet, off hand and weapon.
 x=21+lean;y=19+bob
 skin=rgb(['dc945b','bf7e55','ffbc84','70ab78'][i%4])
 if i in (8,22,39,60):skin=rgb('71af4a')
 if i in (28,29):skin=rgb('65b8aa')
 if i in (31,44):skin=ivory
 if i in (0,1,15,20,27,45):skin=rgb('b27347')
 if i in (19,26,41):
  for u in [5,11,18,23]:rod(u,35,u+(-1 if u<15 else 1),44,skin,3)
  d.ellipse((3,28,26,38),skin,ink)
  rod(5,31,1,37,shade,2)
 else:
  for a in [-1,1]:
   rod(x+a*3,y+10,21+a*5,42,shade,5)
   box(17+a*5,40,8,5,ink);box(18+a*5,41,6,2,steel)
 poly(shade,(x-5,y),(x-12,y+17),(x-19,y+20),(x-11,y+2))
 d.line((x-11,y+6,x-16,y+17),base,2)
 poly(base,(x-7,y-1),(x+7,y),(x+6,y+10),(x+9,y+16),(x-8,y+15))
 box(x-5,y,4,14,shade);box(x+4,y+1,2,11,light)
 box(x-7,y+9,15,3,ink);box(x,y+9,4,3,gold)
 for a in [-1,1]:
  u=x+7*a
  poly(base,(u-6,y+3),(u-4,y-4),(u+2,y-5),(u+6,y-2),(u+6,y+4),(u,y+6))
  box(u-3,y-3,7,2,light);box(u-4,y+3,10,1,gold)
  box(u+1,y,2,2,ivory)
 # Hood / helm and face
 box(x-5,y-13,13,13,ink)
 box(x-4,y-10,11,9,skin)
 box(x-4,y-7,12,3,ink)
 box(x+4,y-6,2,1,ivory);box(x-1,y-6,2,1,ivory)
 if i in (0,1,15,20,27,45,7):
  poly(skin,(x-6,y-8),(x-9,y-15),(x-1,y-10))
  box(x+5,y-4,6,4,skin);box(x+9,y-4,2,2,ink)
  if i in (0,1):box(x,y-17,3,6,ivory);box(x+1,y-19,2,3,gold)
 elif i in (12,23,25,33,32):
  poly(base,(x-10,y-8),(x-5,y-15),(x+1,y-12),(x+9,y-15),(x+7,y-8))
  box(x-8,y-9,18,2,gold)
 else:
  poly(base,(x-7,y-2),(x-7,y-10),(x-3,y-14),(x+4,y-14),(x+9,y-9),(x+3,y-8),(x-3,y-8),(x-3,y-2))
  box(x-4,y-12,8,2,light);box(x-5,y-9,14,1,gold)
  if i%3==2 or i<0:
   box(x,y-17,3,10,gold);box(x-4,y-17,6,3,trim)
   box(x-3,y-4,10,3,base)
  elif i%3==0:box(x-2,y-4,8,4,shade)
 if i in (28,29):box(x+6,y-6,1,7,ivory)
 if i in (12,44,58):
  box(x-6,y-13,14,11,ink)
  box(x-5,y-12,12,8,shade)
  for j in (0,5):box(x+j-2,y-9,3,2,gold)
  for j in range(3):box(x-2+j*3,y-5,1,4,steel)
  if i==12:box(x-11,y-14,23,4,gold)
  if i==58:
   for j in range(6):box(x-6+2*j,y-15+j%3,2,6,gold)
 if i in (15,27,20,45):
  for j in range(4):
   poly(steel,(x-5-j*2,y-9+j*3),(x-11-j*2,y-14+j*3),(x-9-j*2,y-7+j*3))
 if i in (0,1,7):
  box(x-9,y-11,4,4,skin);box(x+7,y-11,4,4,skin)
  box(x+7,y-1,1,3,ivory)
 # arm pivots at shoulder
 u,v=x+8,y+3
 a=angles[f] if action=='attack' else -.45 if action=='cast' else .24
 X,Y=joint(u,v,1.98+a*.45,8)
 rod(u,v,X,Y,skin,3)
 tx,ty=joint(X,Y,a,15)
 rod(X,Y,tx,ty,gold,2)
 if magic:
  d.ellipse((tx-3,ty-4,tx+3,ty+3),trim,ink);box(tx,ty-2,1,3,ivory)
 elif i%3==0:
  poly(steel,(tx-4,ty-1),(tx+5,ty-3),(tx+6,ty+5),(tx-3,ty+3))
 else:
  rod(X,Y,tx,ty,steel,3)
  d.line((X,Y,tx,ty),ivory)
  ax,ay=joint(X,Y,a+1.57,4);rod(ax,ay,2*X-ax,2*Y-ay,gold)
 u=x-7;v=y+10
 if magic or i in (0,1,7,10,12,19,26,41,45):
  rod(u,v-4,u-5,v+2,skin,3)
  if magic:d.ellipse((u-10,v-4,u-4,v+2),trim,ink)
  return
 poly(shade,(u-6,v-6),(u+6,v-6),(u+5,v+3),(u,v+8),(u-5,v+3))
 d.line((u-5,v-4,u,v-5,u+5,v-4,u+4,v+3,u,v+6,u-4,v+3,u-5,v-4),gold)
 box(u-1,v-3,3,7,trim);box(u-3,v-1,7,2,light)
def creature():
 x=14+lean;y=19+bob
 if i==14:
  for j in range(6):
   u=x+round(math.sin(f+j)*3)
   box(u-10+j,y-11+j*4,21-3*j,3,shade)
   box(u-9+j,y-11+j*4,13-2*j,1,light)
  return
 if i in (3,6,9):
  for a in (-1,1):
   for j in range(3):
    u=15+a*(6+j*3)
    rod(x,y,u,y-7+j*3,base,2);rod(u,y-7+j*3,u+a,29,shade)
  if i!=3:
   rod(x-6,y,4,6,base,3);rod(4,6,12,3,base,3)
   poly(trim,(10,1),(17,6),(10,5))
  d.ellipse((x-9,y-6,x+4,y+6),base,ink)
  box(x-6,y-4,6,2,light);box(x-3,y-2,2,3,trim)
  d.ellipse((x,y-3,x+10,y+6),shade,ink)
  for j in (3,7):box(x+j,y,2,2,trim);box(x+j+1,y+4,1,4,ivory)
  return
 for a in (-1,1):
  for j in (0,4):
   u=13+a*6+j
   rod(u,y,u+a,29,shade,2)
 rod(x-7,y,x-12,y-6,shade,2)
 d.ellipse((x-10,y-5,x+7,y+5),base,ink)
 box(x-7,y-4,11,2,light)
 u=x+7;v=y-6-(6 if i in (16,17) else 0)
 rod(x+4,y,u,v,base,5)
 poly(base,(u-5,v+3),(u-4,v-7),(u,v-4),(u+5,v-4),(u+7,v+3),(u+1,v+5))
 box(u+1,v-1,3,2,ink);box(u+2,v-1,1,1,ivory);box(u+6,v+1,2,2,ink)
 if i==5:box(u+5,v+1,1,5,ivory)
 if i==16:box(u+5,v,5,2,gold)
 if i==17:
  for j in range(4):box(x-6+3*j,y-3,1,6,ink)
@lru_cache(None)
def supplied(i,shiny):
 src=tiles[i].copy()
 if shiny:
  for x in range(48):
   for y in range(48):
    r,g,b,a=src.getpixel((x,y))
    # Keep faces, very dark outlines and brightest metal highlights.
    if not a or max(r,g,b)<32 or min(r,g,b)>218 or (r>g>b and r-b>40 and r>145 and y<17):continue
    lum=(r+2*g+b)/1020
    color=mix(ink,base,lum*2) if lum<.5 else mix(base,trim,lum*2-1)
    src.putpixel((x,y),color+(255,))
 return src
def pose():
 global d
 size=32 if i in beasts else 48
 canvas=Image.new('RGBA',(size,size))
 d=ImageDraw.Draw(canvas)
 if i in tiles:
  src=supplied(i,shiny)
  # Articulated equipment and torso anchored above the planted feet.
  canvas.alpha_composite(src.crop((0,34,48,48)),(0,34))
  canvas.alpha_composite(src.crop((0,0,48,36)),(lean,bob))
  if action in ('attack','cast'):
   X,Y=joint(32,26,angles[f] if action=='attack' else -.6+f*.12,12)
   if magic:d.ellipse((X-2,Y-2,X+2,Y+2),trim,ivory)
   else:rod(32,26,X,Y,steel,2);d.line((32,26,X,Y),ivory)
 elif i in beasts:creature()
 else:humanoid()
 if action=='death':
  canvas=canvas.rotate(-[0,12,31,56,79,90][f],resample=Image.Resampling.NEAREST)
  if f>2:
   for y in range(size):
    for x in range(size):
     if (x+2*y)%9<(f-2)*2:canvas.putpixel((x,y),(0,0,0,0))
 if action=='cast':
  for j in range(4):
   u=size//2+round(math.cos(j*1.57+f)*size*.37)
   v=size//2+round(math.sin(j*1.57+f)*size*.34)
   box(u,v,2,2,trim)
 return canvas
angles=[-.6,-.9,.2,1.42,1.8,.6]
manifest={}
portraits=Image.new('RGBA',(12*48,16*48))
for h in [dict(id=-1,rarity=0,normalPalette=['#2961aa','#ffcb54'],shinyPalette=['#923fde','#ffdd67'])]+catalog['heroes']:
 i=h['id'];magic=i in casters
 size=32 if i in beasts else [48,48,48,64,64,80][h['rarity']]
 if i in big:size=128 if i>=80 else 96
 filename='recruit' if i<0 else str(i)
 manifest[str(i)]=dict(file=filename,size=size,cast=magic)
 for shiny in (False,True):
  base,trim=map(rgb,h['shinyPalette' if shiny else 'normalPalette'])
  if not shiny and i in beasts:base=rgb({3:'733e64',4:'8496a8',5:'a25c3e',6:'c27338',9:'965238',14:'cda158',16:'de9163',17:'ded6ac',18:'ba8542'}[i])
  shade=mix(base,ink,.54);light=mix(base,ivory,.45)
  small=Image.new("RGBA",(288,240)) if size>=96 else None
  sheet=Image.new('RGBA',(size*6,size*5))
  for row,(action,n) in enumerate(poses.items()):
   for f in range(n):
    lean={'attack':[0,-2,0,3,2,1],'hit':[-2,-1],'idle':[0]*4,'cast':[0,-1,-1,0,1,0],'death':[0]*6}[action][f]
    bob=([0,-1,-2,-1] if action=='idle' else [0,1,0,-2,-1,0] if action=='attack' else [1,0,-1,-2,-1,0])[f]
    if i in beasts:bob=max(-1,bob)
    sprite=pose()
    bounds=sprite.getbbox()
    if row==0 and f==0:
     margin=sprite.height-bounds[3]
     portraits.alpha_composite(sprite.crop(bounds),((i+1)%12*48+(48-bounds[2]+bounds[0])//2,((i+1)//12+8*shiny)*48+46-bounds[3]+bounds[1]))
    if action=='death':margin=sprite.height-bounds[3]
    scale=2 if size>=96 else 1
    if small:
     small.alpha_composite(sprite,(f*48,(row+1)*48-sprite.height+margin))
     sprite=sprite.resize((96,96),Image.Resampling.NEAREST)
     # Single-pixel rim detail on the large silhouette, preserving the original palette.
     mask=sprite.getchannel('A')
     for yy in range(1,96):
      for xx in range(1,95):
       if mask.getpixel((xx,yy)) and not mask.getpixel((xx,yy-1)):
        sprite.putpixel((xx,yy),mix(sprite.getpixel((xx,yy)),ivory,.28)+(255,))
    sheet.alpha_composite(sprite,(f*size+(size-sprite.width)//2,(row+1)*size-sprite.height+margin*scale))
  if small:small.save(out/(filename+'-ally'+('-astral' if shiny else '')+'.png'))
  sheet.save(out/(filename+('-astral' if shiny else '')+'.png'),optimize=True)
portraits.save(out/'portraits.png')
Path('client/render/actors.json').write_text(json.dumps(manifest,indent=2)+'\n')
