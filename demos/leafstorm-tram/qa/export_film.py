"""Re-render the ORIGINAL local scene, not the inspiration footage. CLI needs Python Playwright, Chromium and FFmpeg."""
import argparse,base64,hashlib,json,os,pathlib,subprocess,sys,time
from playwright.sync_api import sync_playwright
q=pathlib.Path(__file__).resolve().parent
root=q.parent
cli=argparse.ArgumentParser()
cli.add_argument("--html",type=pathlib.Path,default=root/"index.html")
cli.add_argument("--audio",type=pathlib.Path,default=q/"film-48k.wav")
cli.add_argument("--output",type=pathlib.Path,default=root/"秋风汀岸-原速成片.mp4")
cli.add_argument("--fps",type=int,default=60)
cli.add_argument("--width",type=int,default=1920)
cli.add_argument("--height",type=int,default=1080)
cli.add_argument("--seconds",type=int,default=12)
cli.add_argument("--chromium",default=os.environ.get("CHROME_BIN","/tmp/chromium"))
a=cli.parse_args()
if not a.html.is_file(): sys.exit("Waiting for self-contained index.html")
if not a.audio.is_file(): sys.exit("Waiting for separately synthesized WAV")
initial_hash=hashlib.sha256(a.html.read_bytes()).hexdigest()
tmp=a.output.with_name(a.output.stem+".rendering.mp4")
selected={round(a.fps*t):t for t in [0,2,4,8,11]}
t0=time.perf_counter()
checks={};errors=[];remotes=[]
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=a.chromium,args=['--no-sandbox','--disable-dev-shm-usage','--allow-file-access-from-files'])
 ctx=b.new_context(offline=True,viewport={'width':1130,'height':780})
 p=ctx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda req:remotes.append(req.url) if req.url.startswith(('http://','https://')) else None)
 p.goto(a.html.resolve().as_uri(),wait_until='load',timeout=60000)
 p.wait_for_function("window.LeafLab && typeof LeafLab.seek==='function' && typeof LeafLab.pause==='function'",timeout=60000)
 p.locator('#splash').wait_for(state='hidden',timeout=60000)
 p.evaluate("async()=>{await LeafLab.pause();await LeafLab.seek(0);}")
 dim=p.locator('#scene').evaluate("c=>[c.width,c.height]")
 if dim!=[960,540]:raise RuntimeError(f"Unexpected internal resolution {dim}")
 # PNG uses no DCT; encode once to yuv420p H.264. Nearest-neighbor preserves source pixel grouping.
 enc=subprocess.Popen(['ffmpeg','-nostdin','-loglevel','error','-y','-f','image2pipe','-framerate',str(a.fps),'-vcodec','png','-i','-','-i',str(a.audio),'-map','0:v:0','-map','1:a:0','-vf',f'scale={a.width}:{a.height}:flags=neighbor,setsar=1','-threads','4','-vcodec','libx264','-preset','veryfast','-crf','17','-pix_fmt','yuv420p','-acodec','aac','-b:a','224k','-ar','48000','-ac','2','-t',str(a.seconds),'-movflags','+faststart',str(tmp)],stdin=subprocess.PIPE)
 try:
  for i in range(a.fps*a.seconds):
   s=p.evaluate("""async t=>{await window.LeafLab.seek(t);return document.querySelector('#scene').toDataURL('image/png').split(',')[1]}""",i/a.fps)
   bs=base64.b64decode(s,validate=True);enc.stdin.write(bs)
   if i in selected:
    at=selected[i];(q/f'film-{at:02d}.png').write_bytes(bs);checks[str(at)]=hashlib.sha256(bs).hexdigest()
   if i%60==0:print(f"frame {i}/{a.fps*a.seconds}; {time.perf_counter()-t0:.1f}s",flush=True)
  enc.stdin.close()
  if enc.wait()!=0:raise RuntimeError("FFmpeg failed")
 finally:
  if enc.poll() is None:enc.kill();enc.wait()
 ctx.close();b.close()
if len(checks)>1 and len(set(checks.values()))<len(checks):raise RuntimeError("At least two sampled frame pixels were identical")
if remotes or errors:raise RuntimeError(f"Offline export got network requests or JS errors: {remotes} {errors}")
ffp=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','stream=index,codec_name,width,height,r_frame_rate,nb_frames,duration,sample_rate,channels,pix_fmt','-of','json',str(tmp)]))
v,au=ffp['streams']
assert (v['width'],v['height'],v['r_frame_rate'],int(v['nb_frames']),float(v['duration']))==(a.width,a.height,f'{a.fps}/1',a.seconds*a.fps,a.seconds)
assert au['codec_name']=='aac' and int(au['sample_rate'])==48000 and au['channels']==2 and abs(float(au['duration'])-a.seconds)<0.04
tmp.replace(a.output)
(q/'film-render.json').write_text(json.dumps({'file':a.output.name,'scene':dim,'offline':True,'source_hash':initial_hash,'source_still_current':hashlib.sha256(a.html.read_bytes()).hexdigest()==initial_hash,'wav_hash':hashlib.sha256(a.audio.read_bytes()).hexdigest(),'sampled_png_sha256':checks,**ffp},indent=2,ensure_ascii=False))
print(ffp,flush=True)
