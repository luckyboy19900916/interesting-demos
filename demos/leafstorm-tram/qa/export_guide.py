"""Export this project's real 90s interactive guide offline. Its own 7 DOM captions and synth are recorded, never source media."""
from pathlib import Path
import base64,subprocess,hashlib,json,tempfile,os,sys,time,wave
from playwright.sync_api import sync_playwright
root=Path(__file__).resolve().parents[1]; qa=root/'qa'
html=root/'index.html'; target=root/'七章拆解导览.mp4'
CHROME=os.environ.get('CHROME_BIN','/tmp/chromium'); fps=24; duration=90
chap=[(0,12),(12,22),(22,34),(34,46),(46,59),(59,72),(72,90)]
sha=lambda p:hashlib.sha256(p.read_bytes()).hexdigest()
# Main image is unobstructed; the dark mat and two caption lines are outside the original frame.
ASS='''[Script Info]
ScriptType: v4.00+
PlayResX: 960
PlayResY: 540
ScaledBorderAndShadow: yes
YCbCr Matrix: TV.709
WrapStyle: 2

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Title,Noto Sans CJK SC,21,&H00E3EFF8,&H00FFFFFF,&H00141210,&H00141210,-1,0,0,0,100,100,0,0,1,0,0,7,48,18,0,1
Style: Note,Noto Sans CJK SC,16,&H00BBCCCF,&H00FFFFFF,&H00141210,&H00141210,0,0,0,0,100,100,0,0,1,0,0,7,48,18,0,1
Style: Num,Noto Sans CJK SC,14,&H0078BCE9,&H00FFFFFF,&H00141210,&H00141210,-1,0,0,0,100,100,0,0,1,0,0,9,48,48,0,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
'''
stamp=lambda s:f"0:{s//60:02}:{s%60:02}.00"
with tempfile.TemporaryDirectory(prefix='leafguide-') as tmp, sync_playwright() as pw:
 t=Path(tmp); errors=[]; requests=[]; caps=[]; samples=[]; checkpoints={}; th=sha(html)
 b=pw.chromium.launch(executable_path=CHROME,headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 cx=b.new_context(offline=True,viewport={'width':1100,'height':800})
 p=cx.new_page();p.on('pageerror',lambda e:errors.append(str(e)));p.on('request',lambda r:requests.append(r.url) if r.url.startswith(('http:','https:')) else None)
 p.goto(html.resolve().as_uri(),wait_until='load',timeout=60000);p.locator('#splash').wait_for(state='hidden',timeout=60000)
 p.evaluate("""async()=>{await LeafLab.ready;LeafLab.pause();LeafLab.setMode('guide');const fn=LeafAudio.prototype.update;LeafAudio.prototype.update=function(v){window.lastSoundFrame={...v};return fn.call(this,v)}}""")
 for i,(x,y) in enumerate(chap):
  title,note=p.evaluate("""s=>{LeafLab.seek(s);return [chapterName.textContent,chapterText.textContent]}""",x+.1)
  caps.append({'start':x,'end':y,'title':title,'note':note})
  for style,msg,position in [('Title',title,r'{\pos(48,486)}'),('Note',note,r'{\pos(48,514)}'),('Num',f'FIELD NOTES    /    0{i+1} · 07',r'{\pos(912,495)}')]:
   ASS+=f'Dialogue: 0,{stamp(x)},{stamp(y)},{style},,0,0,0,,{position}{msg}\n'
 (t/'captions.ass').write_text(ASS)
 # Cheap, high-quality JPEG transport from the browser. Every frame is the genuine canvas with no inserted stills.
 enc=subprocess.Popen(['ffmpeg','-nostdin','-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24','-vcodec','mjpeg','-i','-','-vf',f"scale=864:486:flags=lanczos:in_range=full:out_range=tv:out_color_matrix=bt709,pad=960:540:48:0:color=0x111b20,setsar=1,ass={t}/captions.ass",'-threads','4','-c:v','libx264','-preset','veryfast','-b:v','1270k','-maxrate','1550k','-bufsize','2700k','-pix_fmt','yuv420p','-profile:v','high','-level:v','3.1','-color_range','tv','-colorspace','bt709','-color_trc','bt709','-color_primaries','bt709',str(t/'silent.mp4')],stdin=subprocess.PIPE)
 try:
  for i in range(duration*fps):
   jpg,snd=p.evaluate("""s=>{LeafLab.seek(s);const v=window.lastSoundFrame;return [document.getElementById('scene').toDataURL('image/jpeg',.972).split(',')[1],[v.time,v.wind,v.tramX,v.tramNear]]}""",i/fps)
   frame=base64.b64decode(jpg);enc.stdin.write(frame);samples.append(snd)
   if i in [int((a+b)*.5*fps) for a,b in chap]:checkpoints[i/fps]=hashlib.sha256(frame).hexdigest()
   if i%(fps*8)==0:print(f'guide frame {i}/{duration*fps}',flush=True)
  enc.stdin.close()
  if enc.wait():raise RuntimeError('Video encode failed')
 finally:
  if enc.poll() is None:enc.kill();enc.wait()
 sound=p.evaluate("""async a=>{
   const sr=48000,N=90*sr,c=new OfflineAudioContext(2,N,sr),e=new LeafAudio();e.state.seed=1984;e.ctx=c;e._init();e.interactive=true;
   const f=i=>{const [time,wind,tramX,tramNear]=a[i];e.update({time,wind,tramX,tramNear,seed:1984,volume:.7,muted:false,playing:true})};
   f(0);const stops=[];for(let i=1;i<a.length;i++)stops.push(c.suspend(i/24));let done=c.startRendering();
   for(let i=1;i<a.length;i++){await stops[i-1];f(i);await c.resume()}const out=await done,s=new Int16Array(N*2);
   for(let ch=0;ch<2;ch++){const a=out.getChannelData(ch);for(let i=0;i<N;i++)s[2*i+ch]=Math.max(-32767,Math.min(32767,Math.round(a[i]*32767*Math.min(1,(N-1-i)/(sr*.32)))));}
   const raw=new Uint8Array(s.buffer),parts=[];for(let i=0;i<raw.length;i+=24000)parts.push(btoa(String.fromCharCode(...raw.subarray(i,i+24000))));return parts;
 }""",samples)
 with wave.open(str(t/'stereo.wav'),'wb') as w:
  w.setparams((2,2,48000,0,'NONE','not compressed'))
  for c in sound:w.writeframesraw(base64.b64decode(c))
 cx.close();b.close()
 if errors or requests:raise RuntimeError(f'Offline run: {errors}, {requests}')
 if len(set(checkpoints.values()))!=7:raise RuntimeError('Distinct chapter keyframes not found')
 out=t/'finished.mp4';subprocess.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(t/'silent.mp4'),'-i',str(t/'stereo.wav'),'-map','0:v','-map','1:a','-c:v','copy','-c:a','aac','-b:a','128k','-movflags','+faststart','-metadata','title=汀岸晚班车 | 七章拆解',str(out)],check=True)
 data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,r_frame_rate,nb_frames,duration,sample_rate,channels,pix_fmt','-of','json',str(out)]))
 print(data,flush=True);v,a=data['streams'];assert(v['width'],v['height'],int(v['nb_frames']),float(v['duration']),v['codec_name'],v['pix_fmt'])==(960,540,2160,90,'h264','yuv420p')
 assert a['codec_name']=='aac' and a['sample_rate']=='48000' and a['channels']==2 and abs(float(a['duration'])-duration)<.03
 import shutil
 shutil.copyfile(out,target)
 (qa/'guide-render.json').write_text(json.dumps({'build':th,'htmlStillCurrent':th==sha(html),'videoSHA256':sha(target),'offline':True,'frames':2160,'chapters':caps,'chapterChecks':checkpoints,**data},ensure_ascii=False,indent=2))
 print(data,flush=True)
