"""Les Trois Ormes. Original pixel painting built from geometry, local light planes and designed brush shapes.
Inputs: none; no references, bitmaps, photographs or earlier art are loaded.
"""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np, random, math,json
P=Path(__file__).resolve().parent;W,H=960,540
def he(s):return tuple(bytes.fromhex(s))
def blend(a,b,t):return tuple(round(x+(y-x)*max(0,min(1,t))) for x,y in zip(a,b))
def patch(a,f):return tuple(max(0,min(255,round(x*f))) for x in a)
def image():return Image.new('RGBA',(W,H))
def poly(g,pts,fill):g.polygon([(round(x),round(y)) for x,y in pts],fill)
def stroke(g,pts,fill,n=1):g.line([(round(x),round(y)) for x,y in pts],fill,width=max(1,round(n)),joint='curve')
def oval(g,x,y,rx,ry,col):g.ellipse((round(x-rx),round(y-ry),round(x+rx),round(y+ry)),col)
def fac(x,z):return (x,303-.43*x-z)
def arch():
 pic=image();g=ImageDraw.Draw(pic);r=random.Random(382650)
 def pg(pts,col):poly(g,[fac(x,z) for x,z in pts],col)
 def ln(pts,col,w=1):stroke(g,[fac(x,z) for x,z in pts],col,w)
 def rect(x0,x1,z0,z1,co):pg([(x0,z0),(x1,z0),(x1,z1),(x0,z1)],co)
 def band(x0,x1,z,col,w=1):ln([(x0,z),(x1,z)],col,w)
 def cap(x,z,col,rr):
  for i in range(3):ln([(x-rr+i,z-3+i),(x-rr+i,z+5-i),(x-.5*rr,z+7+i),(x+.75*rr,z+7+i),(x+rr-i,z+4)],col,1)
 def roundarc(a,b,z0,z1):
  w=b-a;return [(a,z0),(a,z1-w*.29)]+[(a+w*(1-math.cos(i*math.pi/18))/2,z1-w*.29+math.sin(i*math.pi/18)*w*.29) for i in range(19)]+[(b,z0)]
 # Real mortar joints start at the rectified stone surface; decorative cornices and setback side walls vary across tenancies.
 for a,b,plaster,ink,wood in [(-85,215,'80654c','302b37','494138'),(216,398,'584f4c','282b39','3d4845'),(399,571,'736451','35333a','414842'),(572,759,'725755','342d3c','44363f'),(760,962,'68615e','323344','434744')]:
  col=he(plaster);dark=he(ink);timber=he(wood);rect(a,b,0,550,col)
  # Undercoat is color-blocked with climbing damp and chipped stucco, not a single fill.
  for row,z in enumerate(range(0,373,7)):
   x=a-((row%2)*10)
   while x<b:
    dim=r.randint(12,27);x1=min(b,x+dim)
    if x1>max(a,x):
     lu=.91+.08*math.sin(z*.057+x*.021)+.06*math.sin(x*.11)+r.uniform(-.08,.1)
     rect(max(x,a),x1,z,z+6,patch(col,lu))
     if r.random()<.44:band(max(a,x)+1,x1-1,z+5,patch(col,lu+.11))
     if r.random()<.34:band(max(a,x)+2,x1-2,z+1,patch(col,lu-.1))
    x+=dim+1
  for i in range((b-a)*2):
   x=r.uniform(a,b);z=r.uniform(8,270);l=r.uniform(.7,5)
   ln([(x,z),(x+l*.43,z+1),(x+l,z+.3)],patch(col,r.uniform(.76,1.22)))
  rect(a,b,1,10,dark);band(a,b,11,patch(col,1.28),3);band(a,b,14,patch(col,.66),2)
  rect(a,a+8,13,268,dark);rect(a+1,a+5,15,265,patch(col,1.22));band(a,b,144,patch(col,.58),4);band(a,b,148,patch(col,1.25),3)
  for z in [31,54,80,105,132,160,180,207,234]:
   rect(a-1,a+8,z,z+3,patch(col,.70));band(a+1,a+7,z+4,patch(col,1.28))
  # Primary building: two tall arched windows, partial doorway, moulded crimson shop fascia; others intentionally heterogeneous.
  span=b-a
  windows=[(5,35,114),(43,77,105),(86,122,105),(132,167,106),(178,218,109),(230,266,107)] if a<0 else ([(9,54,108),(68,112,114),(127,168,106)] if a<220 else [(12,58,102),(73,105,92),(123,155,110)])
  for j,(ca,cb,zt) in enumerate(windows):
   l=a+ca;rr=min(b-7,a+cb)
   if l>=rr-9:continue
   zb=19 if not (j==2 and a>0) else 5;z1=zt
   pg(roundarc(l-4,rr+4,zb-4,z1+6),patch(col,.48));pg(roundarc(l-2,rr+2,zb-2,z1+4),patch(col,1.22))
   pg(roundarc(l,rr,zb,z1),dark);pg(roundarc(l+3,rr-3,zb+4,z1-4),he('f5bd77') if a<0 or j%2==0 else he('98796b'))
   # Interior cues visible through glass come before crossbars.
   for z in range(zb+5,z1-12):
    daylight=(z-zb)/(z1-zb);glo=he('ffcf82') if a<0 or j%2==0 else he('c39b82')
    cc=blend(he('91625a') if a<0 else he('6f5a60'),glo,min(1,.32+daylight*.9+.08*math.sin(z*.12+j)))
    band(l+4,rr-4,z,cc,1)
   for k in range(6):
    x=r.uniform(l+3,rr-6);z=r.uniform(zb+8,zb+27);sw=r.uniform(1,3)
    rect(x,x+sw,z,z+r.uniform(2,9),r.choice([he('846153'),he('694750'),he('aa7b58')]))
   for z in (zb+5,zb+20):band(l+3,rr-3,z,he('6d504e'),2)
   # Inside the cafe there are actual silhouettes: a dark jamb, half-drawn drapery, counter,
   # shelf bottles, and patrons' empty stools. Only the lamplit centre of each pane stays luminous.
   if j%3!=1:
    side=r.choice([-1,1]);dd=rr-l
    curtain=[(l+3,z1-13),(l+dd*.43,z1-8),(l+dd*.32,z1-25),(l+dd*.30,zb+39),(l+dd*.16,zb+25),(l+3,zb+23)]
    if side<0:curtain=[(l+rr-u,v) for u,v in curtain]
    pg(curtain,he('98684e') if a<0 else he('76595b'))
    for k in range(3):
     ux=l+4+side*(2+k*3) if side>0 else rr-4-k*3
     ln([(ux,z1-14),(ux+.7*side,z1-24),(ux-side,zb+40+k*2)],he('b48160') if a<0 else he('8e6963'),1)
   if j%2==1:
    z0=zb+25;rack=he('765650');band(l+4,rr-3,z0,rack,2)
    for zeta,k in enumerate([.18,.31,.65,.78]):
     u=l+(rr-l)*k;h0=[9,6,11,8][zeta];co=he('826c51') if zeta%2 else he('855e50')
     rect(u-1,u+1,z0+2,z0+h0-2,co);rect(u,u+1,z0+h0-2,z0+h0+1,co)
   if j==1 or j==4:
    pg([(rr-12,zb+6),(rr-5,zb+6),(rr-5,zb+11),(rr-10,zb+11)],he('775247'))
    for aa,bb in [(-5,6),(1,9),(4,5),(-3,9)]:
     ln([(rr-9,zb+11),(rr-9+aa,zb+11+bb)],he('6a6953'));pg([(rr-9+aa,zb+11+bb),(rr-11+aa,zb+14+bb),(rr-7+aa,zb+13+bb)],he('827852'))
   inv=r.random();xc=l+(rr-l)*.52
   # A shaded shade and lamp cord: inside, not a golden gradient filling a box.
   if j%2==0:
    ln([(xc-4,z1-7),(xc-4,z1-22)],he('684d4b'));pg([(xc-9,z1-27),(xc-6,z1-20),(xc-2,z1-20),(xc+2,z1-27)],he('9c7153'));band(xc-7,xc,z1-28,he('ffe5a8'),2)
   for k in [0,.52,1]:
    x=l+1+(rr-l-2)*k;ln([(x,zb+1),(x,z1-(7 if k==.52 else 13))],dark,2);ln([(x+1,zb+4),(x+1,z1-14)],patch(col,1.16))
   for z in [zb+32,z1-18]:band(l,rr,z,dark,2)
   # Inner glass highlight and a velvet curtain at the jamb.
   ln([(l+3,z1-16),(l+7,z1-19),(l+5,zb+42),(l+3,zb+35)],he('a97662'),2)
   ln([(rr-4,zb+35),(rr-3,z1-19)],he('ffe2a4'))
   if a<0:
    # Re-stage the WHOLE cafe interior before the near ironwork. The wide, moderately lit
    # deep wall is never itself a light source: only a pendant, a desk shade and small china accents glow.
    xmin,xmax=l+3,rr-3;zlo,zhi=zb+4,z1-11;wid=xmax-xmin;hh=zhi-zlo
    def U(f):return xmin+f*wid
    def Z(f):return zlo+f*hh
    pg(roundarc(l+2,rr-2,zb+3,z1-3),he('3d343d'))
    lamped=j in (2,4);cold=(j==3 or j==5)
    shade0=he('4d4146') if cold else he('674c45')
    warm=he('bd885c') if lamped else he('917261')
    # Tinted back wall breaks into sunset-toned pools; frame returns at both jambs make the recess visible.
    for iz in range(int(zlo),int(zhi)+1):
     dy=(iz-Z(.55))/max(hh*.41,1)
     for ix in range(int(xmin),int(xmax)+1):
      dx=(ix-U(.56))/max(wid*.42,1)
      pool=math.exp(-(dx*dx*.75+dy*dy))*(.86 if lamped else .42)
      profile=.08+pool+.08*math.sin(iz*.12+ix*.035)
      X,Y=fac(ix,iz);g.point((round(X),round(Y)),fill=blend(shade0,warm,profile))
    pg([(xmin,zlo),(U(.14),Z(.10)),(U(.14),Z(.92)),(xmin,zhi)],he('473742'))
    pg([(xmax,zlo),(U(.90),Z(.08)),(U(.90),Z(.93)),(xmax,zhi)],he('705345'))
    pg([(xmin,zhi),(xmax,zhi),(U(.89),Z(.91)),(U(.14),Z(.88))],he('4d3b3b'))
    # Interior dado chair rail and panelled old wood at a different depth than front mullions.
    for f in [.12,.29]:
     ln([(U(.13),Z(f)),(U(.89),Z(f+.025))],he('765747'),2)
     ln([(U(.14),Z(f+.024)),(U(.88),Z(f+.047))],he('a87956'))
    if j in (2,4):
     u=U(.63 if j==2 else .45);z=Z(.62 if j==2 else .40)
     if j==2:
      ln([(u,Z(.95)),(u,z+8)],he('52423c'),1)
      pg([(u-7,z-2),(u-4,z+5),(u-1,z+7),(u+3,z+7),(u+6,z+1),(u+7,z-2)],he('c2874f'))
      band(u-6,u+7,z-2,he('ffc879'),3);band(u-4,u+5,z-4,he('ffdc94'),2)
      rect(u-1,u+2,z-6,z-3,he('f5d89a'))
     else:
      ln([(u,z),(u,z-9),(u-3,z-11)],he('51403d'),2);band(u-4,u+4,z-11,he('534344'),2)
      pg([(u-7,z),(u-4,z+8),(u+3,z+8),(u+7,z)],he('d79c58'))
      band(u-6,u+6,z,he('ffce7e'),3);band(u-3,u+4,z-2,he('ffde92'),2)
     # Horizontal counter (across room) plus a brighter wood edge continuing behind a door jamb.
     ln([(U(.14),Z(.22)),(U(.88),Z(.25))],he('382e36'),4);ln([(U(.16),Z(.26)),(U(.86),Z(.29))],he('aa7955'),2)
     # Two modest, lit cups: terminal sills are still much darker than the light source.
     u=U(.28);z=Z(.29)
     pg([(u-2,z+3),(u+2,z+3),(u+1,z),(u-1,z)],he('d3a579'));band(u-3,u+3,z-1,he('b88c69'))
    if j==3:
     # Heavy garnet curtain turns in front of the wall, tied to a brass loop; scalloped bottom and deep folds.
     pg([(xmin,zhi),(U(.72),zhi),(U(.65),Z(.76)),(U(.50),Z(.56)),(U(.30),Z(.42)),(U(.37),Z(.20)),(U(.22),Z(.13)),(U(.08),Z(.22)),(xmin,Z(.18))],he('713d45'))
     for f,hue in [(.14,'4a303d'),(.28,'86494b'),(.44,'542f3c'),(.56,'9d5850')]:
      ln([(U(f),Z(.97)),(U(f*.92),Z(.75)),(U(.20+f*.30),Z(.44)),(U(.16+f*.25),Z(.24))],he(hue),2)
     ln([(U(.19),Z(.43)),(U(.32),Z(.44))],he('c19263'),2)
    if j in (4,5):
     # Credenza seen against back wall, not drawn on the glass. Right pane has a quieter blue bottle group.
     for f in ([.64,.81] if j==4 else [.47,.68]):
      ln([(U(.16),Z(f)),(U(.88),Z(f+.02))],he('4e3b3b'),2)
      for index,u in enumerate([.28,.46,.64,.76]):
       x=U(u);z=Z(f+.033);bh=[6,5,8,4][index];bcol=[he('575b4b'),he('b48562'),he('69584a'),he('bc9072')][index]
       rect(x-1,x+1,z,z+bh-2,bcol);rect(x,x+1,z+bh-2,z+bh,bcol)
    # Reflected cool skylight is a minor secondary signal, not a white film.
    if j in (2,5):
     ln([(U(.73),Z(.83)),(U(.90),Z(.76))],he('857374'))
     ln([(U(.77),Z(.79)),(U(.87),Z(.75))],he('766971'))
    # Mullion at one third or two thirds, not a symmetric grid. Upper transom is shadowed by the striped awning.
    u=U(.31 if j%2==0 else .72)
    ln([(u,zb+2),(u,z1-8)],he('3c3538'),2);ln([(u+1,zb+7),(u+1,z1-16)],he('82705a'))
    band(l+1,rr-1,Z(.74),he('3d3337'),2);band(l+1,rr-1,Z(.76),he('846d54'))
    band(l,rr,zb+3,he('40353a'),3)
   band(l-4,rr+4,zb-3,patch(col,1.35),3);band(l-4,rr+4,zb-6,patch(col,.60),2)
  if a<0:
   rect(a,b,118,136,he('5a3c42'));band(a,b,136,he('bc9370'),3);band(a,b,118,he('98705a'),2)
  for cx in range(a+22,b-18,54):
   l=cx-12;rr=cx+13;pg(roundarc(l-3,rr+3,164,214),patch(col,.62));pg(roundarc(l,rr,167,213),he('35313d'))
   for z in range(168,199):band(l+2,rr-2,z,blend(he('53444a'),he('9c7960'),.35+z%5*.06))
   ln([(cx,166),(cx,212)],timber,2);band(l,rr,188,timber,3)
   for side in [-1,1]:
    xx=l-9 if side<0 else rr+2;rect(xx,xx+7,166,205,timber)
    for z in range(169,202,4):band(xx+1,xx+6,z,patch(timber,1.24))
   band(l-4,rr+3,164,patch(col,1.34),3)
 # Slightly popped roof on the first store: tiled stripes shift at joints.
 pg([(-102,167),(219,167),(195,205),(-125,205)],he('4d3943'))
 for row in range(5):
  z=168+row*7;x=-130+row*(-4)+row%2*6
  while x<=216-row*4:
   w=10+r.random()*5
   pg([(x,z+1),(x+w-1,z+1),(x+w-4,z+7),(x-2,z+7)],r.choice([he('8f5b52'),he('a36c59'),he('775052'),he('62414b'),he('8d645e')]))
   band(x,x+w-3,z+2,he('a87661'));x+=w
 band(-102,217,168,he('483940'),3)
 # Front stone apron; blind perspective is broken by chair feet, thresholds and planters.
 for j in range(4):
  for x in range(-20,963,14):
   z=-j*3-1;rect(x+(j%2)*6,x+13+(j%2)*6,z-2,z,patch(he('6e6363'),.86+.23*r.random()))
 # Main burgundy striped sloped cloth supported by triangular rods. Each stripe follows its own cloth fold.
 cloth=image();g=ImageDraw.Draw(cloth)
 a,b=-17,157;n=15;ap=(b-a)/n
 for i in range(n):
  x=a+i*ap;X=x+ap
  red=i%2==0;top=he('a95452') if red else he('dac1a1');mid=he('8c4448') if red else he('bba58e');edge=he('6a3843') if red else he('958575')
  def pt(px,z,dx,dy):
   xx,yy=fac(px,z);return(xx+dx,yy+dy)
  A=pt(x,126,0,0);B=pt(X,126,0,0);C=pt(X,112,16,12);E=pt(x,112,16,12)
  poly(g,[A,B,C,E],top);poly(g,[pt(x,118,8,5),pt(X,118,8,5),C,E],mid)
  for k in range(5):
   f=r.random();p0=(A[0]+f*ap,A[1]-f*.43*ap)
   stroke(g,[p0,(p0[0]+14,p0[1]+22)],blend(top,mid,r.uniform(.19,.81)))
  pts=[E,C,(C[0],C[1]+5),(.5*(E[0]+C[0]),.5*(E[1]+C[1])+9),(E[0],E[1]+6)]
  poly(g,pts,edge);stroke(g,[E,C],blend(top,he('e2b48f'),.34))
 for x in [0,149]:
  u,v=fac(x,93);stroke(g,[(u,v),(u+16,v-9),(u+16,v-14)],he('3e3841'),2)
 cloth.save(P/'awning-c.png',optimize=True)
 (P/'awning-c.json').write_text(json.dumps(dict(bbox=cloth.getbbox(),hinge=[0,177],slope=-.43,polygon=[[0,177],[157,109],[173,136],[0,210]])))
 g=ImageDraw.Draw(pic)
 # Wrought iron cafe sconce, amber glazing, filigree and cornice bracket.
 def lantern(x,z,s=1):
  X,Y=fac(x,z)
  def q(pts,w,n=1):stroke(g,[(X+a*s,Y+b*s) for a,b in pts],he(w),n)
  def shape(pts,w):poly(g,[(X+a*s,Y+b*s) for a,b in pts],he(w))
  q([(0,0),(0,-14),(3,-17),(8,-16),(10,-12),(9,-9)],'3d3036',2)
  shape([(3,-5),(7,-9),(8,-11),(10,-9),(15,-7),(16,-4)],'46363d')
  shape([(4,-4),(15,-5),(14,7),(10,10),(6,8)],'51383d')
  shape([(6,-3),(10,-3),(10,6),(7,6)],'ffe6a1');shape([(11,-3),(14,-4),(13,5),(11,7)],'ffc96e')
  q([(9,8),(10,11),(11,11)],'49353b',2)
 for x,z,sc in [(8,86,1.15),(186,89,1),(342,83,.86),(451,91,.74)]:lantern(x,z,sc)
 # Bentwood bistro chairs; twin spirals and rounded seats differ in angle.
 def chair(x,y,s,rev=1):
  def pts(arr):return [(x+dx*s*rev,y+dy*s) for dx,dy in arr]
  for dx in [-5,5]:
   stroke(g,pts([(dx,-4),(dx*1.12,2),(dx*1.38,7)]),he('443a43'),max(1,s*1.9))
   stroke(g,pts([(dx,-4),(dx*1.05,0),(dx*1.12,5)]),he('a27a61'))
  oval(g,x,y-5*s,6*s,2.5*s,he('513e42'));oval(g,x,y-6*s,5.6*s,2*s,he('bf9775'))
  for sc,cl in [(1,'59434a'),(.87,'c59971')]:
   stroke(g,pts([(-5,-6),(-8*sc,-14),(-8*sc,-19),(-6*sc,-23),(-2,-24),(2,-23),(5,-18),(6,-9)]),he(cl),max(1,round(1.7*s)))
  stroke(g,pts([(-5,-10),(-5,-15),(-4,-18),(-1,-20),(1,-18),(1,-14),(-1,-13)]),he('a37b60'))
 def table(x,z,s):
  X,Y=fac(x,z);chair(X-15*s,Y,s,-1);chair(X+16*s,Y-7*s,s*.91,1)
  oval(g,X,Y+3*s,7*s,2*s,he('55464a'));stroke(g,[(X,Y-17*s),(X-1,Y+1*s),(X-6*s,Y+3*s)],he('4b4142'),2);stroke(g,[(X,Y-15*s),(X,Y+1*s),(X+5*s,Y+2*s)],he('826e5c'),1)
  oval(g,X,Y-17*s,13*s,4*s,he('644d48'));oval(g,X,Y-19*s,13*s,4*s,he('b18a65'));oval(g,X-2*s,Y-20*s,10*s,2.4*s,he('cfab7e'))
  oval(g,X+4*s,Y-20*s,3*s,1*s,he('efe0bc'));g.rectangle([round(X+3*s),round(Y-25*s),round(X+6*s),round(Y-21*s)],he('e9d4ae'));oval(g,X+6*s,Y-23*s,1,1,he('c2a58a'))
 for x,z,s in [(42,-4,1.09),(110,0,.96),(149,5,.87),(330,2,.85),(463,1,.74)]:table(x,z,s)
 garden=image();g=ImageDraw.Draw(garden)
 for x,w,z in [(-22,42,-5),(178,45,-2),(304,31,-2),(367,51,-3),(545,42,0),(627,35,-1)]:
  pg([(x,z+1),(x+w,z+1),(x+w,z+14),(x,z+14)],he('655457'));band(x,x+w,z+14,he('b59d80'),3)
  for j in range(0,w,10):ln([(x+j,z),(x+j,z+13)],he('8b7870'))
  for k in range(w*4):
   u=r.random()*w;v=r.random()*10;X,Y=fac(x+u,z+16+v)
   oval(g,X,Y,2+r.random()*1.6,1.5+r.random()*1.3,r.choice([he('37463e'),he('49543c'),he('646441'),he('696947')]))
  for k in range(w):
   X,Y=fac(x+r.random()*w,z+19+r.random()*9)
   oval(g,X,Y,r.choice([1,2]),1,r.choice([he('aa5263'),he('c77f76'),he('cc8c77'),he('8b4f67')]))
 garden.save(P/'flowers-c.png',optimize=True)
 (P/'flowers-c.json').write_text(json.dumps(dict(bbox=garden.getbbox(),planterSpans=[[-22,20],[178,223],[304,335],[367,418],[545,587],[627,662]],floorIntercept=303,slope=-.43)))
 pic.save(P/'architecture.png',optimize=True);return pic
