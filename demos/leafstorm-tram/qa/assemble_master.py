"""Flatten only our own native drawing layers; also retain clean plates underneath every movable object."""
from pathlib import Path
from PIL import Image
import json
p=Path(__file__).resolve().parents[1];a=p/'art';d=a/'layers';d.mkdir(exist_ok=True)
rgba=lambda n:Image.open(a/n).convert('RGBA')
im=rgba('pavement-night.png');im.alpha_composite(rgba('pavement-glints.png'));im.alpha_composite(rgba('treecourt.png'));im.alpha_composite(rgba('cwater.png'));im.alpha_composite(rgba('cwaterlight.png'));im.alpha_composite(rgba('architecture.png'));im.save(d/'underpaint-clean.png',optimize=True)
im.alpha_composite(rgba('awning-c.png'));im.alpha_composite(rgba('flowers-c.png'));im.alpha_composite(rgba('tree-bark.png'));im.save(d/'undercanopy.png',optimize=True)
for k in json.loads((a/'canopy-c.json').read_text()):im.alpha_composite(rgba('evening/'+k['png']),(k['x'],k['y']))
m=json.loads((a/'cwaterfront.json').read_text())['files']
def paste(n):
 b=m[n];im.alpha_composite(rgba(n),(b['x'],b['y']))
paste('cboatshadow.png');paste('cquay.png');paste('clampps.png');paste('cboatrope.png');paste('cboat.png')
im.convert('RGB').save(a/'master-clean.png',optimize=True);im.thumbnail((678,382));im.convert('RGB').save(d/'master-preview.jpg',quality=88);print('Clean original, visible trees, bare ground behind movable tram.')
