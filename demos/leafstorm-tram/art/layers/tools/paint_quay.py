"""C original: layered dusk water, hand-built masonry, skiff, rope; no external pixels used."""
from pathlib import Path
import json,math,random,hashlib
import numpy as np
from PIL import Image,ImageDraw,ImageFilter
from scipy import ndimage
here=Path(__file__).resolve().parents[2];out=here;qa=here/'layers/qa';qa.mkdir(exist_ok=True,parents=True)
W,H=960,540
yy,xx=np.indices((H,W)); rr=random.Random(169813); rg=np.random.default_rng(4843)
def coast(x):return 737-.54*x
def color(*v):return tuple(int(np.clip(x,0,255)) for x in v)
def colv(c,k=1,off=0):return color(*(x*k+off for x in c))
def gamut(lut,pos):
 st=np.array([i[0] for i in lut]);rgb=np.array([i[1] for i in lut]);return np.stack([np.interp(pos,st,rgb[:,i]) for i in range(3)],axis=-1)
def fnoise(ys,xs):
 z=ndimage.gaussian_filter(rg.standard_normal((H,W)),(ys,xs),mode='reflect');return (z-z.mean())/z.std()
def masklayer(img,matte):
 a=np.array(img.convert('RGBA'));a[:,:,3]=(a[:,:,3].astype(float)*matte).astype('uint8');return Image.fromarray(a)
def shi(x):return 1.30*math.sin(x*.029)+.78*math.sin(x*.082)+.39*math.sin(x*.22)
def rgba():return Image.new('RGBA',(W,H))
def renderwater():
 d=yy-coast(xx);edge=np.clip(d/38,0,1);plume=np.exp(-((xx-(830+.09*(yy-390)))/126)**2)
 # Three spatial scales of oblique subsurface reflections and broad water folds: warm navy, petrol, blue-green.
 p=fnoise(10,39)*.128+fnoise(4,20)*.082;field=.38+.12*edge+.105*plume+p
 wav=np.sin(yy*.27+xx*.017+fnoise(6,53)*1.98)
 field+=.055*wav+.021*fnoise(1.25,12)+.018*np.sin(yy*.12+xx*.037+fnoise(6,32)*2)
 lut=[(-.15,(15,28,45)),(.04,(23,37,58)),(.22,(31,42,69)),(.39,(36,53,75)),(.54,(36,65,83)),(.73,(43,78,92)),(.9,(57,91,102)),(1.1,(74,103,108))]
 arr=gamut(lut,field);v=fnoise(.4,2.3);arr+=v[:,:,None]*.65
 water=Image.fromarray(np.uint8(np.clip(arr,0,255))).convert('RGBA');layer=rgba();g=ImageDraw.Draw(layer)
 # A limited family of painterly patches, short marks clustered on the shoulders of wide wave bodies,
 # each directional light stroke with a shaded reflected belly (not a field of outlines).
 for i in range(1620):
  x=rr.uniform(345,995);y=rr.uniform(220,562);depth=y-coast(x)
  if depth<-4:continue
  s=min(1,max(0,depth/120));width=rr.uniform(4,22)*(1+s*.6)
  if i%9==0:width*=1.85
  h=rr.uniform(.55,2.4)*(1+s*.3);sl=rr.uniform(-.085,.065);dlt=rr.uniform(-2,2)
  ix,iy=max(0,min(959,int(x))),max(0,min(539,int(y)));c=arr[iy,ix];a=rr.uniform(.65,1.3)
  dark=i%5 in [0,1];stroke=(c*np.array([.79,.82,.91]) if dark else c+np.array([9,13,14])*a)
  pts=[(x-width*.5,y),(x-width*.20,y-h*.5),(x+width*.18,y+dlt),(x+width*.46,y+sl*width-.1),(x+width*.14,y+h+dlt),(x-width*.15,y+h*.8)]
  g.polygon(pts,fill=(*color(*stroke),rr.randrange(85,186)))
 water=Image.alpha_composite(water,layer)
 # Composed groups of angular water folds. Pair a cold ink trough with one turning plane;
 # let whole swaths of distant water breathe between them.
 marks=rgba();m=ImageDraw.Draw(marks);rs=random.Random(7714)
 for cx,cy,count,spread in [(685,480,15,64),(800,410,19,52),(920,390,14,48),(875,509,19,80)]:
  for j in range(count):
   dx=rs.gauss(0,spread*.56);x=cx+dx;y=cy+rs.gauss(0,8.3)-dx*.09;ww=rs.uniform(13,43)
   if j<3:ww*=1.58
   hh=rs.uniform(.75,2.1)*(1.3 if j<4 else 1)
   k=rs.choice([-1,1]);px=lambda u,v:(x+u*ww,y+v*hh+u*ww*.035*k)
   knots=[px(-.63,0),px(-.3,-.2),px(.08,-.95),px(.23,-1.1),px(.52,-.45),px(.29,-.23),px(.04,.60),px(-.28,.6)]
   m.polygon(knots,fill=rs.choice([(20,39,61,148),(22,42,60,204),(24,45,65,195),(28,44,68,164)]))
   if j%3!=1:
    body=[px(-.28,.76),px(.02,.24),px(.22,-.78),px(.52,-.39),px(.26,-.12),px(.03,.9),px(-.19,1.08)]
    m.polygon(body,fill=rs.choice([(66,98,109,160),(77,105,114,130),(52,90,104,184),(78,112,117,143)]))
    if j%4==0:m.line([px(.11,-.36),px(.22,-.74),px(.32,-.65)],fill=(102,137,139,160),width=1)
 water=Image.alpha_composite(water,marks)
 # Subtle copper from the quay and the interstitial dark toe along its foot.
 shade=rgba();g=ImageDraw.Draw(shade)
 for i in range(430):
  x=rr.uniform(355,985);depth=rr.uniform(16,37);y=coast(x)+depth;w=rr.uniform(4,20);a=int(44*np.exp(-(depth-19)**2/120))
  g.ellipse((x-w/2,y-1,x+w/2,y+rr.uniform(.2,2)),fill=(128,83,70,a))
 water=Image.alpha_composite(water,shade);return masklayer(water,(yy>=coast(xx)-3))
