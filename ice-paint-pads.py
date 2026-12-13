"""Paint small in-world pad icons at 3× resolution."""
from PIL import Image, ImageDraw, ImageFilter
from io import BytesIO
from pathlib import Path
import base64,json,runpy
from math import sin,cos
m=runpy.run_path('pin-paint.py');paint=m['paint'];shadow=m['shadow'];sz=(112,112)
def layer(im,seed,dark,light,draw):
 mask=Image.new('L',sz);draw(ImageDraw.Draw(mask));shadow(im,mask,(0,3),.45)
 im.alpha_composite(paint(mask,dark,light,seed,wet=.11))
def lighting(im,draw):
 top=Image.new('RGBA',sz);draw(ImageDraw.Draw(top));im.alpha_composite(top)
def rod():
 im=Image.new('RGBA',sz)
 layer(im,27,(112,63,33),(229,163,89),lambda d:d.rounded_rectangle((23,70,43,98),radius=8,fill=255))
 layer(im,25,(116,68,35),(231,178,104),lambda d:d.line([(33,80),(51,43),(69,25),(87,23)],fill=255,width=9,joint='curve'))
 layer(im,24,(118,69,34),(240,188,95),lambda d:d.ellipse((36,62,61,87),fill=255))
 layer(im,22,(164,55,39),(244,141,94),lambda d:d.ellipse((79,58,101,80),fill=255))
 lighting(im,lambda d:(d.line([(86,23),(92,35),(90,57)],fill='#fee4ad',width=3),d.arc((40,65,55,82),196,342,fill='#f7d98c',width=2),d.arc((83,60,97,72),182,342,fill='#fff3ce',width=3)))
 return im
def belt(sell=False):
 im=Image.new('RGBA',sz)
 layer(im,54,(38,74,80),(110,172,158),lambda d:d.rounded_rectangle((12,32,99,84),radius=18,fill=255))
 layer(im,41,(69,86,91),(171,200,191),lambda d:d.rounded_rectangle((19,39,92,73),radius=13,fill=255))
 d=ImageDraw.Draw(im)
 for x in range(26,90,10):d.line([(x,45),(x,67)],fill='#44636c',width=4)
 d.line([(29,45),(80,45)],fill='#cff3d9',width=2)
 if sell:
  layer(im,34,(134,71,39),(249,186,86),lambda m:m.ellipse((62,7,102,48),fill=255))
  lighting(im,lambda d:(d.arc((68,13,97,42),175,345,fill='#ffe6a3',width=3),d.line([(83,16),(83,38)],fill='#975838',width=2)))
 else:
  layer(im,37,(55,108,114),(162,214,202),lambda m:m.polygon([(55,13),(69,26),(59,37),(46,28),(34,36),(38,24),(33,17),(48,21)],fill=255))
 return im
def helpers():
 im=Image.new('RGBA',sz)
 for i,(x,y,hue) in enumerate([(65,7,1),(22,13,0)]):
  coat=((53,99,108),(136,181,165)) if hue else ((40,90,121),(94,166,199))
  layer(im,75+i,*coat,lambda d:d.rounded_rectangle((x-10,y+33,x+35,y+79),radius=17,fill=255))
  layer(im,55+i,*coat,lambda d:d.ellipse((x-8,y,x+32,y+42),fill=255))
  layer(im,20+i,(174,103,70),(250,196,146),lambda d:d.ellipse((x,y+12,x+26,y+39),fill=255))
  lighting(im,lambda d:(d.arc((x-1,y+6,x+28,y+38),160,350,fill='#f2e4c5',width=4),d.arc((x-6,y+35,x+34,y+56),28,154,fill='#e2e0bf',width=3)))
 return im
out={}
for name,im in [('rod',rod()),('belt',belt()),('sales',belt(True)),('helper',helpers())]:
 b=BytesIO();im.resize((84,84),Image.Resampling.LANCZOS).save(b,'PNG',optimize=True)
 out[name]='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
Path('ice-pad-art.mjs').write_text('const art='+json.dumps(out,separators=(',',':'))+';\nexport const padIcon=id=>art[id==="sellBelt"?"sales":id.startsWith("helper")?"helper":id];\n')
