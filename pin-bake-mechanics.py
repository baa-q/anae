"""Raster painter for the mechanical bridge and gravity gate."""
from PIL import Image, ImageDraw, ImageFilter
from math import hypot,atan2,cos,sin,pi
from io import BytesIO
import runpy,subprocess,json,base64
m=runpy.run_path('pin-paint.py')
paint=m['paint']; shape=m['pshape']; ellipse=m['ellipse']; shadow=m['shadow']; brush=m['pigment_strokes']
def sprite(size,draw,low,high,seed):
 a=Image.new('L',size);draw(ImageDraw.Draw(a))
 im=Image.new('RGBA',size);shadow(im,a);im.alpha_composite(paint(a,low,high,seed,wet=.17));return im
def outline(im,paths,col,width):
 l=Image.new('RGBA',im.size);d=ImageDraw.Draw(l)
 for path in paths:d.line(path,fill=col,width=width,joint='curve')
 im.alpha_composite(l)
stand=sprite((140,218),lambda d:d.polygon([(61,17),(79,17),(82,157),(97,176),(126,180),(133,202),(9,202),(13,183),(46,176),(59,159)],fill=255),(86,51,34),(208,138,75),52)
outline(stand,[[(62,36),(62,158),(48,179),(21,185)],[(108,195),(50,195),(18,196)]],(224,173,107,203),3)
beam=sprite((230,64),lambda d:d.polygon([(12,31),(37,24),(67,22),(106,35),(124,32),(168,21),(208,23),(220,31),(212,43),(177,37),(131,47),(111,51),(63,36),(23,43)],fill=255),(129,70,39),(248,193,112),53)
outline(beam,[[(22,32),(59,27),(76,29),(105,37),(125,40),(149,32),(180,28),(207,29)]],(255,223,150,170),3)
gate=sprite((220,52),lambda d:d.polygon([(11,12),(201,5),(211,11),(208,32),(198,39),(11,45),(5,36)],fill=255),(85,92,92),(171,164,137),55)
outline(gate,[[(12,15),(75,13),(149,12),(193,9)],[(13,39),(87,34),(165,33),(199,31)]],(224,205,159,155),3)
dd=ImageDraw.Draw(gate)
for x in (20,186):dd.ellipse((x,19,x+8,27),fill='#634f40');dd.ellipse((x+2,19,x+5,22),fill='#e3c47e')
wheel=sprite((68,68),lambda d:d.ellipse((7,6,59,59),fill=255),(133,76,38),(242,173,92),38)
d=ImageDraw.Draw(wheel);d.ellipse((15,13,54,53),outline='#a45b39',width=4);d.ellipse((27,24,40,38),fill='#5f463a');d.arc((10,9,54,53),182,316,fill='#ffd48c',width=3)
box=sprite((75,88),lambda d:d.rounded_rectangle((7,6,66,80),radius=10,fill=255),(67,45,38),(158,108,65),87)
d=ImageDraw.Draw(box);d.rounded_rectangle((52,19,66,65),radius=1,fill='#392d29');d.arc((12,10,49,63),145,307,fill='#cc985f',width=3)
ledge=sprite((68,63),lambda d:d.polygon([(3,26),(26,16),(60,19),(65,26),(58,46),(9,49),(4,43)],fill=255),(95,55,35),(223,163,91),91)
outline(ledge,[[(10,28),(23,22),(42,23),(57,24)]],(245,194,121,170),3)
out={}
for key,im in [('stand',stand),('beam',beam),('gate',gate),('wheel',wheel),('railBox',box),('ledge',ledge)]:
 b=BytesIO();im.save(b,'PNG',optimize=True);out[key]='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
open('pin-mechanics-art.mjs','w').write('const art='+json.dumps(out,separators=(',',':'))+';\nexport function mechanicalSprite(n,x,y,w,h){return `<image class="pin-painted-mechanism" x="${x}" y="${y}" width="${w}" height="${h}" href="${art[n]}" preserveAspectRatio="none" pointer-events="none"/>`;}\n')
parts=json.loads(subprocess.check_output(['node','--input-type=module','-e',"""import {levels} from './pin-rules.mjs';const l=levels[2],i=l.deck.indexOf(l.bridgePivot);console.log(JSON.stringify([l.deck.slice(0,i+1),l.deck.slice(i+1)]));"""]).decode())
for suffix,segments in zip(['flap','track'],parts):
 size=(720,960);a=Image.new('L',size);d=ImageDraw.Draw(a)
 points=[(segments[0]['x1']*2,segments[0]['y1']*2)]+[(s['x2']*2,s['y2']*2) for s in segments]
 d.line(points,fill=255,width=24,joint='curve')
 for x,y in [points[0],points[-1]]:d.ellipse((x-11,y-11,x+11,y+11),fill=255)
 im=Image.new('RGBA',size);shadow(im,a,(1,4));im.alpha_composite(paint(a,(83,51,35),(206,163,99),76,wet=.11))
 detail=Image.new('RGBA',size);p=ImageDraw.Draw(detail);pending=7
 for (x,y),(x2,y2) in zip(points,points[1:]):
  length=hypot(x2-x,y2-y);th=atan2(y2-y,x2-x)
  while pending<length:
   z=x+pending*cos(th);q=y+pending*sin(th);u=-sin(th);v=cos(th)
   p.line([(z-u*10,q-v*10),(z+u*10,q+v*10)],fill=(79,45,30,192),width=2)
   p.line([(z-u*8+2,q-v*8),(z+u*8+2,q+v*8)],fill=(237,187,117,114),width=1)
   pending+=15
  pending-=length
  u=-sin(th);v=cos(th)
  p.line([(x-u*7,y-v*7),(x2-u*7,y2-v*7)],fill=(239,184,104,151),width=2)
 im.alpha_composite(detail);im.save('pin-bridge-'+suffix+'-24.webp',quality=85,method=4)
