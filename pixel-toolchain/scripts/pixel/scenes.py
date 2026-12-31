"""Deterministic five-plane landscapes. Run from the repository root with Pillow."""
from PIL import Image, ImageDraw
from random import Random
from math import sin,cos
from pathlib import Path
out=Path('client/public/pixel')
out.mkdir(exist_ok=True)
themes=[
'wood 276899 7bced1 fff1ae 536294 1f5358 14353b 091b29 518149 a7c954 ffbb53',
'mesa 723655 e57852 ffdb84 a24646 733841 572938 281c33 c55c36 ffad4e ffe290',
'field 547da3 ffc17b ffeeaf b77159 87504c 503740 251f32 a97537 f5c54a ffef82',
'plain 424572 ed8262 ffea99 ae5051 743b47 472f42 251e36 ad5936 fca849 fff0a5',
'wood 1f7175 64c49c eafa99 398685 225864 123539 081c29 218652 99ce42 f7bb51',
'crypt 16163e 38527d a5c9d7 41426b 292e56 18243f 0b1025 30506d 549a96 92e8f8',
'mesa 417eb2 8ce8df fff3b9 bf7d62 915555 70404b 322436 d99651 ffcf72 5de0d4',
'rock 431e3d a14243 ffaa56 883947 52283a 351c32 180f22 7b3b43 bc6d4b ffa031',
'crypt 373553 82914d f5e17c 68634b 464441 272b36 121829 586137 9bb643 c2ff58',
'fort 351636 9d3039 ff9f48 8b3640 512139 321c30 170f20 653139 c45032 ff852f',
'rock 561640 c44442 ffaa59 9f3549 612239 36142b 1a0d22 863540 dc5932 9ff342',
'isles 3559aa 61ccea fff2c2 687abd 2b7285 213d5b 101f34 439361 b1db52 60f3ee',
'fort 111733 28544c b2ee67 395e53 223f47 172135 0b1122 244635 5ca540 a7fb54',
'snow 344677 65a5ce edfaff 526fa8 384f78 203456 101e32 5381ad b7ebfa 82eeff',
'snow 393464 98a0df fff0fc 7374bb 464c92 283863 141c3b 738ec6 d6e6ff 98eaff',
'fort 07163b 194388 79eaff 284982 183363 101f45 080e20 27558b 60a7cb 52faff',
'temple 45162b bd5142 ffcc80 973e41 652635 381d31 1c1323 844038 d57844 ffb94f',
'mine 281832 683947 ffa654 7e444d 533042 351e31 191224 633934 a7633f ffbe52',
'isles 472772 9b64bb ffd5ab 8553a0 60397c 352550 171530 744689 c584b3 78ffff',
'lava 2d1130 b22c33 ffad29 7d2335 501a30 31132a 170c1c 822431 e44823 ff9724',
'temple 211538 50256a 7dd789 483878 332759 1b1737 0c1021 354066 6962a5 83ff69',
'fort 471936 98394d ffc575 813c4c 50263f 2d1930 160e20 793449 bb5442 ff9634',
'temple 192456 4791c8 f7f5b8 4f69a4 314a79 202b52 0d1732 43628d c69a54 7ceafb']
def rgb(s):return tuple(bytes.fromhex(s))
def mix(a,b,t):return tuple(round(x+(y-x)*t) for x,y in zip(a,b))
def box(x,y,w,h,k):d.rectangle((x,y,x+w-1,y+h-1),k)
def poly(k,*points):d.polygon(points,k)
def dot(x,y,r,k):d.ellipse((x-r,y-r,x+r,y+r),k)
def pine(x,y,h,k,hi):
 box(x-1,y-h,3,h,k)
 for j in range(5):
  a=y-h+j*h//7
  w=(j+3)*h//36
  poly(k,(x,a),(x-w,a+h//3),(x,a+h//4),(x+w,a+h//3))
  d.line((x-w,a+h//3,x,a),hi)
def tuft(x,y,size,k,light):
 for j in range(15):
  u,v=x+r(-size,size),y+r(-size//2,size//2)
  rad=r(max(1,size//5),max(2,size//2))
  dot(u,v,rad,k)
  if v<=y:box(u-rad//2,v-rad,rad+1,2,light)
def spire(x,y,h,w):
 top=y-h
 box(x-w,top,w*2,h,middle)
 box(x-w,top,w//2,h,ridge)
 for i in range(top+5,y-2,10):
  for j in range(x-w+3,x+w-1,5):box(j,i,2,4,glow if r(0,4)==0 else deep)
 for i in (0,4):box(x-w-2,top+i,2*w+4,2,deep)
 peak=top-w*3
 poly(deep,(x-w-3,top),(x,peak),(x+w+2,top))
 poly(accent,(x-w-3,top),(x,peak),(x-2,top))
 box(x,peak-9,1,11,deep)
 poly(glow,(x+1,peak-9),(x+11,peak-7),(x+1,peak-5))
def scene(i,line):
 global d,r,middle,ridge,deep,accent,glow
 rng=Random(311+i)
 r=rng.randint
 kind,*colors=line.split()
 sky,haze,sun,ridge,middle,deep,ink,grass,accent,glow=map(rgb,colors)
 planes=[Image.new('RGBA',(512,270)) for _ in range(5)]
 d=ImageDraw.Draw(planes[0])
 sx=205+i*39%111
 for y in range(0,270,4):
  t=min(1,y/128)
  box(0,y,512,4,mix(sky,haze,t) if t<.55 else mix(haze,sun,(t-.55)*1.7))
 for j in range(100):
  x,y=r(0,511),r(1,88)
  box(x,y,1,1,sun)
 for a in range(32,15,-3):dot(sx,49,a,mix(haze,sun,(33-a)/22))
 dot(sx,49,16,sun)
 for j in range(29):
  x,y=r(0,511),r(16,94)
  k=mix(haze,sun,r(1,5)/8)
  for n in range(6):
   box(x+r(-33,20),y+r(-4,4),r(12,56),r(1,4),k)
 d=ImageDraw.Draw(planes[1])
 for layer in range(2):
  for x in range(-20,550,27):
   y=r(54,103)+24*layer
   k=mix(ridge,haze,.32 if layer==0 else .08)
   edge=mix(k,sun,.38)
   if kind in ('mesa','plain','mine'):
    box(x-19,y,39,150,k)
    box(x-22,y,43,5,k)
    box(x+12,y,5,86,edge)
    for j in range(7):box(x-17,y+r(6,64),37,2,mix(k,middle,.2))
   else:
    poly(k,(x-75,171),(x,y),(x+86,171))
    poly(edge,(x,y),(x+6,y+24),(x+12,y+20),(x+37,y+55),(x+28,y+30))
    if kind=='snow' or i==15:poly(sun,(x,y),(x-15,y+22),(x-3,y+15),(x+10,y+22))
 if kind=='isles':
  for x,y in [(140,53),(349,34),(272,91)]:
   poly(middle,(x-31,y),(x+26,y),(x+9,y+19),(x-6,y+36))
   box(x-32,y,59,4,grass)
   box(x-19,y+4,3,118,glow)
   spire(x,y,18,5)
 d=ImageDraw.Draw(planes[2])
 if kind in ('wood','field','fort','crypt','temple','snow','isles'):
  x=318-i*17%115
  for j in range(-3,4):spire(x+j*15,152,r(29,61)+(29 if j==0 else 0),r(5,10))
  for j in range(5):
   x=r(72,425)
   box(x,150,3,21,mix(haze,sun,.3))
 for x in range(0,528,6):
  y=r(142,157)
  if kind in ('wood','snow','field','crypt','isles'):pine(x,y,r(12,48),middle,ridge)
  elif kind=='plain':tuft(x,129,13,middle,grass);box(x,129,3,33,middle)
  else:poly(middle,(x-16,164),(x,y-r(2,37)),(x+13,164))
  box(x,y-8,9,36,middle)
 for flip in [0,1]:
  X=lambda v:511-v if flip else v
  if kind in ('wood','field','plain','crypt','isles','snow'):
   for n in range(8):
    x=r(2,134)
    pine(X(x),168,r(48,131),deep,middle)
   for k in [30,75]:
    poly(ink,(X(k-40),180),(X(k),88),(X(k-8),0),(X(k+32),0),(X(k+11),117),(X(k+45),180))
    d.line((X(k+12),110,X(k+55),54,X(k+87),38),deep,7)
    d.line((X(k+13),101,X(k+57),51),grass,2)
   for n in range(34):
    x=r(0,181)
    tuft(X(x),r(-15,61)-x//5,20,deep,middle)
   for n in range(30):tuft(X(r(0,120)),r(129,165),13,middle,grass)
  else:
   for n in range(9):
    x=n*14
    h=r(10,40)+max(0,110-x)
    poly(deep,(X(x-20),180),(X(x),153-h),(X(x+28),180))
   if kind in ('temple','fort','mine'):
    for x in [42,111]:
     for y in range(-5,167,14):
      box(X(x)-16,y,32,13,deep)
      box(X(x)-16,y,4,13,middle)
      box(X(x)-16,y,32,1,ridge)
     for y in [12,132,144]:box(X(x)-20,y,40,7,middle)
     box(X(x)-6,48,13,59,ink)
     box(X(x)-4,51,9,53,grass)
     poly(glow,(X(x),59),(X(x)+3,77),(X(x),90),(X(x)-3,77))
  for j in range(42):
   x=X(r(1,143))
   y=r(142,162)
   box(x,y,2,7,accent)
   d.line((x,y,x+4,y-5),grass)
 if kind in ('mine','temple','lava'):
  for x in range(0,512,8):
   length=r(7,54) if kind!='temple' else int(15+abs(sin(x/40))*31)
   poly(ink,(x-8,0),(x+4,length),(x+11,0))
  if kind=='mine':
   for x in [156,344]:
    box(x,0,18,162,deep)
    box(x,0,5,162,grass)
    d.line((x+8,90,x+(-50 if x>256 else 50),24),deep,10)
   box(0,16,512,18,deep)
   for x in range(20,512,49):
    for y in range(33,72,5):d.rectangle((x,y,x+3,y+5),outline=ink)
    box(x-4,73,12,17,deep)
    box(x-2,75,8,11,sun)
  if kind=='lava':
   for x in [82,147,329,390]:
    for n in range(13):
     box(x+n,r(32,79),1,125,rng.choice([glow,accent,sun]))
   box(0,142,512,22,glow)
   for n in range(210):box(r(0,510),r(143,162),r(1,21),1,rng.choice([sun,grass,accent]))
 if kind=='mesa':
  for x in (103,307,351):
   box(x-3,103,7,56,deep)
   for side in (-1,1):
    d.line((x,130,x+side*10,127,x+side*10,115),deep,5)
 d=ImageDraw.Draw(planes[3])
 # Sixteen-pixel paving modules with chipped edges and a lighter central lane.
 for row in range(8):
  for x in range(-16+row%2*8,512,16):
   y=156+16*row
   tone=mix(deep,grass,r(12,32)/50)
   if abs(x-256)>202 or row>4:tone=mix(tone,ink,.35)
   box(x,y,16,16,deep)
   box(x,y,15,15,tone)
   box(x+1,y,13,1,mix(tone,accent,.29))
   for j in range(7):box(x+r(1,13),y+r(2,14),r(1,3),1,mix(tone,deep,.4))
   if r(0,5)==0:d.line((x+2,y+12,x+6,y+8,x+4,y+5),deep)
 for j in range(720):
  x,y=r(0,511),r(154,169)
  box(x,y,r(1,5),r(1,3),rng.choice([deep,grass,accent]))
  if j%4==0:d.line((x,y,x+r(-3,3),y-r(3,9)),grass)
 for x in [105,401]:
  box(x-2,127,5,38,ink)
  for y in [135,157]:box(x-4,y,9,3,accent)
  for k in range(3):dot(x,126-k*3,5-k,glow)
  dot(x,126,3,sun)
 d=ImageDraw.Draw(planes[4])
 for j in range(280):
  x=r(0,511); y=270-r(0,12)-int(38*(abs(x-256)/256)**5)
  tuft(x,y,9,ink,deep)
  d.line((x,y,x+r(-7,7),y-r(2,12)),middle)
  if j%6==0:box(x,y-6,2,2,glow)
 for x in range(0,62,4):
  for a in (x,508-x):box(a,0,4,270,ink+(int(135*(1-x/62)),))
 sheet=Image.new('RGBA',(512,1350))
 for j,im in enumerate(planes):sheet.paste(im,(0,j*270))
 sheet.save(out/f'zone-{i}.png',optimize=True)
if __name__=='__main__':
 for i,line in enumerate(themes):scene(i,line)
