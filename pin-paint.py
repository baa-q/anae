"""Paint puzzle art from its exact rail masks. Requires Pillow, NumPy, FFmpeg with SVG support."""
import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageChops
from pathlib import Path
from random import Random
from math import sin, cos, pi
from subprocess import run
from sys import argv
root=Path('/tmp')
def rng(seed):return np.random.default_rng(seed)
def field(w,h,sx,sy,seed):
 g=rng(seed).uniform(0,255,(sy,sx)).astype('uint8')
 return np.asarray(Image.fromarray(g).resize((w,h),Image.Resampling.BICUBIC),dtype=float)/255-.5
def composite(rgb,alpha):
 rgb=np.clip(rgb,0,255).astype('uint8')
 return Image.fromarray(np.dstack((rgb,np.clip(alpha,0,255).astype('uint8'))))
def blend(a,b,k):
 return np.array(a)[None,None,:]+(np.array(b)-np.array(a))[None,None,:]*np.clip(k,0,1)[...,None]
clay=[
 ((106,50,39),(200,100,63),(247,168,111),(87,51,54),(153,85,63)),
 ((86,51,58),(185,99,52),(243,165,96),(83,49,46),(123,70,58)),
 ((72,69,54),(149,110,62),(228,187,115),(54,72,63),(109,113,74)),
 ((99,52,41),(180,107,55),(244,195,110),(78,51,46),(144,90,55)),
 ((75,48,70),(162,100,102),(236,171,139),(62,53,81),(124,84,103)),
 ((44,59,75),(101,131,143),(180,197,194),(42,54,73),(87,115,128))]
def pot(i):
 walls=Image.open(root/f'pin22-{i}-walls.png').convert('RGBA').getchannel('A')
 inside=Image.open(root/f'pin22-{i}-inside.png').convert('RGBA').getchannel('A')
 w,h=walls.size; yy,xx=np.mgrid[:h,:w]; dark,mid,lite,ind,ilite=clay[i]
 b=field(w,h,18,25,38+i); paper=field(w,h,290,390,49+i); pigment=field(w,h,73,155,57+i); brush=field(w,h,31,102,67+i)
 a=np.array(inside); v=.14+.54*(1-yy/h)+b*.49+brush*.27
 iv=blend(ind,ilite,v)+(paper*20+pigment*18)[...,None]
 # More pigment where timber rises from the inner pan.
 inner=np.asarray(walls.filter(ImageFilter.GaussianBlur(9)),dtype=float)/255
 iv-=inner[...,None]*25
 shade=Image.new('RGBA',(w,h)); sa=ImageChops.lighter(inside,walls).filter(ImageFilter.GaussianBlur(8))
 shade.paste((37,28,46,0),(0,0,w,h));shade.putalpha(sa.point(lambda x:x*.56))
 im=Image.new('RGBA',(w,h));im.alpha_composite(shade,(7,12));im.alpha_composite(composite(iv,a))
 wa=np.asarray(walls,dtype=float)
 soft=np.asarray(walls.filter(ImageFilter.GaussianBlur(4.2)),dtype=float)/255
 displaced=np.roll(soft,4,axis=0)-np.roll(soft,-3,axis=0)+.45*(np.roll(soft,3,axis=1)-np.roll(soft,-3,axis=1))
 wb=blend(dark,mid,soft*.94+.24+b*.37)
 highlight=np.clip(.57-soft*.30-displaced*.96+b*.66+brush*.26,0,1)
 wb+=(np.array(lite)-np.array(mid))[None,None,:]*highlight[...,None]+(paper*25+pigment*23)[...,None]
 # Small transparent pigment gaps interrupt the milled-perfect outline, not the collision shape.
 wa=np.clip(wa+(b*41+pigment*19)*(wa>2)*(wa<250),0,255)
 im.alpha_composite(composite(wb,wa))
 marks=Image.new('RGBA',(w,h)); draw=ImageDraw.Draw(marks); rand=Random(702+i)
 for j in range(185):
  x=rand.randrange(2,w-4);y=rand.randrange(2,h-5)
  if wa[y,x]>185 and soft[y,x]>.64:
   color=(*lite,rand.randrange(44,113)) if j%3 else (*dark,rand.randrange(52,137))
   draw.line([(x,y),(x+rand.randrange(1,6),y-rand.randrange(0,4))],fill=color,width=rand.choice([1,1,2]))
 im.alpha_composite(marks)
 im.save(f'pin-pot-{i+1}-paint.webp',quality=88,method=6)
def bez(start,curves):
 pts=[start];a=start
 for b,c,d in curves:
  for t in np.linspace(0,1,18)[1:]:
   pts.append(tuple((1-t)**3*a[i]+3*(1-t)**2*t*b[i]+3*(1-t)*t*t*c[i]+t**3*d[i] for i in range(2)))
  a=d
 return pts
