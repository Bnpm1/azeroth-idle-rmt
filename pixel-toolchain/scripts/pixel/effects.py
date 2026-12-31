from PIL import Image,ImageDraw
import math
from pathlib import Path
out=Path('client/public/pixel')
# White cores and hard segmented falloff. Four strips, eight frames each.
s=Image.new('RGBA',(512,256))
for j in range(4):
 for f in range(8):
  t=f/7
  im=Image.new('RGBA',(64,64));d=ImageDraw.Draw(im)
  colors=[['#cc6327','#ffcb57','#fff8d3'],['#492d97','#60e7ff','#f7faff'],['#1d995e','#86ff8b','#faffbf'],['#ab59ff','#ffdf76','#fffac2']][j]
  for k,c in enumerate(colors):
   if j==0:
    d.arc((3+k,5+k,60-k,57-k),int(172+157*t),int(234+185*t),c,5-k*2)
   elif j==1:
    r=10-k*3+f%2
    d.polygon([(3+7*k,33),(33,32-r),(33+r,32),(33,32+r)],c)
   else:
    r=round(24*(1-t if j==3 else t))+2+k
    d.ellipse((32-r,32-r,32+r,32+r),outline=c)
    for n in range(6):
     a=n*math.pi/3+t*3
     x=32+round(math.cos(a)*r);y=32+round(math.sin(a)*r)
     d.line((x-3+k,y,x+3-k,y),c);d.line((x,y-4+k,x,y+4-k),c)
  s.paste(im,(64*f,64*j))
s.save(out/'effects.png')
