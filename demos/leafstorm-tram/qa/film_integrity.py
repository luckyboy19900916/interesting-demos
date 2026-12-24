"""Measure decoded archival/mobile streams; verify all frames and stereo signal from finished, playable files."""
from pathlib import Path
import json,hashlib,subprocess
import numpy as np
p=Path(__file__).resolve().parent;r=p.parent
rows=[]
for file in [r/'秋风汀岸-原速成片.mp4',r/'秋风汀岸-手机预览.mp4']:
 data=json.loads(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration,size:stream=codec_name,width,height,pix_fmt,avg_frame_rate,nb_frames,duration,sample_rate,channels','-of','json',str(file)]))
 decoded=subprocess.check_output(['ffmpeg','-loglevel','error','-threads','2','-i',str(file),'-map','0:v','-vf','scale=96:54,format=gray','-f','framemd5','-'])
 fingerprints=[line.decode().split(',')[-1].strip() for line in decoded.splitlines() if line and not line.startswith(b'#')]
 raw=subprocess.check_output(['ffmpeg','-loglevel','error','-i',str(file),'-vn','-acodec','pcm_f32le','-f','f32le','-'])
 samples=np.frombuffer(raw,dtype='<f4').reshape(-1,2);v=samples.astype('float64')
 rms=20*np.log10(np.sqrt(np.mean(v*v,axis=0)));peak=20*np.log10(np.max(abs(v),axis=0))
 secs=[float(20*np.log10(np.sqrt(np.mean(v[i*48000:(i+1)*48000]**2)))) for i in range(12)]
 report={'file':file.name,'sha256':hashlib.sha256(file.read_bytes()).hexdigest(),'bytes':file.stat().st_size,**data,'decoded_frame_count':len(fingerprints),'distinct_96x54_hashes':len(set(fingerprints)),'decoded_audio_peak_dbfs':peak.round(2).tolist(),'decoded_audio_rms_dbfs':rms.round(2).tolist(),'rms_by_second_dbfs':np.round(secs,2).tolist(),'decoded_LR_correlation':round(float(np.corrcoef(v.T)[0,1]),3)}
 assert len(fingerprints)==len(set(fingerprints))==720
 assert (rms>-50).all() and min(secs)>-65 and report['decoded_LR_correlation']<.999
 rows.append(report)
(p/'film-integrity.json').write_text(json.dumps(rows,ensure_ascii=False,indent=2))
print(json.dumps(rows,ensure_ascii=False))
