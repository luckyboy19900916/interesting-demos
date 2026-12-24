"""Tree courts and connections to the cafe forecourt; visible ground was painted below every trunk from the start."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np,random,math
p=Path(__file__).resolve().parent;W,H=960,540;Y,X=np.mgrid[:H,:W];R=np.random.default_rng(9137);r=random.Random(54759)
smooth=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def broad(x):return 29.5+53*np.exp(-((x-246)/81)**2)+51*np.exp(-((x-520)/65)**2)+71*np.exp(-((x-711)/47)**2)
def lower(x):return 303-.43*x+broad(x)+2.8*np.sin(x*.031)+1.3*np.sin(x*.073)
e=lower(X);v=Y-(303-.43*X);area=smooth((v-4)/3)*smooth((e-Y)/2.1)
def N(nx,ny):return np.asarray(Image.fromarray(R.integers(0,255,(ny,nx),dtype='uint8')).resize((W,H),Image.Resampling.BICUBIC),float)/255
grain=N(180,109);under=N(25,15);ink=Image.new('RGBA',(W,H));cut=np.zeros((H,W));dark=np.zeros((H,W))
for x,y,scale in [(250,273,1),(520,159,.81),(712,106,.65)]:
 xx=(X-x)/scale;yy=(Y-y+.39*(X-x))/scale
 shape=((xx/68)**2+(yy/19.5)**2)**.5;cut=np.maximum(cut,1-smooth((shape-.82+(.47-grain)*.19)/.37))
 tail=np.exp(-((X-x-19)/65)**2-((Y-y-9+.35*(X-x))/12)**2)*.53
 dark=np.maximum(dark,tail)
rgb=np.stack([65+33*under+12*grain,57+28*under+11*grain,61+27*under+13*grain],-1)
# Flat ochre-violet flagstones close to the cafe contrast with the blue chipped road.
coarse=np.where((np.floor((Y+.39*X)/12).astype(int))%2==0,.97,1.02);rgb*=coarse[...,None]
soil=np.stack([35+24*grain+12*under,34+23*grain+7*under,37+17*grain+6*under],-1)
rgb=rgb*(1-cut[...,None]) + soil*cut[...,None];rgb*=1-(dark*.40)[...,None]
alpha=np.maximum(area*.98,cut*.96);arr=np.uint8(np.clip(np.concatenate([rgb,255*alpha[:,:,None]],axis=2),0,255));ink=Image.fromarray(arr,'RGBA');d=ImageDraw.Draw(ink)
def paint_line(x1,y1,x2,y2,col,w=1):d.line([(x1,y1),(x2,y2)],fill=col,width=w)
# Interrupted step riser, individual faces catching a warm window or cool air.
x=-11.
while x<965:
 w=r.uniform(10,21);h=r.uniform(1.2,4.1);y=lower(x);y2=lower(x+w)
 if r.random()>.12:
  c=r.choice([(77,68,76,244),(66,63,77,249),(89,77,72,249),(79,72,80,245)])
  d.polygon([(x,y-2.6),(x+w-1,y2-2.6),(x+w-1,y2+h),(x,y+h)],fill=c)
  paint_line(x+1,y-2,x+w-2,y2-2,tuple(min(int(a*1.28),255) for a in c[:3])+(246,))
  paint_line(x,y+h,x+w-1,y2+h,(31,33,48,234))
 x+=w
# Pavers are not uniformly traversed by bright outlines; preserve dark interruptions near root.
for i in range(2400):
 x=r.randrange(W);y=r.randrange(H)
 if area[y,x]<.8 or cut[y,x]>.4:continue
 v=r.random();le=r.uniform(1,5) if v<.93 else r.uniform(5,12);col=(r.randint(68,107),r.randint(60,92),r.randint(62,89),r.randint(100,193));paint_line(x,y,x+le,y-.36*le,col)
for xx,yy,s in [(250,273,1),(520,159,.81),(712,106,.65)]:
 # Changed widths and directions create actual pockets, twigs and iron tree grate sections rather than an ellipse emblem.
 for j in range(540):
  u=r.uniform(-65,65)*s;v=r.uniform(-18,17)*s
  if (u/(68*s))**2+(v/(19*s))**2>r.uniform(.73,1.13):continue
  x=xx+u;y=yy-.39*u+v;col=r.choice([(65,55,51,244),(49,48,46,244),(79,67,56,228),(84,72,63,242),(37,39,45,232),(96,78,62,216)])
  paint_line(x,y,x+r.uniform(.7,2.3)*s,y+r.uniform(-.8,.6),col)
 for j in range(22):
  u=r.uniform(-55,52)*s;r0=math.sqrt(max(0,1-(u/(60*s))**2));v=(12+r.uniform(0,5))*r0*s
  if abs(u)<19*s:continue
  paint_line(xx+u,yy-.39*u+v-3*s,xx+u+.6*s,yy-.39*u+v+1*s,(40,43,51,224),1)
ink.save(p/'treecourt.png',optimize=True)
print('Original forecourt, setting stones and grime below the three fixed trunks.')