def lights():
 lay=rgba();glow=rgba();dg=ImageDraw.Draw(glow);draw=ImageDraw.Draw(lay)
 for j,x0 in enumerate([467,609,744,921]):
  y0=coast(x0)+19;length=[54,87,68,91][j]
  for k in range(length):
   if rr.random()<.46:continue
   u=k/length;y=y0+k;cx=x0+.13*k+4*math.sin(k*.14+j)
   w=(2.5+u*12)*rr.uniform(.25,1.3);xx2=cx+rr.gauss(0,1.1+2*u)
   if rr.random()<.3:xx2+=rr.choice([-1,1])*rr.uniform(4,13)
   lum=rr.uniform(.25,1)*(1-u*.79)
   c=rr.choices([(233,173,89),(191,123,72),(150,100,75),(217,154,94),(240,192,115)],[1,3,3,4,1])[0]
   a=int(24+156*lum);draw.polygon([(xx2-w,y),(xx2-.23*w,y-.6),(xx2+w*.4,y),(xx2+w*.9,y+.4),(xx2+.15*w,y+1.15)],fill=(*c,a))
   if lum>.57:dg.line([(xx2-w,y),(xx2+w,y)],fill=(247,168,70,int(lum*43)),width=4)
 # Broken, concentrated gold spines. Only a handful of brush hits reach the high-value core.
 for j,x0 in enumerate([467,609,744,921]):
  rs=random.Random(482+j);start=coast(x0)+19
  for k in [0,2,4,7,9,14,15,21,26,27,35,43,49,61,71]:
   if j==0 and start+k>H-1:continue
   y=start+k;u=k/75;cx=x0+.13*k+3.1*math.sin(k*.16+j)+rs.uniform(-1.2,1.2)
   w=(1.4+u*5.8)*rs.uniform(.60,1.15)
   c=(255,201,109) if k<25 else (231,174,95);al=int(228-106*u)
   draw.polygon([(cx-w,y),(cx-.18*w,y-.5),(cx+.90*w,y),(cx+.6*w,y+.7),(cx-.2*w,y+1)],fill=(*c,al))
   dg.line([(cx-w-1,y),(cx+w+1,y)],fill=(244,158,67,74),width=3)
   if k in [4,9,21,35]:draw.line([(cx-1,y),(cx+1,y)],fill=(255,223,156,229))
 return masklayer(Image.alpha_composite(glow.filter(ImageFilter.GaussianBlur(2.3)),lay),(yy>=coast(xx)+12))
