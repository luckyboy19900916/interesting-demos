"""C: a separately hand-directed digital tram painting. No image input; no person or source screenshot.
Screen projection shades an original rounded timber-and-enamel tram. Every shape is drawn into RGBA;
ambient moss, blue sky, brass kick, warm cabin and violet roof get different brush/color fields."""
import math, random, json, hashlib
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
root=Path(__file__).resolve().parent
U=5; W,H=134,122; ox,oy=32,112; size=(W*U,H*U)
rr=random.Random(61122); rng=np.random.default_rng(61122)
im=Image.new('RGBA',size); dr=ImageDraw.Draw(im,'RGBA')
def pt(x,y):return ((x+ox)*U,(y+oy)*U)
def screen(t):
 s,u,z=t;return (s+.91*u+1.,-.43*s+.152*u-z)
def S(s,u,z):return screen((s,u,z))
def xy(x,y):return (x,y)
def P(a):return [pt(*q) for q in a]
def cc(h):return tuple(bytes.fromhex(h.lstrip('#')))
def mix(a,b,v):return tuple(max(0,min(255,int(i*(1-v)+j*v))) for i,j in zip(a,b))
def col(x):return cc(x) if isinstance(x,str) else x
def line(a,b,k,w=.55):dr.line(P([a,b]),fill=col(k),width=max(1,round(w*U)))
def lines(a,k,w=.55):dr.line(P(a),fill=col(k),width=max(1,round(w*U)),joint='curve')
def poly(a,k):
 if len(a)>2:dr.polygon(P(a),fill=col(k))
def dot(x,y,rx,ry,k):
 a=pt(x-rx,y-ry);b=pt(x+rx,y+ry);dr.ellipse([a,b],fill=col(k))
def noise(sx,sy,seed):
 R=np.random.default_rng(seed); sw=max(2,round(W/sx));sh=max(2,round(H/sy));nn=R.integers(0,256,(sh,sw),dtype=np.uint8)
 return (np.asarray(Image.fromarray(nn).resize(size,Image.Resampling.BICUBIC),dtype='float32')/127.5-1)
yy,xx=np.mgrid[0:size[1],0:size[0]];xx=xx/U-ox;yy=yy/U-oy
n1=noise(10,9,589); n2=noise(3.0,2.1,924); n3=noise(1.2,.72,291); n4=noise(.44,.33,976)
def paint(sh,c,material='iron',lum=0):
 pp=P(sh);x0=max(0,math.floor(min(p[0] for p in pp))-1);y0=max(0,math.floor(min(p[1] for p in pp))-1);x1=min(size[0],math.ceil(max(p[0] for p in pp))+2);y1=min(size[1],math.ceil(max(p[1] for p in pp))+2)
 if x1<=x0 or y1<=y0:return
 sl=np.s_[y0:y1,x0:x1];x=xx[sl];y=yy[sl];a=n1[sl];b=n2[sl];e=n3[sl];f=n4[sl]
 if material=='plum': dv=np.stack([a*13+b*8+e*4+f*2, a*7+b*8+e*4+f*2,-a*1+b*9+e*5+f*2],axis=-1)
 elif material=='glass':
  ray=.52*np.sin(x*.72+y*.57)+.35*np.sin(x*.35-y*.68)+.29*b
  dv=np.stack([a*8+b*8+e*4+ray*7,a*6+b*7+e*5+ray*4,a*4+b*5+f*3+ray*3],axis=-1)
 elif material=='enamel':
  reflected=np.cos(x*.19+y*.09+.71*a)*.45+.55*a
  dv=np.stack([6*a+3*b+2*e+9*reflected,9*a+5*b+2*e+4*reflected,10*a+5*b+3*e-6*reflected],axis=-1)
 elif material=='wood':
  grain=np.sin(x*.73+y*.91+1.3*b)+.55*np.sin(y*1.82+x*1.13+.7*e)
  dv=np.stack([a*11+b*7+3*e+4*grain,a*7+b*5+3*e+3*grain,a*4+b*4+2*e+grain],axis=-1)
 else:dv=np.stack([a*8+b*5+e*4+f*2,a*6+b*4+e*3+f*2,a*6+b*5+e*3+f*2],axis=-1)
 rgb=np.clip(np.array(col(c),dtype='float32')+dv+lum,0,255).astype('uint8')
 mask=Image.new('L',(x1-x0,y1-y0));ImageDraw.Draw(mask).polygon([(a-x0,b-y0) for a,b in pp],fill=255)
 im.paste(Image.fromarray(rgb,'RGB'),(x0,y0),mask)
