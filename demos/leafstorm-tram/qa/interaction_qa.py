"""Team-only offline validation. Usage: python interaction_qa.py path/to/finished.html [output-folder]."""
import json,pathlib,sys,time,hashlib
from playwright.sync_api import sync_playwright
html=pathlib.Path(sys.argv[1]).resolve(); dest=pathlib.Path(sys.argv[2]).resolve() if len(sys.argv)>2 else pathlib.Path(__file__).resolve().parent
dest.mkdir(exist_ok=True,parents=True)
def st(p):return p.locator('#clockRead').inner_text()
def stage(p):
 return hashlib.sha256(p.locator('#scene').evaluate('c=>c.toDataURL("image/png")').encode()).hexdigest()[:15]
def glide(p,sel,val):
 p.locator(sel).evaluate("(e,v)=>{e.value=v;e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}))}",str(val))
def testcase(name,context,b):
 log={'name':name,'ui':{},'remote_requests':[],'errors':[]}
 p=context.new_page(); p.on('pageerror',lambda e:log['errors'].append(str(e)))
 def route(r):
  if r.request.url.startswith(('https://','http://')):log['remote_requests'].append(r.request.url);r.abort();return
  r.continue_()
 p.route('**/*',route);p.goto(html.as_uri(),timeout=35000);p.wait_for_timeout(350)
 p.locator('#splash').wait_for(state='hidden',timeout=16000)
 p.wait_for_timeout(750)
 log['ui']['layout']=p.evaluate('''()=>({width:innerWidth,pageWidth:document.documentElement.scrollWidth,canvas:[scene.clientWidth,scene.clientHeight],title:document.title})''')
 log['initialSoundPressed']=p.locator('#sound').get_attribute('aria-pressed')
 # pause; check no simulation advance. At release a frame may still render; settle.
 a=st(p);p.wait_for_timeout(380);b0=st(p);log['ui']['running']=a!=b0
 p.locator('#play').click();p.wait_for_timeout(180)
 a=st(p);a1=stage(p);p.wait_for_timeout(320)
 log['ui']['pause']={'clockStable':a==st(p),'imageStable':a1==stage(p)}
 glide(p,'#time',3.70);p.wait_for_timeout(280)
 log['ui']['scrub']={'clock':st(p),'pixelsChange':stage(p)!=a1}
 p.locator('#stage').screenshot(path=str(dest/f'{name}-tram.png'))
 for mode in ['compare','guide','lab','film']:
  p.locator(f'[data-mode="{mode}"]').click();p.wait_for_timeout(160)
  log['ui'][f'mode:{mode}']={'selected':p.locator(f'[data-mode="{mode}"]').get_attribute('aria-pressed'),'label':p.locator('#timelineLabel').inner_text(),'chapter':(p.locator('#chapterName').inner_text() or '').strip()[:80]}
 p.locator('[data-mode="lab"]').click();p.wait_for_timeout(160)
 glide(p,'#wind',12);glide(p,'#dusk',23);glide(p,'#volume',33)
 log['ui']['controls']=[p.locator(sel).inner_text() for sel in ['#windOut','#duskOut','#volOut']]
 p.locator('#sound').click();p.wait_for_timeout(250)
 log['ui']['sound_after_enable']=p.locator('#sound').get_attribute('aria-pressed')
 p.locator('#sound').click();p.wait_for_timeout(120)
 log['ui']['sound_after_disable']=p.locator('#sound').get_attribute('aria-pressed')
 before=p.locator('#seed').inner_text();p.locator('#newSeed').click();p.wait_for_timeout(150);log['ui']['seedChanged']=before!=p.locator('#seed').inner_text()
 btn=p.locator('#layerButtons button').first;v=btn.get_attribute('aria-pressed');btn.click();log['ui']['layerToggles']=[v,btn.get_attribute('aria-pressed')];p.locator('#restoreLayers').click()
 log['ui']['layerCount']=p.locator('#layerButtons button').count()
 p.locator('#showNodes').click();p.wait_for_timeout(100);log['ui']['nodesEnabled']=p.locator('#showNodes').get_attribute('aria-pressed')
 p.locator('#sendWind').click();p.wait_for_timeout(100)
 p.locator('[data-mode="film"]').click();p.locator('#reset').click();p.wait_for_timeout(100);log['ui']['resetClock']=st(p)
 p.screenshot(path=str(dest/f'{name}-ui.png'),full_page=True)
 context.close();return log
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__("os").environ.get("CHROME_BIN","/tmp/chromium"),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 vals=[];configs=[('desktop',dict(viewport={'width':1440,'height':900},device_scale_factor=1)),('mobile390',dict(viewport={'width':390,'height':844},device_scale_factor=1,is_mobile=True,has_touch=True))]
 for name,kw in configs:
  try:vals.append(testcase(name,b.new_context(**kw),b))
  except Exception as e:vals.append({'name':name,'testError':str(e)})
 (dest/'interaction-report.json').write_text(json.dumps(vals,indent=2,ensure_ascii=False));print(json.dumps(vals,ensure_ascii=False));b.close()
