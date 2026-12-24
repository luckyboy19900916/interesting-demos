"""An original finishing pass: organize paint into lit leaf islands, warm/cool undersides and sightlines back to the trunks. No third-party imagery."""
from pathlib import Path
import numpy as np, json,random,math
from PIL import Image,ImageDraw
p=Path(__file__).resolve().parent;meta=json.loads((p/'canopy-c.json').read_text());smo=lambda x: np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
outd=p/'evening';outd.mkdir(exist_ok=True)
for i,m in enumerate(meta):
 im=Image.open(p/m['png']).convert('RGBA');ar=np.array(im);h,w=ar.shape[:2];yy,xx=np.mgrid[:h,:w];X=xx+m['x'];Y=yy+m['y'];c=ar[:,:,:3].astype(float);ao=ar[:,:,3];lum=c@[.299,.587,.114]/255
 # Four exposed tree planes shape the whole crown; eaves and main branch should be readable through its underside.
 fold=.29*np.sin(X*.034+Y*.038)+.20*np.cos(X*.020-Y*.069)+.11*np.sin(X*.071-Y*.043)
 under=smo((Y-(28+13*np.sin(X*.027)))/61)
 pre=smo((.54-lum+fold*.24)/.48)
 left=smo((540-X)/120)
 sh=(.07+.23*under+.25*pre+.27*smo((fold+.016)/.39))*(.44+left*.56)
 sh=np.clip(sh*(.40+.60*smo((.76-lum)/.52)),0,.71)
 # Dark aubergine turning planes, burnt amber middle tones, and a few lemon-white leaf tips.
 cc=c*(1-sh[...,None])+np.stack([31+29*lum,22+23*lum,37+25*lum],axis=2)*sh[...,None]
 cc[:,:,2]-=(.035+.043*left)*cc[:,:,2]*(.23+lum)
 cc[:,:,1]-=5.4*left*(.3+lum)
 holes=np.zeros((h,w))
 for cx,cy,rx,ry,k in [(104,86,15,4.3,-.4),(151,47,12,5,.42),(183,96,18,4.3,-.64),(209,81,11,5,-.72),(268,69,15,4.9,.41),(297,103,15,6.8,-.18),(365,76,16,5,.44),(400,48,8,3,.22),(515,56,8,4,.27)]:
  a=X-cx;b=Y-cy-k*a;z=(a/rx)**2+(b/ry)**2+.13*np.sin(X*.51+Y*.7);holes=np.maximum(holes,1-smo((z-.28)/.94))
 newAlpha=ao*(1-.98*holes);a=np.uint8(np.clip(np.dstack([cc,newAlpha]),0,255))
 im=Image.fromarray(a,'RGBA');d=ImageDraw.Draw(im);R=random.Random(14618+i*297);limit=int(w*h*.017)
 # Patches of legible blade/leaf shapes, not identical points: fold orientation changes with branch and light.
 for k in range(limit):
  x=R.randrange(2,w-3);y=R.randrange(2,h-3);gx=X[y,x];gy=Y[y,x]
  if a[y,x,3]<235 or holes[y,x]>.02 or R.random()>.30+.46*smo((.5+fold[y,x])/.71):continue
  value=lum[y,x];size=R.uniform(1.3,4.2)*(1.14 if gx<410 else .79)
  ang=R.uniform(-.67,.53)+(-.58 if (i%4) in [0,3] else .34);co,si=math.cos(ang),math.sin(ang)
  q=[(-1,.12),(-.45,-.65),(.01,-.39),(.04,-.98),(.33,-.39),(.81,-.51),(.62,-.10),(1.05,.05),(.49,.47),(.11,.41),(-.3,.7),(-.41,.30)]
  if k%3==0:q=[(-1,0),(-.46,-.53),(.23,-.62),(1,0),(.14,.5),(-.42,.38)]
  pp=[(x+size*(u*co-v*si),y+size*(u*si+v*co)*.80) for u,v in q]
  old=cc[y,x];glo=R.uniform(.64,.87) if k%3==0 else R.uniform(1.03,1.19);add=np.array([9,3,-6]) if gx<633 else np.array([9,-1,-1]);col=tuple(np.uint8(np.clip(old*glo+add,0,255)))+(255,)
  d.polygon(pp,fill=col)
  if value>.53 and (k%7==0):d.line([(x-size*.36,y-size*.24),(x+size*.10,y-size*.36)],fill=tuple(np.uint8(np.clip(old*1.20+[14,7,-4],0,255)))+(255,),width=1)
 im.save(outd/m['png'],optimize=True)
print('Painted dusk folds, pierced branch sightlines and directional multi-scale leaf strokes:',len(meta))