def masonry():
 lay=rgba();d=ImageDraw.Draw(lay)
 # The oblique masonry functions use alongshore x, riverward depth. Darkness and erosion grow toward water.
 def at(x,z):return (round(x),round(coast(x)+z))
 def pg(knots,c):d.polygon([at(x,z) for x,z in knots],fill=c)
 def ln(knots,c,w=1):d.line([at(x,z) for x,z in knots],fill=c,width=w)
 pg([(345,-1),(965,-1),(965,19),(345,22)],(49,45,55,255))
 face=[(73,61,65),(86,67,69),(89,68,67),(79,69,73),(90,72,74),(83,67,70),(95,72,63),(73,61,71),(74,61,62)]
 for j in range(2):
  x=319-rr.uniform(0,25)
  while x<969:
   size=rr.uniform(22,39)*(1.13 if j else 1);x2=x+size;aa=x+rr.uniform(1,2.1);bb=x2-rr.uniform(.6,2.1)
   z0=(3 if j==0 else 11)+rr.uniform(-1.1,.8);z1=(11 if j==0 else 19)+rr.uniform(-1.8,1.7)
   c=rr.choice(face);cc=colv(c,rr.uniform(.91,1.14));pts=[(aa+2,z0),(bb-2,z0-1),(bb,z0+1),(bb-.3,z1-1),(bb-3,z1+.2),(aa,z1),(aa-.5,z0+3)]
   pg(pts,(*cc,255));ln(pts[:2],(*colv(cc,1.19,2),255));ln(pts[3:5],(*colv(cc,.73),255))
   # individual tool cuts, diagonal chisel; sparse lichen glints along mortar (not a repeated tiling).
   for _ in range(int(size*.48)):
    xx=rr.uniform(aa+1,bb-2);zz=rr.uniform(z0+1,z1-.6);ww=rr.uniform(.7,3.9)
    ln([(xx,zz),(min(bb-1,xx+ww),zz+rr.choice([-1,-.5,0,1]))], (*colv(cc,rr.uniform(.77,1.28)),255))
   if j and rr.random()<.3:ln([(aa+.3,z1-1),(aa+rr.uniform(3,8),z1+1)],(60,62,60,255))
   x=x2
 # Coping slabs have long top faces, chipped noses and individual warm bevels.
 x=332
 cap=[(152,117,94),(164,129,107),(149,126,115),(153,113,90),(165,133,110),(146,119,101),(139,114,107),(151,125,110)]
 while x<980:
  wid=rr.uniform(27,52);end=x+wid;c=rr.choice(cap);diag=rr.uniform(4,8)
  pg([(x,-5),(end,-5),(end+diag,1),(x+diag,1)],(*c,255));pg([(x+diag,1),(end+diag,1),(end+diag-.5,4),(x+diag+1,4)],(*colv(c,.71),255))
  if rr.random()<.85:ln([(x+diag+1,1),(end+diag-rr.uniform(3,13),1)],(*colv(c,1.18,7),255))
  ln([(x,-5),(x+diag,1),(x+diag+1,4)],(88,72,75,255))
  for _ in range(9):
   a=rr.uniform(x+4,end-2);z=rr.uniform(-4,.6);ln([(a,z),(a+rr.uniform(1,3),z+rr.uniform(-.7,.4))],(*colv(c,rr.uniform(.88,1.13)),255))
  x=end
 # Intermittent crevices at the water-line and a narrow undulating lap.
 for i in range(70):
  x=rr.uniform(350,960);z=19+shi(x)*.55;ln([(x,z),(x+rr.uniform(3,14),z+rr.uniform(-1,1))],rr.choice([(69,64,69,220),(52,61,68,160),(110,104,96,170)]))
 return lay