def pshape(size,pts):
 im=Image.new('L',size); ImageDraw.Draw(im).polygon(pts,fill=255);return im
def ellipse(size,box):
 m=Image.new('L',size);ImageDraw.Draw(m).ellipse(box,fill=255);return m
def paint(alpha,low,high,seed,direction=.08,wet=.11):
 w,h=alpha.size;Y,X=np.mgrid[:h,:w]; y=Y/max(1,h-1);x=X/max(1,w-1)
 cloud=field(w,h,8,7,seed);scuff=field(w,h,30,29,seed+20);grain=field(w,h,80,74,seed+55)
 a=np.asarray(alpha,dtype=float)
 light=.12+.74*(1-y)+direction*(1-x)+cloud*.66+scuff*.24
 edge=np.asarray(alpha.filter(ImageFilter.GaussianBlur(max(1,h*.035))),dtype=float)/255
 rgb=blend(low,high,light) +(grain*21+scuff*23-(1-edge)*31)[...,None]
 rgb+=np.maximum(0,.55-((x-.26)**2+(y-.30)**2)*4)[...,None]*200*wet
 return composite(rgb,a)
def shadow(out,mask,xy=(1,3),amount=.7):
 l=Image.new('RGBA',mask.size,(54,31,43));l.putalpha(mask.filter(ImageFilter.GaussianBlur(2)).point(lambda x:x*amount));out.alpha_composite(l,xy)
def pigment_strokes(im, paths, warm=False):
 l=Image.new('RGBA',im.size);d=ImageDraw.Draw(l)
 for path,width,a in paths:d.line(path,fill=(255,232,169,a) if warm else (216,245,240,a),width=width,joint='curve')
 im.alpha_composite(l)
def ring():
 size=(112,112); w,h=size; a=Image.new('L',size);d=ImageDraw.Draw(a)
 pts=[(55+38*cos(t)*(1+.031*sin(5*t)),53+39*sin(t)*(1+.025*cos(t*7))) for t in np.linspace(0,2*pi,110)]
 d.polygon(pts,fill=255);d.ellipse((37,34,75,73),fill=0)
 d.polygon([(15,42),(30,45),(30,63),(13,69),(4,65),(4,44)],fill=255)
 im=Image.new('RGBA',size);shadow(im,a,(2,4))
 im.alpha_composite(paint(a,(41,81,87),(172,216,199),113))
 pigment_strokes(im,[([(26,51),(33,34),(41,28),(53,22),(65,24)],3,135), ([(76,30),(81,34),(83,39)],2,109), ([(37,78),(48,85),(58,85),(70,81)],2,67)])
 return im
def shaft():
 size=(230,64);a=pshape(size,bez((5,27),[((9,17),(9,17),(26,18)),((75,18),(165,20),(203,17)),((217,16),(231,20),(227,29)),((224,41),(217,44),(205,43)),((168,46),(44,42),(20,46)),((8,47),(3,41),(5,27))]))
 im=Image.new('RGBA',size);shadow(im,a,(1,3));im.alpha_composite(paint(a,(32,75,80),(134,190,180),115))
 pigment_strokes(im,[([(15,24),(33,22),(73,24),(92,22)],2,138), ([(99,23),(134,25),(161,23),(187,24)],3,104), ([(189,26),(201,25),(215,26)],2,100)])
 return im
def coin():
 size=(48,48);m=ellipse(size,(5,6,42,43));r=ellipse(size,(4,3,39,38));im=Image.new('RGBA',size)
 shadow(im,m,(1,2));im.alpha_composite(paint(m,(152,81,31),(255,165,64),51));im.alpha_composite(paint(r,(186,97,25),(255,231,121),89,wet=.14))
 d=ImageDraw.Draw(im);d.arc((9,8,32,31),186,320,fill='#ffe7a4',width=2);d.arc((10,9,31,30),2,180,fill='#b37229',width=1);
 d.polygon([(22,11),(24,18),(29,21),(24,22),(22,29),(20,23),(14,21),(20,17)],fill='#aa642b')
 d.line([(21,12),(21,19),(16,21)],fill='#f7d16b',width=1)
 return im
def water():
 size=(48,62)
 m=pshape(size,bez((23,3),[((20,13),(4,25),(5,40)),((5,52),(15,59),(24,58)),((37,57),(44,51),(43,38)),((42,25),(30,16),(23,3))]))
 a=paint(m,(31,125,184),(171,232,230),31,wet=.18)
 pigment_strokes(a,[([(11,35),(13,27),(17,22)],3,174), ([(32,49),(37,44),(38,41)],2,102)])
 return a
