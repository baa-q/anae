"""Bake original orthographic 3-D mesh sprites for mobile (Python 3 + Pillow)."""
from math import sin, cos, pi, sqrt
from PIL import Image, ImageDraw

T=128
SS=2
BLUE=(37,150,209)
DARK=(32,66,97)
FUR=(236,245,249)
SKIN=(244,183,135)
TURQ=(111,218,234)
ORANGE=(234,142,41)
RED=(216,70,50)
STEEL=(85,113,139)
LIGHT=(-.48,.76,.44)
def vec(a,b):return tuple(v-u for u,v in zip(a,b))
def add(a,b):return tuple(u+v for u,v in zip(a,b))
def mul(a,s):return tuple(x*s for x in a)
def dot(a,b):return sum(u*v for u,v in zip(a,b))
def cross(a,b):return (a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0])
def unit(a):return mul(a,1/max(.00001,sqrt(dot(a,a))))
def rot(p,y):
 x,v,z=p
 return (cos(y)*x+sin(y)*z,v,cos(y)*z-sin(y)*x)

class Mesh:
 def __init__(self):self.faces=[]
 def face(self,pts,color,normal=None):
  self.faces.append((pts,color,normal or unit(cross(vec(pts[0],pts[1]),vec(pts[0],pts[2])))))
 def ell(self,p,q,color,yaw=0,n=18,m=12):
  def sample(a,b):
   u=(sin(a)*sin(b),cos(a),sin(a)*cos(b))
   return add(p,rot(tuple(x*y for x,y in zip(q,u)),yaw))
  for i in range(m):
   a,b=pi*i/m,pi*(i+1)/m
   for j in range(n):
    c,d=2*pi*j/n,2*pi*(j+1)/n
    t=(a+b)/2; z=(c+d)/2
    normal=rot(unit((sin(t)*sin(z)/q[0],cos(t)/q[1],sin(t)*cos(z)/q[2])),yaw)
    self.face([sample(a,c),sample(b,c),sample(b,d),sample(a,d)],color,normal)
 def tube(self,a,b,r,s,c,n=12):
  u=unit(vec(a,b));w=unit(cross(u,(0,0,1) if abs(u[2])<.9 else (1,0,0)));v=cross(u,w)
  def at(p,k,g):return add(p,mul(add(mul(w,cos(g)),mul(v,sin(g))),k))
  for i in range(n):
   t=2*pi*i/n; z=2*pi*(i+1)/n
   normal=unit(add(mul(w,cos((t+z)/2)),mul(v,sin((t+z)/2))))
   self.face([at(a,r,t),at(a,r,z),at(b,s,z),at(b,s,t)],c,normal)
  self.face([at(a,r,i*2*pi/n) for i in range(n)],c,mul(u,-1))
  self.face([at(b,s,i*2*pi/n) for i in range(n)],c,u)
 def fin(self,points,color,offset=(.06,0,0)):
  a=[add(p,offset) for p in points];b=[vec(offset,p) for p in points]
  self.face(a,color);self.face(list(reversed(b)),color)
  for i in range(len(a)):self.face([a[i-1],b[i-1],b[i],a[i]],color)

def pose(frame,kind):
 m=Mesh()
 swing=sin(2*pi*(frame-1)/8) if frame in range(1,9) else 0
 bob=abs(swing)*.07
 coat=BLUE if kind=='angler' else (60,171,167)
 hat=BLUE if kind=='angler' else (48,120,122)
 for side in (-1,1):
  stride=side*.29*swing
  knee=(side*.24,.39+bob*.5+max(0,stride)*.18,stride*.48)
  shoe=(side*.25,.14+max(0,-stride)*.34,stride+.096)
  m.tube((side*.23,.72+bob,0),knee,.162,.14,DARK)
  m.tube(knee,shoe,.14,.13,(43,81,113))
  m.ell(shoe,(.163,.127,.25),DARK,n=12,m=8)
 m.ell((0,.94+bob,0),(.46,.46,.32),coat)
 m.ell((0,.64+bob,0),(.422,.118,.303),DARK,n=14,m=8)
 m.ell((0,1.20+bob,0),(.404,.13,.305),FUR,n=14,m=8)
 m.ell((0,.97+bob,-.278),(.345,.337,.247),(174,118,66))
 m.ell((0,1.628+bob,.224),(.319,.339,.171),FUR)
 m.ell((0,1.655+bob,-.045),(.392,.416,.352),hat)
 m.ell((0,1.62+bob,.279),(.274,.28,.164),SKIN,n=16,m=10)
 m.ell((0,1.91+bob,.12),(.33,.159,.31),TURQ,n=16,m=10)
 m.ell((0,2.055+bob,-.035),(.106,.098,.106),FUR,n=12,m=8)
 m.ell((0,1.605+bob,.428),(.084,.055,.043),SKIN,n=10,m=6)
 m.ell((0,1.466+bob,.355),(.236,.085,.107),ORANGE,n=12,m=8)
 for side in (-1,1):
  m.ell((side*.102,1.655+bob,.423),(.025,.032,.013),(30,41,57),n=10,m=6)
  m.ell((side*.166,1.57+bob,.403),(.052,.03,.012),(236,145,116),n=10,m=6)
  stride=-side*.26*swing
  casting=side==1 and frame>=9
  if casting:stride=.35+.08*(frame-9)
  shoulder=(side*.394,1.1+bob,0)
  elbow=(side*(.51 if not casting else .48),.86+bob+(.27 if casting else 0),stride*.54)
  glove=(side*(.54 if not casting else .41),.69+bob+(.56 if casting else 0),stride+.06)
  m.tube(shoulder,elbow,.164,.132,coat);m.ell(elbow,(.135,.133,.133),coat,n=10,m=7)
  m.tube(elbow,glove,.13,.104,coat);m.ell(glove,(.13,.136,.125),DARK,n=12,m=8)
  if casting:
   tip=(.59,1.77+(frame-9)*.16,.88+(frame-9)*.15)
   m.tube(glove,tip,.045,.022,ORANGE);m.ell(tip,(.044,.044,.046),FUR,n=8,m=6)
 return m