# Single straight body and cambered front cap, both in the same projection, rather than a flat sprite collage.
half=27.2
def nose(u):return -3.4+8.5*(abs(u)/half)**2
def nosePt(u,h):return S(nose(u),u,h)
def side(s,h):return S(s,half,h)
def strip(fn,lo,hi,bot,top,clr,material,step=1.5,mod=None):
 def ht(v,t):return t(v) if callable(t) else t
 cur=lo
 while cur<hi-.02:
  nx=min(hi,cur+step);k=mod((cur+nx)/2) if mod else clr
  paint([fn(cur,ht(cur,bot)),fn(nx,ht(nx,bot)),fn(nx,ht(nx,top)),fn(cur,ht(cur,top))],k,material);cur=nx
def nline(x0,x1,h,k,w):
 ps=[nosePt(p,h) for p in np.linspace(x0,x1,max(4,int((x1-x0)*.8)))];lines(ps,k,w)
def sideQuad(s0,s1,z0,z1):
 return [side(s0,z0),side(s1,z0),side(s1,z1),side(s0,z1)]
def nQuad(u0,u1,z0,z1):
 u=np.linspace(u0,u1,4);return [nosePt(i,z0) for i in u]+[nosePt(i,z1) for i in reversed(u)]
def edge(s0,u0,h0,s1,u1,h1,c,w=.5):line(S(s0,u0,h0),S(s1,u1,h1),c,w)
# Underframe behind coach: four worn wheel disks, etched tread rims, bogie slot, several bars visible in the dark.
for s0 in [11,49]:
 poly([side(s0-4,1.1),side(s0+11,1.4),side(s0+12,7),side(s0-4,6.4)],'24242d')
 for si in [s0-1,s0+8]:
  x,y=side(si,5.3);dot(x,y,3.85,4.45,'25232a');dot(x+.2,y+.15,3.0,3.6,'4e444c');dot(x-.2,y-.25,2.3,2.7,'332f39');dot(x-.1,y-.3,1.,1.21,'6c5b56')
  line((x-2.4,y+3.35),(x+.9,y+3.02),'88756e',.55)
 edge(s0,half,4.8,s0+9,half,4.8,'5d514e',1.35);edge(s0+1,half,7,s0+7,half,7,'746158',.8)
 for j in range(5):edge(s0+3,half,7.2+j*.62,s0+6.5,half,7.2+j*.62,'3f3540',.5)
paint(sideQuad(-.2,61,7.0,13.5),'302b33','iron');edge(1,half,8.8,60,half,8.8,'776159',1)
# Side body color turns navy in sky reflection, pale bronze in streaks near the bottom moulding.
for h in np.arange(10.4,37.,.7):
 v=(h-10.4)/27.;shade=-6+13*math.sin(v*2.1)+12*math.exp(-((v-.81)/.17)**2)
 c=tuple(int(q+shade*i) for q,i in zip((35,50,55),(.60,.92,.75)))
 paint(sideQuad(0,61,h,min(h+.85,37.2)),c,'enamel')
for j in range(560):
 s=rr.uniform(1.5,60);z=rr.uniform(11,36);c=rr.choices(['3b4e50','56615c','39484b','333e46','786e5b','899079'],[4,2,4,4,.2,.12])[0]
 edge(s,half,z,s+rr.uniform(.1,1.9),half,z+rr.uniform(-.25,.25),c,rr.uniform(.13,.40))
for v in [1,10,20,39,57,60]:
 edge(v,half,11.8,v,half,35.9,'26333a',.59);edge(v+.45,half,12,v+.45,half,35.2,'5a5e59',.34)
for z,clr,w in [(12.5,'8a7560',.81),(11.6,'4b4847',.55),(34.6,'928465',.52),(36.2,'bfa172',.8)]:edge(0,half,z,61,half,z,clr,w)
# Front body constituent plane bends at 43 degrees around both cab cheeks as lighting changes.
def lower(u):
 warm=math.exp(-((u+9)/11)**2);cool=math.exp(-((u-16)/9)**2);L=math.sin((u+24)*.094)
 return (int(65+warm*39+L*6-cool*6),int(68+warm*19+L*8-cool*3),int(64+warm*10+L*4+cool*5))