def bark():
 pic=image();g=ImageDraw.Draw(pic)
 def limb(path,ws,key,dim=1):
  # Sections are bilaterally modelled. Flat strips follow the growth and separate the cooler back
  # face from the warm triangular shoulder. Branches are never circles drawn in a row.
  rr=random.Random(key); verts=[]
  for i,(x,y) in enumerate(path):
   p0=path[max(0,i-1)];p1=path[min(len(path)-1,i+1)];a=math.atan2(p1[1]-p0[1],p1[0]-p0[0]);verts.append((x,y,-math.sin(a),math.cos(a),ws[i]))
  def edge(fr):return [(x+nx*w*fr,y+ny*w*fr) for x,y,nx,ny,w in verts]
  cols=['2c2535','403440','55434c','735951','80685c','635057','403746','312e3d']
  thresholds=[-1,-.84,-.63,-.33,-.12,.10,.39,.71,1]
  for j,co in enumerate(cols):poly(g,edge(thresholds[j])+edge(thresholds[j+1])[::-1],patch(he(co),dim))
  for i in range(len(path)-1):
   a,b=verts[i],verts[i+1];length=math.hypot(a[0]-b[0],a[1]-b[1])
   if length<1:continue
   def pos(fr,lat):
    v=[u+(z-u)*fr for u,z in zip(a,b)];return v[0]+lat*v[4]*v[2],v[1]+lat*v[4]*v[3]
   for j in range(int(length*(a[4]+b[4])*.16)):
    frac=rr.random();lat=rr.uniform(-.95,.95);local=(1-frac)*a[4]+frac*b[4]
    w=min(.23,rr.uniform(.8,3.1)/max(1,local));dl=min(.26,rr.uniform(2,11)/length)
    id=min(len(cols)-1,max(0,int((lat+1)*4)))
    cc=patch(he(cols[id]),rr.choice([.79,.89,1.13,1.15,1.23,1.40])*dim)
    poly(g,[pos(frac,lat),pos(max(0,frac-dl*.26),lat+w*.92),pos(max(0,frac-dl*.78),lat+w),pos(max(0,frac-dl),lat+w*.32),pos(max(0,frac-dl*.82),lat-w*.40),pos(max(0,frac-dl*.48),lat-w*.56)],cc)
   # Bark lips twist along the bole. Sparse narrow scars add grain without erasing large light planes.
   if a[4]>8:
    for j in range(int(length*.12)):
     f=rr.uniform(.15,.87);lat=rr.uniform(-.74,.72);w=rr.uniform(.025,.09);dl=rr.uniform(.09,.19)
     stroke(g,[pos(f,lat),pos(f-dl*.55,lat+w),pos(f-dl,lat+w*.35)],patch(he('302633'),rr.uniform(.89,1.20)),1)
 def tree(x,y,s,seed):
  def B(path,ws,id):
   if s<.9:
    twist=-.22 if s<.6 else .22
    path=[(dx*(.71 if s<.6 else .79)+twist*(-dy)+7*math.sin(dy*.021)*(1-abs(dx)/230),dy*(1.06 if s<.6 else 1.02)) for dx,dy in path]
    ws=[n*(.56 if s<.6 else .68) for n in ws]
   limb([(x+dx*s,y+dy*s) for dx,dy in path],[n*s for n in ws],seed+id,1 if s==1 else .96)
  def outline(pts,col):poly(g,[(x+dx*s,y+dy*s) for dx,dy in pts],he(col))
  # Semi-transparent contact ground; hand-shaped spread and stepped contour avoids a floating flat stump.
  for k,al in [(1.08,52),(.94,90),(.73,111)]:
   rr=random.Random(seed+2020)
   pts=[(x+math.cos(j/40*math.pi*2)*s*k*(59+rr.uniform(-5,4))+3*s,y+s*(4+math.sin(j/40*math.pi*2)*k*(8+rr.uniform(-1,2))-.17*math.cos(j/40*math.pi*2)*k*12)) for j in range(40)]
   poly(g,pts,(35,27,40,al))
  # Well-established root plate emerges through the promenade, in six unequal buttresses.
  outline([(-61,7),(-47,0),(-33,-9),(-26,-26),(-18,-39),(14,-37),(28,-18),(41,-8),(55,-5),(58,0),(41,0),(31,6),(13,7),(-12,11),(-26,9),(-40,12),(-49,10)],'373140')
  for i,(dx,dy,w) in enumerate([(-61,9,17),(-46,12,14),(-24,10,11),(59,-5,16),(41,3,17),(30,8,12)]):
   B([(3,-42),(dx*.23,-22),(dx*.53,-7),(dx*.77,dy-2),(dx,dy)],[w,w*.89,w*.52,w*.30,.5],i+31)
  if s==1:
   outline([(-37,4),(-11,-8),(6,-11),(33,-3),(26,4),(10,8),(-20,8)],'4e3f46')
  # Thick fork leans toward street; secondary curves pass behind nearest tree.
  B([(-2,-2),(-4,-21),(3,-49),(13,-72),(16,-94),(11,-119),(3,-143),(-2,-171),(-6,-202)],[34,31,26,24,20,16,12,7,2],2)
  B([(5,-57),(-11,-74),(-33,-87),(-47,-109),(-56,-137),(-70,-150),(-91,-169),(-111,-205)],[21,19,15,12,10,7,4,1],3)
  B([(8,-58),(26,-75),(39,-92),(61,-104),(91,-110),(119,-127),(142,-139),(165,-169)],[19,17,15,13,11,8,5,1.5],4)
  B([(-37,-94),(-66,-103),(-90,-108),(-111,-107),(-134,-117),(-154,-134)],[11,8,6,4.2,2.2,.8],5)
  B([(-58,-138),(-50,-159),(-43,-173),(-46,-193),(-52,-211)],[7,5,4,2,.8],6)
  B([(14,-110),(31,-131),(43,-148),(61,-161),(71,-181),(85,-213)],[12,10,8,5,3,1],7)
  B([(79,-108),(99,-94),(118,-89),(139,-94),(162,-103)],[8,6,4,2,1],8)
  B([(-2,-154),(-27,-163),(-37,-179),(-65,-197)],[8,5,3,1],9)
  # Front roots run OVER the terminal section of the bole, erasing its straight cross-cut at ground level.
  for kk,(x0,dx,dy,ww) in enumerate([(-17,-44,7,9),(-4,-27,10,8),(4,4,5,9),(14,33,2,10),(19,53,-2,7)]):
   B([(x0*.68,-38),(x0,-19),(x0*.39+dx*.35,-5),(dx*.77,dy*.75),(dx,dy)],[ww*.54,ww*.77,ww,ww*.34,.4],133+kk)
  for i in range(21):
   rng=random.Random(seed+i*60);dx=rng.uniform(-155,165);dy=rng.uniform(-192,-120)
   B([(dx*.72,dy*.88),(dx*.82,dy-5),(dx,dy-12),(dx+rng.uniform(-18,18),dy-35)],[2.2,1.7,1,.4],62+i)
 tree(712,106,.54,8229);tree(520,159,.68,5436);tree(250,273,1,9211)
 pic.save(P/'tree-bark.png',optimize=True);return pic