def dock():
 # A modest floating timber landing, built from foreshortened full boards, its shadow behind the feet.
 lay=rgba();d=ImageDraw.Draw(lay)
 a=np.array([807.,coast(807)+2.]);u=np.array([.85,.52]);v=np.array([-.84,.39])
 def P(x,y,h=0):return tuple((a+x*u+y*v+np.array([0,h])).round().astype(int))
 def poly(points,c):d.polygon([P(*p) for p in points],fill=c)
 def ln(points,c,w=1):d.line([P(*p) for p in points],fill=c,width=w)
 # Two piles on the water side and mooring post.
 for x,y in [(5,-8),(31,6),(56,-9),(58,9)]:
  xx,tt=P(x,y);dd=10 if x>30 else 11;d.polygon([(xx-2,tt-4),(xx+2,tt-4),(xx+2,tt+dd),(xx,tt+dd+2),(xx-2,tt+dd)],fill=(60,46,50,255));d.line([(xx-1,tt),(xx-1,tt+dd-3)],fill=(112,75,60,255))
 # Slightly arched gangplank with ribbed near edge.
 poly([(0,9,-3),(61,9,-3),(61,9,2),(0,9,3)],(89,63,57,255));poly([(61,-9,-3),(61,9,-3),(61,9,2),(61,-9,1)],(74,55,58,255))
 for x in np.arange(0,60,4.55):
  bump=-3.5-3.0*math.sin(math.pi*(x+2)/61);c=rr.choice([(113,88,78),(132,104,87),(116,92,83),(128,97,83),(109,88,81)])
  poly([(x,-9,bump),(x+4.3,-9,bump),(x+4.3,9,bump),(x,9,bump)],(*c,255));ln([(x+.6,-8,bump),(x+.6,7,bump)],(*colv(c,.72),255));ln([(x+1.7,-4,bump),(x+1.7,rr.uniform(2,8),bump)],(*colv(c,1.12),255))
 for x,y in [(1,9),(56,-9),(58,9)]:
  xx,y0=P(x,y,-3);hh=8 if x>40 else 12
  d.rectangle((xx-1,y0-hh,xx+1,y0),fill=(82,61,53,255));d.line((xx-1,y0-hh+1,xx-1,y0-2),fill=(167,119,82,255));d.ellipse((xx-2,y0-hh-1,xx+1,y0-hh+1),fill=(193,143,104,255))
 return lay
def skiff():
 # Local hand-painted hull. Coordinate x measures fore-to-aft; lateral t is the isometric half-beam.
 lay=rgba();d=ImageDraw.Draw(lay);cx,cy=895,335
 half=[(-46,0),(-38,5.3),(-28,8.5),(-12,10),(9,10.1),(27,8.4),(40,4.3),(46,0)]
 def P(x,t,h=0):return (round(cx+x-t*.30),round(cy+x*.25+t*.76+h))
 def hz(x):return np.interp(x,[i[0] for i in half],[i[1] for i in half])
 def depth(x):return 3.8+3*(1-abs(x/46)**1.4)
 def poly(p,c):d.polygon([P(*z) for z in p],fill=c)
 def ln(p,c,w=1):d.line([P(*z) for z in p],fill=c,width=w)
 ring=[(x,-b,0) for x,b in half]+[(x,b,0) for x,b in reversed(half)]
 # lower visible hull, honey sheer and shadow below gunwale.
 poly([(x,-b,0) for x,b in half]+[(x,b,depth(x)) for x,b in reversed(half)],(62,43,44,255))
 for i in range(len(half)-1):
  x0,b0=half[i];x1,b1=half[i+1];c=[(113,65,49),(137,79,56),(128,72,54),(112,64,53),(104,60,53),(118,70,56),(128,73,53)][i]
  poly([(x0,b0,0),(x1,b1,0),(x1,b1,depth(x1)),(x0,b0,depth(x0))],(*c,255))
  for z in [2,4]:ln([(x0,b0,z),(x1,b1,z)],(*colv(c,.77 if z==4 else 1.11),255))
 poly(ring,(130,93,67,255))
 inner=[(x,-b*.72,0.35) for x,b in half[1:-1]]+[(x,b*.73,.35) for x,b in reversed(half[1:-1])]
 poly(inner,(66,50,51,255))
 for f in [-.55,-.26,0,.29,.55]:
  ln([(x,b*f,2) for x,b in half[1:-1]],rr.choice([(85,61,55,255),(98,69,53,255),(86,66,60,255)]))
 for x in [-27,-5,22]:
  b=hz(x);poly([(x-2,-b*.76,-.7),(x+2.3,-b*.76,-.7),(x+2.3,b*.76,-.7),(x-2,b*.76,-.7)],(153,106,75,255));ln([(x-2,-b*.74,-1.3),(x-2,b*.70,-1.3)],(193,141,95,255))
 # Rolled indigo canvas and a single ash oar, not a passenger or a lamp.
 poly([(27,-3,-.2),(36,-1,-.5),(34,3,-1),(26,3,-1.8)],(63,72,74,255));ln([(26,1,-1.8),(34,1,-1.4)],(102,106,97,255))
 ln([(-22,-4,-1.5),(18,4,-1.8)],(164,128,91,255));poly([(16,3,-2),(23,4,-2),(25,5.8,-2),(16,4.8,-2)],(170,122,78,255))
 ln([(x,b,-.5) for x,b in half],(220,170,114,255));ln([(x,-b,0) for x,b in half],(188,141,100,255));ln([(x,b,depth(x)) for x,b in half],(36,39,50,255))
 # Sun-worn ash gunwales: bright bow, dark clinker against water, three separated amber catches.
 for x1,x2,sig in [(-39,-26,1),(-12,4,1),(15,31,1),(-19,-6,-1)]:
  ln([(x,sig*hz(x),-.9) for x in np.linspace(x1,x2,9)],(242,195,135,255))
 ln([(x,hz(x),depth(x)-1) for x in np.arange(-28,27,3)],(67,46,43,255))
 for x in [-27,-5,22]:
  ln([(x-.8,-hz(x)*.68,-1.3),(x-.8,-hz(x)*.25,-1.3)],(221,167,107,255))
 return lay
