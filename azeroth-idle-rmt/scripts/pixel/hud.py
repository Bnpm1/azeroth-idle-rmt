from PIL import Image, ImageDraw,ImageOps
from pathlib import Path
out=Path('client/public/pixel')
ink='#090d1b';gold='#efb74c';white='#fff2b5';bronze='#88532b';blue='#76e3fb';red='#ed5143'
im=Image.new('RGBA',(24,24))
d=ImageDraw.Draw(im)
for j,c in enumerate([ink,bronze,'#d39241','#542f22',ink,'#303645']):d.rectangle((j,j,23-j,23-j),outline=c)
for x in [4,19]:
 for y in [4,19]:
  d.polygon([(x-4,y),(x,y-4),(x+4,y),(x,y+4)],ink)
  d.polygon([(x-3,y),(x,y-3),(x+3,y),(x,y+3)],gold)
  d.rectangle((x-1,y-1,x+1,y+1),bronze)
  d.point((x-1,y-1),white)
im.save(out/'border.png')
icons=Image.new('RGBA',(16*24,16))
for i in range(24):
 im=Image.new('RGBA',(16,16));d=ImageDraw.Draw(im)
 def b(x,y,w,h,c):d.rectangle((x,y,x+w-1,y+h-1),c)
 def l(ps,c=white,w=1):d.line(ps,c,w)
 def p(ps,c):d.polygon(ps,c,outline=ink)
 def circle(r,c):d.ellipse((8-r,8-r,8+r,8+r),c,ink)
 if i==0:
  for j in range(2):
   if j:im=ImageOps.mirror(im);d=ImageDraw.Draw(im)
   l((2,2,13,13),ink,4);l((2,2,11,11),blue,3);l((2,2,10,10))
   l((7,13,13,7),gold,2);b(12,12,3,3,bronze)
 elif i in (1,9,11,12,13,22):
  circle(7,gold);circle(5,[ink,blue,'#5555c7',bronze,'#664034','#1a88cf'][[1,9,11,12,13,22].index(i)])
  if i==1:p([(3,13),(6,6),(13,3),(10,10)],red);l((4,12,8,8))
  elif i==13:l((8,4,8,8,11,9))
  elif i in (9,22):b(5,5,3,3,white);b(4,8,1,2,blue)
  else:l((6,9,8,4,10,7,8,12,6,9),white,2)
 elif i==2:
  b(1,5,14,9,'#aa5830');b(1,7,14,2,gold);b(1,10,14,1,bronze)
  b(2,3,12,3,'#d07b39');b(7,7,3,5,white);b(8,9,1,2,ink)
 elif i==3:
  b(6,2,4,6,blue);p([(2,9),(6,6),(10,6),(14,9),(13,14),(3,14)],red)
  b(5,1,6,2,gold);b(4,9,2,3,white);b(7,13,4,1,'#ab204c')
 elif i in (4,10,20):
  p([(1,6),(5,1),(11,1),(15,6),(8,15)],['#ab71f0',blue,'#61dcab'][[4,10,20].index(i)])
  l((2,6,14,6));l((8,2,5,6,8,13,11,6,8,2))
 elif i==5:
  l((2,14,12,4),bronze,4);l((2,14,12,4),gold)
  l((6,1,14,9),gold,5);l((6,1,14,9))
  b(7,13,8,2,gold)
 elif i in (6,8,14):
  p([(1,3),(5,7),(8,1),(11,7),(15,3),(13,12),(3,12)],gold)
  b(3,12,11,2,bronze);b(7,8,3,3,red);b(1,3,2,2,white);b(13,3,2,2,white)
 elif i==7:
  for j,k in [(2,9),(6,4)]:
   b(j,k,9,4,bronze);b(j,k,8,2,gold);b(j+1,k,5,1,white)
 elif i in (15,16):
  b(1,2,7,12,bronze);b(3,3,5,10,ink);l((5,8,14,8),gold,2);l((10,4,14,8,10,12),gold,2)
 elif i==17:l((3,3,13,13),red,2);l((3,13,13,3),red,2)
 elif i==18:l((1,8,6,13,14,3),'#80ff91',3)
 elif i==19:b(4,2,8,10,white);b(6,4,4,8,ink);b(2,7,12,8,gold);b(7,9,2,4,ink)
 elif i==21:d.arc((2,2,14,14),10,320,gold,2);b(11,2,3,5,white)
 else:
  p([(1,2),(8,1),(15,2),(13,11),(8,15),(3,11)],gold);p([(3,4),(8,3),(13,4),(11,10),(8,13),(5,10)],'#297696')
 icons.paste(im,(16*i,0))
icons.save(out/'icons.png')
icons.crop((128,0,144,16)).save(out/'crest.png')
for i in range(23):
 layers=Image.open(out/f'zone-{i}.png')
 scene=layers.crop((0,0,512,270))
 for j in range(1,5):scene.alpha_composite(layers.crop((0,270*j,512,270*(j+1))))
 if i==0:scene.save(out/'gate.png')
 if i==0:maps=Image.new('RGBA',(192,80*23))
 maps.paste(scene.crop((160,52,352,132)),(0,i*80))
maps.save(out/'maps.png')
