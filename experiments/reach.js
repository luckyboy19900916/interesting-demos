// The lantern keeper. Distances are world pixels, with y = 0 at the walking surface.
// Only the distant skies use external artwork. Every moving part has its own projection.
function reach(store,reduced=false){
  const {sin,cos,abs,min,max,PI,hypot,floor,exp}=Math;
  const wheel=452,gate=1140,relay=1600,flame=2240,hinge=2650,end=2930,
    tree=3170,lip=3510,landing=3620,coast=4050,tower=4980,finish=5160,speed=246;
  const stations=[
    {x:wheel,y:-85,verb:'开水车',title:'转动水车'},
    {x:flame,y:-109,verb:'取火',title:'去廊尽头取火'},
    {x:relay,y:-105,verb:'点桥灯',title:'折回点亮桥灯'},
    {x:tower,y:-136,verb:'点潮灯',title:'点亮岸边潮灯'}
  ];
  const smooth=u=>(u=clamp(u,0,1),u*u*(3-2*u));
  const s={
    get zone(){return s.x<1235?'雪磨坊':s.x<hinge?'风灯廊':s.x<coast?'断潮桥':'归帆岸';},
    get goal(){return stations[s.stage];},
    get near(){return s.mode==='play'&&s.grounded&&abs(s.x-s.goal.x)<100;},
    get atGap(){return s.x>=lip-185&&s.x<=landing+120;},
    // The bright pad and the single-tap launch use the same footing and direction.
    get canLeap(){
      return s.grounded&&(s.face===1?s.x>=lip-66&&s.x<=lip+6:s.x>=landing-6&&s.x<=landing+66);
    },
    get cue(){
      if(s.mode==='won')return '归帆已见灯火';
      if(s.mode==='splash')return '落水了，回到桥头';
      if(s.y>0&&s.vy>=0)return '脚下踏空';
      if(!s.grounded&&s.x>lip-220&&s.x<landing+250)return '跃过断口';
      if(s.near)return s.goal.verb;
      if(s.canLeap&&s.face===1)return '现在起跳';
      if(s.cueTime>0)return s.note;
      if(s.stage===3){
        if(s.bridge>0&&s.bridge<1)return '吊桥正在落下';
        if(s.x<hinge&&s.bridge===0)return '顺着火光走到桥头';
        if(s.x<end)return '沿亮起的灯过桥';
        if(s.x<tree-65)return '走向树下的灯';
        if(s.x<landing-6)return '前方断口，到旗边再跳';
      }
      return s.goal.title;
    }
  };
  const history=[],touches=new Map(),keys=new Set(),marks=[],sparks=[];
  let w,h,small,scale,base,left,right,look,clock,c,seed,dolly;
  function reset(){
    Object.assign(s,{mode:'play',x:200,y:0,vx:0,vy:0,face:1,target:null,visit:-1,
      stage:0,checkpoint:200,wheel:0,lift:0,signal:0,bridge:0,angle:0,grounded:true,
      coyote:0,buffer:0,step:0,bob:0,impact:0,gesture:0,elapsed:0,falls:0,
      note:'',cueTime:0});
    history.length=marks.length=sparks.length=0;keys.clear();touches.clear();
    clock=0;look=0;camera(0,true);
  }
  // The lens moves from a high hall floor to a low bridge, then to the shingle beach.
  function camera(dt,snap=false){
    const shift=reduced?0:s.face*(small?48:120);
    look=snap?shift:mix(look,shift,1-exp(-4.3*dt));
    // Frame both landings early, even if the player releases the pad at the winch.
    // The accessible layout keeps a fixed wide lens instead of zooming the scene.
    const showBridge=small&&s.stage>=3?smooth((s.x-2070)/306)*(1-smooth((s.x-2700)/375)):0;
    // On the far span show the two arches together, then move toward the broken
    // pier. The portrait view starts looking ahead before the checkpoint tree.
    const vista=smooth((s.x-2560)/475)*(1-smooth((s.x-3110)/565));
    const gap=smooth((s.x-2780)/395)*(1-smooth((s.x-3200)/450));
    const centre=small?mix(mix(s.x+look,(s.x+end)*.5,showBridge),s.x+(reduced?193:203),gap):
      mix(s.x+look,s.x+350,vista);
    const goal=clamp(centre,small?220:640,small?finish-34:4870);
    s.camera=snap?goal:mix(s.camera,goal,1-exp(-(small?11:7)*dt));
    const hall=smooth((s.camera-945)/640),bay=smooth((s.camera-2450)/630),
      beach=smooth((s.camera-3630)/690),exit=smooth((s.x-3550)/680);
    dolly=reduced?0:smooth((s.x-3050)/510)*(1-exit);
    scale=small?(reduced?.69:.98-.31*showBridge-.272*gap*(1-showBridge)+.09*dolly):
      1+(reduced?0:-.17*vista+.39*dolly);
    base=small?512+hall*36-bay*115+beach*99-(reduced?42:42*showBridge)-48*dolly:
      495+hall*73-bay*164-113*dolly+beach*178;
    left=s.camera-w/(2*scale);right=s.camera+w/(2*scale);
  }
  const wheelCenter=()=>wheel+(s.camera-640)*.09;
  const project=(x,y=0)=>[w/2+(x-s.camera)*scale,base+y*scale];
  function resize(width){
    const narrow=width<660;
    if(narrow===small)return;
    small=narrow;w=small?430:1280;h=small?780:720;
    touches.clear();camera(0,true);
  }
  function say(text,life=1.6){s.note=text;s.cueTime=life;}
  function stop(){
    s.vx=0;s.target=null;s.visit=-1;s.buffer=0;touches.clear();keys.clear();
  }
  function remember(){
    if(!s.grounded)return;
    const prev=history.at(-1);
    if(prev&&prev.stage===s.stage&&abs(prev.x-s.x)<3)return;
    history.push({x:s.x,stage:s.stage,face:s.face,checkpoint:s.checkpoint,angle:s.angle,
      wheel:s.wheel,lift:s.lift,signal:s.signal,bridge:s.bridge});
    if(history.length>30)history.shift();
  }
  function resume(pos,text){
    stop();
    Object.assign(s,pos,{mode:'play',vy:0,y:0,grounded:true,coyote:0,elapsed:0,
      gesture:0,bob:0,impact:0});
    marks.length=sparks.length=0;camera(0,true);say(text);
  }
  function undo(){
    if(history.length)resume(history.pop(),'已退回上一步');
    else{stop();say('已在起点');}
  }
  function retry(){
    if(s.mode==='won'){reset();return;}
    resume({x:s.checkpoint,stage:s.stage,face:1},s.checkpoint===tree?'回到桥头，再试一次':'已回到上一盏灯');
  }
  function burst(x,y,n,type){
    if(reduced)return;
    for(let i=0;i<n;i++){
      const u=sin(i*97.41+n)*.5+.5,fast=type==='spray'?230:type==='fire'?124:64;
      sparks.push({x,y,vx:cos(43.27*i+n)*fast*.64,vy:-(.3+.7*u)*fast,t:0,life:.36+.5*u,type});
    }
  }
  function interact(){
    if(s.mode==='won'){reset();return;}
    if(!s.near){say(s.stage===2?'向左折返，点亮桥灯':s.cue,.95);return;}
    remember();
    const {x,y}=s.goal;
    s.face=x>=s.x?1:-1;s.target=null;s.visit=-1;s.gesture=.68;
    burst(x,y,24,s.stage?'fire':'snow');
    s.stage++;s.checkpoint=[200,wheel-48,flame-48,relay+48,tower-48][s.stage];
    say(['','水闸已开，向右进廊','已取火，向左折返','桥灯亮了，向右过桥'][s.stage]||'');
    if(s.stage===4){stop();s.mode='won';s.elapsed=0;}
  }
  function jump(){
    if(s.mode!=='play')return;
    if(s.grounded)remember();
    s.buffer=.16;
    // A one-finger jump at the brink keeps its run-up even after the walk pad is released.
    if(s.canLeap)s.target=s.face===1?landing+60:lip-60;
  }
  function walk(x,visit=-1){
    if(s.mode!=='play')return;
    remember();keys.clear();s.visit=visit;s.target=clamp(x,106,finish);s.cueTime=0;
  }
  const controls=()=>small?
    [['left',54,718],['right',138,718],['jump',365,715],['undo',389,40],['use',215,629]]:
    [['left',63,661],['right',142,661],['jump',1213,658],['undo',1227,48],['use',640,659]];
  function hit(p){
    for(const [id,x,y] of controls()){
      if(id==='use'){
        if(abs(p.x-x)<(small?68:98)&&abs(p.y-y)<31&&(s.near||s.mode==='won'))return id;
      }else if(s.mode==='play'&&hypot(x-p.x,y-p.y)<(id==='jump'?44:38))return id;
    }
    if(s.mode!=='play')return '';
    const wx=s.camera+(p.x-w/2)/scale,wy=(p.y-base)/scale;
    for(const [i,t] of stations.entries()){
      if(abs(wx-(i?t.x:wheelCenter()))<(i?54:157)&&wy<24&&wy>t.y-(i?90:154))return i;
    }
    return 'walk';
  }
  function down(p){
    const id=hit(p);
    if(id==='')return false;
    touches.set(p.id,{id,x:p.x,y:p.y,wx:s.camera+(p.x-w/2)/scale,t:0});
    if(id==='left'||id==='right'){
      remember();s.target=null;s.visit=-1;keys.clear();s.cueTime=0;
    }else if(id==='jump')jump();
    else if(id==='walk'){s.target=null;s.visit=-1;}
    return true;
  }
  function move(p){
    const held=touches.get(p.id);
    if(!held)return false;
    if(held.id==='left'||held.id==='right'){
      const id=hit(p);if(id==='left'||id==='right')held.id=id;
    }else if(held.id==='walk'){held.x=p.x;held.wx=s.camera+(p.x-w/2)/scale;}
    return true;
  }
  function up(p,cancelled=false){
    const held=touches.get(p.id);
    if(!held)return false;
    touches.delete(p.id);
    if(cancelled||p.x==null||p.y==null||p.x<0||p.x>w||p.y<0||p.y>h)return true;
    const {id,t}=held;
    if(id==='walk'){if(t<.22)walk(held.wx);}
    else if(id===hit(p)){
      if(id==='undo')undo();
      else if(id==='use')interact();
      else if((id==='left'||id==='right')&&t<.075)walk(s.x+54*(id==='left'?-1:1));
      else if(typeof id==='number'){
        if(id===s.stage){
          if(s.near)interact();else walk(s.goal.x+(s.x<s.goal.x?-52:52),id);
        }else if(id===2&&s.stage===1)say('先向右取火，再回来点灯');
        else say(id<s.stage?(id?'灯已亮，沿路前行':'水闸已开'):s.goal.title);
      }
    }
    return true;
  }
  const direction=k=>k==='arrowright'||k==='d'?1:k==='arrowleft'||k==='a'?-1:0;
  function key(k,repeat=false){
    k=k.toLowerCase();
    if(direction(k)){
      if(!repeat&&s.mode==='play'){
        remember();s.target=null;s.visit=-1;keys.add(k);s.cueTime=0;
      }
    }else if([' ','arrowup','w','e','enter','z','r','escape'].includes(k)){
      if(!repeat){
        if(k==='r')retry();else if(k==='z')undo();else if(k==='escape')stop();
        else if(k==='e'||k==='enter'||s.mode==='won')interact();else jump();
      }
    }else return false;
    return true;
  }
  function release(k){keys.delete(k.toLowerCase());}
  function advance(dt){
    if(!reduced)clock+=dt;
    s.cueTime=max(0,s.cueTime-dt);s.gesture=max(0,s.gesture-dt);s.impact=max(0,s.impact-3.05*dt);
    if(s.stage){
      s.wheel=min(1,s.wheel+dt*1.6);s.lift=min(1,s.lift+dt*.88);
      if(!reduced)s.angle+=dt*.48*s.wheel;
    }
    if(s.stage>=3){
      // A spark travels the length of the gallery before reaching the winch.
      s.signal=min(1,s.signal+dt/3);
      if(s.signal===1&&(s.bridge||s.x>=hinge-230))s.bridge=min(1,s.bridge+dt*1.28);
    }
    for(let i=sparks.length-1;i>=0;i--){
      const p=sparks[i];p.t+=dt;
      p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=dt*(p.type==='spray'?510:p.type==='fire'?-50:172);
      if(p.t>p.life)sparks.splice(i,1);
    }
    if(s.mode!=='play'){
      s.elapsed+=dt;
      if(s.mode==='splash'){
        // Water slows the fall as the surface passes the coat and finally the hood.
        s.y=waterLevel()+122*(1-exp(-4.75*s.elapsed));
        if(s.elapsed>.78)retry();
      }
      camera(dt);return;
    }
    let dir=0;
    for(const k of keys)dir=direction(k);
    for(const p of touches.values()){
      p.t+=dt;
      if(p.id==='left'||p.id==='right')dir=p.id==='left'?-1:1;
      if(p.id==='walk'&&p.t>=.22){
        if(p.t-dt<.22)remember();
        const dx=p.x-project(s.x)[0];dir=abs(dx)<18?0:Math.sign(dx);
      }
    }
    if(dir&&s.target!==null)s.target=null;
    if(!dir&&s.target!==null){
      if(abs(s.target-s.x)<=3){
        s.x=s.target;s.vx=0;s.target=null;
        if(s.visit===s.stage)interact();
      }else dir=Math.sign(s.target-s.x);
    }
    if(s.grounded)s.coyote=.11;
    if(s.buffer>0&&s.coyote>0){
      s.buffer=s.coyote=0;s.vy=-472;s.grounded=false;burst(s.x,0,7,'snow');
    }
    s.buffer=max(0,s.buffer-dt);s.coyote=max(0,s.coyote-dt);
    if(s.y>8)dir=0;
    if(dir)s.face=dir;
    s.vx+=clamp(dir*speed-s.vx,-dt*1960,dt*1960);
    const prev=s.x;
    s.x=clamp(s.x+s.vx*dt,106,finish);
    if(s.lift<.94&&s.x>gate-36){
      s.x=gate-36;s.target=null;s.vx=0;s.visit=-1;
      if(!s.stage)say('水闸未开，向左找水车');
    }
    if(s.bridge<1&&s.x>hinge-28){
      s.x=hinge-28;s.target=null;s.vx=0;s.visit=-1;
      if(s.stage<3)say(s.stage<2?'吊桥未落，向左找火种':'吊桥未落，向左点桥灯');
    }
    if(s.x>=tree-65&&s.checkpoint!==tree&&s.grounded){
      s.checkpoint=tree;say('桥头已存',.62);
    }
    const solid=s.x<=lip+6||s.x>=landing-6;
    if(s.grounded&&!solid)s.grounded=false;
    if(!s.grounded){
      s.vy+=1190*dt;
      const next=s.y+s.vy*dt;
      if(next>=0&&s.vy>0&&s.y<=1&&solid){
        s.y=s.vy=0;s.grounded=true;s.impact=1;
        burst(s.x,0,9,s.x<1200?'snow':'water');
      }else s.y=next;
      if(s.y>8){
        // Below the sill the falling keeper is between the piers, behind the masonry.
        s.vx=0;s.x=mix(s.x,(lip+landing)*.5,1-exp(-10*dt));
      }
      if(s.y>=waterLevel()){
        s.mode='splash';s.elapsed=0;s.y=waterLevel();s.falls++;stop();burst(s.x,s.y,36,'spray');
      }
    }
    const old=s.step;
    if(s.grounded)s.step+=abs(s.x-prev)/46;
    s.bob=mix(s.bob,s.grounded&&abs(s.vx)>6?1:0,1-exp(-18*dt));
    if(!reduced&&floor(old)!==floor(s.step)){
      marks.push({x:s.x,y:floor(s.step)%2?2:-2,at:clock});
      if(marks.length>30)marks.shift();
      if(s.x<1100)burst(s.x,0,3,'snow');
    }
    camera(dt);
  }
  function tick(dt){
    const busy=!reduced||s.vx||s.buffer||s.target!==null||s.mode==='splash'||!s.grounded||
      s.gesture||s.cueTime||s.impact||s.bob>.01||touches.size||keys.size||(s.stage&&s.lift<1)||(s.stage>=3&&(s.signal<1||s.bridge>0&&s.bridge<1));
    const prevCamera=s.camera,steps=Math.ceil(dt*120);
    for(let i=0;i<steps;i++)advance(dt/steps);
    return Boolean(busy||abs(s.camera-prevCamera)>.05);
  }
  function describe(){return s.zone+'，'+s.cue+'。'+(s.stage?'水闸已开，':'水闸未开，')+
    (s.stage<2?'尚未取火':s.stage===2?'提灯有火':s.stage===3?'桥灯已亮':'潮灯已亮')+'，落水 '+s.falls+' 次。';}

  // Paint stable, weathered surfaces once. A tile of correlated pigment gives small edges,
  // broad variations in value, and flecks without reading pixels back from the sky paintings.
  const plates=new Map();
  const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  const pick=a=>a[floor(rnd()*a.length)];
  const line=(pts,col,width=1)=>path(c,pts,col,width);
  const poly=(pts,col,stroke,width=1)=>path(c,pts,stroke,width,col);
  const fill=(x,y,a,b,col)=>{c.fillStyle=col;c.fillRect(x,y,a,b);};
  const disc=(x,y,r,col,stroke,width=1)=>oval(c,x,y,r,r,col,stroke,width);
  const at=(x,y,angle=0)=>{c.save();c.translate(x,y);if(angle)c.rotate(angle);};
  function glow(x,y,rx,ry,col,mid){
    if(rx<.1||ry<.1)return;
    // Each lantern shares a small pre-rasterized falloff, even during its pulse.
    const id=col+(mid||'');
    let sprite=plates.get(id);
    if(!sprite){
      const out=buffer(96,96),ctx=out.getContext('2d');
      const g=ctx.createRadialGradient(48,48,0,48,48,48);
      g.addColorStop(0,col);if(mid)g.addColorStop(.38,mid);g.addColorStop(1,col.slice(0,7)+'00');
      ctx.fillStyle=g;ctx.fillRect(0,0,96,96);
      sprite=out.transferToImageBitmap?.()||out;plates.set(id,sprite);
    }
    c.drawImage(sprite,x-rx,y-ry,2*rx,2*ry);
  }
  function across(x,a,colors){
    const g=c.createLinearGradient(x,0,x+a,0);
    colors.forEach((v,i)=>g.addColorStop(i/(colors.length-1),v));return g;
  }
  function buffer(a,b){
    if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(a,b);
    if(typeof document==='undefined')return new c.canvas.constructor(a,b);
    const out=document.createElement('canvas');out.width=a;out.height=b;return out;
  }
  let texture;
  function textureTile(){
    const out=buffer(256,256),ctx=out.getContext('2d'),img=ctx.createImageData(256,256);
    const n=new Float32Array(65536);
    for(const size of [1,2,4,8,16,32,64]){
      const side=256/size,grid=Float32Array.from({length:side*side},()=>rnd()-.5);
      for(let j=0;j<256;j++)for(let i=0;i<256;i++){
        const x=floor(i/size),u=i/size-x,y=floor(j/size),v=j/size-y,
          r=(x+1)%side,a=y*side,b=(y+1)%side*side;
        n[j*256+i]+=mix(mix(grid[a+x],grid[a+r],u),mix(grid[b+x],grid[b+r],u),v)*(size<4?1.32:1);
      }
    }
    for(let i=0;i<n.length;i++){
      const light=n[i]>0,idx=i*4;
      img.data[idx]=light?240:7;img.data[idx+1]=light?237:17;img.data[idx+2]=light?215:18;
      img.data[idx+3]=min(90,abs(n[i])*(light?25:44)+max(0,n[i]-1.5)*55);
    }
    ctx.putImageData(img,0,0);return out;
  }
  function plate(id,x,y,a,b,paint,grain=.62,prepare=false){
    let out=plates.get(id);
    if(!out){
      const ctx=c,prev=seed;
      seed=1234;for(const letter of id)seed=Math.imul(seed,31)+letter.charCodeAt(0);
      if(!texture)texture=textureTile();
      out=buffer(a,b);c=out.getContext('2d');c.lineJoin=c.lineCap='round';
      c.save();c.translate(-x,-y);paint();c.restore();
      if(grain){
        c.globalCompositeOperation='source-atop';c.globalAlpha=grain;
        c.fillStyle=c.createPattern(texture,'repeat');c.fillRect(0,0,a,b);
      }
      // Keep a bitmap, not a second live display list with thousands of masonry strokes.
      out=out.transferToImageBitmap?.()||out;
      plates.set(id,out);c=ctx;seed=prev;
    }
    if(!prepare)c.drawImage(out,x,y);
    return out;
  }
  function stone(x,y,a,b,col,bevel=.55){
    const k=min(a*.18,b*.22,5),l=y+rnd()*k,r=y+rnd()*k;
    const edge=[x,l+k,x+2*k,l,x+a*.75,y,x+a-k,r,x+a,r+k];
    poly([...edge,x+a-.6,y+b-k,x+a-1.6*k,y+b-.6,x+k,y+b-1,x+.5,y+b-.8*k],col);
    line(edge,'rgba(250,238,202,'+bevel*.37+')',1.25);
    line([x+k,y+b-k*.5,x+a-k,y+b-1,x+a-1,r+2*k],'#00000055',1.4);
    if(a>24&&rnd()<.5){
      const n=x+a*(.23+.6*rnd());
      line([n,y+1,n-3,y+b*.22,n+2,y+b*.33,n-5,y+b*.85],'#09121957',.9);
    }
  }
  const basalt=['#323b39','#364341','#23302d','#35403b','#3e4541','#252e2e','#393c37'];
  function wall(x,y,a,b,bw,bh,palette=basalt){
    fill(x,y,a,b,'#111a1a');
    for(let j=0;j<b;j+=bh){
      for(let i=0;i<a;){
        const wide=min(a-i,bw*(.44+1.25*rnd()));
        stone(x+i,y+j,wide,min(bh,b-j),pick(palette),.45);i+=wide;
      }
    }
  }
  function timber(x,y,X,Y,size,warm=false){
    at(x,y,Math.atan2(Y-y,X-x));
    const a=hypot(X-x,Y-y),b=size*.5;
    poly([0,-b, a*.66,-b*.96,a,-b*1.1,a,b,a*.52,b*.93,0,b],
      ramp(c,-b,size,warm?['#a4885f','#695342','#514237','#281f1d']:['#524d42','#302920','#1c1c19','#101112']),'#0a1111',1.5);
    for(let i=0;i<size*.72;i++){
      const l=rnd()*a*.89,j=rnd()*size-b;
      line([l,j,l+a*.075,j-1,l+min(a-l,a*rnd()*.55),j+rnd()*2],pick(['#201a1679','#eed8a32e','#0809095b']),rnd()*1.8);
    }
    line([1,-b,a*.32,-b-.9,a-1,-b],'#f4e3ba62',1);
    for(const k of [.08,.92])disc(a*k,0,min(3,b*.34),'#181616','#a89b796f');
    c.restore();
  }
  function snow(x,y,a,b){
    const top=[],bottom=[];
    for(let i=0;i<=a+6;i+=6){
      const u=min(a,i);
      top.push(x+u,y-b+(sin(u*.064)+sin(u*.19)*.36+rnd()*.6)*min(3,b*.24));
      bottom.unshift(x+u,y+rnd()*min(b*.45,7)+sin(i/14)*1.6);
    }
    poly([...top,...bottom],ramp(c,y-b,b+4,['#f5f4ed','#d5dfe1','#8ba4ac']));
    line(top,'#fbfff4ba',1.8);
    for(let j=0;j<a/11;j++){
      const x0=x+rnd()*a,len=rnd()*rnd()*23;
      poly([x0-1.8,y+1,x0+.5,y+len+3,x0+2.8,y+1],'#92b4be92');
      line([x0+.2,y+2,x0+.2,y+len*.72+3],'#e8fbff8e');
    }
  }
  function lamp(x,y,z=1,lit=true){
    at(x,y);c.scale(z,z);
    plate(lit?'lit':'cool',-88,-90,176,180,()=>{
      if(lit){
        glow(0,-1,82,87,'#ffb4539e','#f799373a');
        glow(0,1,39,42,'#fff0a495','#ff962976');
      }
      disc(0,-21,5,null,'#453223',2);
      poly([-15,-11,0,-20,15,-11,11,-8,8,14,1,21,-8,15,-11,-8],
        ramp(c,-20,39,['#ba985e','#33271e','#1c1816','#5b3e1f']),'#170e0a',1.4);
      poly([-10,-8,10,-8,7.1,13,-7,13],lit?
        ramp(c,-8,21,['#e18a32','#fff5ac','#ffcb63']):'#506261','#0d1214',1.6);
      line([-1,-8,0,13],'#4f2e12',1.4);line([-11,1,11,1],'#593518',1.8);
      if(lit){
        glow(0,0,21,24,'#fffed783');
        disc(3,5,2.4,'#ffffe4');
      }
    },0);
    c.restore();
  }
  function sky(id,opacity=1){
    const img=globalThis.reachArt?.[id],width=small?(id===2?1240:1580):id===1?1620:1480;
    const height=width*(img?.naturalHeight||9)/(img?.naturalWidth||16);
    const depth=id===1?dolly*(small?.16:.26):0,zoom=1+depth;
    const pivot=[640,2040,4450][id],focus=small?[.63,.43,.50][id]:[.54,.48,.5][id],
      x=clamp(w/2-width*zoom*focus-(s.camera-pivot)*[.19,.095,small?.40:.15][id],w-width*zoom,0),
      y=min(0,base-height*zoom*[.66,.745-depth*.18,.812][id]);
    c.save();c.globalAlpha=opacity;
    if(img?.naturalWidth&&img.complete!==false){
      at(x,y);c.scale(zoom,zoom);
      const tall=Math.ceil(height);
      plate('sky'+id+'-'+width,0,0,width,tall,()=>c.drawImage(img,0,0,width,tall),0);
      c.restore();
      fill(0,y+height*zoom-2,w,h,'#142d31');
    }else{
      fill(0,0,w,h,ramp(c,0,h,['#183041','#698791','#fae0b0','#688d90','#233e45']));
      glow(w*.62,h*.38,w*.5,h*.36,'#ffedbc91');
      for(let j=0;j<4;j++){
        const pts=[0,h];
        for(let i=0;i<=w+10;i+=10){
          const u=i+s.camera*(.06+j*.055);
          pts.push(i,h*(.35+j*.094)+48*sin(u/141+j)+22*sin(u/48)+9*sin(u*.057)+5*sin(u*.48));
        }
        poly([...pts,w,h],['#99aeb1','#688592','#425e66','#243e47'][j]);
      }
    }
    if(id===1)fill(0,base-104,w,h,ramp(c,base-104,340,['#1a394000','#14383d47','#0f252bee']));
    const mistY=base-(id===0?156:id===1?128:144);
    for(let i=0;i<5;i++){
      const dx=((i*433+clock*12-s.camera*.085+3200)%(w+600))-300;
      glow(dx,mistY+sin(i*1.8)*50,344,18+11*i,'#e2efe712');
    }
    c.restore();
  }
  function horizon(){
    const boundary=project(1220)[0],sea=smooth((s.camera-3820)/455);
    if(boundary>0)sky(0);
    if(boundary<w){
      c.save();c.beginPath();c.rect(max(0,boundary),0,w,h);c.clip();
      if(sea<1)sky(1);if(sea>0)sky(2,sea);c.restore();
    }
  }
  function mill(){
    if(left<wheelCenter()+188){
      at((s.camera-640)*.09,0);
      plate('mill',-400,-590,980,694,()=>{
        wall(-400,-480,648,506,46,24,['#2d2b25','#363634','#2a2a27','#3c3a31','#252623','#454037']);
        fill(-405,-523,659,560,across(-100,352,['#0d1414a9','#09121575','#63513b2e']));
        timber(229,-350,226,28,21);timber(231,-222,352,-307,19);
        timber(214,-298,531,-298,35);timber(224,-316,538,-316,16);
        for(let j=259;j<540;j+=61){
          timber(j,-278,j,-331,10);snow(j-27,-322,55,14);
        }
        timber(534,-327,535,-281,10);
        // Broken roof, inset arch doorway and light catching in its recess.
        fill(-400,-553,650,220,ramp(c,-550,220,['#000f12','#03090cb0','#15171800']));
        at(-76,-527,.67);
        timber(0,0,421,0,42);timber(0,14,417,14,11);snow(0,-14,420,27);
        for(let i=8;i<410;i+=32)line([i,-14,i+7,17],'#10131384',3);
        c.restore();
        c.globalCompositeOperation='destination-out';poly([-396,-594,270,-594,265,-305,-19,-544,-396,-571],'#000');
        c.globalCompositeOperation='source-over';
        timber(20,-550,20,-456,48);snow(-19,-535,78,15);
        for(const x of [30,69]){
          fill(x,-276,17,51,'#0c1010');disc(x+8.5,-276,8.5,'#060b0a');
          line([x+17,-276,x+17,-225,x,-225],'#858063',2);snow(x-4,-223,25,5);
        }
        c.beginPath();c.arc(85,-127,50,PI,tau);c.lineTo(135,-16);c.lineTo(35,-16);
        c.fillStyle='#171715';c.fill();
        for(let j=0;j<8;j++){
          const xx=39+11.7*j,yy=-121-Math.sqrt(48*48-(xx-84)**2);
          timber(xx,yy,xx,-18,11);
        }
        for(const j of [0,1,2,3]){
          stone(12,-125+27*j,22,27,'#494038');
          stone(137,-125+27*j,22,27,'#463c31');
        }
        for(let j=0;j<12;j++){
          at(85,-127,PI+j*PI/12);
          poly([51,0,73,-1,71,18,49,13],pick(['#675544','#43362e','#605549']),'#241f19',1.8);
          line([53,1,70,0],'#9c8565');c.restore();
        }
        timber(35,-70,131,-70,8);timber(35,-122,131,-122,7);
        fill(29,-164,110,147,ramp(c,-164,141,['#00000066','#00000043','#00000096']));
        line([165,-196,165,-223,205,-223,205,-201],'#0c1212',5);
        line([165,-201,193,-223],'#141413',4);
        line([205,-220,205,-181],'#24170c',3);
        glow(199,-144,130,165,'#f1954064');
        timber(320,125,448,-112,24);timber(571,107,449,-102,28);
      },.45);
      lamp(205,-160,1.08);
      if(s.wheel){
        c.save();c.globalAlpha=s.wheel*.61;
        for(let i=0;i<34;i++){
          const t=(clock*1.65+i*.37)%1,x=511+sin(i*112)*10+20*t,y=-283+205*t*t;
          line([x,y,x+t*4,y+12+18*t],['#cee9e4a6','#a8c6c480','#386176a6'][i%3],1+i%3);
        }
        c.restore();
      }
      at(wheel,-84,s.angle);
      plate('wheel',-184,-184,368,368,()=>{
        disc(0,0,147,null,'#131513',20);
        for(let j=0;j<12;j++){
          at(0,0,j*tau/12);timber(0,0,156,0,15);
          timber(153,-21,162,20,19);timber(157,-21,164,18,8);c.restore();
        }
        disc(0,0,145,null,'#17191b',18);disc(0,0,153,null,'#61533e',2.4);
        for(let j=0;j<36;j++){
          at(0,0,j*tau/36);
          poly([137,-12,152,-13,152,13,137,12],pick(['#30281e','#23201c','#463d30','#3a332a']),'#181513',1.5);
          line([150,-10,150,9],'#9d876552',1.3);
          disc(144,0,2,'#191519','#8c856a',.9);
          if(j%3===0){fill(136,-5,18,11,'#181d1b');disc(145,1,3,'#201e1e','#807c68');}
          c.restore();
        }
        disc(0,0,37,'#221f1c','#0c0f0d',5);
        disc(0,0,28,'#393329','#77705f',2);
        for(let j=0;j<12;j++)disc(cos(j*PI/6)*24,sin(j*PI/6)*24,3,'#1c1c19','#a29978',.6);
        disc(0,0,19,'#101313','#3f4038',2);
      },.48);
      c.restore();
      if(s.wheel<1){
        c.save();c.globalAlpha=1-s.wheel;
        plate('ice',244,-279,420,235,()=>{
          for(let i=-4;i<=4;i++){
            at(wheel,-84,i*PI/12);snow(-16,-153,33,8);c.restore();
          }
        });
        c.restore();
      }
      c.restore();
    }
    plate('rail',-160,-95,1390,466,()=>{
      for(let i=0;i<4;i++){
        const x=576+150*i;
        line([x,-57,x+150,-57],'#131b1c',8);
        timber(x,-67,x,-12,10);
        if(i!==0){wall(x,-47,144,36,35,27);snow(x,-46,145,10);}
        if(i===1||i===3){wall(x-13,-67,36,54,30,22);snow(x-15,-66,40,11);}
      }
      // The deep millrace remains visible below the snow path.
      fill(-160,26,1390,320,ramp(c,26,260,['#132122','#10272b','#243b3d']));
      for(let i=0;i<560;i++){
        const x=-150+rnd()*1390,y=40+rnd()*280;
        line([x,y,x+rnd()*25+2,y+rnd()*1.8],'#c1d9cb21',rnd()*1.5);
      }
      timber(310,193,393,40,17);timber(483,77,492,210,11);
      wall(-160,48,396,270,57,38);
      wall(589,40,620,287,57,38);
      fill(-160,55,1400,240,ramp(c,50,230,['#051015a8','#111c1f00']));
      wall(-160,22,1390,64,43,35);
      for(let j=0;j<110;j++){
        const x=rnd()*1290-100,y=33+rnd()*16,L=rnd()**4*60+8;
        poly([x-3,y,x+1,y+L,x+3,y],ramp(c,y,L,['#abc4cc','#83a6b377']));
      }
      const top=[],edge=[],height=x=>-28+4*sin(x*.02)+2.5*sin(x*.044)+1.2*sin(x*.091)+sin(x*.48);
      for(let i=-160;i<=1230;i+=4){
        top.push(i,height(i)+rnd()*2);
        edge.unshift(i,43+sin(i*.044)*3+sin(i*.102)*4+rnd()*6);
      }
      poly([...top,...edge],ramp(c,-38,92,['#e7ebea','#bdcfd5','#e3e8e5','#92a9ad']));
      line(top,'#fffffea6',2);
      for(let i=0;i<3500;i++){
        const x=rnd()*1380-158,y=height(x)+rnd()*65;
        line([x,y,x+rnd()*14+1,y-rnd()*1.5,x+rnd()*18+6,y+.5],pick(['#58717c24','#51657027','#fffff95e']),.4+rnd()*1.45);
      }
      glow(153,-15,174,59,'#ffdea6b5');
    },.54);
    if(left<590){
      for(let i=0;i<20;i++){
        const x=262+(i*79+clock*38)%300,y=113+sin(i*39)*31;
        line([x,y,x+sin(i*1.33)*10,y+1],'#bcdddd42',1);
      }
    }
    if(s.stage===0)glow(wheelCenter(),-82,47,45,'#ffd4849c');
    if(left>1198||right<1090)return;
    const lift=smooth(s.lift);
    at(gate,-195*lift);
    plate('gate',-44,-438,98,471,()=>{
      for(let i=-28;i<42;i+=17){
        timber(i,-210,i,-5,15);
        poly([i-7,-11,i,-1,i+8,-12],'#1a211e');
        line([i,-210,i,-414],'#20231f',6);
      }
      timber(-42,-140,40,-140,16);timber(-42,-27,39,-27,15);
      timber(-31,-139,33,-29,11);snow(-46,-209,87,10);
    },.42);
    c.restore();

  }
  function snowyTree(){
    at(1385-(s.camera-640)*.43,0);
    plate('tree',-639,-590,891,973,()=>{
      bough(5,234,-1.62,279,73,4);bough(-8,-43,-1.88,240,54,4);
      bough(-82,-262,-1.76,242,43,4);bough(-110,-425,3.43,170,28,6);
      bough(-199,-445,3.05,137,14,5);bough(-76,-263,-.94,125,24,5);
    },.32);
    c.restore();
    at(-(s.camera-640)*.19,0);
    plate('bank',-336,19,1837,384,()=>{
      const crest=x=>85+151*exp(-abs(x-346)/151)+sin(x/157)*19+cos(x*.028)*7+sin(x*.07)*3+
        smooth((x-1100)/165)*174;
      for(let j=0;j<2;j++){
        const edge=[],rim=[];
        for(let i=-333;i<=1415;i+=4){
          const y=crest(i)+j*(47+9*sin(i*.02))+rnd()*2.2;
          edge.push(i,y);rim.unshift(i,y+22+rnd()*7+sin(i*.1)*5);
        }
        poly([...edge,1415,404,-333,404],ramp(c,74,244,j?
          ['#cfdbdf','#bdcfd5','#839da9','#47606a']:['#415353','#374447','#243537','#16272e']));
        if(!j){
          for(let x=-320;x<1322;x+=19+rnd()*27){
            const y=crest(x);
            line([x,y+20,x-2,y+25,x+1,y+38,x-4,y+40,x-3,y+63],'#172323c4',1.3);
          }
          poly([...edge,...rim],ramp(c,77,145,['#dce4e4','#a6bbc1','#6b7b82']));
        }
        line(edge,'#edf5f469',1.6);
      }
      for(let x=-318;x<1264;x+=83+rnd()*220){
        const y=crest(x)+44;
        for(let j=0;j<17;j++){
          const ox=x+(rnd()-.5)*17,u=x+(rnd()-.5)*50,v=y-rnd()*36-12;
          line([ox,y,ox*.5+u*.5,y*.41+v*.59,u,v],'#20221ec2',.7+rnd()*.95);
          line([u,v,u+2,v-5],'#6b5f48',1.25);
        }
      }
      for(let j=0;j<550;j++){
        const x=-130+rnd()*1480,y=crest(x)+57+rnd()*58;
        line([x,y,x+13,y-1,x+26,y+1],pick(['#3a545b25','#fafbfc2d']),rnd()*1.5);
      }
    });
    c.restore();
  }
  function stanchion(x,y,lit,high=false){
    at(x,y);
    const H=high?132:94;
    plate('cup'+H,-44,-156,88,174,()=>{
      oval(c,0,0,34,8,'#020a10a1');
      fill(-11,-H+10,22,H-20,across(-11,22,['#0d191b','#46514a','#867d61','#303435','#172328']));
      for(const [a,b,z] of [[-H+9,10,19],[-H+20,5,13],[-24,6,14],[-18,9,20],[-10,9,25]]){
        fill(-z,a,2*z,b,ramp(c,a,b,['#b1aa8c','#494b40','#202d2f']));
        line([-z,a+b,z,a+b],'#11191c',1.4);
      }
      poly([-26,-H-6,26,-H-6,15,-H+10,-15,-H+10],
        across(-26,52,['#202728','#63513b','#b49061','#625342','#191d1b']),'#1e211d',1.3);
      oval(c,0,-H-6,26,4,'#0e201f','#ab9365',1.5);
      for(let i=-1;i<=1;i++)disc(i*12,-H,1.3,'#e1ba7e');
    },.38);
    if(lit){
      glow(0,-H-12,112,123,'#ffb23ed4','#ff8a2c41');
      glow(3,2,109,14,'#ffc45863');
      oval(c,-2,2,29,4,'#0c100ec6');
      for(let j=0;j<7;j++){
        const l=(18+(1.12-.29*abs(j-3))*29+3.1*sin(clock*7+j*11))*(high?1.5:1);
        const dx=(j-3)*4.5;
        poly([dx-6,-H-7,dx-8,-H-l*.49,dx+sin(clock*5+j)*5,-H-l*.72,dx+8+sin(clock*4-j)*4,-H-l,dx+6,-H-l*.45,dx+5,-H-7],
          ramp(c,-H-l,l,['#fd6e2300','#ff9333cb','#fff9ac']));
      }
      glow(0,-H-17,29,30,'#ffffcd');oval(c,0,-H-9,15,3,'#fffada');
    }
    c.restore();
  }
  function hangingVine(x,y,dir=1){
    const flower=['#53475e','#756383','#9d8da5','#b4a1a5'];
    for(let i=0;i<11;i++){
      const dx=x+dir*i*10,dy=y-28*sin(i*.27),len=25+55*rnd();
      line([dx,dy,dx+8,dy+len*.5,dx,dy+len],'#414420',1.7);
      for(let j=0;j<27;j++){
        const f=rnd(),u=dx+(rnd()-.5)*(1-f)*38+sin(f*3)*6,v=dy+len*f;
        at(u,v,(rnd()-.5)*1.6);
        oval(c,0,0,1.5+3*(1-f),4+rnd()*3,f<.26?pick(['#515931','#273523','#727846']):pick(flower));
        c.restore();
      }
    }
  }
  function hall(){
    const anchor=(s.camera-1980)*.24;
    if(small){
      fill(1189,-936,hinge-1189,346,'#0e1413');
      fill(1156,410,hinge-1156,180,'#111a19');
    }
    // The pier spacing is narrower in projection than in the plane of the walk.
    c.save();c.beginPath();c.rect(1182,-720,hinge-1182,1070);c.clip();
    at(anchor,0);
    if(right>1294)plate('gallery',924,-651,2140,632,()=>{
      for(let i=-2;i<6;i++){
        const x=1274+i*302;
        at(x,0);
        plate('arch',-44,-650,369,626,()=>{
          fill(-2,-650,306,317,ramp(c,-640,323,['#0b1112','#0f1311','#1e201a']));
          fill(0,-357,302,24,'#1c1c19');
          for(let j=0;j<5;j++)timber(0,-538+j*42,303,-538+j*42,14);
          timber(-69,-586,5,-347,29);timber(-4,-357,303,-357,32);
          fill(1,-639,301,302,ramp(c,-607,255,['#000000ab','#0000001f','#00000060']));
          for(const flip of [1,-1]){
            at(flip===1?0:302,-236);c.scale(flip,1);
            poly([-5,-106,153,-106,92,-94,32,-55,19,3,-8,2],'#262820');
            timber(4,-18,74,-104,17);
            c.restore();
          }
          // Three concentric rows of voussoirs around each arch.
          at(151,-237);c.scale(1,.74);
          for(let k=0;k<23;k++){
            const a=PI+k*PI/23,b=a+PI/23;
            for(const [r,R,col] of [
              [121,129,pick(['#45493c','#857f63','#656445'])],
              [129,153,pick(['#a79974','#8c8770','#696951','#92917d','#867e66'])],
              [153,158,'#393b2c']]){
              poly([r*cos(a),r*sin(a),R*cos(a),R*sin(a),R*cos(b),R*sin(b),r*cos(b),r*sin(b)],
                col,'#494438',.63);
              line([r*cos(a),r*sin(a),r*cos(b),r*sin(b)],'#efe1b275',2);
            }
          }
          c.restore();
          fill(-30,-238,61,170,across(-30,60,['#302f2c','#6a6956','#404638','#2e342b','#565a45','#373a31']));
          for(const i of [-17,17]){
            fill(i-8,-232,16,152,across(i-8,16,['#263129','#a7aa8a','#726e58','#2a342c']));
            for(let j=1;j<4;j++)line([i-7,-232+37*j,i+7,-233+37*j],'#292e2566',1.4);
          }
          for(const [y,z,b] of [[-249,36,9],[-240,32,8],[-232,27,6],[-89,31,9],[-80,34,8]]){
            fill(-z,y,z*2,b,ramp(c,y,b,['#b6ad8d','#555947','#2b3028']));
          }
          for(let j=0;j<245;j++){
            const x=(rnd()-.5)*54,y=-230+rnd()*145;
            line([x,y,x-1,y+rnd()*18],pick(['#fcf2d121','#10180f54']),1.2);
          }
          fill(0,-81,303,51,'#101715');
          for(let i=0;i<6;i++)stone(i*51,-81,51,41,pick(['#17221d','#1b241e','#19251e']));
          line([0,-80,302,-80],'#8a967b',1.7);
        },.53);
        if(i%3===0){
          plate('vine',12,-348,152,198,()=>hangingVine(37,-267),.45);
        }
        if(i%2!==0){
          line([126,-431,126,-409],'#0a0a08',2.4);
          glow(125,-418,86,42,'#faad6566');
          lamp(126,-388,.91);
        }
        if(i%3===1){
          glow(0,-149,76,108,'#ffca6aad');lamp(0,-156,.73);
        }
        if(i===2){
          line([151,-342,151,-311],'#1f271c',4);
          poly([144,-315,155,-315,162,-308,166,-288,173,-284,172,-280,129,-280,128,-284,136,-289,139,-308],
            across(129,44,['#111815','#394432','#59644b','#1f2c26','#141b17']),'#273128');
          disc(151,-277,5,'#18251d');
          line([151,-274,152,-237],'#866d4e',1.1);
        }
        c.restore();
      }
    },0);
    c.restore();c.restore();
    if(right>1156)plate('paving',1156,-48,1494,508,()=>{
      fill(1156,-48,1494,508,ramp(c,-48,310,['#26302a','#30352f','#172024','#121f20']));
      for(let j=0,y=-44;j<8;j++){
        const a=70+j*38,b=17+j*9;
        for(let x=1120-(j%2)*a*.4;x<2680;x+=a){
          stone(x,y,a-1,b,pick(['#31382f','#333728','#303630','#273330','#282f2b']),.49);
        }
        y+=b;
      }
      fill(1156,-48,1494,508,ramp(c,-48,266,['#09120879','#050d1004','#060e1391','#07100ef8']));
      for(let j=0;j<1400;j++){
        const x=1145+rnd()*1520,y=rnd()*226-37;
        line([x,y,x+12*rnd(),y-.5],pick(['#faf1d616','#03080565','#e6fff311']),rnd()*1.8);
      }
    },.62);
    c.save();c.beginPath();c.rect(1220,-54,hinge-1220,310);c.clip();
    at(anchor,0);
    if(right>1294)plate('pier-light',1080,-54,1920,182,()=>{
      for(let j=0;j<6;j++){
        const x=1417+302*j;
        glow(x,-21,184,39,'#ffecbd73');
        glow(x-43,9,167,43,'#e7f2ce42');
        if(j%2===1)glow(x-120,14,140,27,'#f7ad6447');
        poly([x-172,-35,x-122,-35,x-211,64,x-375,98],'#09101a42');
        glow(x-252,33,134,42,'#01101535');
      }
    },0);
    c.restore();
    if(right>1538){
      at(1945-anchor*.5,49,-.19);
      plate('glass',-157,-29,314,60,()=>{
        glow(-4,0,153,22,'#acfae846');
        for(let x=-93;x<82;){
          const t=13-abs(x*.07),dx=9+rnd()*23;
          poly([x,-t*.32,x+dx*.74,-t,x+dx+7,t*.59,x+4,t],
            pick(x< -42&&x> -68?['#ffcd708f']:['#bde6d674','#78b19872','#a5dabb85']));
          line([x+3,t,x+dx*.7,-t],'#182819b5',1.45);
          x+=dx;
        }
      },.43);c.restore();
    }
    c.restore();
    if(right>1312)plate('cracks',1200,-38,1450,143,()=>{
      for(let j=0,y=-27;j<5;j++){
        line([1200,y,2650,y],'#09141461',1.45);
        const a=78+j*39,b=24+j*8;
        for(let x=1294+j*22;x<2650;x+=a){
          line([x,y,x-rnd()*12,y+4,x-5,y+b*.71,x-rnd()*16,y+b],'#0b17156b',1.55);
        }
        y+=b;
      }
      for(let i=0;i<580;i++){
        const x=1202+rnd()*1440,y=-39+rnd()*129;
        line([x,y,x+rnd()*22,y-.9],pick(['#04121255','#ddede628']),1);
      }
    },0);
    if(left<1378)plate('entry',1052,-680,326,1050,()=>{
      wall(1188,-670,123,679,57,38);
      timber(1197,-650,1202,0,19);timber(1299,-621,1299,-24,24);
      timber(1088,-445,1236,-445,34);timber(1189,-336,1108,-443,22);
      snow(1079,-458,148,19);
      wall(1169,-46,177,76,69,34);
      poly([1142,2,1318,-44,1328,342,1121,364],'#182225');
      wall(1140,27,178,315,47,37);
      for(let j=0;j<6;j++){
        const x=1137+28*j;
        stone(x,-5,30,39,'#535651');snow(x,-5,29,5+rnd()*5);
      }
      fill(1177,-642,148,644,across(1177,148,['#0000002a','#03070e87','#00000000']));
    },.46);
    if(left<1370)lamp(1262,-184,1);
    if(left<relay+135&&right>relay-135)stanchion(relay,-6,s.stage>=3);
    if(left<flame+135&&right>flame-135)stanchion(flame,-6,true);
    for(let j=0;j<4;j++){
      const x=1750+j*222;if(x<left-60||x>right+60)continue;
      line([x,-80,x,-54],'#3e2d17',3);
      lamp(x,-62,.58,s.signal>(x-relay)/(hinge-relay));
    }
  }
  function colonnade(){
    // Near timber crosses quickly. Cut away locally so a keeper can never get lost behind it.
    for(const q of [1232,1810,2372]){
      const x=q+(q-s.camera)*.42;
      if(x<left-124||x>right+122)continue;
      const d=min(abs(x-s.x),s.stage===1?abs(x-flame):s.stage===2?abs(x-relay):Infinity);
      at(x,0);
      const beam=plate('beam',-106,-653,224,1080,()=>{
        timber(0,-650,0,342,78);
        fill(-43,-645,85,927,across(-43,85,['#050805ed','#070d0ed6','#030806e3','#17160ccc']));
        for(let j=0;j<3;j++){
          fill(-54,-475+j*18,108,13,ramp(c,-475+j*18,13,['#20231c','#040604']));
        }
        for(const [x,y,a,b] of [[-59,41,118,36],[-72,74,144,76],[-89,147,178,327]]){
          stone(x,y,a,b,'#101b1a',.15);
          fill(x,y+3,a,7,'#04070958');
        }
      },.27,d<90);
      if(d<90){
        // Keep the column opaque above the walk. Only the opening around the
        // figure fades, leaving the roof and the distant view undisturbed.
        plate('cut-beam',-106,-653,224,1080,()=>{
          c.drawImage(beam,-106,-653);
          c.globalCompositeOperation='destination-out';
          const fade=c.createRadialGradient(0,-62,61,0,-62,177);
          fade.addColorStop(0,'#000000d6');fade.addColorStop(1,'#00000000');
          fill(-106,-239,224,354,fade);
        },0);
        c.globalAlpha=smooth((d-19)/71);
        c.drawImage(beam,-106,-653);
      }
      c.restore();
    }
  }
  function bough(x,y,angle,length,r,n,leaves=false){
    const X=x+cos(angle)*length,Y=y+sin(angle)*length;
    const dx=sin(angle),dy=-cos(angle),points=[],edge=[],rim=[];
    let mx,my;
    for(let i=0;i<=12;i++){
      const u=i/12,k=(sin(PI*u)*.063+sin(2*PI*u)*.019)*length+(rnd()-.5)*r*.25;
      const a=mix(x,X,u)+k*dx,b=mix(y,Y,u)+k*dy,t=(.53-.26*u)*r;
      if(i===6){mx=a;my=b;}
      points.push(a+dx*t,b+dy*t);edge.unshift(a-dx*t,b-dy*t);
      rim.push(a+dx*t*.66,b+dy*t*.66);
    }
    poly([...points,...edge],leaves?'#34291f':'#0d1517');
    if(r>2){
      line(rim,leaves?'#8f774b':'#354141',r*.21);
      if(!leaves&&dy>.36)line(edge,'#b3c8ce',r*.16);
    }else line([x,y,mx,my,X,Y],leaves?'#59452d':'#111619',.96);
    if(n>0){
      bough(X,Y,angle+(rnd()-.5)*.81,length*(.63+rnd()*.24),r*.64,n-1,leaves);
      bough(mx,my,angle+(rnd()>.5?1:-1)*(.35+rnd()*.65),length*.63,r*.38,n-1,leaves);
    }else if(leaves){
      for(let j=0;j<90;j++){
        const a=rnd()*tau,d=rnd()**.48,u=X+45*cos(a)*d,v=Y+23*sin(a)*d;
        c.beginPath();c.ellipse(u,v,rnd()*5+2,rnd()*2+1,a,0,tau);
        c.fillStyle=pick(v<Y?['#849357','#b3ac66','#566642','#9a9f60']:['#263b24','#4d5930','#394832','#647445']);
        c.fill();
      }
    }
  }
  function waves(x,y,a,b,count,bright=false){
    // A few batched paths keep the wavelets cheap under software rendering.
    for(let i=0;i<3;i++){
      c.beginPath();
      for(let j=i;j<count;j+=3){
        const f=sin(j*465.3)*.5+.5,dy=f*b+sin(clock+j)*1.8;
        const dx=(j*343.63+clock*(11+7*f)+sin(j*151)*50)%a,dx2=2+f*4+(sin(j*42.74)*.5+.5)*16;
        if(x+dx<left-35||x+dx>right)continue;
        if(i===2&&sin(j+clock*3)<.66)continue;
        c.moveTo(x+dx,y+dy);c.lineTo(x+dx+dx2*.7,y+dy+.45);c.lineTo(x+dx+dx2,y+dy-.6);
      }
      c.strokeStyle=['#ccd9cd36','#0a1a1f54',bright?'#ffeac9ba':'#dbf0eb89'][i];
      c.lineWidth=.9+i*.2;c.stroke();
    }
  }
  const waterLevel=()=>191+2*sin(1.43*clock);
  function crossing(){
    if(left>4170)return;
    const level=waterLevel();
    fill(hinge,0,1480,612,ramp(c,0,417,['#13283300','#19313341','#07191bb0']));
    // Beyond the piers, the highlights from the far shore broaden into shorter
    // green and silver brush strokes. The faces of the piers still mask this water.
    plate('bay',hinge,78,1498,406,()=>{
      fill(hinge,78,1498,406,ramp(c,78,310,['#597f7900','#52726eb4','#32534fea','#213f40','#112933']));
      for(let j=0;j<840;j++){
        const f=rnd(),x=hinge+rnd()*1480,y=91+f*334,l=(.4+f)*(12+57*rnd());
        line([x,y,x+.38*l,y-rnd()*2,x+l,y+1],pick(['#28454241','#83a9a54a','#123d3a56','#0d202832','#e9d8b420']),.5+f*2.7);
      }
    },.28);
    waves(hinge,23,1450,328,341);
    plate('hoist',2548,-610,175,942,()=>{
      timber(2618,-584,2618,177,40);timber(2562,-345,2614,-221,19);
      timber(2576,-340,2706,-342,26);
      for(let n=0;n<3;n++)disc(2681,-328,17-n*5,n===1?'#745539':'#262520','#0d1414',1.8);
      wall(2589,-64,70,369,46,22);
      timber(2584,-39,2666,-38,15);
      line([2615,-88,2649,-88,2649,-51],'#35271c',4);
    });
    lamp(2649,-61,.85);
    const angle=-1.24*(1-smooth(s.bridge)),span=end-hinge;
    const cx=hinge+(span-12)*cos(angle),cy=(span-12)*sin(angle);
    for(const a of [-1,1]){
      const x=2681+a*6;
      line([x,-329,cx,cy],'#121714',3.4);line([x+1,-330,cx+1,cy],'#856f56',1);
      const n=floor(hypot(cx-x,cy+330)/12);
      for(let i=1;i<n;i++)disc(mix(x,cx,i/n),mix(-329,cy,i/n),2.1,'#64503c','#241b10');
    }
    at(hinge,0,angle);
    plate('drawbridge',-19,-46,327,145,()=>{
      timber(0,40,span,40,20,true);
      for(let i=0;i<14;i++){
        const x=i*20;
        timber(x+10,-8-rnd()*7,x+10,23+rnd()*3,19,true);
        line([x,3,x+19,2],'#eed8a0a5',1.2);
      }
      timber(0,23,span,23,13);
      for(let i=0;i<17;i++)disc(i*17,23,2.1,'#181712','#877456');
    });
    c.restore();disc(hinge,3,14,'#5d5036','#151715',4);disc(hinge,3,7,'#22231c');
    for(const [x,a] of [[end,lip-end],[landing,coast-landing+12]]){
      if(x+a<left-40||x>right+20)continue;
      at(x,0);
      const id='bridge'+x;
      const arch=()=>{
        // Cut the clear span out of the pier, then fit the keystones to its ellipse.
        wall(0,0,a,204,44,26);
        fill(0,0,a,208,ramp(c,0,204,['#0f191bf7','#151f21a0','#23302d2f','#18241ed9']));
        const rx=a*.305;
        c.globalCompositeOperation='destination-out';
        oval(c,a*.5,162,rx,106,'#000');fill(a*.5-rx,162,2*rx,61,'#000');
        c.globalCompositeOperation='source-over';
        const depth=x===end?1:-1;
        const inner=u=>[a*.5+depth*8+(rx-11)*cos(u),162+91*sin(u)];
        for(const z of [-1,1]){
          const u=a*.5+rx*z,v=a*.5+depth*8+(rx-11)*z;
          poly([u,160,v,160,v,193,u,193],'#121f20');
        }
        for(let i=0;i<23;i++){
          const u=PI+i*PI/23,v=PI+(i+1)*PI/23;
          const p=(a1,z)=>[a*.5+(rx+z)*cos(a1),162+(106+z)*sin(a1)];
          poly([...p(u,0),...inner(u),...inner(v),...p(v,0)],pick(['#101c1f','#152122','#1b2b29']),'#10191c');
          line([...p(u,0),...inner(u)],'#ab9e6d3c',1);
          poly([...p(u,0),...p(u,33),...p(v,33),...p(v,0)],
            pick(['#28302c','#28332f','#242e2b','#353a32','#202926']),'#171f20',1);
          line([...p(u,29),...p(v,29)],'#9e95602b',1.1);
          line([...p(u,1),...p(v,1)],'#99a88d34',1.3);
          const [sx,sy]=p(u,5);
          if(i%4===0)line([sx,sy,sx+3,sy-7,sx-1,sy-10,sx+6,sy-13],'#0a1616ab',1.8);
        }
        for(const z of [0,a*.805]){
          fill(z,154,a*.195,54,ramp(c,154,54,['#1c292700','#3b442a9f','#172b1e']));
          line([z,166,z+a*.195,166],'#9098638c',1.4);
          for(let j=0;j<105;j++){
            const l=z+rnd()*a*.192,u=rnd()*46+146;
            oval(c,l,u,rnd()*5,rnd()*2,pick(['#78814154','#b5bb8250','#151d1bb3','#252d2061']));
          }
          for(let j=0;j<44;j++){
            const l=z+rnd()*a*.192,u=rnd()*20+166,k=rnd()*3;
            disc(l,u,k,'#21342d','#8e8d5e75',.8);
            line([l-k,u,l,u-k,l+k,u],'#b9b7789b',.9);
          }
          // Symbols worn into different piers: land, the boat, and a returning wave.
          const u=z+a*.095;
          at(u,96);
          if(x===end&&z===0){
            for(let i=0;i<12;i++){
              const r=i*tau/12;
              line([14*cos(r),14*sin(r),26*cos(r),26*sin(r)],'#8884678d',3);
            }
            disc(0,0,12,'#5257489c','#797866c4',2);
          }else if(x===end){
            poly([-39,5,-21,10,7,11,38,5,21,21,-18,20],'#4c5449','#19251e',3);
            line([-40,4,-21,9,7,10,37,4],'#aba58bb0',3);
            line([-4,-32,-4,9],'#777864',3);
            poly([-8,-23,-29,2,-9,4],'#5b6355','#253128');
            poly([1,-31,5,-25,19,-13,28,2,1,5],'#646951','#30372b');
            line([1,-28,1,2,21,0],'#89876c',1.8);
            for(let j=0;j<3;j++){
              line([6+j*4,-21+j*5,9+j*5,0],'#333d32a4',1.1);
              line([7+j*4,-21+j*5,10+j*5,0],'#a79c728c',1.1);
              line([-20+j*9,13,-17+j*9,19],'#998f6a63',2);
            }
            line([-35,9,-18,14,9,14,27,9],'#262e25',1.8);
            for(let i=0;i<3;i++)line([-33,27+6*i,-23,25+6*i,4,26+6*i,19,23+6*i,33,26+6*i],'#606150',1.6);
          }else{
            for(let i=0;i<3;i++){
              const t=i*9;
              line([-26,t,-10,t+3,4,t-4,17,t-6,24,t-2],'#64634fa6',3);
            }
            line([-24,-12,-12,-15,2,-24,14,-27,20,-21,12,-16,10,-21],'#77735ba4',4);
          }
          c.restore();
          // Limestone seams cut through the reliefs. Dark undercuts and pale
          // broken lips are painted into the same slab and its reflection.
          const span=a*.195;
          for(let j=0;j<53;j++){
            const d=z+rnd()*span,v=27+rnd()*126,run=rnd()*29+4;
            line([d,v,d-rnd(),v+run],pick(['#0b171668','#e4e6bc30','#15241fab']),rnd()*1.5);
            const l=rnd()*9+2;
            poly([d-l*.4,v,d+l*.5,v-2,d+l,v,d+l*.35,v+2,d-l*.3,v+1],
              pick(['#09151566','#92a77e38','#2d3634a8','#857e6340']));
          }
          for(let j=0;j<3;j++){
            let d=z+span*(.16+.32*j)+rnd()*6,v=20+rnd()*47;
            for(let k=0;k<8;k++){
              const D=clamp(d+rnd()*23-11,z,z+span),V=v+5+rnd()*8;
              line([d-1,v,D-1,V],'#908a6b60',.85);
              line([d,v,D,V],'#081517c4',.9+rnd()*.8);
              if(k===3)line([d,v,d+6,v+8,d+12,v+9],'#121915',.9);
              d=D;v=V;
            }
          }
          for(let j=0;j<29;j++){
            const d=z+span*rnd(),v=149+rnd()*25,r=2+rnd()*6;
            oval(c,d,v,r,rnd()*3,pick(['#63693580','#192b28bf','#55573160']));
            line([d-r*.6,v,d,v-1,d+r*.37,v],'#cdcc9375',.7);
          }
        }
        fill(0,-6,a,32,'#202319');
        const n=Math.ceil(a/61);
        for(let i=0;i<n;i++){
          const l=i*a/n;
          stone(l,-5,a/n+.65,26,pick(['#7f785d','#928668','#777664','#88866f']),.9);
          line([l,0,l+a/n-2,.1],'#eddcaac2',1.8);
          if(rnd()<.6){
            const k=l+rnd()*29+8,tip=10+rnd()*9;
            poly([k,21,k+3,17,k+10,16,k+11,tip,k+18,18,k+20,21],'#313931df');
            line([k+1,19,k+4,16,k+9,15,k+11,tip-1],'#d2bd8e94',.95);
            if(tip<15)line([k+11,tip,k+10,9,k+13,7,k+9,1],'#514834b0',.85);
          }
        }
        fill(0,-12,a,14,ramp(c,-12,14,['#85765c','#eedebc','#c9bc90']));
        for(let j=0;j<195;j++){
          const l=rnd()*a,u=-10+rnd()*11;
          line([l,u,l+3,u-rnd()**4*16],pick(['#33352299','#74744688','#f2d89eb3']),1);
        }
        const u=x===end?a-4:4,sign=x===end?-1:1;
        for(let i=0;i<5;i++){
          const y=i*29;
          poly([u,y,u+sign*(18+rnd()*9),y+5,u+sign*7,y+21,u+sign*24,y+31,u,y+28],'#151e23ab');
        }
      };
      const masonry=plate(id,-2,-37,a+4,229,arch);
      // Only our masonry is reflected. Broader ripples break the image towards the viewer.
      c.translate(0,level+190*.73);c.scale(1,-.73);
      const depth=min(218,((h-base)/scale-level)/.73);
      for(let d=0;d<depth;d+=5){
        const y=185-d,f=d/218;
        const offset=(1.2+12*f)*(sin(d*.49+clock*2.6)+.69*sin(d*.8-clock*3.2));
        c.globalAlpha=.92-.38*f-.43*smooth((f-.65)/.25);
        c.drawImage(masonry,0,y+37,a+4,5,offset-2,y,a+4,5.55);
      }
      c.restore();
    }
    waves(hinge,level-2,1470,185,290);
    at(hinge+sin(clock*.9)*11,level+sin(clock*1.6)*2);
    plate('ripples',-16,-8,1460,226,()=>{
      for(let j=0;j<350;j++){
        const x=rnd()*1432,y=rnd()*213,l=(1+y/128)*(2+13*rnd());
        line([x,y,x+l*.23,y-1,x+l*.67,y+.6,x+l,y-.5],
          pick(['#def3dc5a','#14262660','#cce6df41','#d9dfb631','#061c2680']),.6+rnd()*1.34);
      }
    },0);
    c.restore();
    for(let i=0;i<61;i++){
      const phase=clock*(1.34+.23*sin(i*37))+i*.381,k=i+67*floor(phase);
      const x=hinge+17+abs(11391*sin(1753.31*k))%1331;
      if(x<left-10||x>right+10)continue;
      const t=phase%1, y=level+8+abs(5219*sin(321.61*k))%161;
      c.save();c.globalAlpha=.72*(1-t);
      oval(c,x,y,1+18*t,.6+4*t,null,'#d7e8d7',1.08);
      if(t<.25)line([x,y-6+18*t,x+1,y-2+6*t],'#eff6db',1.25);
      c.restore();
    }
    if(right>2895&&left<3413)plate('elm',2895,-342,518,364,()=>{
      bough(3125,-9,-1.65,95,24,3,true);bough(3120,-86,-2.14,64,16,3,true);
      bough(3120,-81,-.96,63,14,4,true);
      line([3168,-174,3170,-118],'#443728',3);
      for(let j=0;j<86;j++){
        const x=3127+(rnd()-.5)*110,y=-6+rnd()*3;
        line([x,y,x+8*rnd(),y-rnd()*24],'#504829af',1.35);
      }
    },.46);
    if(right>tree-99&&left<tree+99)lamp(tree,-122,1.04,s.checkpoint===tree||s.stage===4);
    if(s.checkpoint===tree)glow(tree,2,63,10,'#ffb35583');
    if(s.mode==='play'&&s.checkpoint===tree&&s.x<lip+6){
      const ready=s.canLeap&&s.face===1;
      glow(lip-34,-4,52,15,ready?'#ffcd57e6':'#ffb74b4b');
      glow(lip-31,-32,37,35,ready?'#ffd558c4':'#ffb65262');
    }
    for(const [x,dir] of [[lip,-1],[landing,1]]){
      line([x+18*dir,0,x+19*dir,-40],'#3e2d20',5);
      const b=1.5*sin(clock*4+x);
      poly([x+18*dir,-39,x+18*dir,-25,x+36*dir,-24+b,x+29*dir,-31+b,x+41*dir,-38+b],
        ramp(c,-39,15,['#f8ab49','#cc6b26','#af481e']),'#6b361d',.7);
      line([x+19*dir,-38,x+40*dir,-37+b],'#ffcf6a',1.35);
      line([x+17*dir,-41,x+20*dir,-41],'#f4d184',3);
    }
  }
  function rock(x,y,r,d){
    const dark=pick(['#16252a','#16201e','#20292a','#373737','#1f2c2d']),
      tint=pick(['#495a5f','#5b5e55','#405360','#57605b','#73715d']);
    oval(c,x+3,y+1.3,r*1.13,d,'#041018a2');
    const points=[x-r,y,x-r*.86,y-d*(.26+rnd()*.52),x-r*(.22+rnd()*.48),y-d,x+r*.23,y-d*(.68+rnd()*.29),x+r*.87,y-d*.56,x+r,y,x+r*.75,y+d*.31,x-r*.41,y+d*.32];
    poly(points,ramp(c,y-d,d*1.22,[tint,dark,'#101d23']));
    line(points.slice(2,8),pick(['#fad096b8','#d1d7c297','#f8f6df68']),min(1.5,d*.25));
  }
  function shingle(part,prepare=false){
    plate('shingle'+part,-25,-32,462,306,()=>{
      if(!part)for(let i=0;i<364;i++){
        const x=rnd()*413,y=-13+sin(x*.048)*5+rnd()*18;
        line([x,y,x+6,y-3,x+8,y+1,x+13,y+1.5],pick(['#dba15a93','#71391c','#523c25','#c08d4b87','#3c302e']),1.3);
      }
      else for(let i=0;i<137;i++){
        const y=5+rnd()**2*254,r=(.62+y/135)*(3+rnd()*15);
        rock(rnd()*410,y,r,r*(.27+rnd()*.31));
      }
    },0,prepare);
  }
  function foam(prepare=false){
    plate('foam',-120,-30,1800,66,()=>{
      for(let j=0;j<90;j++){
        const x=rnd()*1670-106,y=9*sin(x*.016)+2*sin(x*.04)+rnd()*3;
        const len=rnd()*99+10;
        const crest=[];
        for(let k=0;k<=len;k+=5)crest.push(x+k,y+sin(k*.074)*2+rnd()*2.2);
        line(crest,'#77949234',5+rnd()*5);
        line(crest,pick(['#bed5cfa5','#dbf0e6cd','#dcdccd86']),1.1+rnd()*1.7);
        for(let k=0;k<8;k++){
          const l=x+rnd()*len;
          oval(c,l,y-rnd()*4,rnd()*3,.63,'#e0efe975');
        }
      }
    },0,prepare);
  }
  function wreck(prepare=false){
    plate('wreck',3890,-497,781,577,()=>{
      for(let i=0;i<7;i++){
        const y=-198+i*22,x=4025-i*8;
        timber(x,y,4290,y+83,23,true);
        timber(4285,y+84,4460,-125+i*10,13);
      }
      for(const [x,y,a,l] of [[4019,-65,.41,295],[4107,-67,.36,247],[4196,-72,.66,143],[4280,-70,.51,144],[4367,-60,.51,111],[4480,-58,.65,95]]){
        at(x,y,a);
        timber(0,0,0,-l+19,24);
        poly([-13,-l+17,-9,-l,-2,-l+5,4,-l-14,6,-l+13,11,-l+3,11,-l+25],'#332e23');
        line([-10,-5,-11,-l+8],'#987a59',2.4);c.restore();
      }
      timber(4202,-53,4490,-64,21);timber(4226,-80,4472,-74,12);
      timber(4008,-256,4221,-347,19,true);timber(3989,-227,4201,-312,12,true);
      line([4000,-244,4138,-250,4330,-115],'#32271e',4);
      disc(4199,-329,14,null,'#6d4f32',3);
      for(const [x,y,a,l] of [[4098,-282,1.94,215],[4192,-303,2.77,154],[4063,-131,.2,210],[4290,-99,.02,126]]){
        at(x,y,a);
        for(let j=0;j<87;j++){
          const u=rnd()*l,v=sin(u*.064)*4+rnd()*8;
          disc(u,v,rnd()**2*5+.7,pick(['#5f6b4580','#535b36b5','#afac7895','#a9843da6']));
          if(j%5===0)disc(u+2,v-1,rnd()*2.4,'#352f20','#d6d3aca3',.9);
        }
        c.restore();
      }
      glow(4209,-76,233,98,'#0d1a1b89');
    },.64,prepare);
  }
  function shore(prepare=false){
    plate('shore',3810,-144,1932,610,()=>{
      for(let i=0;i<48;i++){
        const x=4102+rnd()*1460;
        if(abs(x-4540)>103&&abs(x-5050)>88)rock(x,-46+rnd()*29,12+rnd()*42,6+rnd()*20);
      }
      const edge=[];
      for(let i=4030;i<5680;i+=10)edge.push(i,-15+sin(i*.048)*5+rnd()*4);
      poly([...edge,5670,466,4021,466],ramp(c,-15,373,['#382e27','#373831','#1b2b30','#0a171e']));
      for(let j=0;j<4;j++){
        at(4051+j*406,0);
        for(let part=0;part<=5;part++)shingle(part);
        c.restore();
        // Continue the bank down to the near edge of the fixed wide portrait lens.
        at(4044+j*409,219);c.scale(1.09,1.26);
        for(let part=5;part>0;part--)shingle(part);
        c.restore();
      }
      for(let i=0;i<59;i++){
        const x=3956+rnd()*263,y=rnd()*103;
        rock(x+87,y+22,rnd()*43+13,11+rnd()*33);
      }
      poly([4022,31,4085,11,4540,290,4501,397,4008,391,4034,128],
        ramp(c,40,287,['#253335','#1c2529','#182425']));
      for(let i=0;i<26;i++){
        const x=4063+171*rnd(),y=68+rnd()*248;
        rock(x,y,rnd()*43+41,25+rnd()*26);
      }
      for(let i=0;i<29;i++){
        const x=4050+rnd()*1640,y=123+rnd()*51;
        rock(x,y,55+rnd()*48,34+rnd()*26);
        for(let j=0;j<30;j++)disc(x+sin(j*177)*rnd()*40,y-19+rnd()*14,rnd()*2.2,'#192a29','#adac848c',1.1);
      }
    },.68,prepare);
  }
  function tidePools(prepare=false){
    // Broken reflections across the wet stone trace the continuation of the
    // bridge behind the keeper's boots, especially in the shadow of the wreck.
    plate('tide-pools',3960,-35,1530,74,()=>{
      glow(4162,-2,173,19,'#ffcb8691');
      glow(4394,-4,184,16,'#dab6766e');
      glow(4730,-3,285,14,'#fbd29157');
      glow(5010,0,239,12,'#eaaf6977');
      for(let x=4021;x<5355;){
        const z=14+48*rnd(),y=-3+sin(x*.06)*2+rnd()*3;
        const col=pick(['#ad845c90','#b8895794','#ecb86e86','#d7c58c96','#695036ac']);
        poly([x,y-2,x+z*.58,y-4,x+z,y-1,x+z*.81,y+3,x+z*.35,y+4,x-2,y+2],col);
        line([x+2,y-2,x+.33*z,y-3,x+.7*z,y-2],'#f4dec095',1.1);
        x+=z+11*rnd();
      }
      for(let i=0;i<350;i++){
        const x=4022+rnd()*1314,y=-7+15*rnd(),l=2+15*rnd();
        line([x,y,x+.38*l,y-.8,x+l,y+.1],pick(['#9b795779','#ebbc7485','#f9d69fbc','#192c337a']),.7+rnd());
      }
    },.35,prepare);
  }
  function reef(prepare=false){
    plate('reef',-69,-53,138,76,()=>{
      glow(0,1,66,14,'#091a1dbe');
      rock(-20,0,34,14);rock(28,1,25,11);rock(4,-3,28,21);
      for(let i=0;i<34;i++){
        const x=-17+rnd()*39,y=-16+rnd()*11;
        line([x,y,x-1,y+rnd()*8],pick(['#a491616e','#414a25b5','#66714487']),1+rnd()*1.4);
        disc(x,y,rnd()*1.3,'#81855e75','#b8b27279',.45);
      }
    },.55,prepare);
  }
  function wash(prepare=false){
    plate('wash',-184,-82,368,110,()=>{
      const front=x=>-32*(x/170)**2+4*sin(x*.049)+2.5*sin(x*.14);
      const edge=[];
      for(let x=-179;x<180;x+=3)edge.push(x,front(x)+rnd()*3);
      poly([...edge,179,-82,-179,-82],ramp(c,-82,88,['#38657000','#43778626','#38637584','#64908fb3','#b2cccba9']));
      for(let j=0;j<268;j++){
        const x=-171+rnd()*337,y=front(x)-rnd()**2*41;
        line([x,y,x+1+rnd()*6,y-.9,x+8+rnd()*8,y+.8],
          pick(['#e4f3ea7e','#b9cac8a8','#16384356','#d7f0ff52']),.4+1.5*rnd());
        if(j%3===0)disc(x-1,y-rnd()*4,rnd()*1.4,'#accdcb','#ffffff9d',.5);
      }
      for(let x=-174;x<172;){
        const l=5+23*rnd(),y=front(x)-rnd()*4;
        const p=[x,y,x+l*.4,front(x+l*.4)+1,x+l*.75,front(x+l*.75)-2,x+l,front(x+l)];
        line(p,'#c1dfd788',4+rnd()*3);line(p,'#fff9e3cc',.7+rnd()*1.5);
        x+=l+rnd()*3;
      }
      c.globalCompositeOperation='destination-in';
      fill(-184,-82,368,110,across(-184,368,['#0000','#000c','#000','#000c','#0000']));
    },0,prepare);
  }
  // Build one off-screen layer per frame in the gallery, well before jumping. A direct
  // handoff to the broken span prepares them together on the marker's first paint.
  let coastalLayer=0;
  function prepareCoast(){
    do{
      if(coastalLayer<6)shingle(coastalLayer,true);
      else if(coastalLayer===6)foam(true);
      else if(coastalLayer===7)wreck(true);
      else if(coastalLayer===8)shore(true);
      else if(coastalLayer===9)wash(true);
      else if(coastalLayer===10)tidePools(true);
      else reef(true);
      coastalLayer++;
    }while(s.x>3020&&coastalLayer<12);
  }
  function seaside(){
    if(right<3870)return;
    waves(4000,-110,1500,108,205,true);
    // Irregular crests slide behind the rocks. Each broken line foams, then drains away.
    for(let i=0;i<3;i++){
      const f=(clock*.22+i/3)%1;
      at(3980+sin(i*2.7)*148+f*72,-122+f*105);
      c.globalAlpha=sin(f*PI)*.92;
      foam();c.restore();
    }
    if(s.stage===4){
      const f=reduced?1:smooth(s.elapsed/2.1);
      at(tower-(small?205:310)+f*74,-109+sin(clock*1.83)*2.1);
      c.globalAlpha=f;
      glow(0,5,75,10,'#111a228b');
      at(0,0,.041*sin(clock*1.9));
      const boat=plate('cutter',-56,-82,112,101,()=>{
        line([-40,-2,-4,-70,38,-2],'#262724a8',.8);
        line([-5,0,-4,-73],'#473729',2.4);
        line([-5,0,-4,-73],'#afa080',.85);
        poly([-5,-70,-13,-73,-23,-73,-17,-69,-25,-68,-16,-67,-6,-64],'#a44f35');
        line([-5,-71,-14,-72,-23,-73],'#dec386',.8);
        c.beginPath();c.moveTo(-2,-66);c.quadraticCurveTo(13,-52,32,-14);
        c.quadraticCurveTo(16,-11,0,-12);c.quadraticCurveTo(2,-40,-2,-66);
        c.fillStyle=across(-3,34,['#987352','#dbb581','#ffebc1','#ddc094','#a78262']);c.fill();
        c.strokeStyle='#e2cba8';c.lineWidth=.9;c.stroke();
        line([1,-61,5,-36,7,-13],'#fff4d194',1.2);
        line([6,-54,10,-34,14,-13],'#8a614d7a',.9);
        line([14,-40,21,-14],'#79563f66',.8);
        line([0,-35,7,-34,19,-37],'#845a3e86',.7);
        line([0,-23,10,-22,27,-25],'#996e5065',.7);
        poly([-8,-53,-9,-24,-8,-10,-21,-14,-34,-13,-17,-37],
          across(-34,28,['#b28a5b','#e2c188','#a98966','#c4a280']),'#cbb28e',.8);
        line([-8,-50,-15,-13],'#f4dbae87',.9);
        line([-29,-7,-24,-14,-14,-13,-11,-6],'#2d2b24',2.3);
        poly([-40,-8,-24,-4,4,-3,25,-5,42,-10,34,1,26,6,-29,6,-37,1],
          ramp(c,-9,16,['#413523','#433124','#141e22']),'#252320');
        line([-39,-8,-21,-5,5,-4,26,-6,42,-10],'#d6a86e',1.5);
        line([-35,-3,-9,0,20,-1,35,-5],'#aa815c',1);
        for(let x=-25;x<24;x+=7)disc(x,1,1,'#0c1517','#9c7d55',.45);
      },.52);
      glow(-19,-8,26,24,'#ffb456ac');disc(-19,-8,2,'#fffada');
      c.restore();
      for(let j=0;j<12;j++){
        c.globalAlpha=f*(1-j/12)*.61;
        c.drawImage(boat,0,82-j*6,112,6,-56+sin(j*3.1+clock*3)*(3+j),6+j*3,112,2.4);
      }
      c.globalAlpha=f;
      for(let j=0;j<9;j++){
        const x=-53+j*11+sin(j*21+clock*2)*4,y=5+(j*19)%8;
        line([x,y,x+8,y-.8,x+13,y+.6],'#dbe6caab',.95);
      }
      c.restore();
    }
    at((s.camera-4370)*-.14-56,12);
    wreck();
    line([4203,-319,4207,-225,4204+7*sin(clock),-178],'#43311c',4);
    line([4203,-319,4207,-225,4204+7*sin(clock),-178],'#8a693b',1.4);
    c.restore();
    shore();tidePools();
    // The tongues of foam in narrow channels reach over the kelp, then recede
    // and leave a brief film of reflected light on the stones underneath.
    for(const [x,size,rockX] of [[4530,.88,46],[4768,.6,-21],[5050,1.02,26],[5310,.72,-38]]){
      if(x+190<left||x-190>right)continue;
      const phase=(clock*.25+x*.00172)%1;
      const rise=phase<.42?smooth(phase/.42):1-smooth((phase-.42)/.58);
      const wet=phase<.42?rise:1-smooth((phase-.42)/.71);
      const front=-72+rise*77,swirl=sin(phase*tau)*32;
      glow(x,-10,150*size,21,'#c8d6ac1a');
      c.save();c.globalAlpha=.27+.57*wet;
      waves(x-84*size,-13,163*size,18,44,true);c.restore();
      at(x+swirl,front);
      c.scale(size*(.76+.41*rise),.78+.22*rise);
      c.globalAlpha=.66+.29*rise;
      wash();c.restore();
      // The crest splits at the rock's shoulders and curls round its feet.
      // Its two arms advance at different speeds, then retreat down the slope.
      at(x+rockX,-28+(rockX%7));c.scale(rockX<0?-size:size,size);
      reef();
      for(const dir of [-1,1]){
        const curl=smooth((rise-.17+dir*.067)/.76);
        if(curl<.02)continue;
        const arc=[];
        for(let i=0;i<=12;i++){
          const a=-.78+curl*2.22*i/12;
          const radius=46+11*curl+3*sin(3*clock+7*i);
          arc.push(dir*radius*cos(a),sin(a)*15+3*sin(i*3+clock*4)+i*.45);
        }
        c.globalAlpha=.25+.56*curl;
        line(arc,'#9fb5af5e',5.8);
        line(arc.slice(4,14),'#dbe2d991',1.55);
        line(arc.slice(16),'#e6f5dd89',1.16);
        for(let i=0;i<6;i++){
          const u=(clock*1.65+i*.171)%1;
          disc(dir*(41+18*u+sin(i*31)*7),4+13*u-41*u*(1-u)*curl,1.65-u,'#d3e6e2b9');
        }
      }
      c.restore();
    }
    if(right>tower-125)stanchion(tower,1,s.stage===4,true);
    if(s.stage===4)glow(tower,-157,203,222,'#ffc5546c');
  }
  let figure;
  function keeper(){
    for(const mark of marks){
      if(mark.x<left-10||mark.x>right+10||mark.x>lip&&mark.x<landing)continue;
      c.save();c.globalAlpha=.54*smooth(1-(clock-mark.at)/12);
      oval(c,mark.x,mark.y,6,2.4,'#102733a8','#d6e7ea44');c.restore();
    }
    const {x,y,step,face,grounded}=s,f=s.bob,reachUp=sin(s.gesture/.68*PI);
    if(s.mode==='splash'&&s.y>waterLevel()+105)return;
    const hall=smooth((x-1140)/180)*(1-smooth((x-2530)/142));
    const shoreLight=smooth((x-3850)/350);
    const windowLight=(.5+.5*cos((x-1417-(s.camera-1980)*.24)*tau/302))**2;
    const source=x<975?205:x<1890&&s.stage>=3?relay:x<2700?flame:x<3960?tree:tower;
    const warm=1-smooth(abs(x-source)/184);
    const contact=clamp(1+y/125,0,1),shadowDir=clamp((x-source)/105,-1,1);
    if((x<lip||x>landing)&&s.mode!=='splash'){
      c.save();c.globalAlpha=contact;
      if(shoreLight>.45)glow(x-7,-3,69,21,'#ffd484a6');
      glow(x+shadowDir*13,1,55,7,'#06131ea6');
      if(s.stage>=2)glow(x+face*32,0,68,12,'#ffc25e60');
      c.restore();
    }
    // Light just the articulated figure. Its coat takes the colour of the nearest
    // window or flame, and its own reflection is drawn on the wet flagstones.
    if(!figure)figure=buffer(264,244).getContext('2d');
    const scene=c;
    c=figure;c.clearRect(0,0,264,244);c.save();c.scale(2,2);c.translate(66,105);
    c.lineJoin=c.lineCap='round';
    at(0,0);c.scale(face,1);
    const descent=grounded?0:clamp(s.vy/472,-1,1);
    const tuck=grounded?0:1-descent*descent,fall=grounded?0:smooth((y-1)/75);
    // The leading knee folds early, the trailing ankle rises later. On contact
    // the legs compress over several frames before the next running stride.
    const impact=s.impact,compress=smooth((1-impact)/.26)*smooth(impact/.74);
    const dip=grounded?cos(step*tau)*2.1*f+9*compress:1+3*tuck;
    const hip=-38+dip,run=step*PI,lean=.13*f+.04*reachUp-.16*descent-.05*fall+.17*compress;
    const extend=smooth((descent+.09)/.98),lift=smooth((descent+.91)/.93);
    const strike=1-smooth((1-impact)/.71);
    // The planted boot moves back through exactly one stride while the other foot swings.
    for(let i=0;i<2;i++){
      const u=(step+i)%2,back=i===0,z=back?-1:1;
      const stride=mix(z*8,(u<1?.5-u:smooth(u-1)-.5)*46,f);
      const footX=grounded?mix(stride,z*14-(1-impact)*42*f,strike):
          mix(back?-17-10*tuck+12*lift:8+6*tuck+11*extend,z*6,fall),
        footY=grounded?-5+min(0,sin(u*PI))*14*f*(1-strike):
          mix(back?-9-14*lift+14*extend:-5-(13+9*tuck)*(1-extend),-5,fall),
        d=hypot(footX,footY-hip),k=Math.sqrt(max(0,22**2-d*d*.25));
      const kneeX=footX*.5+(footY-hip)*k/d,kneeY=(footY+hip)*.5-footX*k/d;
      line([0,hip, kneeX,kneeY,footX,footY],'#111921',11);
      line([-1,hip,kneeX-1,kneeY, footX,footY],back?'#223031':'#364543',7.7);
      line([kneeX+3,kneeY-6,kneeX+4,kneeY-1,footX+2,footY-3],back?'#392d21':'#71513a',2.4);
      at(footX,footY,grounded?min(0,sin(u*PI))*.25*f:back?.44+.63*tuck:-.18-.27*extend);
      poly([-5,-8,3,-8,6,-3,11,-1,12,4,-5,4],'#24211d','#15181d',1.7);
      line([-3,-6,3,-6,7,-2],shoreLight>.45?'#e7b276':'#a2825b',1.7);
      line([-5,4,11,4],'#0c1015',1.9);
      if(shoreLight>.45)line([-5,2,-3,3,7,3,11,2],'#d19759',1.1);
      c.restore();
    }
    at(0,hip,lean);
    const breath=1.5*sin(2.6*clock)+reachUp*2;
    const ax=-17+12*cos(run)*f,ay=-7+4*sin(run)*f;
    line([-9,-23,ax-3,-13,ax-1,ay],'#122025',11);
    disc(ax,ay,4.2,'#483022','#0b1518',1.4);
    // Faded vermilion wool, a brass clasp and the split tails of the sea coat.
    const tip=-23-14*f-3*sin(clock*4.2);
    poly([-11,-23,11,-20,11,0,16,14,-3,12,-16,16,tip,13],
      across(-23,39,['#16343d','#355159','#1a2e33','#1d2025']),'#111b20',1.5);
    line([tip+3,10,-16,12,-5,9,13,11],'#c89d60',1.25);
    for(let j=0;j<3;j++)line([-10+7*j,-7,-16+10*j,10],'#73919475',1.1);
    line([-13,-6,11,-8],'#2d211b',4.8);line([-13,-6,11,-8],'#886442',2.3);disc(1,-7,2.6,'#cfb37c');
    poly([-19,-21,-21,-7,-15,-3,-9,-5,-11,-22],'#61412c','#181719',1.6);
    line([-19,-16,-11,-14],'#b88e56',2);
    const tail=-40-11*f+17*fall,v=-24+sin(clock*6)*4+4*f-11*descent-12*fall;
    poly([-7,-32,-20,v-3,-32,v-5,tail,v-7,tail+5,v-2,tail-1,v+2,-30,v+1,-22,v+6,-7,-26],
      ramp(c,v-7,14,['#f5ac60','#ad3e24','#6d2520']),'#6b3225',1);
    poly([-12,-31,-22,-9,-27,4,-12,1,7,-19,10,-30],
      across(-27,37,['#8c2f25','#c9512a','#863322','#48211c']),'#381d1c',1.1);
    line([-26,2,-14,-2,6,-20],'#df9350',1.4);
    at(1,-28+breath*.6,-.09-.13*reachUp+.23*descent);
    poly([-15,1,-14,-12,-9,-20,0,-23,8,-20,14,-10,13,-2,7,5,-4,4],
      across(-15,29,['#772920','#a83d21','#db6530','#ffb667']),'#2d1f1b',1.7);
    line([-13,-5,-10,-15,-5,-19,1,-20],'#ffc376',1.2);
    poly([0,-13,11,-14,13,-7,16,-5,12,-3,11,0,3,1,-1,-5],'#331f1d');
    poly([4,-10,12,-11,13,-7,15,-5,12,-5,11,-1,6,-1],'#c98350');
    disc(10,-8,1.3,'#211616');disc(10.3,-8.2,.46,'#fffada');
    line([-1,-11,7,-15,13,-12],'#4b2319',2.2);
    line([-12,-2,-4,1,12,-1],'#511e16',8);
    line([-11,-2,-4,2,12,-1],'#cd5227',5.7);
    line([-12,-4,-1,-1,11,-3],'#efa95a',1.6);
    c.restore();
    const handX=25+3*f*cos(run)+11*reachUp+5*tuck,handY=-18-22*reachUp+3*f*sin(run)-7*tuck-9*fall;
    line([3,-21,12,-12,handX,handY],'#161e20',11);
    line([3,-22,13,-13,handX,handY],'#405251',7);
    line([4,-25,14,-17,handX-3,handY-3],'#9c8b61',1.5);
    line([handX-4,handY-3,handX-2,handY+2],'#c9975b',2.6);
    disc(handX,handY,4.3,'#452e21','#291716');
    disc(0,-24,3.8,'#65432e','#d7a051',1);
    disc(-1,-25,1.2,'#ffecac');
    c.restore();c.restore();
    c.globalCompositeOperation='source-atop';
    c.globalAlpha=hall*(.41-.26*windowLight)+.12*shoreLight;
    fill(-66,-105,132,122,'#0e212c');
    c.globalAlpha=1;
    glow(-18,-75,34,52,shoreLight>.4?'#ffe0999c':'#d9faff49');
    if(warm>0){
      c.globalAlpha=warm;
      glow(-shadowDir*29,-70,52,69,'#ffb74a95');
    }
    c.globalAlpha=1;
    if(s.stage>=2)glow(face*30,-43-24*reachUp,42,45,'#ffac4488');
    c.restore();c=scene;
    if(grounded){
      at(x,2);
      c.transform(1,0,shadowDir*.32,-.22,0,0);
      c.globalAlpha=.075+.12*hall+.06*shoreLight;
      c.drawImage(figure.canvas,-66,-105,132,122);
      c.restore();
      glow(x,1,26,4,'#0a1116da');
    }
    c.drawImage(figure.canvas,x-66,y-105,132,122);
    at(x,y);c.scale(face,1);at(0,hip,lean);
    at(handX+1,handY,-.12*f+.13*f*sin(run-.48)+sin(clock*2)*.08+.31*descent);
    line([0,0,0,6],'#372312',1.5);
    lamp(0,17,.59,s.stage>=2);
    if(s.stage>=2)glow(0,16,48,53,'#ffb14878');
    c.restore();c.restore();c.restore();
  }
  function weather(){
    if(reduced)return;
    const snowLine=project(1200)[0],rainLine=project(2645)[0],rainEnd=project(4040)[0];
    const count=small?34:78;
    for(let layer=0;layer<4;layer++){
      const z=.25+.23*layer,d=z*z;
      c.beginPath();
      for(let i=0;i<count;i++){
        const x=(6400+rnd()*w-((s.camera*.82+clock*91)*z)%(w+50)+11*sin(i+clock))%(w+50)-22,
          y=(rnd()*h+clock*(39+z*85))%(h+36)-17;
        if(x<snowLine){
          c.moveTo(x,y);c.lineTo(x-3*d,y+4*d);
        }else if(x>rainLine&&x<rainEnd){
          const yy=(y+clock*(410+z*125))%(h+26);
          c.moveTo(x,yy);c.lineTo(x+4*z,yy+11*z);
        }else if(i%4===0){
          c.moveTo(x,h-y);c.lineTo(x+.5,h-y-.5);
        }
      }
      c.lineWidth=snowLine>0?.73+1.9*d:.55+z*.55;
      c.strokeStyle=snowLine>0?'rgba(234,249,255,'+(.29+.61*d)+')':'#e0f6f362';
      c.stroke();
    }
    for(const p of sparks){
      const [x,y]=project(p.x,p.y),r=(1-p.t/p.life)*2;
      if(p.type==='spray'&&(p.x<lip+4||p.x>landing-4))continue;
      if(p.type==='fire')glow(x,y,r*3.1,r*3.1,'#ff9800c8');
      disc(x,y,r,p.type==='fire'?'#ffde87':'#e4fffdde');
    }
  }
  function overlays(){
    weather();
    plate('frame'+w,0,0,w,h,()=>{
      const vignette=c.createRadialGradient(w*.5,h*.45,min(w,h)*.32,w*.5,h*.5,hypot(w,h)*.53);
      vignette.addColorStop(0,'#07101b00');vignette.addColorStop(.71,'#040a1512');vignette.addColorStop(1,'#03091362');
      fill(0,0,w,h,vignette);
      fill(0,h-(small?210:119),w,small?210:119,ramp(c,h-(small?202:115),small?195:110,['#04101a00','#07141a69','#030d15a0']));
    },0);
    const gold='#ffe7ac',ivory='#fff6df',active=s.near||s.mode==='won';
    if(s.mode==='play'){
      const [gx,gy]=project(s.stage?s.goal.x:wheelCenter(),s.goal.y-55);
      if(gx>10&&gx<w-10){
        const y=gy+(reduced?0:3*sin(clock*2.7));
        glow(gx,y,30,30,'#ffc9668a');
        poly([gx-9,y,gx,y-12,gx+9,y,gx,y+12],'#231e16d9',gold,1.4);
        poly([gx-3.5,y,gx,y-5.8,gx+3.5,y,gx,y+5.8],gold);
      }
      if(s.target!==null&&s.visit===-1){
        const [tx,ty]=project(s.target);oval(c,tx,ty,13,4,null,gold,1);
        disc(tx,ty,2,gold);
      }
    }
    for(const [id,x,y] of controls()){
      const pushed=Array.from(touches.values()).some(p=>p.id===id);
      at(x,y);
      if(id==='use'){
        let text=s.mode==='won'?'再走一回':s.cue;
        if(s.canLeap&&s.face===1){
          if(!small)text+='  ↑';
        }else if(!active&&s.mode==='play'&&!s.cueTime&&s.y<=0){
          const west=s.goal.x<s.x;
          if(west)text='←  '+text;else text+='  →';
        }
        const size=small?17:22;
        c.font='600 '+size+'px '+printFont;
        const span=c.measureText(text).width;
        if(s.mode==='won'){
          glow(0,-57,190,52,'#08101bd4');
          label(c,'归帆已见灯火',0,-56,small?24:29,ivory,600,'center',printFont);
        }
        if(active){
          const d=span/2+(small?32:52);
          box(c,-d,-25,2*d,50,24,pushed?'#54472c':'#152022ed','#eac687da',1.35);
          if(!small){
            disc(-d+26,0,14,'#e8c585');
            label(c,s.mode==='won'?'R':'E',-d+26,1,17,'#162120',720,'center');
          }
        }
        c.shadowColor='#081018';c.shadowBlur=4;c.shadowOffsetY=1;
        label(c,text,active&&!small?14:0,1,size,active||s.canLeap?gold:ivory,600,'center',printFont);
        if(!active&&s.mode==='play'){
          for(const d of [-1,1])line([d*(span*.5+14),1,d*(span*.5+41),1],'#e3ce9f94',1.2);
        }
      }else if(s.mode==='play'){
        const r=id==='undo'?21:id==='jump'?(small?36:31):29;
        const isHeld=pushed||[...keys].some(k=>(id==='left'&&direction(k)===-1)||(id==='right'&&direction(k)===1));
        const strong=id==='jump'&&s.canLeap;
        if(strong)glow(0,0,53,53,'#f8bc4e96');
        const ink=isHeld?'#242724':strong?gold:'#f9edda';
        disc(0,0,r,isHeld?gold:'#101e23a3',isHeld||strong?gold:'#f6e8c38c',1.35);
        if(id==='undo'){
          c.globalAlpha=history.length?.95:.55;
          c.beginPath();c.arc(0,2,8.5,-PI*.61,PI*.78);c.strokeStyle=ink;c.lineWidth=2;c.stroke();
          line([2,-12,-5,-6,2,-2],ink,2.2);
        }else if(id==='jump'){
          line([-10,-2,0,-13,10,-2],ink,2.7);line([0,-12,0,8],ink,2.7);line([-8,13,8,13],ink,2.5);
        }else{
          c.scale(id==='left'?-1:1,1);
          line([-4,-10,6,0,-4,10],ink,3.4);
        }
      }
      c.restore();
    }
  }
  function draw(ctx){c=ctx;seed=777;horizon();at(w/2,base);c.scale(scale,scale);c.translate(-s.camera,0);
    if(left<1260)mill();
    if(left<hinge&&right>1050)hall();
    if(right>hinge-100)crossing();
    if(coastalLayer<12&&s.x>1370+coastalLayer*79)prepareCoast();
    if(right>3860)seaside();
    if(s.y>0){
      c.save();c.beginPath();c.rect(left,-300,right-left,300);c.rect(lip,0,landing-lip,waterLevel());c.clip();
      keeper();c.restore();
      if(s.mode==='splash'&&!reduced){
        c.save();c.beginPath();c.rect(lip,128,landing-lip,108);c.clip();
        const level=waterLevel(),t=s.elapsed;
        for(let i=0;i<3;i++){
          const u=clamp((t-.085*i)*1.61,0,1);
          if(!u||u===1)continue;
          c.globalAlpha=.88*(1-u);
          oval(c,s.x,level+u*5,10+u*60,2+u*6,'#7ac1c81f','#d3edea',1.8-1.3*u);
        }
        c.globalAlpha=max(0,1-t*2.7);
        glow(s.x,level+1,36,9,'#94d4d7ce');
        c.restore();
      }
    }else keeper();
    if(left<1210)snowyTree();
    colonnade();
    c.restore();
    overlays();
  }
  function replay(frame){
    // Use the same pads on both layouts. The comparison player can release either pointer.
    const point=(id,n=1)=>{
      const [,x,y]=controls().find(b=>b[0]===id);return {id:n,x,y};
    };
    if([26,117,768].includes(frame))down(point('right'));
    if(frame===594)down(point('left'));
    if([75,553,725,1567].includes(frame))up({id:1});
    if([91,569,740,1589].includes(frame)){const p=point('use',2);down(p);up(p);}
    if(frame===1216){const p=point('jump',2);down(p);up(p);}
    return frame>=1725;
  }
  small=false;w=1280;h=720;reset();
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,tick,project,controls,
    describe,down,move,up,key,release,blur:stop,replay};
}