def stone():
 size=(76,76);m=pshape(size,[(9,46),(11,26),(22,10),(44,6),(61,14),(70,35),(65,56),(54,66),(31,70),(14,62)])
 a=Image.new('RGBA',size);shadow(a,m,(1,3))
 a.alpha_composite(paint(m,(68,64,79),(170,151,144),55));d=ImageDraw.Draw(a)
 d.polygon([(16,27),(23,13),(43,9),(38,26),(26,37)],fill='#94878a')
 d.line([(13,30),(26,37),(36,29),(55,34),(62,22)],fill='#b1a4a0',width=1)
 d.line([(35,31),(33,49),(51,61)],fill='#5d5666',width=2)
 return a
def flame():
 size=(186,174);m=pshape(size,bez((26,160),[((3,151),(4,114),(21,89)),((18,109),(29,122),(44,111)),((46,89),(38,77),(59,55)),((54,81),(68,87),(76,82)),((78,63),(112,46),(100,6)),((130,32),(144,62),(120,90)),((150,83),(153,67),(152,57)),((182,90),(168,112),(169,137)),((159,165),(103,171),(26,160))]))
 k=pshape(size,bez((42,154),[((29,138),(42,119),(55,106)),((51,128),(70,132),(77,108)),((86,97),(93,85),(89,67)),((112,88),(126,105),(119,126)),((129,126),(145,118),(143,107)),((156,122),(149,145),(133,157)),((108,167),(76,167),(42,154))]))
 a=paint(m,(224,54,28),(254,191,81),75,wet=.045)
 a.alpha_composite(paint(k,(255,145,40),(255,245,143),78))
 pigment_strokes(a,[([(81,129),(91,110),(96,96)],3,95), ([(101,146),(123,144),(133,134)],3,113)],True)
 return a
def hearth():
 size=(200,66);m=Image.new('L',size);ImageDraw.Draw(m).rounded_rectangle((9,13,191,60),radius=18,fill=255)
 a=Image.new('RGBA',size);shadow(a,m,(2,4));a.alpha_composite(paint(m,(80,42,36),(174,105,71),58))
 d=ImageDraw.Draw(a)
 d.arc((14,12,187,48),189,348,fill='#e39b66',width=2)
 for x in range(35,174,24):d.rounded_rectangle((x,35,x+13,43),radius=2,fill='#673d38')
 return a
def jar():
 size=(210,154);m=pshape(size,bez((28,23),[((52,7),(171,5),(186,23)),((181,68),(173,116),(169,127)),((158,146),(53,148),(44,125)),((36,108),(28,66),(28,23))]))
 a=Image.new('RGBA',size);shadow(a,ellipse(size,(26,121,188,148)),(0,2),.54);r=paint(m,(31,75,100),(132,199,191),56)
 r.putalpha(r.getchannel('A').point(lambda x:x*.75));a.alpha_composite(r)
 e=ellipse(size,(24,8,190,40));a.alpha_composite(paint(e,(48,52,83),(162,182,181),84))
 a.alpha_composite(paint(ellipse(size,(37,15,178,32)),(26,45,66),(52,81,94),94))
 pigment_strokes(a,[([(37,27),(59,32),(82,35),(105,36)],2,146), ([(117,35),(143,33),(165,28),(175,26)],2,128)])
 return a
def glass():
 size=(164,114);a=Image.new('RGBA',size)
 pigment_strokes(a,[([(10,18),(15,41),(19,65),(26,81),(35,88)],4,148), ([(43,92),(64,99),(96,99),(121,92)],3,73), ([(143,33),(138,52),(134,60)],3,98), ([(33,81),(38,85)],2,95)])
 return a
def pan():
 size=(114,52);m=pshape(size,bez((4,19),[((23,10),(83,10),(110,19)),((105,44),(76,47),(57,47)),((37,47),(13,37),(4,19))]))
 a=paint(m,(142,77,36),(248,193,104),57,wet=.17);a.alpha_composite(paint(ellipse(size,(3,6,111,24)),(122,65,36),(227,174,94),58))
 pigment_strokes(a,[([(15,19),(37,22),(65,22),(92,19),(102,16)],2,169), ([(29,34),(42,39),(67,42),(83,38)],2,96)],True)
 return a
if __name__=='__main__':
 if '--sprites-only' not in argv:
  run(['node','pin-export-paint.mjs'],check=True)
  for i in range(5):
   for k in ('walls','inside'):
    f=root/f'pin22-{i}-{k}'
    run(['ffmpeg','-y','-loglevel','error','-i',str(f)+'.svg','-frames:v','1',str(f)+'.png'],check=True)
   pot(i)
 a=Image.new('RGBA',(392,520))
 for fn,xy in [(ring,(0,0)),(shaft,(112,0)),(jar,(0,112)),(glass,(210,112)),(pan,(0,266)),(coin,(114,266)),(water,(162,266)),(stone,(210,266)),(hearth,(0,342)),(flame,(200,342))]:a.alpha_composite(fn(),xy)
 a.save('pin-brush-22.webp',quality=92,method=6)
