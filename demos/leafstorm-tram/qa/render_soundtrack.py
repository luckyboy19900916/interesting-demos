"""Re-render film audio from same state, with no external network or audio files."""
from pathlib import Path
from playwright.sync_api import sync_playwright
import numpy as np,json,base64
from scipy.io import wavfile
d=Path(__file__).resolve().parent
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__("os").environ.get("CHROME_BIN","/tmp/chromium"),headless=True,args=['--no-sandbox'])
 p=b.new_page();p.set_content('<canvas id="scene" width="960" height="540"></canvas>')
 p.add_script_tag(path=str(d.parent/'audio.js'));p.add_script_tag(path=str(d.parent/'engine.js'))
 data=p.evaluate("""async()=>{
 if(typeof window.LeafEngine?.windSample !== 'function') throw Error('engine windSample unavailable');
 const sr=48000,N=sr*12,c=new OfflineAudioContext(2,N,sr);
 const e=new LeafAudio();e.state.seed=1984;e.ctx=c;e._init();e.interactive=true;
 const fn=t=>e.update({time:t,seed:1984,wind:LeafEngine.windSample(455,330,t,1984,.78),tramX:LeafEngine.tramX(t)/960,tramNear:LeafEngine.tramNear(t),muted:false,playing:true,volume:.70});
 fn(0);const blocks=[];for(let i=1;i<12*60;i++)blocks.push([i/60,c.suspend(i/60)]);const r=c.startRendering();for(const [t,s] of blocks){await s;fn(t);await c.resume()}
 const out=await r,s=new Int16Array(N*2);for(let j=0;j<2;j++){const a=out.getChannelData(j);for(let i=0;i<N;i++)s[i*2+j]=Math.min(32767,Math.max(-32767,Math.round(a[i]*32767)))}const raw=new Uint8Array(s.buffer);let bin='';for(let i=0;i<raw.length;i+=16000)bin+=String.fromCharCode(...raw.subarray(i,i+16000));return btoa(bin)
 }""")
 a=np.frombuffer(base64.b64decode(data),dtype='<i2').reshape(-1,2); wavfile.write(str(d/'film-48k.wav'),48000,a); print('samples',len(a),'peak',float(abs(a).max()/32768),'RMS',float(np.sqrt(np.mean((a.astype(float)/32768)**2))));b.close()
