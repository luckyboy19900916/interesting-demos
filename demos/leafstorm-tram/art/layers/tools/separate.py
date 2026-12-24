"""Original-source-only extraction. Source and the matching empty plate must be same size/camera.
A manual contour fences each object's actual footprint. Optional HSV gates split similar adjoining material;
forced contours add dark bark, chips etc; protected contours exclude nearby architecture. A repaint is only
injected where an independent sprite actually owned the pixel. Does not fetch images, clone B or invent hidden plates.
CLI: separate.py master.png manual-contours.json artist-empty.png output-dir
"""
import json,sys
from pathlib import Path
from PIL import Image,ImageDraw
from scipy import ndimage as nd
import numpy as np
def extract(master,recipe,artist_empty,out):
 s=Image.open(master).convert('RGB');e=Image.open(artist_empty).convert('RGB');assert e.size==s.size
 a,b=np.asarray(s),np.asarray(e);cfg=json.loads(Path(recipe).read_text());out=Path(out);out.mkdir(parents=True,exist_ok=True)
 h,w=a.shape[:2];y,x=np.indices((h,w));hue,sat,val=np.asarray(s.convert('HSV')).astype(float).transpose(2,0,1);hue*=360/255;sat/=255;val/=255
 def polygons(ls):
  im=Image.new('L',(w,h));d=ImageDraw.Draw(im)
  for p in ls:d.polygon([tuple(pt) for pt in p],fill=255)
  return np.asarray(im)>0
 covered=np.zeros((h,w),bool);parts=[]
 for obj in reversed(cfg['backToFront']):
  m=polygons(obj['outlines'])
  if obj.get('onlyChanged',False):m&=np.any(a!=b,axis=2)
  if obj.get('hsv'):
   gates=np.zeros((h,w),bool)
   for h0,h1,s0,s1,v0,v1 in obj['hsv']:
    gates|=((hue>=h0)&(hue<=h1) if h0<=h1 else (hue>=h0)|(hue<=h1))&(sat>=s0)&(sat<=s1)&(val>=v0)&(val<=v1)
   if obj.get('dilate',0):gates=nd.binary_dilation(gates,iterations=obj['dilate'])
   m&=gates
  m|=polygons(obj.get('force',[]));m&=~(covered|polygons(obj.get('protect',[])));covered|=m
  if not m.any():continue
  subs=obj.get('lobes',[obj]);owner=np.zeros(hue.shape,int)
  if len(subs)>1:
   scores=[]
   for o in subs:
    cx,cy=o['center'];rx,ry=o.get('radius',[55,55]);scores.append(((x-cx)/rx)**2+((y-cy)/ry)**2-10*polygons(o.get('catchment',[])))
   owner=np.argmin(np.stack(scores),axis=0)
  for i,sp in reversed(list(enumerate(subs))):
   mm=m&(owner==i);sy,sx=np.nonzero(mm)
   if not sx.size:continue
   x0,x1=int(sx.min()),int(sx.max()+1);y0,y1=int(sy.min()),int(sy.max()+1)
   alpha=mm[y0:y1,x0:x1];rgb=a[y0:y1,x0:x1];_,nn=nd.distance_transform_edt(~alpha,return_indices=True);image=Image.fromarray(np.dstack((rgb[tuple(nn)],np.uint8(alpha*255))))
   name=sp['id']+'.png';image.save(out/name);parts.append({'file':name,'x':x0,'y':y0,'anchor':sp['anchor'],'pixels':int(sx.size),'testOffset':sp.get('testOffset',[0,0])})
 # This exact construction keeps uncovered original pixels untouched; only the mask samples the authored repaint.
 base=np.where(covered[...,None],b,a);img=Image.fromarray(base).convert('RGBA');img.save(out/'empty.png');over=img.copy();stress=img.copy();colors=Image.new('RGBA',s.size,(22,28,36,255));parts.reverse()
 for n,p in enumerate(parts):
  fg=Image.open(out/p['file']);ax,ay=p['x'],p['y'];over.alpha_composite(fg,(ax,ay));dx,dy=p['testOffset'];stress.alpha_composite(fg,(ax+dx,ay+dy))
  col=Image.new('RGBA',fg.size,((47+65*n)%180+65,(91+45*n)%180+65,(63+89*n)%180+65,255));col.putalpha(fg.getchannel('A'));colors.alpha_composite(col,(ax,ay))
 check={'extractedPixels':int(covered.sum()),'outsideMaskExact':bool((base[~covered]==a[~covered]).all()),'restPoseMaximumChannelError':int(abs(np.asarray(over.convert('RGB')).astype(int)-a).max()),'parts':parts}
 (out/'anchors.json').write_text(json.dumps(check,indent=2));stress.save(out/'extreme.png');colors.save(out/'parts.png')
 sheet=Image.new('RGB',(w*2,h*2));sheet.paste(s,(0,0));sheet.paste(img.convert('RGB'),(w,0));sheet.paste(colors.convert('RGB'),(0,h));sheet.paste(stress.convert('RGB'),(w,h));sheet.save(out/'contact.jpg',quality=88)
 return check
if __name__=='__main__':print(json.dumps(extract(*sys.argv[1:]),indent=2))