LAMP_X=[467,609,744,921]
LAMP_HEIGHT=[53,49,46,43]
ANCHOR_LIGHTS=[(x,round(coast(x)-7-h)) for x,h in zip(LAMP_X,LAMP_HEIGHT)]
def lamps():
 img=rgba();d=ImageDraw.Draw(img)
 for i,((x,lc),h) in enumerate(zip(ANCHOR_LIGHTS,LAMP_HEIGHT)):
  y=round(coast(x)-7);dark=(47,44,47,255);metal=(76,65,65,255);lit=(139,111,80,255)
  # short hexagonal cast footing, elongated shaft and stepped collar.
  d.polygon([(x-5,y-2),(x-2,y-4),(x+4,y-4),(x+6,y-1),(x+2,y+1),(x-4,y+1)],fill=(73,64,63,255))
  d.line([(x-5,y-2),(x-1,y-3),(x+2,y-3)],fill=(143,118,94,255))
  d.polygon([(x-3,y-3),(x-2,y-10),(x-1,y-13),(x+2,y-13),(x+3,y-4)],fill=metal)
  d.line([(x-1,y-10),(x-1,lc+6)],fill=lit,width=2);d.line([(x+1,y-9),(x+1,lc+5)],fill=dark,width=2)
  for o,wide in [(7,3),(12,3),(15,2),(h-7,3)]:
   d.line([(x-wide,y-o),(x+wide,y-o)],fill=metal,width=2);d.point((x-wide,y-o),fill=lit)
  # Tapered four-pane lantern: shaded side pane + two incandescent amber planes.
  top=lc-7;bottom=lc+6
  d.polygon([(x-5,top+2),(x+5,top+2),(x+3,bottom),(x-3,bottom)],fill=dark)
  d.polygon([(x-4,lc-4),(x-1,lc-5),(x-1,lc+3),(x-2,lc+4)],fill=(249,193,102,255))
  d.polygon([(x,lc-5),(x+4,lc-4),(x+2,lc+3),(x,lc+4)],fill=(247,220,144,255))
  d.line([(x,lc-2),(x,lc+2)],fill=(255,235,165,255))
  d.polygon([(x-6,top+2),(x-4,top),(x,top-3),(x+1,top-4),(x+5,top),(x+6,top+2)],fill=(76,62,59,255))
  d.line([(x-5,top+1),(x,top-2)],fill=lit);d.line([(x,top-3),(x,top-5)],fill=dark,width=1)
 return img
def shadow():
 im=rgba();d=ImageDraw.Draw(im)
 p=[(848,331),(867,330),(900,335),(944,346),(946,353),(925,356),(896,352),(868,344)]
 d.polygon(p,fill=(10,19,32,101));im=im.filter(ImageFilter.GaussianBlur(2.2));d=ImageDraw.Draw(im)
 for i in range(18):
  t=rr.uniform(0,1);x=850+t*88;y=335+17*t+rr.uniform(0,3);w=rr.uniform(4,13);d.line([(x,y),(x+w*.6,y),(x+w,y-.5)],fill=rr.choice([(30,44,62,120),(72,87,94,96),(79,87,94,74)]))
 return im
def rope():
 im=rgba();d=ImageDraw.Draw(im);starts=[(850,324),(851,326),(852,328),(853.3,328.6),(854.5,327.5),(856.5,325.4)]
 d.line(starts,fill=(52,47,47,255),width=2);d.line([(x,y-.4) for x,y in starts],fill=(132,108,80,255),width=1)
 return im
