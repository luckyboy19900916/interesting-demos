"""Quayside at dusk, a new raster painting. Five locally designed light pools are painted into irregular block and mortar materials. The engine switches physical groups, never a source frame."""
from pathlib import Path
from PIL import Image,ImageDraw
import numpy as np, math, random
p=Path(__file__).resolve().parent;W,H=960,540
Y,X=np.mgrid[:H,:W];X=X.astype(float);Y=Y.astype(float);R=np.random.default_rng(33517)
smooth=lambda x:np.clip(x,0,1)**2*(3-2*np.clip(x,0,1))
def noise(nx,ny):return np.asarray(Image.fromarray(np.uint8(R.random((ny,nx))*255)).resize((W,H),Image.Resampling.BICUBIC),float)/255
def shade(a,b,t):return np.asarray(a)[None,None,:]+(np.asarray(b)-np.asarray(a))[None,None,:]*np.clip(t,0,1)[:,:,None]
def mixture(a,b,t):return a+(b-a)*np.clip(t,0,1)[:,:,None]
def glade(cx,cy,wx,wy,sl=.22):return np.exp(-((X-cx-(Y-cy)*sl+.11*wy*np.sin(Y*.025+.4))/wx)**2-((Y-cy)/wy)**2)
# Several deliberate broad reflections, with resting negative space on the tree side of the street.
coarse=noise(12,9);mid=noise(49,29);dabs=noise(137,127);stri=noise(46,250);fine=R.random((H,W))
studio=glade(428,363,160,59,.40)+glade(126,446,111,74,.28)+glade(719,185,120,49,.41)+glade(858,99,60,69,.13)
sky=(.31+.45*studio+.23*coarse+.22*mid-.21)
# Stone rows converge along the street, but are cut as old independent setts, not a tidy neon tile grid.
f=Y+.43*X;uv=X*.82-.56*Y
# Hand-set stones are hardly ever square or lined up over many metres. Recut the full surface
# as unequal, offset, squarish Voronoi blocks. The second-closest center defines an individual mortar joint.
uc=(X-.30*Y+5.0*np.sin(Y*.036+X*.011))/16.6;vc=(Y+.205*X+3.7*np.sin(X*.029+Y*.019)+2.2*np.sin(Y*.014-X*.051))/8.5
ci=np.floor(uc).astype(int);cj=np.floor(vc).astype(int);dist=np.full((H,W),99.0);second=dist.copy();sid=np.zeros_like(X);dxx=sid.copy();dyy=sid.copy()
for jy in [-1,0,1]:
 for jx in [-1,0,1]:
  ix=ci+jx;iy=cj+jy;n1=np.mod(np.sin(ix*127.1+iy*311.7)*43758.54,1);n2=np.mod(np.sin(ix*269.5+iy*183.3)*48374.23,1);n3=np.mod(np.sin(ix*93.43+iy*47.27)*38461.43,1)
  dx=uc-(ix+.13+.74*n1);dy=vc-(iy+.15+.70*n2);rr=(np.abs(dx)**3.75+np.abs(dy)**3.75)**(1/3.75);close=rr<dist
  second=np.where(close,dist,np.minimum(second,rr));sid=np.where(close,n3,sid);dxx=np.where(close,dx,dxx);dyy=np.where(close,dy,dyy);dist=np.minimum(dist,rr)