strip(nosePt,-half,half,9,38,None,'enamel',.70,lower)
for j in range(440):
 u=rr.uniform(-26,26);h=rr.uniform(10,36.5);x,y=nosePt(u,h);base=lower(u);offset=rr.uniform(-12,14);cl=tuple(max(0,min(255,int(c+offset))) for c in base)
 line((x,y),(x+rr.uniform(.15,1.35),y+rr.uniform(-.34,.26)),cl,rr.uniform(.13,.4))
# Thick hand-cast bronze-and-steel curved bumper; corner blue reflections keep it planted over the rail.
strip(nosePt,-25.8,25.5,5.7,10.3,None,'iron',1.0,lambda u:mix(cc('54474b'),cc('a78772'),.18+.60*math.cos((u+3)*.057)**2))
nline(-26,25.5,10.1,'c7ab91',.85);nline(-25,25,6.4,'443a41',.78)
for u in [-21,-13,8,21]:x,y=nosePt(u,8.7);dot(x,y,.65,.42,'554a47');line((x-.25,y-.35),(x+.18,y-.35),'d1ae83',.25)
# Cream upper side paint; a gold-leaf reveal step makes the window frame contain real depth.
paint(sideQuad(.0,61,36.8,66.0),'e4ba78','wood')
for z,c,w in [(37.4,'f2cf91',1.65),(38.6,'9f7548',.63),(63.7,'b68a5a',.66),(64.7,'ebc481',.74)]:edge(0,half,z,61,half,z,c,w)
def cabin(x0,x1,fn,front,idx):
 z0,z1=39.1,61.7 if front else 63.35
 top=lambda u,z:fn(u,z);orig=[(x0,z0+.9),(x0+.48,z0+0.1),(x1-.5,z0),(x1,z0+.7),(x1,z1-.95),(x1-.82,z1),(x0+.66,z1),(x0,z1-.7)]
 hull=[fn(q,z) for q,z in orig];paint(hull,'674330','glass')
 # All scene details originate in a separate painterly pane layer, whose silhouette clips its interior.
 base=im.copy();paneMask=Image.new('L',size);ImageDraw.Draw(paneMask).polygon(P(hull),fill=255)
 w=x1-x0
 def pane(a,v):return fn(x0+a*w,z0+v*(z1-z0))
 for c0,c1 in [(.0,.5),(.5,1)]:
  for v in np.arange(c0,c1,.07):
   n=.8-abs(v-.70)*1.2
   clr=mix(cc('614231'),cc('df9f52'),n*(.88 if idx%3 else 1.0));paint([pane(0,v),pane(1,v),pane(1,v+.08),pane(0,v+.08)],clr,'wood')
 # Opposite wall: wooden lattice, glowing transom, square tinted reflected view.
 paint([pane(.08,.61),pane(.9,.61),pane(.9,.89),pane(.08,.89)],'75523b','wood')
 paint([pane(.13,.665),pane(.86,.665),pane(.86,.835),pane(.13,.835)], ['d2a15d','d7aa6e','bd8b57','ebb979'][idx%4],'glass')
 line(pane(.51,.65),pane(.51,.87),'805c3a',.75);line(pane(.06,.89),pane(.93,.89),'edbb76',.75)
 if not front and idx%3==1:
  # Far vestibule mirror and small glazed top vent.
  paint([pane(.08,.18),pane(.38,.18),pane(.38,.53),pane(.08,.53)],'c48b50','glass');line(pane(.08,.18),pane(.38,.18),'513b37',.85)
 # Benches seen *through* glass, alternating seat backs, side wood grain and amber exposed top lips.
 for k in range(2 if w>6.3 else 1):
  l=-.05+.4*k;h=.16+.15*((idx+k)%3);dark=['473332','59403a','704b38','674038'][idx%4]
  pl=[pane(l,h),pane(l+.06,h+.18),pane(l+.32,h+.21),pane(l+.50,h+.17),pane(l+.49,h-.04)]
  paint(pl,dark,'wood');line(pane(l+.075,h+.17),pane(l+.32,h+.20),'d79b5b',.77);line(pane(l+.10,h-.017),pane(l+.43,h+.01),'b36c3b',.52)
  line(pane(l+.36,h),pane(l+.36,.055),'4b3735',.78)
 # Gravimetric poles and hanging loop, cool reflection slivers laid across the warm recess.
 if w>=5.1:
  loc=.70 if idx%2 else .42;line(pane(loc,.1),pane(loc,.94),'8b6c48',1.06);line(pane(loc-.03,.16),pane(loc-.03,.94),'ebc982',.45)
  x,y=pane(.25,.77);dot(x,y,.52,.86,'98794d');dot(x,y+.05,.28,.48,'d8a465')
  line(pane(.04,.71),pane(.27,.39),['dec39b','a89c91','b7a39a'][idx%3],.46)
 # Recover silhouette and glint around glazing bead.
 im.paste(base,(0,0),paneMask.point(lambda v:255-v));lines(hull+[hull[0]],'91663f',.58)
 line(pane(.045,.1),pane(.04,.88),'f1cd85',.7);line(pane(.1,.06),pane(.84,.06),'e6b978',.6);line(pane(.12,.92),pane(.85,.92),'e9b768',.52)
