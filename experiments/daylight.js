// The artist, calendar, editor and hit tests all use the same room ids and half-open time ranges.
function daylight(store,reduced=false) {
  const levels=[28,27,26],key='practice:daylight:2';
  const fixed=[];
  function add(room,...items){
    for(let j=0;j<items.length;j+=3)fixed.push({room,start:items[j]*60,end:items[j+1]*60,by:items[j+2],name:items[j+2]});
  }
  add(2701,9,10,'Chloe Ye',12.5,13.5,'Felix Ford',15.5,17,'Tara Quinn');
  add(2702,10,11.5,'Grace Shaw',13,14,'Tara Quinn',16,17.5,'Henry Hale');
  add(2703,8,9.5,'Emma Clarke',12,13,'Tara Quinn',14,15,'Grace Shaw',16.5,17.5,'Nora Song');
  add(2706,9.5,10.5,'Henry Hale',11,12,'Lucas Meyer',15,16.5,'Emma Clarke',18,20,'June Lin');
  add(2707,9,10.5,'Daniel Chen',13.5,15,'Lucas Meyer',17,18,'Chloe Ye');
  add(2601,9,12,'Lucy Li',14,15.5,'Noah Bell',17,18.5,'Henry Hale');
  add(2602,9.5,11,'June Lin',13,15.5,'Nora Song',16,17.5,'Emma Clarke');
  add(2603,8.5,10.5,'Nora Song',11,12.5,'Grace Shaw',13,14.5,'June Lin',16,17,'Tara Quinn');
  add(2604,9.5,11.5,'Chloe Ye',14,15,'Felix Ford',17,18,'Noah Bell');
  add(2605,10,12,'Henry Hale',13.5,14.5,'Chloe Ye',16.5,17.5,'Daniel Chen');
  add(2801,9,10.5,'Chloe Ye',11.5,12.5,'Henry Hale',14.5,16.5,'Felix Ford');
  add(2802,9.5,11.5,'Emma Clarke',13.5,14,'Chloe Ye',15.5,17,'Daniel Chen');
  add(2803,10,12.5,'Lucas Meyer',14,16,'Ria Shah',18,19,'Tara Quinn');
  add(2804,9,10,'Grace Shaw',11,12.5,'Nora Song',15,17.5,'Henry Hale');
  let mine=[],local=!!store;
  try{mine=JSON.parse(store?.getItem(key)||'[]');}catch{local=false;}
  const state={floor:27,day:0,minute:570,selected:-1,span:60,playing:false,phase:'wide',age:0,note:'',title:'Team sync',by:'Nina',jump:-1,later:null};
  const s=state;
  const clock=m=>String(Math.floor(m/60)).padStart(2,'0')+':'+String(Math.floor(m%60)).padStart(2,'0');
  const calendar=()=>new Date(Date.UTC(2026,11,24+s.day)).toISOString().slice(0,10).replaceAll('-','/');
  const idAt=(i,f=s.floor)=>f*100+offices[f].rooms[i][0];
  const current=()=>s.selected<0?null:offices[s.floor].rooms[s.selected];
  let entries=[];
  const heat=new Map();
  function refresh(){
    entries=[...(s.day===0?fixed:[]),...mine.filter(b=>b.day===s.day)];
    // Keep the half-hour grid, splitting cells at actual booking boundaries.
    for(const f of levels){
      const times=new Set(Array.from({length:27},(_,i)=>420+i*30));
      for(const b of entries)if(Math.floor(b.room/100)===f){times.add(b.start);times.add(b.end);}
      const ticks=[...times].sort((a,b)=>a-b);
      heat.set(f,ticks.slice(1).map((end,i)=>({start:ticks[i],end,used:count(f,ticks[i])})));
    }
  }
  function booking(i,start=s.minute,end=start+1,f=s.floor){
    const id=idAt(i,f);
    return entries.find(b=>b.room===id && b.start<end && b.end>start);
  }
  const count=(f,t=s.minute)=>offices[f].rooms.reduce((v,r,i)=>v+Number(!!booking(i,t,t+1,f)),0);
  const size=f=>offices[f].rooms.length;
  refresh();
  const nearest=()=>{
    const r=current(),set=offices[s.floor].rooms;
    const distance=a=>Math.hypot(a[1]+a[3]/2-r[1]-r[3]/2,a[2]-r[2]);
    return set.map((_,i)=>i).filter(i=>!booking(i,s.minute,s.minute+s.span))
      .sort((a,b)=>distance(set[a])-distance(set[b]))[0]??-1;
  };
  let w,h,small,bar,startX,endX,rowY,pitch,rail,form,drag,hover,conflict;
  let time=0,elapsed=0,idle=0,fold=0,tween=1,stackTime=1,priorLevel=27,from,cam,closing,activeField,root,controls=[];
  const stamp=new Map(), cache=new Map();
  const inside=(p,x,y,b,d)=>p.x>=x && p.x<=x+b && p.y>=y && p.y<=y+d;
  const xAt=m=>startX+(endX-startX)*(m-420)/780;
  const posAt=x=>420+(x-startX)*780/(endX-startX);
  function sun(m,marker=false){
    const u=(m-420)/780;
    if(small)return [23+374*u,180-41*Math.sin(Math.PI*u)-(s.floor?0:20*u*u)];
    if(!s.floor&&!marker&&u>.49){
      // Route the handle above the stepped stack, leaving all three floors selectable.
      const [ax,ay]=[734,73],v=(u-.49)/.51;
      return [ax+392*Math.sin(v*1.49),ay+32*Math.sin(v*Math.PI*.8)+50*v*v];
    }
    const a=Math.PI*(.04+.96*u+.056*Math.sin(Math.PI*u));
    return [640-454*Math.cos(a),395-329*Math.sin(a)];
  }
  const views=f=>{
    const index=28-f;
    if(small)return {x:247-index*39,y:246+index*74,z:.383,cx:640,cy:324};
    return {x:890-index*251,y:217+index*94,z:.5,cx:640,cy:324};
  };
  const overview=()=>({x:w/2,y:small?307:324,z:small?.581:1,cx:640,cy:324});
  function goal(){
    if(!current()||s.phase==='wide')return overview();
    const r=current(),set=offices[s.floor].rooms, cx=r[1]+r[3]/2;
    const alt=s.jump<0?null:set[s.jump];
    const scene=s.phase==='conflict',hero=scene||s.phase==='detail';
    const pair=scene?alt:set.find(a=>a!==r && a[2]===r[2] && Math.abs(a[1]-r[1])<150 && (a[0]===2||a[0]===3));
    const left=pair?Math.min(pair[1],r[1]):r[1],right=pair?Math.max(pair[1]+pair[3],r[1]+r[3]):r[1]+r[3];
    const top=pair?Math.min(pair[2],r[2]):r[2],bottom=pair?Math.max(pair[2]+pair[4],r[2]+r[4]):r[2]+r[4];
    const cy=(top+bottom)*.5;
    if(hero){
      const b=right-left,d=bottom-top;
      return {x:w/2,y:small?267:scene?396:387,z:Math.min((small?389:1160)/(b+14),(small?254:573)/(d+22),small?2.95:5.17),cx:(left+right)/2,cy};
    }
    return {x:small?w/2:463,y:small?211:275,z:Math.min((small?388:835)/(right-left+30),small?2.12:3.35),cx:pair?(left+right)/2:cx,cy};
  }
  function retarget(instant=false){
    from=cam||goal();tween=reduced||instant?1:0;
    if(tween===1)cam=goal();
  }
  function phase(next){
    s.phase=next;s.age=0;activeField=null;hover=null;
    retarget();
  }
  function close(){
    s.selected=-1;s.jump=-1;s.note='';conflict=null;closing=null;phase('wide');
  }
  function level(f){
    priorLevel=s.floor;stackTime=reduced||f===s.floor?1:0;
    s.floor=f;s.playing=false;close();
  }
  function select(i){
    if(!s.floor || i<0 || i>=size(s.floor))return;
    s.playing=false;s.selected=i;s.jump=-1;s.note='';conflict=null;closing=null;
    phase('edit');
  }
  function setMinute(m,step=15){
    idle=0;s.minute=clamp(Math.round(m/step)*step,420,1200);s.note='';hover=null;
    if(s.phase==='conflict'||s.phase==='success'||s.phase==='detail')select(s.selected);
  }
  function reserve(){
    if(!current()||s.phase==='success')return;
    const start=s.minute,end=start+s.span,existing=booking(s.selected),id=idAt(s.selected);
    if(existing?.owner){
      mine.splice(mine.indexOf(existing),1);s.note='已撤销预约';closing=existing;
    }else{
      if(end>1200){s.note='请在 20:00 前结束';return;}
      if(!s.title.trim()||!s.by.trim()){s.note='请填写主题和预约人';return;}
      conflict=booking(s.selected,start,end);
      if(conflict){
        s.note='时段冲突 · '+conflict.by+' '+clock(conflict.start)+'–'+clock(conflict.end);
        s.jump=nearest();
        if(s.jump<0){
          // Skip directly past each overlapping meeting. The alternative still needs confirmation.
          let later=conflict.end;
          while(later+s.span<=1200){
            const overlap=booking(s.selected,later,later+s.span);
            if(!overlap)break;
            later=overlap.end;
          }
          s.later=later+s.span<=1200?later:null;
        }
        phase('conflict');return;
      }
      mine.push({day:s.day,room:id,start,end,title:s.title.trim(),by:s.by.trim(),name:'我的预约',owner:true});
      s.note='预约成功 · '+clock(start)+'–'+clock(end);closing=null;
    }
    try{store?.setItem(key,JSON.stringify(mine));}catch{local=false;}
    refresh();phase('success');
  }
  function resize(width){
    small=width<660;w=small?420:1280;h=small?772:720;
    startX=small?69:170;endX=small?401:1226;
    bar=small?472:519;rowY=bar+(small?61:46);pitch=small?43:25.6;
    form=small?{x:12,y:354,w:396,h:404}:{x:914,y:79,w:343,h:426};
    rail=small?{x:103,y:73,b:54,d:34}:{x:25,y:247,b:54,d:42};
    view.w=w;view.h=h;retarget(true);
  }
  function project(f,x,y){
    const a=s.floor?cam:views(f);
    return [a.x+(x-a.cx)*a.z,a.y+(y-a.cy)*a.z];
  }
  function roomAt(p){
    if(!s.floor)return -1;
    const r=offices[s.floor].rooms;
    for(let i=0;i<r.length;i++){
      const [,x,y,b,d]=r[i],pt=project(s.floor,x,y);
      if(inside(p,pt[0]-1,pt[1]-11*cam.z,b*cam.z+2,(d+14)*cam.z))return i;
    }
    return -1;
  }
  function toggle(){
    if(!s.playing){close();if(s.minute>=1200)s.minute=420;elapsed=0;}
    s.playing=!s.playing;
  }
  const railAt=i=>[rail.x+(small?rail.b*i:0),rail.y+(small?0:rail.d*i)];
  function hoverPoint(p){
    hover=null;
    if(p){idle=0;if(p.y>=bar)fold=0;}
    if(!p||drag)return;
    if(p.y>=rowY && s.phase!=='conflict' && !(small&&s.phase==='edit')){
      const i=Math.floor((p.y-rowY)/(s.floor?pitch:pitch*5/3));
      if(i>=0&&i<(s.floor?size(s.floor):3)&&p.x>=startX&&p.x<=endX){
        const m=Math.floor(posAt(p.x));
        const b=s.floor?booking(i,m):null;
        if(b)hover={x:p.x,y:p.y,text:b.by+'  '+clock(b.start)+'–'+clock(b.end)};
        if(!s.floor){
          const f=levels[i],cell=heat.get(f).find(a=>m<a.end);
          if(cell)hover={x:p.x,y:p.y,text:clock(cell.start)+', '+cell.used+' of '+size(f)+' booked'};
        }
      }
      return;
    }
    if(s.phase==='wide'){
      const i=roomAt(p);
      if(i>=0){
        const [,x,y,b]=offices[s.floor].rooms[i],a=booking(i);
        const [px,py]=project(s.floor,x+b/2,y);
        hover={i,x:px,y:py+12*cam.z,text:a?a.by+' until '+clock(a.end):idAt(i)+'  ·  '+offices[s.floor].rooms[i][5]+' seats free'};
      }
    }
  }
  function scrub(p){
    if(drag.kind==='sun'){
      let best=Infinity,minute=420;
      for(let m=420;m<=1200;m+=15){
        const [x,y]=sun(m),dist=Math.hypot(x-p.x,y-p.y);
        if(dist<best){minute=m;best=dist;}
      }
      setMinute(minute);
    }else{
      const minute=clamp(posAt(p.x),420,1200);
      const snapped=Math.round(minute/15)*15,i=drag.row;
      // A tap inside a short meeting must never snap to a different meeting or an empty slot.
      if(!drag.moved && i>=0 && i<(s.floor?size(s.floor):levels.length)){
        const exact=Math.floor(minute);
        const at=m=>s.floor?booking(i,m):heat.get(levels[i]).find(a=>m<a.end);
        if(at(exact)!==at(snapped)){setMinute(exact,1);return;}
      }
      setMinute(minute,drag.moved?1:15);
    }
  }
  function dates(d){
    s.playing=false;s.day+=d;refresh();close();
  }
  function down(p){
    if(drag)return;
    idle=0;fold=0;
    hover=null;
    if(s.phase==='edit'&&inside(p,form.x,form.y,form.w,form.h)){editPoint(p);return;}
    if(s.phase==='conflict'||s.phase==='detail'){
      if(inside(p,10,10,small?46:100,54)){close();return;}
      if(s.phase==='conflict'&&inside(p,small?w/2-132:w-288,small?405:h-60,264,48)){
        if(s.jump>=0)select(s.jump);
        else{
          // Every room overlaps the interval. Offer the next full opening in the same room.
          select(s.selected);
          if(s.later!==null)setMinute(s.later,1);
        }
        return;
      }
      const i=roomAt(p);
      if(i>=0){select(i);return;}
      if(!small||p.y<bar){close();return;}
    }
    if(p.y>=bar){
      if(p.x<startX && p.y<rowY){toggle();return;}
      s.playing=false;
      const i=Math.floor((p.y-rowY)/(s.floor?pitch:pitch*5/3));
      drag={kind:'bar',id:p.id,row:i,from:p};
      if(p.x>=startX)scrub(p);
      return;
    }
    if(s.phase==='wide'){
      for(let i=0;i<4;i++){
        if(inside(p,...railAt(i),rail.b,rail.d)){level([0,...levels][i]);return;}
      }
      const [sx,sy]=sun(s.minute);
      if(Math.hypot(p.x-sx,p.y-sy)<(small?23:36) || (small?p.y>108&&p.y<181:p.y>67&&p.y<121)){
        s.playing=false;drag={kind:'sun',id:p.id};scrub(p);return;
      }
      if(small?inside(p,235,8,178,52):inside(p,912,18,348,48)){
        if(p.x<(small?265:959))dates(-1);
        else if(p.x<(small?354:1086)){s.day=0;refresh();close();}
        else if(p.x<(small?385:1126))dates(1);
        else if(s.floor){s.selected=Math.min(1,size(s.floor)-1);s.playing=false;phase('detail');}
        else level(27);
        return;
      }
      if(!s.floor){
        for(const f of levels){
          const a=views(f);
          if(inside(p,Math.max(40,a.x-a.z*351)-31,a.y+a.z*122-17,small?109:125,34)){level(f);return;}
        }
        for(const f of [26,27,28]){
          const a=views(f);
          if(inside(p,a.x-355*a.z,a.y-177*a.z,702*a.z,363*a.z)){level(f);return;}
        }
        return;
      }
    }
    const i=roomAt(p);if(i>=0)select(i);else close();
  }
  function move(p){
    if(drag?.id!==p.id)return;
    if(drag.from&&Math.hypot(p.x-drag.from.x,p.y-drag.from.y)>5){drag.row=-1;drag.moved=true;}
    scrub(p);
  }
  function up(p,cancel=false){
    if(p.id!==drag?.id)return;
    const i=drag.row;
    if(!cancel&&drag.moved&&Math.abs(Math.round(s.minute/15)*15-s.minute)<=2)setMinute(s.minute);
    drag=null;
    if(!cancel && i>=0){
      if(!s.floor && i<3)level(levels[i]);
      else if(s.floor && i<size(s.floor))select(i);
    }
  }
  function keydown(k,repeat){
    if(k==='ArrowLeft'||k==='ArrowRight'){s.playing=false;setMinute(s.minute+(k==='ArrowLeft'?-15:15));}
    else if(k==='Escape'){s.playing=false;close();}
    else if(k===' '&&!repeat)toggle();
    else if(/^[1-5]$/.test(k)&&s.floor)select(Number(k)-1);
    else if(k==='Enter'&&current()&&!repeat)reserve();
    else if(k==='d'&&!repeat){s.span=s.span===60?30:60;s.note='';if(s.phase==='conflict')select(s.selected);}
    else if(k==='0')level(0);
    else if(k==='ArrowDown'||k==='ArrowUp')level([0,...levels][([0,...levels].indexOf(s.floor)+(k==='ArrowDown'?1:3))%4]);
    else if(k==='['||k===']')dates(k==='['?-1:1);
    else return false;
    return true;
  }
  function tick(dt){
    if(!reduced)time+=dt;
    stackTime=Math.min(1,stackTime+dt/.58);
    s.age+=dt;
    if(!s.floor&&s.minute>=1140&&!drag&&!s.playing&&!hover&&!small&&!reduced)idle+=dt;
    else idle=0;
    fold=clamp(fold+(idle>1.15?dt*2.4:-dt*5),0,1);
    if(s.playing){
      elapsed+=dt;
      if(elapsed>=1/42){const n=Math.floor(elapsed*42);elapsed-=n/42;setMinute(s.minute+n,1);}
      if(s.minute>=1200)s.playing=false;
    }
    if(s.phase==='success'&&s.age>2.1)close();
    for(const f of s.floor?[s.floor]:levels){
      for(let i=0;i<size(f);i++){
        const id=idAt(i,f),b=booking(i,s.minute,s.minute+1,f),prev=stamp.get(id);
        if(!prev||prev.b!==b)stamp.set(id,{b,at:prev?time:-10});
      }
    }
    if(tween<1){
      tween=Math.min(1,tween+dt/.53);
      const t=tween*tween*(3-2*tween),to=goal();
      cam={};for(const k of Object.keys(to))cam[k]=mix(from[k],to[k],t);
    }
    return !reduced || s.playing || s.phase==='success' || s.age<.15;
  }
  // Native text inputs sit over the paper form, so paste, IME and mobile keyboards work.
  function fields(){
    const {x,y,w:b}=form, pad=small?18:21;
    return [0,1].map(i=>[x+pad,y+(small?177:186)+i*67,b-2*pad,38]);
  }
  function attach(canvas,redraw){
    root=canvas.parentElement;
    controls=['title','by'].map((prop,i)=>{
      const input=document.createElement('input');
      input.setAttribute('aria-label',i?'Booked by':'Title');input.autocomplete='off';
      input.maxLength=i?24:38; input.value=s[prop];
      input.hidden=true;input.style.cssText='position:absolute;box-sizing:border-box;border:0;outline:none;background:transparent;color:#101010;min-width:0;border-radius:9px;';
      input.addEventListener('focus',()=>{activeField=i;redraw();});
      input.addEventListener('blur',()=>{activeField=null;});
      input.addEventListener('input',()=>{s[prop]=input.value;s.note='';redraw();});
      input.addEventListener('keydown',e=>{
        if(e.isComposing)return;
        if(['Escape','Enter'].includes(e.key)){
          e.preventDefault();canvas.focus({preventScroll:true});keydown(e.key,false);redraw();
        }
      });
      root.append(input);return input;
    });
    return ()=>controls.forEach(el=>el.remove());
  }
  let layoutKey='';
  function updateFields(editing){
    if(!root)return;
    const width=root.clientWidth;
    const signature=[width,w,editing].join(',');
    if(signature===layoutKey)return;
    layoutKey=signature;
    const k=width/w;
    fields().forEach(([x,y,b,d],i)=>{
      const el=controls[i];el.hidden=!editing;
      Object.assign(el.style,{left:(x+2)*k+'px',top:(y+2)*k+'px',width:(b-4)*k+'px',height:(d-4)*k+'px',padding:'0 '+(10*k)+'px',font:'500 '+Math.max(small?16:12,17*k)+'px '+penFont});
    });
  }
  function editPoint(p){
    const x=p.x-form.x,y=p.y-form.y,b=form.w;
    if(x>b-57&&y<53){close();return;}
    if(y>form.h-92&&y<form.h-28){reserve();return;}
    if(booking(s.selected)?.owner)return;
    if(y>=97&&y<=154){
      const change=x<b/2,mid=change?b*.264:b*.736;
      const n=x<mid?-15:15;
      if(change)setMinute(s.minute+n);
      else s.span=clamp(s.span+n,15,360);
      s.note='';return;
    }
    fields().forEach((rect,i)=>{if(inside(p,...rect))controls[i]?.focus();});
  }
  function editor(c,o){
    const {start,end,rect,line,print}=o;
    const {x,y,w:b,h:d}=form,pad=small?18:21,pill=(b-2*pad-12)/2;
    const present=booking(s.selected),own=present?.owner;
    start(x,y);
    rect(2,5,b,d,17,'#0000000c',0);rect(0,0,b,d,17,'#fff',1.7);
    print(String(idAt(s.selected)),pad,29,26,inkBlack,700,'left');
    line([b-34,20,b-21,33],1.72);line([b-34,33,b-21,20],1.72);
    print(current()[5]+' seats  ·  Video conferencing  ·  Whiteboard',pad,57,13.2,'#636363',500,'left');
    if(own){
      print('Your booking',pad,98,17,inkBlack,700,'left');
      c.font='600 24px '+penFont;
      const limit=b-2*pad,wrap=c.measureText(present.title).width>limit;
      if(wrap){
        c.font='600 18px '+penFont;
        const lines=[''];
        for(const ch of present.title){
          if(c.measureText(lines.at(-1)+ch).width>limit)lines.push('');
          lines[lines.length-1]+=ch;
        }
        lines.forEach((value,i)=>print(value.trim(),pad,129+i*24,18,inkBlack,600,'left'));
      }else print(present.title,pad,141,24,inkBlack,600,'left');
      const row=wrap?218:190;
      print(clock(present.start)+' – '+clock(present.end),pad,row,23,inkBlack,500,'left');
      c.font='500 17px '+penFont;
      print(present.by,pad,row+41,17*Math.min(1,limit/c.measureText(present.by).width),inkBlack,500,'left');
    }else{
      for(let j=0;j<2;j++){
        const a=pad+j*(pill+12);
        print(['Start','End'][j],a,87,15,inkBlack,500,'left');
        rect(a,103,pill,39,9,'#fff',1.16);
        print(clock(s.minute+(j?s.span:0)),a+pill/2,122.8,16.6);
        for(let k of [-1,1]){
          const u=a+pill/2+k*(pill/2-16);
          line([u-k*2,119,u+k*2,123,u-k*2,127],1.31);
        }
        const [,y0,b0]=fields()[j];
        print(['Title','Booked by'][j],pad,y0-y-14,15,inkBlack,500,'left');
        rect(pad,y0-y,b0,38,9,'#fff',activeField===j?2.1:1.14);
        if(!root)print([s.title,s.by][j],pad+12,y0-y+19,17,inkBlack,500,'left');
      }
    }
    rect(pad,d-85,b-pad*2,42,9,inkBlack);
    print(own?'Cancel booking':'Book room',b/2,d-64,17,'#fff',600);
    const tip=s.note||(present&&!own?present.by+' until '+clock(present.end):local?'Saved on this device':'This session only');
    print(tip,b/2,d-21,13.4,s.note?'#983b24':'#626262');
    end();
  }
  function sky(c,o,night){
    const {line,circle,print,cloud,sunIcon}=o;
    const color=night>.5?'#fff':inkBlack;
    const shade=Math.round(255-232*night);
    box(c,0,0,w,h,0,'rgb('+shade+', '+shade+', '+shade+')');
    if(night>0){
      c.save();c.globalAlpha=night;
      for(let i=0;i<36;i++){
        const x=(i*913+39)%w,y=(i*127+98)%bar,b=i%5?1.35:3.95+Math.sin(i+time);
        if(x<(small?218:341)&&y<116)continue;
        line([x,y-b,x,y+b],1,color);line([x-b,y,x+b,y],1,color);
      }
      c.restore();
    }
    if(s.phase!=='wide')return;
    c.save();c.globalAlpha=1-night*.77;
    const steps=small?58:136;
    if(night>.5){
      const arc=[];
      for(let i=0;i<=steps;i++)arc.push(...sun(420+i*780/steps,true));
      line(arc,small?1.25:3,'#eee');
    }else for(let i=1;i<steps;i++)circle(...sun(420+i*780/steps,true),small?.85:1.16,inkBlack,0);
    const [sx,sy]=sun(s.minute);
    for(let j=8;j<20;j+=2){
      const [x,y]=sun(j*60,true);
      if(Math.hypot(x-sx,y-sy)<(small?38:68))continue;
      circle(x,y,small?9:13,'#fff',small?1:1.48);print(String(j),x,y,small?10.1:13.2);
    }
    c.restore();
    const drift=7*Math.sin(time*.35);
    for(const side of [-1,1]){
      const color=night>.5?'#2c2c2c':'#fff',edge=night>.5?'#777':inkBlack;
      if(!small){
        cloud((side<0?10:1126)+drift,side<0?201:251,side<0?92:108,color,edge);
        cloud((side<0?82:1033)+drift,407,165,color,edge);
        cloud((side<0?117:990)-drift*.49,425,170,night>.5?'#ccc':'#fff');
      }else cloud((side<0?20:342)+drift,202,58,color,edge);
    }
    sunIcon(sx,sy,time,night,drag?.kind==='sun',small?17.4:30+night*6.6);
  }
  function drawLevel(c,o,f,night,trans){
    const {start,end,suite,shell}=o;
    start(trans.x,trans.y,trans.z);c.translate(-trans.cx,-trans.cy);
    // Cache only the stationary architecture, never the people, signs or availability.
    if(typeof document!=='undefined'&&trans.z<=1.12){
      if(!cache.has(f)){
        const sheet=document.createElement('canvas'),cx=sheet.getContext('2d');
        sheet.width=1400;sheet.height=738;
        cx.scale(2,2);cx.translate(-290,-142);cx.lineJoin=cx.lineCap='round';
        inkTools(cx).shell(f);cache.set(f,sheet);
      }
      // Use mipmaps when a floor occupies only a few hundred pixels.
      c.imageSmoothingQuality='medium';
      c.drawImage(cache.get(f),290,142,700,369);
    }else shell(f);
    if(night>0){
      c.save();c.globalAlpha=night*.66;
      o.poly([357,155,923,155,976,474,972,490,308,490,304,474],'#070707',0);c.restore();
    }
    const rooms=offices[f].rooms;
    for(let i=0;i<rooms.length;i++){
      const id=idAt(i,f),b=booking(i,s.minute,s.minute+1,f),r=rooms[i];
      const prev=stamp.get(id);
      const entered=reduced||!prev||prev.b!==b?1:clamp((time-prev.at)/.24,0,1);
      const hot=s.floor===f&&hover?.i===i;
      const rays=s.phase!=='conflict'||reduced||(i===s.jump&&s.age>1.85);
      suite(r,id,b,time,hot,trans.z,entered,night,rays);
    }
    if(s.floor===f && (s.phase==='conflict'||s.phase==='success')){
      const a=current(),next=rooms[s.jump],dir=next&&next[1]>a[1]?1:-1;
      const walking=s.phase==='conflict'&&next&&Math.abs(a[2]-next[2])<55;
      const stage=reduced?3.3:s.age;
      const step=walking?clamp((stage-1)/1.42,0,1):0;
      const targetX=walking?next[1]+next[3]*(dir===1?.33:.67):0;
      const startX=a[1]+a[3]*(dir===1?.977:.023);
      const x=mix(startX,targetX,step*step*(3-2*step));
      const stride=clamp(Math.min(step,1-step)*9,0,1);
      if(s.phase==='success'&&!closing&&!reduced){
        const travel=clamp((stage-.34)/1.14,0,1);
        const approach=travel*travel*(3-2*travel);
        c.save();c.globalAlpha*=clamp((1.72-stage)/.42,0,1);
        o.nina(a[1]+a[3]/2+18*(1-approach),a[2]+a[4]+5-12*approach,time,-1,Math.sin(travel*Math.PI),0,false,.92,approach,18/.92);
        c.restore();
      }else if(s.phase==='conflict'){
        const approach=step*step*(3-2*step);
        o.nina(x,a[2]+a[4]+10-5*approach,time,walking&&stage>1?dir:-dir,stride,1-stride,stage<1&&!!conflict,.995,approach,Math.abs(targetX-startX)/.995);
      }
    }
    end();
  }
  function top(c,o,night){
    const {rect,line,poly,print,circle}=o, k=night>.5?'#fff':inkBlack;
    const q=s.floor?[s.floor]:levels;
    const total=q.reduce((n,f)=>n+size(f),0),active=q.reduce((n,f)=>n+count(f),0);
    const title=s.floor?s.floor+'F '+offices[s.floor].name:'All floors';
    const pad=small?12:24;
    c.save();c.letterSpacing=small?'-.98px':'-2.2px';
    print(title,pad,small?27:47,small?26:49,k,500,'left',bookFont);c.restore();
    print(clock(s.minute)+'  ○ '+(total-active)+' available  ● '+active+' in use',pad,small?54:92,small?13.5:19.6,k,500,'left');
    if(fold===1)return;
    c.globalAlpha*=1-fold;
    const x=small?235:913,y=small?12:24,b=small?174:343,d=small?36:43;
    rect(x,y,b,d,small?11:15,'#fff',1.8);
    const h0=y+d*.5;
    for(const z of [-1,1]){
      const a=(small?309:1019)+z*(small?58:82);
      line([a-z*2,h0-4,a+z*2,h0,a-z*2,h0+4],1.66);
    }
    print(calendar(),small?309:1019,h0,small?12.9:15.8);
    const cx=small?391:1143;
    circle(cx,h0-1,5.9,null,1.64);line([cx+4,h0+3,cx+9,h0+8],1.7);
    if(!small)print(s.floor?'Room view':'27F view',cx+19,h0,15.2,inkBlack,600,'left');
    rect(rail.x,rail.y,rail.b*(small?4:1),rail.d*(small?1:4),13,'#fff',1.8);
    for(const [i,f] of [0,28,27,26].entries()){
      const [x,y]=railAt(i),b=rail.b,d=rail.d,fill=f===s.floor?'#fff':inkBlack;
      if(f===s.floor)rect(x+3,y+3,b-6,d-6,9,inkBlack,0);
      if(f)print(f+'F',x+b/2,y+d/2,small?13.2:16,fill,600);
      else{
        const a=x+b/2,l=y+d/2-3;
        line([a-8,l,a,l-4,a+8,l,a,l+4,a-8,l],1.64,fill);
        for(const v of [4,8])line([a-8,l+v,a,l+4+v,a+8,l+v],1.55,fill);
      }
    }
  }
  function schedule(c,o){
    const {line,rect,print,poly}=o;
    const yy=bar+(small?29:26),px=small?17:45;
    rect(small?8:20,bar,w-(small?16:40),h-bar-(small?12:21),16,'#fff',1.93);
    if(s.playing){for(let j=0;j<2;j++)rect(px+j*5,yy-6,2.4,12,1,inkBlack);}
    else poly([px,yy-6,px+9,yy,px,yy+6],inkBlack,.8);
    print(s.playing?'Pause':'Play',px+15,yy,small?11:15,inkBlack,600,'left');
    const x=xAt(s.minute);
    line([x,yy+9,x,rowY+pitch*5],1.35);
    for(let i=7;i<=20;i++){
      const u=xAt(i*60);
      line([u,rowY,u,rowY+5*pitch],1,'#dadada');
      if(Math.abs(u-x)>(small?39:48)&&(!small||i%2===1))print(small?String(i):i+':00',u,yy,small?12:14.7,'#737373');
    }
    if(!s.floor){
      for(const [i,f] of levels.entries()){
        const d=pitch*5/3,y=rowY+d*i;
        print(f+'F',small?15:40,y+d/2,small?15:17,inkBlack,650,'left');
        if(!small)print(['Executive','Open Office','Client Suite'][i],82,y+d/2,12.25,'#666',500,'left');
        for(const {start,end,used} of heat.get(f)){
          const color=239-Math.round(207*used/size(f)),gap=start%30===0?.5:0;
          const width=Math.max(.5,xAt(end)-xAt(start)-gap-(end%30===0?.5:0));
          rect(xAt(start)+gap,y+1,width,d-2,Math.min(2,width/2),'rgb('+[color,color,color]+')',0);
        }
      }
    }else{
      for(let i=0;i<size(s.floor);i++){
        const y=rowY+(i+.5)*pitch,id=idAt(i);
        print(String(id),small?16:41,y,small?14.7:16,inkBlack,650,'left');
        if(!small)print(String(offices[s.floor].rooms[i][5]),150,y,14,'#777');
        for(const rec of entries)if(rec.room===id){
          const left=xAt(rec.start),length=xAt(rec.end)-left;
          const now=rec.start<=s.minute && rec.end>s.minute;
          const dh=small?30:21;
          rect(left+.6,y-dh/2,Math.max(2,length-1.6),dh,Math.min(7,length/2),now?inkBlack:rec.owner?'#d8efb0':'#e7e7e7',0);
          c.font='500 '+(small?11.4:13)+'px '+penFont;
          let name=rec.by;
          if(c.measureText(name).width>length-7)name=name.split(' ')[0];
          if(c.measureText(name).width>length-7)name=name.slice(0,1);
          if(c.measureText(name).width<=length-3)print(name,small?left+length/2:left+6,y,small?11.4:13,now?'#fff':inkBlack,500,small?'center':'left');
        }
      }
    }

    const xx=clamp(x,small?93:64,w-(small?38:54));
    rect(xx-30,yy-12,60,24,13,inkBlack,0);print(clock(s.minute),xx,yy,14.4,'#fff');
  }
  function draw(c){
    const o=inkTools(c),{rect,print,circle,line}=o,night=clamp((s.minute-1050)/82,0,1);
    sky(c,o,night);
    c.save();
    c.beginPath();c.rect(0,0,w,(s.phase==='conflict'||s.phase==='detail')&&!small?h:small&&s.phase==='edit'?form.y-4:bar-3);c.clip();
    const k=stackTime*stackTime*(3-2*stackTime);
    if(s.floor){
      if(priorLevel===0&&k<1){
        const a=views(s.floor),proj={};
        for(const n of Object.keys(cam))proj[n]=mix(a[n],cam[n],k);
        drawLevel(c,o,s.floor,night,proj);
      }else{
        const slide=priorLevel>s.floor?-1:1;
        drawLevel(c,o,s.floor,night,{...cam,y:cam.y+slide*(1-k)*50});
      }
    }else{
      for(const f of levels){
        const a=views(f),home=overview(),p=f===priorLevel?home:{...a,y:a.y+55,z:a.z*.7},proj={};
        for(const n of Object.keys(a))proj[n]=mix(p[n],a[n],k);
        c.save();c.globalAlpha=f===priorLevel?1:k;
        drawLevel(c,o,f,night,proj);c.restore();
      }
    }
    c.restore();
    if(s.phase==='wide'){
      // Let the returning plan clear the heading before bringing the controls back.
      c.save();
      if(from?.z>overview().z)c.globalAlpha=clamp((tween-.82)/.18,0,1);
      top(c,o,night);c.restore();
    }
    if(!s.floor&&stackTime>.82){
      for(const f of levels){
        const a=views(f),x=Math.max(40,a.x-a.z*351),y=a.y+a.z*122,active=count(f);
        rect(x-31,y-17,small?109:125,34,10,'#fff',1.6);
        print(f+'F  ○ '+(size(f)-active)+'  ● '+active,x+(small?23:31),y,small?14:16);
      }
    }
    if(((s.phase!=='conflict'&&s.phase!=='detail')||small)&&!(small&&s.phase==='edit')){
      c.save();c.translate(0,fold*fold*(h-bar+6));schedule(c,o);c.restore();
      if(fold===1)line([w/2-23,h-12,w/2+23,h-12],3,'#777');
    }
    if(s.phase==='edit')editor(c,o);
    updateFields(s.phase==='edit'&&!booking(s.selected)?.owner);
    if(s.phase==='conflict'||s.phase==='detail'){
      rect(14,15,small?36:89,37,13,'#fff',1.49);
      line([34,27,28,33,34,39],2);
      if(!small)print('Back',45,33,16,inkBlack,600,'left');
    }
    if(s.phase==='detail'&&tween>.66){
      const a=booking(s.selected);
      const tip=a?a.by+' until '+clock(a.end):idAt(s.selected)+'  ·  Available';
      const pin=project(s.floor,current()[1]+current()[3]/2,current()[2]);
      const b=small?268:Math.min(566,Math.max(365,tip.length*22)),x=small?w/2:clamp(pin[0]+265,b/2+25,w-b/2-25);
      const y=small?36:clamp(pin[1]+75,75,520);
      c.save();c.globalAlpha=(tween-.66)/.34;
      rect(x-b/2,y-(small?20:37),b,small?40:74,small?13:21,'#fff',small?1.6:3.2);
      const fontSize=small?16:36;
      c.font='600 '+fontSize+'px '+penFont;
      print(tip,x,y,fontSize*Math.min(1,(b-44)/c.measureText(tip).width),inkBlack,600);c.restore();
    }
    if(s.phase==='success'||s.phase==='conflict'){
      const fail=!!conflict,b=small?337:fail?709:488,x=w/2-b/2+(small&&fail?19:0),y=small?17:21,d=small?48:fail?92:69;
      const cue=fail&&s.jump>=0&&!reduced?clamp((s.age-1.92)*3.9,0,1):0;
      c.save();c.globalAlpha=1-cue;c.translate(0,-cue*23);
      c.save();c.shadowColor='#0002';c.shadowBlur=17;c.shadowOffsetY=8;
      rect(x,y,b,d,14,'#fff',0);c.restore();
      box(c,x,y,b,d,14,null,'#dedede',1.12);
      const name=fail?conflict.by+' already has '+clock(conflict.start)+'–'+clock(conflict.end):closing?'Booking cancelled':'Booked  ·  '+idAt(s.selected)+'   '+clock(s.minute)+'–'+clock(s.minute+s.span);
      const dot=x+(small?21:40);
      circle(dot,y+d/2,small?9.5:14,inkBlack);
      if(fail)print('!',dot,y+d/2,small?13:21,'#fff',700);
      else line([dot-5,y+d/2,dot-1,y+d/2+4,dot+6,y+d/2-5],2.4,'#fff');
      const max=small?14.4:fail?33:24;
      c.font='500 '+max+'px '+uiFont;
      print(name,x+(small?41:74),y+d/2,max*Math.min(1,(b-(small?54:96))/c.measureText(name).width),inkBlack,500,'left',uiFont);
      c.restore();
      if(cue>0){
        c.save();c.globalAlpha=cue;c.letterSpacing='-1px';
        const neighbor=Math.abs(current()[2]-offices[s.floor].rooms[s.jump][2])<55;
        print(neighbor?'Next door, then.':'A free room nearby.',small?w/2+17:w*.74,y+d*.5+12*(1-cue),small?27:57,night>.5?'#fff':inkBlack,500,'center',bookFont);
        c.restore();
      }
      if(fail){
        const y=small?405:h-60,center=small?w/2:w-156;
        const next=s.jump>=0?s.minute:s.later;
        const suggestion=next===null?'Change time':('Try '+idAt(s.jump>=0?s.jump:s.selected)+'  ·  '+clock(next)+'–'+clock(next+s.span));
        rect(center-132,y,264,46,23,inkBlack,0);
        print(suggestion+'  →',center,y+23,16,'#fff',600);
      }
    }
    if(hover&&s.phase!=='conflict'&&s.phase!=='detail'){
      c.font='600 16px '+penFont;
      const b=Math.min(w-16,c.measureText(hover.text).width+34);
      const x=clamp(hover.x+12,8,w-b-8),y=clamp(hover.y+(hover.y>h-65?-45:14),10,h-44);
      rect(x,y,b,34,10,'#fff',1.57);print(hover.text,x+17,y+16.7,16*Math.min(1,(b-34)/c.measureText(hover.text).width),inkBlack,600,'left');
    }
  }
  const view={state:s,resize,attach,draw,down,move,up,key:keydown,tick,hover:hoverPoint,booking,count,project,sun,
    blur(){s.playing=false;drag=null;hover=null;},
    describe(){return calendar()+' '+clock(s.minute)+'。'+(s.floor?offices[s.floor].rooms.map((_,i)=>idAt(i)+' '+(booking(i)?.by||'空闲')).join('，'):'全部楼层，'+levels.reduce((sum,f)=>sum+count(f),0)+' 间使用中')+'。'+(s.selected>=0?idAt(s.selected)+' 已选中 ':'')+s.note;}};
  resize(1280);return view;
}