stone=sid;gap=second-dist;seam=1-smooth((gap-.027)/.12);edge=(1-smooth((gap-.05)/.32));wear=noise(169,56)
top=edge*smooth((-dyy+.15)/.45)*(.24+.64*stone)*(.58+.56*wear);left=edge*smooth((-.02-dxx)/.43)*.42
facet=top*.50+left*.22+.08*(mid-.5);worn=(stone-.5)*.25+(dabs-.5)*.062+(fine-.5)*.030
base=shade([27,24,43],[78,80,112],np.clip(sky+facet*.57+worn,0,1))
blue=shade([38,38,75],[119,134,207],.31+.38*mid+.46*stri+.23*facet);blueArea=smooth((studio+.70*coarse+.5*mid-.67)/1.2)*(.47+.50*smooth((stri+dabs*.8-.53)/.83))
base=mixture(base,blue,blueArea*(.59+.48*facet))
# A wine-purple cast in the tree's shadow. It is NOT a golden glow layer and persists when lamps are switched off.
wine=glade(222,332,109,120,-.14)*.35+glade(623,282,118,122,-.18)*.21+glade(908,143,50,95)*.25
base=mixture(base,shade([56,34,59],[106,69,87],mid*.75),wine*.54)
base=mixture(base,shade([27,25,42],[85,79,113],sky*.57+stone*.35),np.clip(seam*(.39+.46*(1-blueArea)),0,.82))
# Hand-placed dark limbed cast shapes from the tree, interrupted by glossy stone edges, not solid black silhouettes.
under=glade(264,310,106,58,.64)*.54+glade(252,420,43,148,.40)*.24+glade(563,191,70,47,.21)*.32
base*=1-(under*(.4+.32*coarse)*(1-.54*top))[:,:,None]
front=303-.43*X;shore=737-.54*X;gate=smooth((Y-front-17)/10)*smooth((shore-Y-4)/8)
# All ground generated, including hidden areas. Sockets avoid empty holes when the tree is toggled.
base=base*(.88+.18*mid+.10*facet)[:,:,None];night=np.uint8(np.clip(base,0,255));im=Image.fromarray(night,'RGB');d=ImageDraw.Draw(im);r=random.Random(830)
# Small groups of mineral strokes follow a specific local facet. A few painted, water-worn joints help expose scale.
for i in range(4900):
 x=r.randrange(W);y=r.randrange(H)
 if gate[y,x]<.85 or r.random()>.30+blueArea[y,x]*.6:continue
 length=r.choice([1,2,2,3,4,5,7]);off=r.uniform(.60,1.38);k=np.clip(night[y,x]*off+np.array([1,1,4]),0,255).astype(int);angle=-.39+r.uniform(-.18,.13);poly=[(x,y),(x+length*.66,y+angle*length*.6-.4),(x+length,y+angle*length),(x+1,y+.6)];d.polygon(poly,fill=tuple(k))
# Old iron seams and cobble treatments. Rails are continuous, chamfered bent steel held in a cut channel.
for oy in [-15,15]:
 for dy,wide,col in [(0,6,(30,27,41)),(-.8,3,(77,67,81)),(0,1,(169,161,171)),(1.1,1,(71,71,91))]:
  d.line([(-10,520+.43*10+oy+dy),(970,520-.43*970+oy+dy)],fill=col,width=wide)
 # Dashes are scratches and wet bevels, not a repeated row of screws.
 for _ in range(95):
  x=r.uniform(-5,965);y=520-.43*x+oy-.8;le=r.randrange(2,12);v=r.choice([(165,158,163),(142,146,173),(133,122,135),(199,181,153)]);d.line([(x,y),(x+le,y-.43*le)],v,1)
for x,y in [(115,357),(357,293),(714,123)]:
 # Twin drainage flutes with shadow insets and a lilac-blue rim.
 d.ellipse((x-8,y-4,x+8,y+4),fill=(41,42,56),outline=(94,84,102));d.line([(x-8,y+1),(x+7,y-3)],(57,53,69),2)
 for j in range(-4,6,3):d.line([(x+j-1,y-1),(x+j+2,y+1)],(25,32,48),1)
im.save(p/'pavement-night.png',optimize=True)
# Independent glazing of the painted ground, not an output movie. Shrink vertical columns into a few irregular warm pools.
glass=np.zeros((H,W))
for cx,cy,w,h,sl,a in [(15,379,15,77,.03,1.25),(67,361,24,66,.11,.82),(124,341,18,47,.10,.80),(193,411,8,36,.05,.51),(355,278,24,80,.11,.94),(402,226,21,69,.08,1.32),(427,377,12,54,.16,.63),(512,305,14,56,.11,.85),(646,182,22,49,.23,.67),(752,193,18,57,.17,.68),(883,92,17,61,.11,1.0)]:
 glass+=glade(cx,cy,w,h,sl)*a
# Specular dabs grouped into horizontal broken flecks. Nearby dirt and joints carve negative space in each.
br=.44*stri+.35*noise(55,205)+.25*dabs+.14*stone+.14*top-.24*seam
v=np.clip(glass*gate,0,1.7);s=v*smooth((br-.34)/.44)*(.40+.64*top+.30*stone);hot=np.clip(s,0,1)
warm=shade([184,90,46],[255,230,157],smooth((s-.09)/.91));alpha=np.clip((s*.93)*.91,0,.92)
layer=np.uint8(np.clip(np.concatenate([warm,alpha[:,:,None]*255],axis=2),0,255));Image.fromarray(layer,'RGBA').save(p/'pavement-glints.png',optimize=True)
# Daytime reference from independent material lighting, not a screen-level beige filter.
lum=np.asarray(im).astype(float)@[.2126,.7152,.0722];dl=shade([68,61,64],[183,167,137],np.clip(.18+lum/158+stone*.07+(coarse-.5)*.08,0,1));dl=mixture(dl,shade([94,78,67],[176,139,101],mid),wine*.62);Image.fromarray(np.uint8(np.clip(dl,0,255))).save(p/'pavement-day.png',optimize=True)
print('Painted new night/day wet stones and detachable lamp material.')