def cut(im,name,anchor,method='crop'):
 bounds=im.getbbox()
 if not bounds:raise RuntimeError(name+' blank')
 x0,y0,x1,y1=bounds
 crop=(x0,y0,x1,y1) if method=='crop' else (0,0,W,H)
 im.crop(crop).save(out/name,optimize=True)
 return {'file':name,'x':crop[0],'y':crop[1],'w':crop[2]-crop[0],'h':crop[3]-crop[1],'anchorGlobal':list(anchor),'anchorLocal':[anchor[0]-crop[0],anchor[1]-crop[1]],'actualBBox':list(bounds)}
def stack(seq,bg=(40,43,46,255),offset=0):
 img=Image.new('RGBA',(W,H),bg)
 for nm,im in seq:
  if offset and nm in ['boat','rope','boatShadow']:
   dx,dy=offset if nm=='boat' else (offset[0]//2,offset[1]//2);img.alpha_composite(im,(dx,dy))
  else:img=Image.alpha_composite(img,im)
 return img
if __name__=='__main__':
 water=renderwater();refl=lights();wall=masonry();landing=dock();lamp=lamps();boat=skiff();sh=shadow();line=rope()
 combinedWall=Image.alpha_composite(wall,landing);seq=[('water',water),('reflection',refl),('boatShadow',sh),('wall',combinedWall),('lamps',lamp),('rope',line),('boat',boat)]
 meta={'version':'C waterfront / original paint','canvas':[960,540],'coast':'y = 737 - 0.54*x','lampCenters':ANCHOR_LIGHTS,'boatTether':{'dock':[850,324],'bow':[856.5,325.4]},'files':{}}
 for nm,img,an,method in [('cwater.png',water,(0,0),'full'),('cquay.png',combinedWall,(0,0),'full'),('cboat.png',boat,(895,335),'crop'),('clampps.png',lamp,(0,0),'full'),('cwaterlight.png',refl,(0,0),'full'),('cboatshadow.png',sh,(895,341),'crop'),('cboatrope.png',line,(850,324),'crop')]:
  meta['files'][nm]=cut(img,nm,an,method)
 # Keep pure wall and dock separable for any later design/variation.
 wall.save(qa/'quay-masonry.png');landing.save(qa/'quay-separate-dock.png');base=stack(seq[:2]);posed=stack(seq);extreme=stack(seq,offset=(9,-5))
 empty=stack([item for item in seq if item[0] not in ['boat','boatShadow','rope']]);empty.save(qa/'waterfront-clean.png');posed.save(qa/'waterfront-assembled.png');extreme.save(qa/'waterfront-extreme.png')
 # Independently reload the actual cropped PNGs at the manifest geometry and neutral-pose compare.
 re=Image.new('RGBA',(W,H),(40,43,46,255))
 for fn in ['cwater.png','cwaterlight.png','cboatshadow.png','cquay.png','clampps.png','cboatrope.png','cboat.png']:
  r=meta['files'][fn];re.alpha_composite(Image.open(out/fn).convert('RGBA'),(r['x'],r['y']))
 delta=abs(np.array(re).astype(int)-np.array(posed).astype(int));assert delta.max()==0
 meta['qa']={'reconstructedRestPoseMaxAbsoluteChannelError':int(delta.max()),'originalSourcePixelsFromPriorBuildOrReference':False,'extremeBoatOffset':[9,-5]}
 (out/'cwaterfront.json').write_text(json.dumps(meta,indent=2,ensure_ascii=False))
 # Contact sheet is focused on the rendered waterfront: empty versus neutral versus motion at a common zoom.
 region=(505,215,960,535);frames=[('01 / Original independent composite',posed),('02 / Boat OFF - complete clean underlying water',empty),('03 / Extreme independent shift (+9,-5)',extreme),('04 / Independent water, without masonry/boat',base)]
 sheet=Image.new('RGB',(2*455,2*(320+20)),(22,27,35));dd=ImageDraw.Draw(sheet)
 for k,(s,im) in enumerate(frames):
  x=(k%2)*455;y=(k//2)*(320+20);sheet.paste(im.crop(region).convert('RGB'),(x,y+20));dd.text((x+6,y+3),s,fill=(230,213,178))
 sheet.save(qa/'waterfront-contact.jpg',quality=95)
 print(json.dumps(meta,ensure_ascii=False))
