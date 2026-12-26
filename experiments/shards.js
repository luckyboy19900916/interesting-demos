// A field of glass tiles. The jellyfish is sampled on the collision grid, never a bitmap.
function shards(reduced=false) {
  const w=440,h=764,L=14,R=426,T=89,deck=672,rad=3.6,cell=7.6,cols=51,rows=53;
  const gridX=(w-cell*cols)/2, gridY=134, maxBalls=48, warmup=10, dt=1/180;
  const ice='#bcf6ec', gold='#ffcc72', white='#fdf4d9';
  const input=new Set();
  const state={};
  let centered, travel, tiles, accumulator=0, ptr=null;
  const xPos=i=>gridX+(i%cols+.5)*cell;
  const yPos=i=>gridY+(Math.floor(i/cols)+.5)*cell;
  function tile(i) {
    const x=i%cols-25,y=Math.floor(i/cols);
    const edge=Math.abs(x), k=Math.sqrt((x/24)**2+((y-20)/19)**2);
    const scallop=Math.cos(x*.72)*1.6;
    let tone;
    if(k<1 && y<22+scallop) {
      const u=(Math.atan2(x,Math.max(.5,21-y))*5.5 + .6);
      const lit=Math.cos(u)>.92;
      if(k>.94 || (lit && y>3)) tone='#ffd59a';
      else if(y>=18+scallop) tone=y>=20+scallop?'#fecca2':'#ef7376';
      else if(k<.44) tone=k>.36?'#ffbd80':'#ef687d';
      else tone=['#ff9492','#fa848d','#e57188','#cd6589','#ac578e'][Math.min(4,Math.floor(y/4))];
      if ((x+10)**2+(y-8)**2<7) tone='#fff0c6';
    } else if(y>=19){
      for(let j=-4;j<=4;j++) {
        const a=y-20, end=31-1.04*(j*j) + 2.5*Math.cos(j*3.1);
        const dx=x-(j*4.85+Math.sin(a*.34+j*.4)*(1.2+a*.055)+1.6*Math.cos(a*.22+j));
        if (a>end || Math.abs(dx)>(1.83-a/end*1.32))continue;
        tone=a<5?'#f393a3':a<11?'#b989b4':(j%2===0?'#65d6d3':'#70a5dd');
      }
    }
    if(!tone) return null;
    const split= (y%4===1 && (x+Math.floor(y/4)*3)%6===0) || (x===0&&y===20) || (y>35 && y%7===0 && Math.abs(x)%3===1);
    const flare=!split && (y*83+x*37)%47===0;
    return {i,tone,kind:split?'split':flare?'flare':'glass'};
  }
  function reset() {
    tiles=Array.from({length:cols*rows},(_,i)=>tile(i));
    const count=tiles.filter(Boolean).length;
    Object.assign(state,{mode:'serve',x:220,goal:220,wide:0,attempt:1,broken:0,total:count,balls:[],particles:[],flash:0,banner:'',time:0,peak:1,seed:4,charge:false});
    accumulator=0;ptr=null;input.clear();
  }
  const width=()=>state.wide>0?149:103;
  const angle=()=>clamp((220-state.x)/215,-.65,.65)+.135;
  function ball(x,y,a,speed=416) {
    return {x,y,vx:Math.sin(a)*speed,vy:-Math.cos(a)*speed,speed,trail:[]};
  }
  function launch() {
    state.mode='running';state.charge=true;centered=false;travel=0;
    state.balls.push(ball(state.x,deck-9,angle()));
  }
  function pause() {
    if (state.mode==='running')state.mode='paused';
    else if(state.mode==='paused')state.mode='running';
    input.clear();ptr=null;
  }
  function action() {
    if(state.mode==='serve')launch();
    else if(state.mode==='won'||state.mode==='lost')reset();
    else if(state.mode==='paused')pause();
  }
  function down(p) {
    if(p.y<59 && p.x>=375){reset();return;}
    if(p.y<59 && p.x>313){pause();return;}
    if(p.y<T)return;
    if(ptr!==null)return;
    if (state.mode==='paused'||state.mode==='won'||state.mode==='lost') {action();return;}
    ptr=p.id;state.goal=clamp(p.x,L+width()/2,R-width()/2);
    if(state.mode==='serve') state.x=state.goal;
  }
  function move(p) {
    if (p.id!==ptr) return;
    state.goal=clamp(p.x,L+width()/2,R-width()/2);
    if(state.mode==='serve')state.x=state.goal;
  }
  function up(p,cancel) {
    if (p.id!==ptr)return;
    ptr=null;
    if (!cancel && state.mode==='serve')launch();
  }
  function key(k,repeat) {
    if (k==='ArrowLeft'||k==='ArrowRight') input.add(k);
    else if (repeat) return false;
    else if(k===' '||k==='Enter')action();
    else if(k==='p'||k==='Escape')pause();
    else if(k==='r')reset();
    else return false;
    return true;
  }
  function random(){
    state.seed=(Math.imul(state.seed,1664525)+1013904223)>>>0;
    return state.seed/4294967296;
  }
  function chip(i){
    const t=tiles[i];
    tiles[i]=null;state.broken++;
    if(!reduced && state.particles.length<180)for(let j=0;j<3;j++){
      const a=random()*tau;
      state.particles.push({x:xPos(i),y:yPos(i),vx:Math.sin(a)*85,vy:Math.cos(a)*85,age:0,tone:t.tone});
    }
    if(state.broken===state.total)state.mode='won';
  }
  function hit(b,i) {
    const t=tiles[i],x=xPos(i),y=yPos(i);
    chip(i);
    // Charged hits fracture the four touching neighbours too.
    if (state.wide>0 || state.total-state.broken<=105) {
      for(const n of [i-1,i+1,i-cols,i+cols])if(tiles[n] && Math.abs(xPos(n)-x)<2*cell)chip(n);
    }
    if (state.time>=warmup && centered && (t.kind==='split' || state.charge || state.broken%43===0)) {
      state.charge=false;
      const a=Math.atan2(b.vx,-b.vy);
      let added=0;
      for(const off of [-.52,.32,.72]) {
        if(state.balls.length>=maxBalls)break;
        state.balls.push(ball(b.x,b.y,a+off,387+added*18));
        added++;
      }
      state.banner=added?'分裂   +'+added:'满场';state.flash=1.05;
    }
    if(t.kind==='flare' || state.broken%65===0) {
      state.wide=7;state.banner='浪涌  ·  挡板加宽';state.flash=1.35;
      for(let yy=-2;yy<=2;yy++)for(let xx=-2;xx<=2;xx++) {
        const id=i+xx+yy*cols;
        if(tiles[id] && Math.abs(xPos(id)-x)<2.5*cell && Math.abs(yPos(id)-y)<2.5*cell && xx*xx+yy*yy<=5)chip(id);
      }
    }
  }
  function collide(b) {
    const X=Math.floor((b.x-gridX)/cell),Y=Math.floor((b.y-gridY)/cell);
    if(X < -1 || X>cols || Y< -1 || Y>rows)return;
    // Nearest point on a tile rather than a full-field scan. One impact per small step.
    const half=cell*.437;
    for(let yy=Math.max(0,Y-1);yy<=Math.min(rows-1,Y+1);yy++){
      for(let xx=Math.max(0,X-1);xx<=Math.min(cols-1,X+1);xx++){
        const i=yy*cols+xx;
        if(!tiles[i])continue;
        const dx=b.x-xPos(i),dy=b.y-yPos(i);
        let nx=dx-clamp(dx,-half,half),ny=dy-clamp(dy,-half,half);
        const d=Math.hypot(nx,ny);
        if(d>=rad)continue;
        if (!d){nx=-b.vx/b.speed;ny=-b.vy/b.speed;} else {nx/=d;ny/=d;}
        const dot=b.vx*nx+b.vy*ny;
        if(dot>=0)continue;
        b.x+=nx*(rad-d);b.y+=ny*(rad-d);
        b.vx-=2*dot*nx;b.vy-=2*dot*ny;
        if(Math.abs(b.vy)<b.speed*.23) {
          b.vy=(Math.sign(b.vy)||-1)*b.speed*.23;
          b.vx=Math.sign(b.vx)*Math.sqrt(b.speed*b.speed-b.vy*b.vy);
        }
        hit(b,i);return;
      }
    }
  }
  function step(){
    const s=state;
    const move=Number(input.has('ArrowRight'))-Number(input.has('ArrowLeft'));
    const hw=width()/2;
    if(move) s.goal=s.x+move*dt*485;
    s.goal=clamp(s.goal,L+hw,R-hw);
    const prior=s.x;
    s.x=clamp(s.x+clamp(s.goal-s.x,-dt*1330,dt*1330),L+hw,R-hw);
    if(s.mode!=='running')return;
    travel+=Math.abs(s.x-prior);
    s.time+=dt;s.flash=Math.max(0,s.flash-dt);s.wide=Math.max(0,s.wide-dt);
    for(let j=s.balls.length-1;j>=0;j--){
      const b=s.balls[j];
      const prev=b.y;
      b.x+=b.vx*dt;b.y+=b.vy*dt;
      if(b.x<L+rad || b.x>R-rad){b.x=clamp(b.x,L+rad,R-rad);b.vx*=-1;}
      if(b.y<T+rad){b.y=T+rad;b.vy=Math.abs(b.vy);}
      if (b.vy>0 && prev<=deck-rad && b.y>=deck-rad && Math.abs(b.x-s.x)<=hw+rad){
        if (travel>=24 && Math.abs(b.x-s.x)<hw*.65) centered=true;
        let a=clamp((b.x-s.x)/hw,-1,1)*1.08+b.vx/b.speed*.24;
        // With few tiles left, a clean central return targets the nearest survivor.
        if(s.total-s.broken<=105 && Math.abs(b.x-s.x)<hw*.78) {
          let distance=Infinity;
          for(const t of tiles) if(t) {
            const dx=xPos(t.i)-b.x,dy=deck-rad-yPos(t.i);
            if(dx*dx+dy*dy<distance){a=Math.atan2(dx,dy);distance=dx*dx+dy*dy;}
          }
        }
        b.vx=Math.sin(a)*b.speed;b.vy=-Math.cos(a)*b.speed;
        b.y=deck-rad;
      }
      if(b.y>deck+40){s.balls.splice(j,1);continue;}
      collide(b);
      if(s.mode==='won')break;
      if(!reduced) {
        if (b.trail.length>=7)b.trail.shift();
        b.trail.push([b.x,b.y]);
      }
    }
    s.peak=Math.max(s.peak,s.balls.length);
    if(s.mode==='won')return;
    if(!s.balls.length) {
      s.mode=s.attempt>=5?'lost':'serve';
      if (s.mode==='serve')s.attempt++;
      s.flash=0;s.wide=0;s.particles.length=0;
    }
    for (let j=s.particles.length-1;j>=0;j--) {
      const p=s.particles[j];p.age+=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=193*dt;
      if(p.age>.28)s.particles.splice(j,1);
    }
  }
  function tick(t) {
    if(state.mode!=='running' && !(state.mode==='serve' && input.size))return false;
    accumulator+=t;
    while(accumulator+1e-10>=dt) {step();accumulator-=dt;}
    return true;
  }
  function draw(c){
    const s=state;
    box(c,0,0,w,h,0,'#061623');
    box(c,L-1,T-1,R-L+2,deck-T+41,17,ramp(c,T,610,['#0b3344','#09283c','#061a31','#041421']),'#255565',1.6);
    c.save();c.clip();
    for (let i=0;i<9;i++){
      const x=i*71-60;
      path(c,[x+80,T,x+105,T,x-40,520,x-155,520],null,0,'#99f3d805');
    }
    const drift=reduced?0:s.time;
    for (let i=0;i<140;i++){
      const x=(i*179.3)%438,y=T+((i*131+621-drift*(2+i%4))%621+621)%621;
      const r=i%11===0?2:.68;
      oval(c,x,y,r,r,null,i%5?'#8be4e348':'#f4eee38c',.8);
    }
    for(let j=0;j<3;j++){
      const pts=[0,720];
      for(let x=0;x<=450;x+=6)pts.push(x,604+j*35+19*Math.sin(1.6*j+x/77)+9*Math.sin(j*3+x/45));
      path(c,[...pts,450,721],null,0,['#0a3140','#104355','#0e5262'][j]);
    }
    for(let j=0;j<13;j++){
      const x=(j*33+21)%438, y=620+Math.sin(j)*24;
      c.save();c.translate(x,y);if(j%3)c.scale(-1,1);
      oval(c,0,0,6,2.5,'#4e9fa462');path(c,[-4,0,-9,-3,-9,3],null,0,'#4e9fa462');c.restore();
    }
    const shine=c.createRadialGradient(221,266,18,221,266,230);
    shine.addColorStop(0,'#f49a7660');shine.addColorStop(1,'#f473ba00');
    box(c,0,85,440,465,0,shine);
    for(const t of tiles){
      if(!t)continue;
      const x=xPos(t.i),y=yPos(t.i);
      c.fillStyle=t.kind==='split'?ice:t.kind==='flare'?gold:t.tone;
      c.fillRect(x-3.25,y-3.25,6.5,6.5);
      if(t.kind!=='glass'){
        c.strokeStyle='#002c37';c.lineWidth=1.4;
        c.strokeRect(x-3.75,y-3.75,7.5,7.5);
        if(t.kind==='split') {
          path(c,[x-1.7,y,x+1.7,y],'#11665f',1.3);path(c,[x,y-1.7,x,y+1.7],'#11665f',1.3);
        }else oval(c,x,y,1.4,1.4,'#593927');
      }
    }
    for(const p of s.particles){
      c.globalAlpha=clamp(1-p.age/.28,0,1);
      box(c,p.x,p.y,2.9,2.9,.75,p.tone);
    }
    c.globalAlpha=1;
    if(s.mode==='serve'){
      const a=angle();
      for(let i=1;i<=10;i++)oval(c,s.x+Math.sin(a)*i*9,deck-9-Math.cos(a)*i*9,1.1,1.1,white);
      oval(c,s.x,deck-9,4.8,4.8,white);
      label(c,s.attempt===1?'左右拖动瞄准，松开发射':'保留进度  ·  松开发射下一球',220,560,15,white,600,'center');
    }
    // Paint trails first, so they cannot dim another ball in a dense crossing.
    for(const b of s.balls)if(b.trail.length)path(c,[...b.trail[0],b.x,b.y],'#a9eaff83',2.3);
    for(const b of s.balls){
      const incoming=b.vy>0 && b.y>deck-154 && b.y<deck;
      if(incoming)oval(c,b.x,b.y,rad+3,rad+3,'#89f8e45b');
      oval(c,b.x,b.y,rad,rad,'#fffdeb','#06303a',1.1);
    }
    const pw=width();
    box(c,s.x-pw/2-4,deck-4,pw+8,19,9,'#84ffeb38');
    box(c,s.x-pw/2,deck,pw,11,6,s.wide>0?gold:ice);
    box(c,s.x-pw/2+6,deck+1,pw-12,3,2,white);
    if(s.wide>0) box(c,s.x-pw/2,deck+17,pw*s.wide/7,2,1,gold);
    c.restore();
    label(c,'琉璃潮汐',19,26,22,white,650,'left',printFont);
    label(c,'GLASS   TIDE',21,49,10,ice,650);
    label(c,String(s.broken).padStart(4,'0'),151,27,24,white,700);
    label(c,'/ '+s.total,223,30,14,ice,600);
    box(c,151,47,133,4,2,'#27505e');
    if(s.broken)box(c,151,47,133*s.broken/s.total,4,2,ice);
    for (const [i,icon] of [s.mode==='paused'?'▶':'Ⅱ','↻'].entries()){
      box(c,322+55*i,10,44,44,22,'#102d40','#3d5f6b');
      label(c,icon,344+55*i,33,22,ice,600,'center');
    }
    // The feedback strip stays outside the play area, including during multi-ball.
    if(s.mode==='running'||s.mode==='serve'){
      let hint='青色十字分裂  ·  金色亮点加宽挡板';
      if(s.flash)hint=s.banner;
      else if(s.mode==='running'){
        if(s.time<warmup)hint='单球热身  ·  '+Math.ceil(warmup-s.time)+' 秒后开启分裂';
        else if(!centered)hint='左右移动，用挡板中部接球开启分裂';
        else if(s.total-s.broken<=105)hint='最后 '+(s.total-s.broken)+' 块  ·  中部回球自动瞄准';
        else hint='分裂已开启  ·  接住亮圈里的落球';
      }
      const color=s.flash && s.banner.includes('浪涌')?gold:ice;
      for(const x of [20,367])path(c,[x,71,x+53,71],s.flash?color:'#285162',1.25);
      label(c,hint,220,72,14,color,600,'center');
    }
    label(c,'发球  '+s.attempt+' / 5',20,737,14,ice,600);
    label(c,'场上  '+(s.mode==='serve'?1:s.balls.length)+' 球',220,737,14,white,600,'center');
    label(c,'峰值   '+s.peak,419,737,14,ice,600,'right');
    const end={paused:['潮汐暂停','继续'],won:['点亮整片海','再来一局'],lost:['退潮了','重新挑战']}[s.mode];
    if(end){
      box(c,L,T,R-L,deck-T+40,16,'#041321b8');
      box(c,59,283,322,204,24,'#09283cee','#62929b',1.4);
      label(c,end[0],220,333,30,white,600,'center',printFont);
      label(c,'击碎 '+s.broken+'  ·  峰值 '+s.peak+' 球  ·  '+s.time.toFixed(1)+' 秒',220,382,15,ice,500,'center');
      box(c,113,415,214,48,26,ice);
      label(c,end[1],220,440,17,'#0a2839',700,'center');
    }
  }
  reset();
  return {w,h,state,draw,down,move,up,key,release:k=>input.delete(k),tick,
    blur(){ if(state.mode==='running')pause(); input.clear();ptr=null; },
    describe(){return ({serve:'松开发射',running:'进行中',paused:'已暂停',won:'已清屏',lost:'发球用完'})[state.mode]+'，第 '+state.attempt+' 次发球。';}};
}