for i,(a,b) in enumerate([(1.25,4.2),(5.5,9.2),(10.9,17.4),(19.4,26.65),(28.6,35.8),(37.8,44.6),(46.4,53.3),(55,59.9)]):cabin(a,b,side,False,i)
# Hand-painted coach corners, broad curved cab windows and well-deepened driver's desk.
strip(nosePt,-half,half,36.8,65.0,None,'wood',1.05,lambda u:mix(cc('bd8f5d'),cc('ffe1a4'),.26+.72*math.exp(-((u+4)/19)**2)))
for i,(a,b) in enumerate([(-25.2,-21.0),(-19.65,-10.0),(-8.4,4.5),(6.0,16.0),(17.6,24.9)]):cabin(a,b,nosePt,True,i+1)
nline(-26.5,26.5,37.1,'ffe2a2',1.47);nline(-26.5,26,36.1,'987c60',.6)
for u in [-26,-20.35,-9.15,5.2,16.9,26.5]:
 a=nosePt(u,39.4);b=nosePt(u,62.0);line(a,b,'edcc95',.74)
# Riveted metal sides and a washed gilt pinstripe. Last brass toe around the door jamb.
for s in [1.45,10.2,41,59.2]:
 a=side(s,14);b=side(s,34);line(a,b,'344147',.55)
 for z in [14.4,20.2,29.3,34.4]:x,y=side(s,z);dot(x,y,.33,.42,'9c9482')
for u in [-25.2,26]:line(nosePt(u,11.5),nosePt(u,34.8),'8b8c7a',.64)
# Stable lamp centres match the physical rail/boat game camera exactly; alpha is clear around the entire vehicle.
for x,y in [(-15.4,-25.8),(10.8,-21.95)]:
 for r,rry,c,dx,dy in [(5.23,5.55,'3c3938',.22,.62),(4.82,5.07,'9b8158',0,0),(4.37,4.75,'d4ad67',-.16,-.17),(3.65,3.97,'ffde96',-.15,-.23),(2.79,3.05,'fff2bb',-.29,-.31),(1.78,2.18,'fffee2',-.43,-.41)]:
  dot(x+dx,y+dy,r,rry,c)
 line((x-3.7,y-2.65),(x-2.45,y-4.02),'f9dfa0',.62);line((x+2.4,y+3.82),(x+3.55,y+2.73),'736447',.46)
# Rounded steel roof loft. Cross-section is cambered and bowed at both ends; tiny independent film of worn pigment.
def roof(u,s=0):
 f=u/half; return S(s+nose(u)*max(0,1-s/60),u,65.4+7.25*math.sqrt(max(0,1-.91*f*f)))
# 2.5 units of eave depth are visible as a separate dark fascia, then a gleam on its upper seam.
strip(nosePt,-half,half,62.1,65.9,None,'plum',.8,lambda u:mix(cc('544152'),cc('997282'),.18+.66*math.exp(-((u+2)/14)**2)))
paint(sideQuad(0,61,63.4,67.5),'755764','plum')
for u in np.arange(-half,half,.50):
 un=min(half,u+.62);zf=lambda v:65.4+7.25*math.sqrt(max(0,1-.91*(v/half)**2))
 light=.19+.51*math.cos((u+1)/half*1.45)**2
 paint([nosePt(u,65.0),nosePt(un,65.0),nosePt(un,zf(un)),nosePt(u,zf(u))],mix(cc('584959'),cc('a58290'),light),'plum')
