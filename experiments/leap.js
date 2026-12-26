// 落地前一刻。物理与输入用模拟毫秒，绘景用 225 × 100 的整数像素。
function leap(store,reduced=false){
  const land=300, flight=580, lastPress=land+220, finish=1120, starX=128, starY=30, floorY=77;
  const {min,max,abs,round,sin,cos,floor}=Math;
  const s={slow:true,lead:80,buffer:100,lastInput:null};
  let w,h,small,top,lower,bottom,rows,buttons,drag,held,clock=0,credit=0,pressed=0;
  function reset(){
    credit=pressed=0;
    Object.assign(s,{mode:'ready',paused:false,source:null,time:0,x:49,landed:false,
      target:s.lead,scheduled:null,pressedAt:null,measured:null,error:null});
    s.lanes=[0,s.buffer].map(buffer=>({buffer,status:'ready',
      expires:null,jumpAt:null,starAt:null,height:27}));
  }
  function start(assisted){
    reset();
    s.mode='run';s.source=assisted?'auto':'manual';
    if(assisted)s.scheduled=land-s.lead;
    if(s.scheduled===0)jump();
  }
  function takeoff(lane){
    lane.jumpAt=s.time;lane.status='jump';
  }
  // 两道同步收到同一次按下。按住、键盘重复、第二指均不会刷新有效期。
  function jump(){
    if(s.pressedAt!==null||s.time>lastPress)return;
    s.pressedAt=s.time;s.measured=land-s.time;s.error=s.measured-s.target;
    s.lead=s.measured; // 保留实测值，改缓冲后可重放同一次输入。
    if(s.source==='manual'){
      s.lastInput={lead:s.lead,target:s.target,error:s.error,buffer:s.buffer,lanes:s.lanes};
    }
    pressed=.14;
    for(const lane of s.lanes){
      if(s.landed)takeoff(lane);
      else if(!lane.buffer)lane.status='miss';
      else{lane.status='queued';lane.expires=s.time+lane.buffer;}
    }
  }
  function position(t){
    if(t<=land)return 49+41*t/land;
    // 着地后加速向前，靠近终点时逐渐收步。
    const u=max(0,t-750);
    return 90+.18*(t-land-u*u/(2*(finish-750)));
  }
  function step(){
    const t=++s.time;
    s.x=position(t);
    s.landed=t>=land;
    if(t===s.scheduled)jump();
    for(const lane of s.lanes){
      if(lane.status==='queued'){
        // 窗口含右端点。有效期先于落地结束时，画面会先出现「过期」。
        if(t>lane.expires)lane.status='expired';
        else if(s.landed)takeoff(lane);
      }
      if(t===lastPress+1&&lane.status==='ready')lane.status='skipped';
      const u=(t-lane.jumpAt)/flight;
      lane.height=!s.landed?27*(1-(t/land)**2):
        lane.jumpAt===null?0:max(0,4*42*u*(1-u));
      // 拾星取决于角色与星的实际相交，迟跳有可能擦肩而过。
      if(lane.starAt===null&&abs(starX-s.x-2)<=11&&abs(floorY-lane.height-11-starY)<=13)
        lane.starAt=t;
    }
    if(t>=finish)s.mode='done';
  }
  function tick(dt){
    if(s.paused||drag)return false;
    clock+=dt;pressed=max(0,pressed-dt);
    if(s.mode!=='run')return !reduced;
    // 展示速度只改变每个 1 ms 物理步消耗的墙钟时间。临落地和起跳时放慢。
    credit+=dt*1000;
    while(s.mode==='run'){
      const cost=!s.slow?1:s.time<200?3:s.time<land?6:s.time<460?5:s.time<640?3:2;
      if(credit<cost-1e-8)break;
      credit-=cost;step();
    }
    return true;
  }
  function canRetry(){
    const b=s.lanes[1];
    return s.time>lastPress||b.starAt!==null||(s.landed&&['miss','expired'].includes(b.status));
  }
  function action(){
    if(s.paused){s.paused=false;return;}
    if(s.mode!=='run'){start(false);return;}
    if(s.pressedAt===null&&s.time<=lastPress){
      s.scheduled=null;s.source='manual';jump();
    }else if(canRetry())start(false);
  }
  function ranges(name){
    return name==='buffer'?[0,200]:[min(0,s.lead),max(200,s.lead)];
  }
  function resize(width){
    if(drag)up({id:drag.pointer},true);
    small=width<660;w=small?414:450;h=800;top=small?124:150;
    lower=top+round(w*100/225)+8;bottom=lower+round(w*100/225);
    rows={lead:small?612:641,buffer:small?675:691};
    buttons=small?750:754;
    drag=held=null;
  }
  function hit({x,y}){
    if(y<68){
      if(x<76)return 'pause';
      if(x>w-85)return 'slow';
    }
    if(y>=top&&y<=bottom)return 'track';
    for(const name of ['lead','buffer'])
      if(x>=railStart-24&&x<=w-84&&abs(y-rows[name])<(small?30:24))return name;
    if(abs(y-buttons)<(small?36:31))return x<w*.5?'play':'replay';
  }
  function down(p){
    if(held||drag)return false;
    const id=hit(p);
    if(!id)return false;
    if(id==='lead'||id==='buffer'){
      const [lo,hi]=ranges(id);
      drag={id,pointer:p.id,lo,hi,value:s[id]};
      move(p);return true;
    }
    held={id,pointer:p.id};
    if(id==='track'||id==='play')action();
    if(id==='slow')s.slow=!s.slow;
    if(id==='pause'){
      if(s.mode==='run')s.paused=!s.paused;
      else start(false);
    }
    if(id==='replay')start(true);
    return true;
  }
  const railStart=104;
  function move(p){
    if(!drag||drag.pointer!==p.id)return false;
    const ratio=clamp((p.x-railStart)/(w-railStart-108),0,1);
    const step=p.shift?1:10;
    drag.value=clamp(step*round(mix(drag.lo,drag.hi,ratio)/step),drag.lo,drag.hi);
    return true;
  }
  function up(p,cancelled=false){
    if(drag&&drag.pointer===p.id){
      if(!cancelled){s[drag.id]=drag.value;start(true);}
      drag=null;return true;
    }
    if(held?.pointer===p.id){held=null;return true;}
    return false;
  }
  function blur(){
    if(drag)up({id:drag.pointer},true);
    held=null;
    if(s.mode==='run')s.paused=true;
    return true;
  }
  function key(k,repeat,e){
    k=k.toLowerCase();
    if(![' ','enter','p','escape','r','s','0','1','2','arrowleft','arrowright','arrowdown','arrowup'].includes(k))
      return false;
    if(repeat&&!k.startsWith('arrow'))return true;
    if(drag)up({id:drag.pointer},true);
    if(k===' ')action();
    else if(k==='p'){if(s.mode==='run')s.paused=!s.paused;}
    else if(k==='s')s.slow=!s.slow;
    else if(k==='escape'||k==='r')reset();
    else{
      const amount=e?.shiftKey?1:10;
      if(k==='arrowleft'||k==='arrowright')s.lead=clamp(s.lead+(k==='arrowleft'?-amount:amount),-220,300);
      if(k==='arrowdown'||k==='arrowup')s.buffer=clamp(s.buffer+(k==='arrowdown'?-amount:amount),0,200);
      if(k==='0'||k==='1'||k==='2')s.lead=[0,80,140][Number(k)];
      start(true);
    }
    return true;
  }
  function replay(frame){
    if(frame===0||frame===300||frame===947)key('1');
    // 慢放下相隔 72 帧的两次空格，恰好在脚尖落地时按跳。
    if(frame===157||frame===229)key(' ');
    if(frame===774)key('2');
    for(const first of [519,631]){
      const progress=(frame-first)/12;
      if(progress<0||progress>1)continue;
      const ratio=first===519?mix(.5,.3,progress):mix(.3,.5,progress);
      const p={id:1,x:railStart+(w-railStart-108)*ratio,y:rows.buffer};
      if(!progress)down(p);
      else{move(p);if(progress===1)up(p);}
    }
    return frame>=1170;
  }
  const ink='#0b0d23',cream='#fff9dc',mint='#55ffce',coral='#ff8573',gold='#ffdb63';
  const names={ready:'',queued:'已缓存',miss:'错过',expired:'已过期',jump:'起跳',skipped:'未按下'};
  function reason(){
    const b=s.lanes[1];
    if(drag)return '松开试跑新参数';
    if(s.paused)return '已暂停，点赛道继续';
    if(s.mode==='ready')return small?'点「亲自开跑」，落地前再点':'开跑后，在落地前再按一次';
    if(s.pressedAt===null){
      if(s.time>lastPress)return '错过了这次落地';
      if(s.source==='auto')return s.lead===0?'脚尖着地时按下':(s.lead<0?'落地后 ':'提前 ')+abs(s.lead)+' ms 按下';
      return s.landed?'已落地，现在按跳！':'还差 '+(land-s.time)+' ms 落地';
    }
    if(b.status==='queued')return '下道记住了这次按键';
    if(b.status==='expired')return '超出缓冲 '+(s.measured-b.buffer)+' ms，已过期';
    if(b.status==='miss')return '两道都没存下这次按键';
    if(b.starAt!==null)return s.measured>0?'只有下道摘到了星':'两道一起摘星';
    if(s.mode==='done')return '起跳太晚，错过了星';
    return s.measured>0?'下道一落地就起跳':'两道同时起跳';
  }
  function measurement(){
    if(drag){
      if(s.mode==='ready')return '上道固定 0 ms';
      const current=s.lead===s.lastInput?.lead?'实测':'本轮';
      return current+(s.lead<0?'落地后 ':'提前 ')+abs(s.lead)+' ms  ·  本轮缓冲 '+s.buffer+' ms';
    }
    if(s.source==='auto'&&s.lead===s.lastInput?.lead){
      const lead=s.lastInput.lead;
      return '复用实测  ·  '+(lead===0?'刚好落地':(lead<0?'落地后 ':'提前 ')+abs(lead)+' ms');
    }
    if(s.measured===null){
      if(s.mode==='ready'||s.source==='auto')return '按一次，同时控制两道';
      if(s.paused)return '继续后再按跳跃';
      if(s.time>lastPress)return '点「再试一次」重新开跑';
      return small?'点「现在跳跃」或赛道':'点赛道或按空格跳跃';
    }
    // 原速的等待只占几帧。沿用第二行说明先后，不遮挡手按时的实测偏差。
    if(!s.slow&&s.mode==='done'&&s.source==='auto'&&s.measured>0){
      const b=s.lanes[1];
      if(b.jumpAt!==null)return '按下 → 等待 '+(b.jumpAt-s.pressedAt)+' ms → 落地起跳';
      if(b.status==='expired')return '按下 → '+(b.expires-s.pressedAt)+' ms 后过期 → 落地';
    }
    const ms=s.measured,phrase=ms===0?'刚好落地':(ms<0?'落地后 ':'提前 ')+abs(ms)+' ms';
    if(s.source==='manual')return '实测'+phrase+'  ·  '+(s.error===0?'正中目标':'比目标'+(s.error>0?'早 ':'晚 ')+abs(s.error)+' ms');
    return ms===0?'落地瞬间按下':phrase+' 按下';
  }
  function describe(){
    const waiting=s.mode==='run'&&s.source==='manual'&&!s.paused&&!s.landed&&!drag&&s.pressedAt===null;
    return '落地前一刻，'+(s.slow?'慢放':'原速')+'，'+measurement()+'，'+(waiting?'正在下落':reason())+
      '。'+s.lanes.map((lane,i)=>(i?'下道':'上道')+lane.buffer+' ms '+(names[lane.status]||'等待')+(lane.starAt!==null?'，摘星':'')).join('，');
  }

  // 远景只绘一次。太阳、断云、高架和草丛均在像素格里逐层绘制。
  function paintLandscape(c){
    let seed=8123;
    const rnd=n=>{seed=seed*16807%2147483647;return floor(seed/2147483647*n);};
    const rect=(x,y,w,h,color)=>{c.fillStyle=color;c.fillRect(x,y,w,h);};
    rect(0,0,225,78,ramp(c,0,77,['#332c74','#644180','#995783','#db858a','#ffbb81']));
    for(let i=0;i<75;i++){
      const x=rnd(225),y=rnd(41);
      rect(x,y,1,1,['#ffa9bb','#b77eba','#f7ccb5','#db95b0'][i%4]);
    }
    const sun=163;
    for(let y=-17;y<=17;y++){
      const r=floor(Math.sqrt(17.25**2-y*y));
      rect(sun-r,37+y,2*r+1,1,y<-10?'#ffeb99':y<0?'#ffe08b':'#ffd083');
    }
    for(const [x,y,n] of [[-7,25,26],[4,28,8],[6,42,29],[27,44,13],[71,27,13],[79,35,41],[89,39,12],
      [96,43,16],[114,30,44],[121,33,23],[164,29,25],[169,32,14],[143,38,12],[184,40,47],[207,29,18],
      [215,32,13],[40,53,30],[48,49,9],[60,46,16],[98,49,19],[12,56,35],[0,59,15],[195,48,31]]){
      const color=y<40?'#ee94b0':'#ffb18e';
      rect(x,y,n,1,color);
      if(n>14)rect(x+3,y-1,n-4,1,color);
      if(n>25)rect(x+6,y-2,round(n*.4),1,color);
    }
    for(const [base,count,tint,shade] of [[55,25,'#b0618c','#9c5789'],[61,32,'#824785','#714182'],[69,46,'#59377a','#482f71']]){
      for(let i=0;i<count;i++){
        const x=round(225*i/count)+rnd(7)-3;
        const y=base-rnd(13)+round(5*sin(i*1.78))-(base===55&&x>142&&x<175?10:0),n=3+rnd(7),peak=rnd(6)+2;
        const color=rnd(3)?tint:shade;
        rect(x-n,y+peak,n*2,76-y-peak,color);
        for(let j=0;j<peak;j++){
          const r=floor(n*j/peak);
          rect(x-r,y+j,2*r+1,1,color);
        }
        for(let j=0;j<5;j++){
          const tx=x+rnd(n*2)-n,ty=y+peak-rnd(9);
          rect(tx,ty,1,15,color);rect(tx-1,ty+3+rnd(3),3,10,color);
        }
      }
    }
    // 林间的旧渡槽，远处拱券在昏光中留一道窄边。
    for(const [x,y,size] of [[10,41,9],[22,32,11],[37,47,9],[192,40,10],[205,27,12],[217,37,8]]){
      const color='#39275e',lit='#563575';
      rect(x-3,y+3,6,76-y,color);rect(x+1,y+4,2,75-y,lit);
      rect(x-3,y+3,6,3,'#2c214f');
      rect(x-floor(size/2),y,size,4,color);rect(x-floor(size/2),y,size,1,lit);
      rect(x+floor(size/2)-2,y,2,1,'#975385');
      rect(x+1,y+9,1,3,color);rect(x+4,y+1,1,8,'#563575');
    }
    for(let x=0;x<225;x+=3+rnd(9)){
      const y=62+rnd(13),color=rnd(2)?'#32245e':'#402762';
      for(let j=0;j<=77-y;j++){
        const n=floor(j*.32);
        rect(x-n,y+j,n*2+1,1,color);
      }
    }
    for(const [left,right] of [[0,34],[49,67],[139,182],[195,225]]){
      for(let x=left;x<right;x+=2+rnd(4)){
        const n=2+rnd(7),color=['#3fb3ac','#35d8ac','#36809f'][rnd(3)];
        rect(x,77-n,1,n,color);rect(x-1,76-n,1,2,color);
        rect(x+1,77-floor(n*.6),2,1,color);
        if(n>6&&rnd(4)){
          rect(x-2,75-n,3,2,'#ee526e');rect(x-1,74-n,2,2,'#ff8380');
          rect(x-1,75-n,1,1,'#fff2a3');
        }
      }
    }
    for(const [x,y] of [[9,67],[15,64],[56,68],[61,64],[69,69],[201,64],[208,69],[217,66],[221,71]]){
      rect(x,y+1,1,76-y,'#25c594');
      rect(x-2,y+5,2,1,'#52e4ab');rect(x-3,y+4,2,1,'#52e4ab');
      rect(x+1,y+3,2,1,'#299d98');rect(x+2,y+2,2,1,'#299d98');
      rect(x-2,y-1,4,3,'#e64b77');rect(x-1,y-2,2,3,'#ff7381');rect(x-1,y-1,2,1,'#ffe8a6');
    }
    rect(0,77,225,23,'#141533');
    for(let j=0;j<3;j++){
      const y=83+8*j;
      for(let x=-8;x<225;){
        const n=9+rnd(12),color=['#2f2456','#34265b','#211d44','#262052'][rnd(4)];
        rect(x,y,n,7,color);rect(x+1,y,n-2,1,'#433061');
        rect(x,y,2+rnd(3),7,'#211b45');
        rect(x+1,y+6,n-3,1,'#1c1a40');
        rect(x+n-1,y,1,2,'#181636');
        if(rnd(2)){
          rect(x+3,y+1,1,3,'#1c1a40');rect(x+4,y+4,1,2,'#1c1a40');
        }
        x+=n+1;
      }
    }
    rect(0,81,225,4,'#102b48');
    for(let x=0;x<225;x+=3+rnd(4)){
      const n=2+rnd(6);
      rect(x,84,n,rnd(5)+1,'#131d3c');
      if(!rnd(3)){
        const length=3+rnd(12);
        rect(x,84,1,length,'#1a5262');rect(x-1,84,1,round(length*.6),'#164050');
        rect(x+1,87,1,2,'#296676');
      }
    }
    rect(0,77,225,2,'#6bf5c4');rect(0,79,225,2,'#20bba5');rect(0,81,225,2,'#0c7589');
    for(let x=0;x<225;x++){
      if(!rnd(3))rect(x,77,1,1,'#b7ffe0');
      if(!rnd(4))rect(x,78,1,2,'#58e2bc');
      if(!rnd(2))rect(x,80,1,1+rnd(4),'#168c97');
      if(!rnd(3))rect(x,82,1,rnd(4),'#095a71');
      if(!rnd(4))rect(x,83,1,rnd(3),'#08465d');
    }
  }
  function pixels(c,lines,palette,x,y){
    lines.forEach((row,i)=>{
      for(let j=0;j<row.length;j++){
        const color=palette[row[j]];
        if(color){c.fillStyle=color;c.fillRect(x+j,y+i,1,1);}
      }
    });
  }
  const gem=[
    '.......#.......',
    '......#W#......',
    '......#WF#.....',
    '.....#WWFF#....',
    '....#WWWFFF#...',
    '...#WWWCFFFF#..',
    '..#WWWWCFFFAF#.',
    '.#WWCCCCCCFAA#.',
    '..#WWFFCFFAA#..',
    '...#WFFCFAA#...',
    '....#FFFAS#....',
    '.....#FAS#.....',
    '......#F#......',
    '......#S#......',
    '.......#.......'
  ];
  function sparkle(c,x,y,n,color){
    c.fillStyle=color;c.fillRect(x-n,y,2*n+1,1);c.fillRect(x,y-n,1,2*n+1);
  }
  function paintStar(c,lane,t){
    const age=s.time-lane.starAt;
    if(lane.starAt===null){
      const rad=round(sin(t*4)),y=starY+rad;
      pixels(c,gem,{'#':ink,W:'#fff6a7',C:'#fffdf3',F:'#ffdb47',A:'#ff9f31',S:'#e5743c'},starX-7,y-7);
      sparkle(c,starX+7,y-7,rad+1,'#fffbd9');
      sparkle(c,starX-8,y+5,rad===1?1:0,'#ffe9a8');
    }else if(!reduced&&age<=330){
      for(let i=0;i<15;i++){
        const d=age/330,a=i*2.39,r=(i%3+3)*Math.sqrt(d)*4;
        const x=round(starX+r*cos(a)+d*4),y=round(starY+r*sin(a)+10*d*d);
        sparkle(c,x,y,d<.3&&i%3===0?2:d<.74&&i%2===0?1:0,i%3?gold:cream);
      }
    }
  }

  // 信使兔。围巾、长耳、躯干和鞋是独立的像素层，受步态和腾空阶段驱动。
  const fur={'#':'#100f24',W:'#fff6d8',S:'#ffcba5',P:'#fb8771',R:'#c64147',A:'#ff883a',
    Y:'#ffcd43',B:'#14365a',G:'#087781',T:'#12cfb1',M:'#6dffcb',H:'#d8ffe4'};
  const hood=[
    '.....########....',
    '...##HHHMMMMM#...',
    '..#HMMMMMMMMMT#..',
    '.#HMMTTTTTTTTTG#.',
    '.#MMTG###########',
    '#TTTG#WWHHHW#MHW#',
    '#TGGB#HMMMMT#TTG#',
    '#TGYG#TTTGGG#GBB#',
    '#GTGT###########.',
    '.#GTTT#WWWWWWWS#.',
    '.#BGGT#WPPWWWS#..',
    '..#BBG#SSSSSS#...',
    '...##########....'
  ];
  const coat=[
    '..#########..',
    '.#PAAAAAYYY#.',
    '.#RAAAAAYYA#.',
    '..#GGGGGGG#..',
    '.#MMTTTWWWS#.',
    '.#TTTTTWWWS#.',
    '.#TTTGGSWS#..',
    '..#GGGBBBB#..',
    '...#######...'
  ];
  const bag=[
    '.#####.',
    '#YYAAA#',
    '#AARRR#',
    '#RYWYR#',
    '#RAYAR#',
    '.#####.'
  ];
  const tail=['..##..','.#WW#.','#WWWS#','#WSSS#','.####.'];
  function courier(c,lane,t){
    const flightTime=s.time-lane.jumpAt,air=lane.height>0,goingUp=air&&lane.jumpAt!==null&&flightTime<flight/2;
    const run=s.mode==='run'&&!air;
    const impact=lane.jumpAt!==null&&flightTime>=flight?flightTime-flight:s.time-land;
    const squash=impact>=0&&impact<48&&!air?2:0;
    const pose=run?floor(impact/42)%6:0;
    const hop=air||run&&[0,3].includes(pose)?1:0;
    const feet=floorY-round(lane.height),x=round(s.x);
    const y=feet-11+squash-hop;
    const width=10-round(lane.height*.13);
    c.fillStyle='#31bfaa';c.fillRect(x-width,floorY+1,2*width,1);
    c.fillStyle='#158996';c.fillRect(x-width+1,floorY+2,2*width-2,1);
    if(!reduced){
      for(const at of [land,lane.jumpAt===null?null:lane.jumpAt+flight]){
        if(at===null||s.time<at||s.time-at>155)continue;
        const u=(s.time-at)/155;
        for(let i=0;i<8;i++){
          const dx=round((i%2?1:-1)*((i%4+1)*5*u+4));
          const dy=round((i%3+1)*10*u*(1-u));
          c.fillStyle=i%3?'#acffdb':'#fff7c0';
          c.fillRect(round(position(at))+dx,floorY-dy-1,u<.55?4:2,u<.4?2:1);
          if(u<.7&&i%3===0)sparkle(c,round(position(at))+dx-2,floorY-dy-3,1,mint);
        }
      }
      if(air&&lane.jumpAt!==null){
        for(let j=1;j<=13;j++){
          const before=flightTime-14*j;
          if(before<0||before>flight*.74)continue;
          const u=before/flight;
          const dx=round(position(lane.jumpAt+before))-3,dy=floorY-round(168*u*(1-u))-3+round(2*sin(j*4+t*8));
          sparkle(c,dx,dy,j%2?1:0,j%3?mint:cream);
        }
      }
    }
    function leg(dx,dy,shade){
      const a=x+dx,b=feet-4+dy;
      c.fillStyle=ink;c.fillRect(a-2,b-2,5,5);c.fillRect(a-1,b+1,6,3);
      c.fillStyle=shade?'#126074':'#17b59f';c.fillRect(a-1,b-1,3,3);
      c.fillStyle=shade?'#f17e43':'#ffce58';c.fillRect(a,b+2,4,1);
    }
    if(air){leg(goingUp?-6:-5,-2,true);leg(goingUp?1:4,0,false);}
    else if(run){
      const a=[-6,-4,-1,3,2,-2],b=[-2,-1,0,0,-1,-3];
      leg(a[(pose+3)%6],b[(pose+3)%6],true);leg(a[pose],b[pose],false);
    }else{leg(-4,0,true);leg(2,0,false);}
    pixels(c,tail,fur,x-11,y+2);
    // 两片围巾的自由端随蹬地和下落反向偏转。
    for(let k=0;k<2;k++){
      for(let j=0;j<13-k*3;j++){
        const dy=round((goingUp?3:air?-6:-2)*j/12+1.3*sin(14*t-j*.4+k*3));
        const l=y+1+3*k+dy;
        c.fillStyle=ink;c.fillRect(x-5-j,l-1,2,5);
        c.fillStyle=k?'#d64942':'#ff6e35';c.fillRect(x-5-j,l,2,3);
        c.fillStyle=k?'#ff8b38':'#ffca44';c.fillRect(x-5-j,l,1,j>=10?3:1);
      }
    }
    pixels(c,coat,fur,x-6,y);
    pixels(c,bag,fur,x-9,y+2);
    const head=y-11+(squash?1:0);
    for(let k=0;k<2;k++){
      const bend=(goingUp?5:air?1:2)+(k?0:2)+round(.8*sin(9*t+k));
      for(let i=7;i>=0;i--){
        const l=x+(k?5:-2)-round(i*bend/7),r=head+2-i;
        c.fillStyle=ink;c.fillRect(l-3,r,5,1);
        if(i<7){
          c.fillStyle=k?'#fff5d5':'#ffd89e';c.fillRect(l-2,r,3,1);
          if(i<6){c.fillStyle='#ec826a';c.fillRect(l-1,r,1,1);}
        }
      }
    }
    pixels(c,hood,fur,x-5,head);
    const blink=t%3.1>2.97||squash>0;
    c.fillStyle=ink;
    c.fillRect(x+4,head+(blink?7:5),2,blink?1:3);
    c.fillRect(x+10,head+(blink?7:5),1,blink?1:3);
    c.fillRect(x+9,head+9,2,1);
    if(!blink){c.fillStyle='#fffbe8';c.fillRect(x+4,head+5,1,1);}
    const arm=goingUp?-1:run&&pose<3?1:0;
    pixels(c,['.####.','#MMTW#','#TGSW#','.####.'],fur,x+3+arm,y+3+arm);
  }
  let landscape,scene;
  function paintTracks(c){
    if(!landscape){
      const layer=()=>{
        if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(225,100);
        if(typeof document!=='undefined'){
          const canvas=document.createElement('canvas');canvas.width=225;canvas.height=100;return canvas;
        }
        return new c.canvas.constructor(225,100);
      };
      landscape=layer();scene=layer();
      paintLandscape(landscape.getContext('2d'));
    }
    c.save();c.imageSmoothingEnabled=false;
    const g=scene.getContext('2d'),t=reduced?0:clock;
    for(let i=0;i<2;i++){
      const lane=s.lanes[i],offset=i?lower:top;
      g.drawImage(landscape,0,0);
      for(const [x,y] of [[22,20],[81,13],[83,22],[139,16],[192,18],[211,9]]){
        sparkle(g,x,y,1+round(.6*sin(3*t+x)),cream);
      }
      paintStar(g,lane,t);
      courier(g,lane,t);
      c.drawImage(scene,0,offset,w,round(w*100/225));
      const size=small?18:19;
      const ms=lane.buffer,mid=w*.176,boxWidth=ms>99?88:75;
      const badgeY=offset+(small?5:9),badgeH=small?29:32;
      c.fillStyle=ink;c.fillRect(round(mid-boxWidth/2),badgeY,boxWidth,badgeH);
      label(c,ms+' ms',mid,badgeY+badgeH/2,size,i?mint:coral,700,'center');
      if(lane.status!=='ready'){
        const txt=names[lane.status];
        const shade=lane.status==='queued'?gold:lane.status==='jump'?mint:coral;
        const u=txt.length>2?88:73;
        const x=s.measured<0?round(mid+52):round(w*.864-u/2);
        c.fillStyle=ink;c.fillRect(x,badgeY,u,badgeH);
        label(c,txt,x+u/2,badgeY+badgeH/2,size-1,shade,800,'center');
        if(lane.status==='queued'){
          c.fillStyle=gold;c.fillRect(x,badgeY+badgeH-2,round(u*(lane.expires-s.time)/lane.buffer),2);
        }
      }
    }
    c.restore();
  }
  function draw(c){
    c.save();c.fillStyle=ink;c.fillRect(0,0,w,h);
    const middle=w/2,header=small?34:43,title=small?83:99;
    label(c,'J U M P   B U F F E R',middle,header,small?15:16,mint,700,'center');
    for(const dir of [-1,1]){
      sparkle(c,middle+dir*111,header-1,4,mint);
      sparkle(c,middle+dir*164,title-10,3,gold);
      sparkle(c,middle+dir*178,title+5,1,coral);
    }
    const size=small?47:52;
    label(c,'落地前一刻',middle,title+5,size,'#654061',900,'center');
    label(c,'落地前一刻',middle,title,size,cream,900,'center');
    c.strokeStyle=cream;c.lineWidth=1;c.strokeText('落地前一刻',middle,title);
    c.fillStyle=mint;
    if(s.paused||s.mode!=='run')path(c,[28,header-10,44,header,28,header+10],null,1,mint);
    else{c.fillRect(27,header-8,5,16);c.fillRect(37,header-8,5,16);}
    box(c,w-67,header-16,52,32,5,'#1a2141','#394168');
    label(c,s.slow?'慢放':'1×',w-41,header,17,cream,700,'center');
    paintTracks(c);
    const active=s.mode==='run',b=s.lanes[1];
    const tone=drag?gold:['miss','expired','skipped'].includes(b.status)?coral:b.status==='queued'?gold:mint;
    label(c,reason(),middle,bottom+(small?34:23),26,cream,800,'center');
    label(c,measurement(),middle,bottom+(small?70:53),20,tone,700,'center');
    const end=w-108;
    for(const name of ['lead','buffer']){
      const y=rows[name],color=name==='lead'?gold:mint,n=drag?.id===name?drag.value:s[name];
      const [lo,hi]=drag?.id===name?[drag.lo,drag.hi]:ranges(name);
      const thumb=round(mix(railStart,end,(n-lo)/(hi-lo)));
      const caption=name==='lead'?(n<0?'落地后':'提前按'):(drag?.id===name?'待试缓冲':'下道缓冲');
      label(c,caption,19,y,17,drag?.id===name?color:cream,700);
      label(c,abs(n)+' ms',w-19,y,19,color,800,'right');
      c.fillStyle='#28304f';c.fillRect(railStart,y-4,end-railStart,8);
      c.fillStyle=color;c.fillRect(railStart,y-4,thumb-railStart,8);
      for(let j=0;j<=10;j++){
        const at=round(mix(railStart,end,j/10));
        c.fillStyle=at<thumb?'#11132c65':'#475174';
        c.fillRect(at,y-4,2,8);
      }
      if(name==='lead'&&active&&s.pressedAt===null&&s.time<=land&&!drag){
        const tx=round(mix(railStart,end,clamp((land-s.time-lo)/(hi-lo),0,1)));
        path(c,[tx-5,y-15,tx+5,y-15,tx,y-8],null,1,cream);
      }
      c.fillStyle=ink;c.fillRect(thumb-11,y-15,22,30);
      c.fillStyle=drag?.id===name?cream:color;c.fillRect(thumb-8,y-12,16,24);
      c.fillStyle=cream;c.fillRect(thumb-6,y-10,12,3);
      c.fillStyle='#11132c80';c.fillRect(thumb-6,y+7,12,3);
    }
    for(const id of ['play','replay']){
      const primary=id==='play',width=middle-25,x=primary?18:middle+7;
      const push=held?.id===id||primary&&pressed>0;
      const y=buttons-(small?31:28)+(push?4:0),height=small?60:54;
      const shade=primary?(active&&!s.paused&&s.pressedAt!==null&&!canRetry()?'#4fb8a7':mint):'#262d53';
      c.fillStyle=primary?'#106c72':'#11132f';c.fillRect(x+4,y+6,width-8,height);
      c.fillStyle=shade;c.fillRect(x,y+5,width,height-10);c.fillRect(x+5,y,width-10,height);
      c.fillStyle=primary?'#a1ffe2':'#464d76';c.fillRect(x+6,y,width-12,3);
      const title=primary?(s.paused?'继续':!active?(s.mode==='done'?'再试一次':'亲自开跑'):
          canRetry()?'再试一次':s.pressedAt===null?'现在跳跃':'已按下'):'按参数试跑';
      label(c,title,x+width/2,y+height/2,small?21:20,primary?ink:cream,800,'center');
    }
    c.restore();
  }
  resize(1280);reset();
  return {get w(){return w;},get h(){return h;},get draft(){return drag;},state:s,resize,draw,describe,down,move,up,blur,key,tick,replay};
}
