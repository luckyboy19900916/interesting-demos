from pathlib import Path
from PIL import Image
import base64,io,json,random
root=Path(__file__).resolve().parent;art=root/'art';dest=root/'index.html'
files={};m={};descs={'court':'treecourt.png','road':'pavement-night.png','roadDay':'pavement-day.png','stoneLight':'pavement-glints.png','lake':'cwater.png','waterLight':'cwaterlight.png','arch':'architecture.png','bark':'tree-bark.png','quay':'cquay.png','posts':'clampps.png','boat':'cboat.png','boatShadow':'cboatshadow.png','planters':'flowers-c.png','tram':'tram-painted-c.png'}
def put(key,data):files[key]='data:image/png;base64,'+base64.b64encode(data).decode()
for k,n in descs.items():put(k,(art/n).read_bytes())
m['crowns']=[]
for j,a in enumerate(json.loads((art/'canopy-c.json').read_text())):
 k='crown'+str(j);put(k,(art/'evening'/a['png']).read_bytes());m['crowns'].append({**a,'id':k})
aw=json.loads((art/'awning-c.json').read_text());bx=aw['bbox'];a=Image.open(art/'awning-c.png').convert('RGBA').crop(bx);fd=io.BytesIO();a.save(fd,'PNG',optimize=True);put('awning',fd.getvalue());m['awning']={'x':bx[0],'y':bx[1],'hingeY':aw['hinge'][1],'slope':aw['slope']}
water=json.loads((art/'cwaterfront.json').read_text());m['lamps']=water['lampCenters'];b=water['files']['cboat.png'];s=water['files']['cboatshadow.png'];f=water['boatTether'];m['boat']={'cx':b['anchorGlobal'][0],'cy':b['anchorGlobal'][1],'px':b['anchorLocal'][0],'py':b['anchorLocal'][1],'shadow':{'x':s['x'],'y':s['y']},'rope':{'fixed':f['dock'],'local':[f['bow'][0]-b['anchorGlobal'][0],f['bow'][1]-b['anchorGlobal'][1]]}}
R=random.Random(986);fm=json.loads((art/'flowers-c.json').read_text());spans=fm['planterSpans'];m['flowers']=[]
for j in range(53):
 a,b=spans[j%len(spans)];x=R.uniform(a,b);m['flowers'].append([round(x,1),round(fm['floorIntercept']+fm['slope']*x+6+R.uniform(-1.7,2),1),round(R.uniform(5.4,13.4),1)])
m['tram']=json.loads((art/'tram-painted-c.json').read_text());m['assembly']='original digital drawing; underpainted ground, bare building, fixed trunk, independently painted crowns, day/night wet materials, separate water-bank-boat kit and original tram cel'
src=(root/'index.template.html').read_text().replace('/*__ASSETS__*/{}',json.dumps({'metadata':m,'files':files},separators=(',',':'),ensure_ascii=False))
for k,n in [('CSS','style.css'),('AUDIO','audio.js'),('MOTION','motion.js'),('ENGINE','engine.js'),('APP','app.js'),('CTRAM','tram-c.js')]:
 src=src.replace('/*__'+k+'__*/',(root/n).read_text())
assert '/*__' not in src;dest.write_text(src);print('Embedded',len(files),'genuine C paint layers;',len(src.encode()),'bytes')