for u in np.arange(-half,half,.62):
 un=min(half,u+.72);f=(u+un)/2/half;shine=.18+.54*math.exp(-((f+.13)/.58)**2)+.23*math.exp(-((f-.52)/.18)**2);
 co=mix(cc('594754'),cc('c49bab'),shine);paint([roof(u,0),roof(un,0),roof(un,60),roof(u,60)],co,'plum')
for j in range(1000):
 u=rr.uniform(-26,26);ss=rr.uniform(.6,59.5);q=roof(u,ss);off=rr.choice(['a18491','bd9b9e','695763','8e7382','927482','6b5663','b4989f'])
 line(q,roof(min(26,u+rr.uniform(-.34,.35)),min(59.8,ss+rr.uniform(.17,1.7))),off,rr.uniform(.11,.32))
for ss in [9,21.5,34,49.4]:
 a=[roof(u,ss) for u in np.linspace(-24,25,26)];lines(a,'816873',.46)
for z,clr,w in [(63.6,'a2868b',.68),(64.1,'72596a',.54)]:nline(-26.7,26.7,z,clr,w)
# Low pigeon roof ventilators with louvers, cap lips and a small old collector plinth.
def housing(s,l,w,h,zc):
 # A soft barrel vault instead of a purple rectangular slab.
 for y in np.arange(-w,w,.45):
  yn=min(w,y+.55);za=zc+h*math.sqrt(max(0,1-(y/w)**2));zb=zc+h*math.sqrt(max(0,1-(yn/w)**2))
  k=mix(cc('403645'),cc('937e8d'),.14+.56*max(0,1-abs(y/w+.25)))
  paint([S(s,y,za),S(s,yn,zb),S(s+l,yn,zb),S(s+l,y,za)],k,'plum')
 arc=[S(s,y,zc+h*math.sqrt(max(0,1-(y/w)**2))) for y in np.linspace(-w,w,20)]
 paint(arc+[S(s,w,zc-1.5),S(s,-w,zc-1.5)],'544756','plum');lines(arc,'9d8190',.64)
 paint([S(s,w,zc-1.2),S(s+l,w,zc-1.2),S(s+l,w,zc+1.15),S(s,w,zc+1.15)],'554955','plum')
 for j in np.arange(1.2,l-0.5,2.15):edge(s+j,w,zc+.35,s+j,w,zc-1.0,'3d3542',.68)
 edge(s,w,zc+1.04,s+l,w,zc+1.04,'99808a',.66)
housing(2.0,7.2,4.25,2.35,72.1);housing(13.2,18.0,4.85,3.65,72.2);housing(37,11.4,3.7,2.15,72.1)
for s in [38,46,51]:
 for u in [-3.15,3.15]:x,y=S(s,u,75.45);dot(x,y,1.3,.73,'3e3642');dot(x,y-.65,.71,.66,'9a8995')
for a,b in [((39,-2.6,75.8),(51,-2,84.8)),((51,-2,84.8),(57,2.3,81.8)),((57,2.3,81.8),(46,3.15,75.5)),((46,-2.5,76),(54,-1.4,83.3))]:line(screen(a),screen(b),'3c3440',.95)
edge(51,-2,84.8,50.5,-2.5,85.5,'655766',.80);edge(50,-6.2,85.5,51,4,85.5,'5b4e60',.93);edge(50,-6.0,85.8,51,4,85.8,'a7929f',.48)
# 4× source raster is retained independently; using area filtering gives controlled fine-painted pixels when reduced.
im=im.resize((W*4,H*4),Image.Resampling.LANCZOS);p=root/'tram-painted-c.png';im.save(p,optimize=True)
a=im.getchannel('A'); desc=dict(provenance='C: original hand-directed raster painting, deterministic Pillow brush/lighting source; no image model or borrowed pixels.',size=im.size,alphaBBox=a.getbbox(),alphaExtrema=a.getextrema(),logicalOrigin=[-ox,-oy],logicalSize=[W,H],frontLights=[[-15.4,-25.8],[10.8,-21.95]],nativeLampCenters=[[round((ox+x)*4,2),round((oy+y)*4,2)] for x,y in [(-15.4,-25.8),(10.8,-21.95)]],rearRailAnchor=list(side(57,1.4)),sha256=hashlib.sha256(p.read_bytes()).hexdigest());(root/'tram-painted-c.json').write_text(json.dumps(desc,indent=2));print(desc)