def fish(frame):
 m=Mesh(); w=sin(frame*pi/4); yaw=w*.16
 m.ell((0,0,.03),(.50,.46,.77),(72,120,150),yaw)
 m.ell((0,-.17,.17),(.446,.29,.63),(145,190,198),yaw)
 m.ell((0,-.105,.585),(.405,.202,.34),(76,118,141),yaw,n=16)
 m.ell((0,-.16,.81),(.229,.048,.064),(50,66,88),yaw,n=14,m=8)
 m.fin([(0,.32,-.33),(0,.86,-.19),(0,.43,.36)],(60,96,128))
 base=(w*.12,0,-.66);tip=(w*.41,0,-1.17)
 m.tube(base,tip,.174,.105,(55,102,131)); x=tip[0]
 m.fin([base,(x,.45,-1.32),(x,.08,-1.21),(x,-.34,-1.33)],(72,121,153))
 for side in (-1,1):
  m.fin([(side*.29,-.03,.33),(side*.73,-.27,-.15),(side*.42,-.16,-.25)],(62,108,136),(.014,0,0))
  pos=rot((side*.329,.16,.557),yaw)
  m.ell(pos,(.111,.116,.086),(245,248,230),yaw,n=12,m=9)
  m.ell(add(pos,(side*.023,-.006,.054)),(.061,.068,.041),(29,44,60),yaw,n=12,m=8)
 return m

def machinery(frame):
 m=Mesh();v=frame/11
 m.tube((0,.04,0),(0,.18,0),.56,.49,STEEL)
 m.tube((0,.18,0),(0,.29,0),.48,.42,(201,217,219))
 m.tube((0,.28,0),(0,.71,0),.394,.298,ORANGE)
 m.tube((0,.45,0),(0,.69,0),.255,.255,RED)
 m.ell((.12,.62,.24),(.067,.072,.054),(124,239,117),n=10,m=7)
 m.ell((0,.69,0),(.268,.085,.28),FUR,n=13,m=8)
 bend=.19+.19*sin(pi*v)
 start=(0,.68,0);last=start
 for i in range(1,10):
  a=i/9
  pt=(.59*a,.68+1.43*a-bend*a*a,.36*a+.17*a*a)
  m.tube(last,pt,.061-.026*a,.060-.031*a,ORANGE,n=10)
  if i in (3,6,9):m.ell(pt,(.058,.057,.056),STEEL,n=10,m=6)
  last=pt
 m.ell(start,(.115,.115,.12),STEEL,n=10,m=6)
 return m

def bake(mesh,yaw,scale,cy):
 image=Image.new('RGBA',(T*SS,T*SS)); draw=ImageDraw.Draw(image)
 ct,st=cos(.59),sin(.59)
 camera=(0,st,ct)
 def vx(p):return (round((T/2+p[0]*scale)*SS),round((cy-(p[1]*ct-p[2]*st)*scale)*SS))
 if cy>88:
  # Translucent shadows are separate from the mesh, not dark geo artifacts.
  draw.ellipse((38*SS,(cy-6)*SS,90*SS,(cy+6)*SS), fill=(25,49,70,56))
 visible=[]
 for pts,c,n in mesh.faces:
  n=rot(n,yaw)
  if dot(n,camera)<-.022:continue
  pp=[rot(x,yaw) for x in pts]
  z=sum(dot(p,camera) for p in pp)/len(pp)
  d=dot(n,LIGHT); rim=max(0,1-dot(n,camera))
  shade=.67+max(0,d)*.4+max(0,-d)*.024
  lit=tuple(min(255,int(q*shade+rim*(i+1)*3)) for i,q in enumerate(c))
  visible.append((z,[vx(p) for p in pp],lit+(255,)))
 for _,pts,c in sorted(visible,key=lambda t:t[0]):draw.polygon(pts,fill=c)
 return image.resize((T,T),Image.Resampling.LANCZOS)

def write(kind,fn,cols,rows,scale,cy,offset=0):
 out=Image.new('RGBA',(T*cols,T*rows))
 for row in range(rows):
  obj=fn(row)
  for col in range(cols):
   out.paste(bake(obj,col*pi/4+offset,scale,cy),(col*T,row*T))
 out.save('ice-model-'+kind+'.webp','WEBP',quality=89,method=6,exact=True)

if __name__=='__main__':
 write('parka',lambda f:pose(f,'angler'),8,12,45,111)
 write('helper',lambda f:pose(f,'helper'),8,9,45,111)
 write('fish',fish,8,8,41,68)
 write('rod',machinery,1,12,48,113,.08)