# Independently placed boughs: three trees of different species and five broad groups in the near crown.
# (x, y, halfspan, depth, palette, local rotation anchor x/y as world coordinates)
groups=[(734,13,86,58,2,704,83),(666,38,81,55,2,686,85),
 (540,14,102,58,1,528,102),(465,40,94,63,1,489,110),
 (51,15,105,74,0,116,107),(148,32,112,78,0,191,114),(252,-5,116,70,0,254,111),
 (347,12,130,76,0,300,118),(381,63,79,63,0,301,124),
 (141,92,85,65,0,205,144),(252,68,64,61,0,258,145)]
palettes=[['332a39','544044','794a39','a26131','c78834','daa040','eeae43','f4cb65','f3d990'],
          ['302f37','544237','796033','9e7a2c','c19737','d6ac49','e8c257','f1cf74','efe0a0'],
          ['322336','56283f','782f41','93353f','b84945','cd5147','db6552','e7805e','ed9f72']]
def canopy():
 meta=[]
 for j,(cx,cy,rx,ry,pal,ax,ay) in enumerate(groups):
  rr=random.Random(29991+j*5907);ox,oy=rx+24,ry+20;w,h=ox*2,oy*2
  im=Image.new('RGBA',(w,h));g=ImageDraw.Draw(im)
  xx,yy=np.meshgrid(np.arange(w),np.arange(h));tone=np.full((h,w),-2.);alpha=np.zeros((h,w),bool)
  p=[he(k) for k in palettes[pal]];far=.79 if pal else 1.
  # Hand-shaped crown with interconnected lobes. Smaller fronds dangle off the exposed irregular edge.
  centers=[(-.65,-.14,.41,.57),(-.30,-.40,.46,.51),(.16,-.36,.46,.52),(.55,-.22,.44,.55),
   (-.54,.26,.39,.48),(-.16,.15,.49,.54),(.29,.15,.50,.57),(.63,.18,.36,.42),(.01,.50,.32,.39)]
  lobes=[]
  for i,(u,v,wu,hv) in enumerate(centers):
   lx=ox+rx*(u+rr.uniform(-.13,.13));ly=oy+ry*(v+rr.uniform(-.13,.13))
   rw=rx*wu*rr.uniform(.87,1.11);rh=ry*hv*rr.uniform(.81,1.09)
   ph=rr.uniform(0,6.2);lobes.append((lx,ly,rw,rh,ph))
   dx=(xx-lx)/rw;dy=(yy-ly)/rh;th=np.arctan2(dy,dx);dist=np.sqrt(dx*dx+dy*dy)
   edge=1+.073*np.sin(th*3+ph)+.09*np.cos(th*5-ph)+.056*np.sin(th*9+ph*2)+.032*np.cos(th*19)
   leftlight=.49-.24*dx-.41*dy + .06*np.sin(dx*5+dy*2+ph)
   ripple=.044*np.sin(xx*.095+yy*.114+ph)+.026*np.cos(xx*.213-yy*.079)+.018*np.sin(yy*.26)
   # Deep creases where major limb planes turn; narrow, contiguous gold ridges along the lit side.
   directional=.12*np.cos((xx+cx-ox)*.031+(yy+cy-oy)*.022)
   val=leftlight+ripple+directional
   inside=dist<edge
   if i>=4:
    darkmargin=(dist/(edge+.001)>.83)&(dy>.05);val=val-np.where(darkmargin,.15,0)
   tone[inside]=val[inside];alpha|=inside
  # Deliberate large pools of cool undershade and golden crest; only near tree gets the dramatic contrast.
  X=xx+cx-ox;Y=yy+cy-oy
  if not pal:
   shadow=.19+.16*np.cos(.030*X-.018*Y)+.11*np.sin(.047*Y+.015*X)-.09*np.cos(X*.069+Y*.023)
   tone-=shadow; tone+=.19*np.exp(-((X-84)/63)**2-((Y-61)/52)**2)
  elif pal==2:tone-=.10
  idx=np.clip(np.floor((tone+.15)*7.15),0,8).astype(int)
  mat=np.zeros((h,w,4),dtype=np.uint8);mat[:,:,:3]=np.asarray(p)[idx];mat[:,:,3]=alpha*255;im=Image.fromarray(mat);g=ImageDraw.Draw(im)
  def mark(x,y,s,ag,cc,glint=None,kind=1):
   cs,sn=math.cos(ag)*s,math.sin(ag)*s
   def proj(u,v):return (x+u*cs-v*sn,y+u*sn+v*cs)
   outline=[(-1,-.05),(-.61,-.32),(-.40,-.30),(-.12,-.80),(.10,-.36),(.45,-.62),(.42,-.17),(.96,-.38),(.61,.13),(.40,.53),(.03,.36),(-.32,.51),(-.53,.18)] if kind else [(-.96,.1),(-.63,-.33),(-.27,-.51),(.30,-.48),(1,-.20),(.52,.17),(.18,.45),(-.46,.43)]
   poly(g,[proj(u,v) for u,v in outline],cc)
   if glint:stroke(g,[proj(-.52,0),proj(.12,-.09),proj(.46,-.23)],glint)
  # Work in little directional sprays, not a uniform scatter across the plane.
  for k in range(int(rx*ry*.10)):
   lx,ly,rw,rh,ph=rr.choice(lobes);a=rr.uniform(-math.pi,math.pi);r=rr.random()**.60
   bx=lx+rw*r*math.cos(a);by=ly+rh*r*math.sin(a);px=int(bx);py=int(by)
   if not (1<px<w-8 and 1<py<h-8 and alpha[py,px]):continue
   band=idx[py,px];chance=.42 if band<3 else .92
   if rr.random()>chance:continue
   ag=ph*.41+.65*math.sin(a)+rr.uniform(-.65,.65);ccidx=np.clip(band+rr.choice([-1,0,0,1,1,1,2]),0,8)
   for u in range(rr.choice([1,2,2,3])):
    x=bx+u*2.3*math.cos(ag)+rr.uniform(-1.9,1.9);y=by+u*2.2*math.sin(ag)+rr.uniform(-1.4,1.4)
    size=(rr.uniform(2.3,4.65)+.45*(u==0))*far
    ink=patch(p[ccidx],rr.uniform(.95,1.055))
    mark(x,y,size,ag+rr.uniform(-.29,.29),ink,p[min(8,ccidx+1)] if (size>3.4 and band>=2 and rr.random()<.53) else None,pal!=1)
  for k in range(int(rx*1.8)):
   lx,ly,rw,rh,ph=rr.choice(lobes);a=rr.uniform(0,math.pi*2)
   edge=1+.073*math.sin(a*3+ph)+.09*math.cos(a*5-ph)+.056*math.sin(a*9+ph*2)+.032*math.cos(a*19);rad=edge*rr.uniform(.96,1.13)
   x=lx+rw*rad*math.cos(a);y=ly+rh*rad*math.sin(a)
   u=int(lx+rw*edge*.92*math.cos(a));v=int(ly+rh*edge*.92*math.sin(a))
   if not (0<=v<h and 0<=u<w):continue
   k0=int(idx[v,u]);mark(x,y,rr.uniform(2.2,4)*far,ph+math.sin(a),p[min(8,max(0,k0+rr.choice([-1,0,1])))],None,pal!=1)
  box=im.getbbox();l,t,r,b=box;tile=im.crop(box);nx=cx-ox+l;ny=cy-oy+t
  fn=f'canopy-c-{j:02}.png';tile.save(P/fn,optimize=True);meta.append(dict(png=fn,x=nx,y=ny,w=r-l,h=b-t,px=ax-nx,py=ay-ny))
 (P/'canopy-c.json').write_text(json.dumps(meta,separators=(',',':')));return meta
if __name__=='__main__':
 a=arch();bk=bark();groups_meta=canopy();preview=Image.new('RGBA',(W,H),(62,66,83));preview.alpha_composite(a)
 for f in ('awning-c.png','flowers-c.png'):
  path=P/f
  if path.exists():preview.alpha_composite(Image.open(path))
 preview.alpha_composite(bk)
 for m in groups_meta:preview.alpha_composite(Image.open(P/m['png']),(m['x'],m['y']))
 preview.convert('RGB').save('/tmp/leaf-c-trees.jpg',quality=95)
