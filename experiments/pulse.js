// A rain-soaked junction. All distances, fuses and hits live on one ground plane.
// Turn the street a quarter turn on phones so the long chase fits both screens.
function pulse(store, reduced=false) {
  const ink='#070f20', white='#f1f9ff', mint='#7affe1', pain='#ff627d';
  const kinds=[
    {name:'毒雾',effect:'中毒',detail:'持续掉血',color:'#a4ff44',rim:'#ecff93',mid:'#54ee32',dark:'#148145',shade:'#062f32'},
    {name:'冰封',effect:'冻结',detail:'解冻后减速',color:'#63ddff',rim:'#e2ffff',mid:'#269cff',dark:'#2845cd',shade:'#0f205d'},
    {name:'震爆',effect:'击退',detail:'向外击退',color:'#ff626f',rim:'#ffdebc',mid:'#ff3746',dark:'#ac1344',shade:'#460e32'},
    {name:'燃池',effect:'灼烧',detail:'火池持续灼烧',color:'#ffcb43',rim:'#fffb9b',mid:'#ff9519',dark:'#e43c23',shade:'#6f1630'}
  ];
  const stations=[[-171,-133],[171,-133],[171,133],[-171,133]];
  const entrances=[
    [[-275,-175],[-141,-245],[-320,-57],[-76,-121]],
    [[327,-251],[375,-167],[300,-70],[217,-280]],
    [[362,89],[301,235],[215,281],[388,206]],
    [[-205,279],[-338,178],[-355,72],[-376,266]],
    [[-430,-110],[-392,-222],[-306,-238],[-442,10]]
  ];
  const spawnAt=[0,1.9,4.35,6.8,9.1];
  const dt=1/120, fuse=.8, radius=202, recharge=5.2;
  const s={}, keys=new Set(), view={state:s,resize,draw,down,move,up,key,release,blur,tick,replay,describe};
  let narrow, w,h, scale, sx,sy, slope, cy, sidewalk, pointer, goal, remainder, resumeMode, hover=-1;
  function resize(width){
    const portrait=width<660;
    if(narrow===portrait)return;
    narrow=portrait;
    w=view.w=narrow?420:1280;
    h=view.h=narrow?800:720;
    scale=narrow?.76:1;
    sx=narrow?.625:1.08;
    sy=narrow?.565:.66;
    slope=narrow?0:.052;
    cy=narrow?376:374;
    sidewalk=null;
    pointer=null;
    hover=-1;
  }
  function project(x,y) {
    return narrow?[w/2-y*sx,cy+x*sy]:[w/2+x*sx,cy+y*sy+x*slope];
  }
  function unproject(p) {
    const a=(p.x-w/2)/sx;
    return narrow?[(p.y-cy)/sy,-a]:[a,(p.y-cy-a*slope)/sy];
  }
  function spawn(i){
    for(const [x,y] of entrances[i]){
      const hp=i===4?124:i===3?88:76;
      s.enemies.push({x,y,hp,max:hp,id:s.kills+s.enemies.length,vx:0,vy:0,hit:0,poison:0,frost:0,burn:0});
    }
    s.wave++;
  }
  function reset(){
    Object.assign(s,{mode:'ready',time:0,clock:0,wave:0,kills:0,total:20,combo:0,best:0,chain:0,
      hero:{x:0,y:174,vx:0,vy:0,hp:4,safe:0,shot:0,angle:-1.68,stride:0},
      enemies:[],flashes:[],pops:[],shots:[],blasts:[],status:'',statusTime:0,tint:white,
      stations:stations.map(([x,y],i)=>({i,x,y,delay:0,cool:0,hits:0,uses:0}))});
    spawn(0);
    remainder=0;
    keys.clear();
    pointer=goal=null;
    hover=-1;
  }
  function pause(){
    if(s.mode==='running'||s.mode==='ready'){resumeMode=s.mode;s.mode='paused';}
    else if(s.mode==='paused')s.mode=resumeMode;
    keys.clear();
    pointer=goal=null;
  }
  function blur(){
    if(s.mode==='running')pause();
    hover=-1;
  }
  function say(message,color,seconds=1.5){
    s.status=message;s.tint=color;s.statusTime=seconds;
  }
  function arm(i) {
    const a=s.stations[i];
    if(a.delay)return;
    if(a.cool){
      say(kinds[i].name+'充能中  ·  '+a.cool.toFixed(1)+' 秒',kinds[i].color,.65);
      return;
    }
    s.mode='running';
    a.delay=fuse;
    a.uses++;
    say(kinds[i].name+'准备引爆',kinds[i].color,.8);
  }
  function damage(e,n,i,tag=''){
    if(e.hp<=0)return;
    e.hp=Math.max(0,e.hp-n);
    e.hit=.105;
    s.pops.push({x:e.x,y:e.y,age:0,color:kinds[i]?.color||white,text:(tag?tag+'  ':'')+n});
    if(e.hp)return;
    s.kills++;
    s.combo=s.chain?s.combo+1:1;
    s.best=Math.max(s.best,s.combo);
    s.chain=1.55;
    s.flashes.push({x:e.x,y:e.y,age:0,color:kinds[i]?.color||mint});
  }
  function detonate(a){
    const i=a.i;
    a.cool=recharge;
    const blast={x:a.x,y:a.y,i,age:0};
    s.blasts.push(blast);
    let count=0;
    for(const e of s.enemies){
      const dx=e.x-a.x,dy=e.y-a.y,d=Math.hypot(dx,dy);
      if(e.hp<=0||d>radius)continue;
      count++;
      const boost=e.frost||e.poison||e.burn;
      if(i===0)e.poison=2.25;
      if(i===1)e.frost=3.1;
      if(i===2){
        e.vx=dx/(d||1)*725;
        e.vy=dy/(d||1)*725;
      }
      if(i===3)e.burn=.24;
      damage(e,[24,50,58,22][i]+(boost?18:0),i,boost?'连携':kinds[i].effect);
    }
    a.hits+=count;
    say(kinds[i].name+(count?'命中 × '+count+'  ·  '+kinds[i].detail:'未命中'),kinds[i].color);
  }
  function step(){
    const p=s.hero;
    s.time+=dt;
    if(s.wave<entrances.length&&s.time>=spawnAt[s.wave])spawn(s.wave);
    s.statusTime=Math.max(0,s.statusTime-dt);
    s.chain=Math.max(0,s.chain-dt);
    for(const [list,life] of [[s.shots,.13],[s.flashes,.47],[s.pops,.68],[s.blasts,3.5]]){
      for(let j=list.length-1;j>=0;j--){
        const item=list[j];
        item.age+=dt;
        if(item.age>=(list===s.blasts&&item.i!==3?1.65:life))list.splice(j,1);
      }
    }
    for(const a of s.stations){
      a.cool=Math.max(0,a.cool-dt);
      if(a.delay>0){
        a.delay=Math.max(0,a.delay-dt);
        if(a.delay<1e-8){a.delay=0;detonate(a);}
      }
    }
    p.safe=Math.max(0,p.safe-dt);
    p.shot=Math.max(0,p.shot-dt);
    let dx=Number(keys.has('d')||keys.has('arrowright'))-Number(keys.has('a')||keys.has('arrowleft'));
    let dy=Number(keys.has('s')||keys.has('arrowdown'))-Number(keys.has('w')||keys.has('arrowup'));
    if(narrow)[dx,dy]=[dy,-dx];
    if(goal){
      dx=goal[0]-p.x;dy=goal[1]-p.y;
      if(Math.hypot(dx,dy)<3){goal=null;dx=dy=0;}
    }
    const dist=Math.hypot(dx,dy),speed=(dist?258/dist:0);
    p.vx=dx*speed;p.vy=dy*speed;
    p.x=clamp(p.x+p.vx*dt,-452,452);
    p.y=clamp(p.y+p.vy*dt,-287,287);
    if(dist)p.stride+=dt*18;
    let closest=null,range=292;
    for(const [j,e] of s.enemies.entries()){
      if(!e.hp)continue;
      e.hit=Math.max(0,e.hit-dt);
      if(e.poison>0){
        const before=Math.ceil(e.poison/.45);
        e.poison=Math.max(0,e.poison-dt);
        if(Math.ceil(e.poison/.45)<before)damage(e,11,0);
      }
      e.frost=Math.max(0,e.frost-dt);
      e.burn=Math.max(0,e.burn-dt);
      for(const b of s.blasts)if(b.i===3&&!e.burn&&Math.hypot(b.x-e.x,b.y-e.y)<radius*.86){
        e.burn=.24;
        damage(e,15,3);
      }
      if(!e.hp)continue;
      const x=p.x-e.x,y=p.y-e.y,d=Math.hypot(x,y)||1;
      const pace=e.frost>1.7?0:e.frost?.32:1;
      const v=pace*((e.id>=16?125:83)+e.id%4*7);
      e.x+=(x/d*v+e.vx)*dt;
      e.y+=(y/d*v+e.vy)*dt;
      e.vx*=.961;e.vy*=.961;
      for(let m=0;m<j;m++){
        const other=s.enemies[m];
        const ax=e.x-other.x,ay=e.y-other.y,gap=Math.hypot(ax,ay);
        if(!other.hp||!gap||gap>=47)continue;
        const push=(47-gap)/gap*.5;
        if(e.frost<=1.7){e.x+=ax*push;e.y+=ay*push;}
        if(other.frost<=1.7){other.x-=ax*push;other.y-=ay*push;}
      }
      e.x=clamp(e.x,-465,465);e.y=clamp(e.y,-302,302);
      if(d<range){closest=e;range=d;}
      if(d<34&&!p.safe&&pace){
        p.hp--;
        p.safe=1.2;
        e.vx=-x/d*820;e.vy=-y/d*820;
        say('护盾 −1  ·  拉开距离',pain,1.1);
        if(!p.hp){s.mode='lost';return;}
      }
    }
    if(closest){
      p.angle=Math.atan2(closest.y-p.y,closest.x-p.x);
      if(!p.shot){
        p.shot=.27;
        s.shots.push({x:p.x,y:p.y,x2:closest.x,y2:closest.y,age:0});
        damage(closest,14,-1);
      }
    }else if(dist)p.angle=Math.atan2(dy,dx);
    for(let j=s.enemies.length-1;j>=0;j--)if(!s.enemies[j].hp)s.enemies.splice(j,1);
    if(s.kills===s.total)s.mode='won';
  }
  function tick(t){
    if(s.mode==='paused'||s.mode==='lost'||s.mode==='won')return false;
    if(s.mode==='ready'&&reduced)return false;
    s.clock+=t;
    if(s.mode==='running'){
      remainder+=t;
      while(remainder+1e-10>=dt&&s.mode==='running'){
        step();
        remainder-=dt;
      }
    }
    return true;
  }
  function target(p){
    if(p.y>=h-(narrow?81:87)){
      const width=narrow?99:161, k=Math.floor((p.x-w/2)/width+2);
      return k>=0&&k<4?k:-1;
    }
    for(const a of s.stations){
      const [x,y]=project(a.x,a.y);
      if(Math.abs(x-p.x)<(narrow?27:38)&&Math.abs(p.y-y+25*scale)<(narrow?35:52))return a.i;
    }
    return -1;
  }
  view.hover=p=>{hover=p?target(p):-1;};
  function move(p){
    if(pointer!==p.id)return;
    const [x,y]=unproject(p);
    goal=[clamp(x,-452,452),clamp(y,-287,287)];
  }
  function down(p){
    if(p.y<=67&&p.x>w-62){reset();return;}
    if(s.mode==='paused'||s.mode==='lost'||s.mode==='won'){
      if(p.y<68&&p.x>w-120&&s.mode==='paused'){pause();return;}
      if(Math.abs(p.x-w/2)<128&&Math.abs(p.y-h/2-80)<30){
        if(s.mode==='paused')pause();else reset();
      }
      return;
    }
    if(p.y<=70){if(p.x>w-120)pause();return;}
    const i=target(p);
    if(i>=0){arm(i);return;}
    if(p.y>h-(narrow?112:90))return;
    s.mode='running';
    pointer=p.id;
    keys.clear();
    move(p);
  }
  function up(p,cancel){
    if(pointer!==p.id)return;
    pointer=null;
    if(cancel)goal=null;
  }
  function key(k,repeat){
    k=k.toLowerCase();
    if(k==='r'){if(!repeat)reset();return true;}
    if(k==='p'||k==='escape'){if(!repeat)pause();return true;}
    if(k===' '||k==='enter'){
      if(!repeat){
        if(s.mode==='paused')pause();
        else if(s.mode==='ready')arm(0);
        else if(s.mode!=='running')reset();
      }
      return true;
    }
    if(s.mode==='paused'||s.mode==='won'||s.mode==='lost')return false;
    if(/^[1-4]$/.test(k)){if(!repeat)arm(Number(k)-1);return true;}
    if(!['w','s','a','d','arrowleft','arrowright','arrowdown','arrowup'].includes(k))return false;
    if(!repeat){
      s.mode='running';
      keys.add(k);
      pointer=goal=null;
    }
    return true;
  }
  function release(k){keys.delete(k.toLowerCase());}
  function describe(){
    const title={ready:'按 1 引爆绿罐，移动避开追击。自动开火',running:'战斗中',won:'街区安全',lost:'护盾耗尽',paused:'已暂停'}[s.mode];
    return title+'。已清除 '+s.kills+' / '+s.total+'，护盾 '+s.hero.hp+'。'+(s.statusTime?s.status:'');
  }
  function replay(frame){
    if(s.mode==='won'||s.mode==='lost')return true;
    const n=[48,183,319,459,634,749].indexOf(frame);
    if(n>=0)view.key(String(n%4+1));
    for(const [f,x,y] of [[107,28,-68],[225,49,93],[361,-58,98],[520,-12,3],[568,-95,-64],[669,178,-43],[764,212,39]]){
      if(frame===f){
        const [px,py]=project(x,y);
        view.down({x:px,y:py,id:1});view.up({id:1});
      }
    }
    return false;
  }

  function glow(c,x,y,rx,ry,color,opacity=1){
    if(rx<=0||ry<=0||opacity<=0)return;
    c.save();
    c.translate(x,y);c.scale(rx,ry);
    c.globalAlpha*=opacity;
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);g.addColorStop(.45,color+'76');g.addColorStop(1,color+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);
    c.restore();
  }
  // The static street is painted once per layout. Ripples and reflected explosions stay live.
  function street(c){
    let seed=8719;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const rect=(x,y,a,b,color)=>{c.fillStyle=color;c.fillRect(x,y,a,b);};
    const poly=(pts,color,edge,line)=>path(c,pts,edge,line,color);
    const unit=narrow?.67:1;
    const colors=['#202d46','#212e48','#222f49','#24304a','#1e2b45','#1e2b43','#1d2a42','#202e47'];
    rect(-24,-24,w+48,h+48,'#19243a');
    c.save();c.scale(unit,unit);
    const W=w/unit,H=h/unit;
    c.transform(1,.085,0,1,0,0);
    for(let j=-5;j<H/43+4;j++)for(let i=-2;i<W/150+2;i++){
      const x=i*150+(j%2)*75,y=j*43;
      const tone=colors[((i+j+10)%2)*4+Math.floor(rand()*4)];
      poly([x-75,y,x,y-43,x+75,y,x,y+43],tone,'#101f36',.8);
      path(c,[x-74,y+1,x,y-42,x+74,y+1],'#7f9acf24',1.05);
      if(rand()<.3)path(c,[x+4,y-38,x+26,y-25],'#b4dfff12',1.6);
    }
    c.restore();
    glow(c,w*.54,h*.49,w*.53,h*.53,'#4465aa',.21);
    glow(c,w*.86,h*.58,w*.39,h*.53,'#773e88',.2);
    glow(c,20,h*.43,w*.33,h*.44,'#006cb9',.21);
    // Broken reflections across shallow puddles.
    for(let j=0;j<(narrow?25:54);j++){
      const x=rand()*w,y=70+rand()*(h-75),len=unit*(28+rand()*160);
      const lip=[x,y];
      for(let i=0;i<12;i++)lip.push(x+i*len/12,y+rand()*5-i*.42);
      for(let i=11;i>=0;i--)lip.push(x+i*len/12+rand()*30,y+rand()*8-i*.42+6*Math.sin(i/11*Math.PI));
      poly(lip,'#07142d38');
      path(c,lip.slice(3*2,10*2),'#869fe71b',.9);
    }
    for(let i=0;i<(narrow?1000:2600);i++){
      const x=rand()*w,y=rand()*h;
      rect(x,y,rand()*10+.5,rand()*1.7+.35,rand()<.5?'#c2e6ff12':'#020c1c26');
    }
    for(const [xx,yy] of (narrow?[[106,289],[306,611]]:[[359,413],[956,302],[315,151]])){
      c.save();c.translate(xx,yy);c.scale(unit,unit*.57);
      oval(c,0,0,31,31,'#121c33','#495874',1.6);
      oval(c,0,0,25,25,'#273853','#0e1b30',1.7);
      for(let i=-3;i<=3;i++){
        const a=Math.sqrt(21*21-(i*6)**2);
        path(c,[i*6,-a+2,i*6,a-2],'#111e36',3);
      }
      path(c,[-29,-8,-23,-18,-15,-25],'#6e8396',1.4);
      c.restore();
    }
    // Raised shopfront and the road receding behind the plaza.
    c.save();
    if(narrow){c.translate(-470,36);c.scale(.72,.66);}
    c.transform(1,.212,0,1,94,-227);
    rect(-120,-330,1600,503,'#0f1f36');
    rect(-120,164,1600,69,'#213047');
    rect(-120,221,1600,128,'#121c30');
    rect(-120,221,1600,121,ramp(c,222,122,['#0b1728','#182437','#1d2b42']));
    for(let i=0;i<690;i++)rect(300+rand()*1100,227+rand()*110,1+rand()*28,1.2,'#a9beff0c');
    rect(-120,228,1600,1.7,'#576079');
    rect(-120,334,1600,1.8,'#707584');
    for(let i=-1;i<12;i++){
      rect(i*117,279,62,3,'#ae9470');
      rect(i*117,281,62,1,'#806762');
    }
    for(let i=0;i<9;i++){
      const x=984-10*i,y=228+12.1*i;
      poly([x,y,x+112,y,x+106,y+7.5,x-6,y+7.5],i%3?'#a8b3bb':'#8699af');
      rect(x+rand()*87,y+3,rand()*19,1.2,'#44516b55');
    }
    for(const x of [870,1114])poly([x+86,233,x+92,233,x+17,330,x+11,330],'#acb6b9');
    for(let x=0;x<1500;x+=51){
      rect(x,211,50,8,'#4f5b70');rect(x,211,50,2,'#9aa4ac');
      rect(x,219,50,5,'#0c1628');
      rect(x,340,50,8,'#59627c');rect(x,341,50,1,'#8c9caf');
      rect(x,348,50,4,'#101b31');
    }
    // Window mullions, counter, bottles and a striped canvas awning.
    rect(529,6,711,167,'#101b2e');
    rect(606,48,368,130,'#3f3642');
    rect(621,73,331,93,'#0a1828');
    for(let j=0;j<8;j++){
      const x=627+j*40;
      rect(x,79,35,79,ramp(c,84,74,['#ffb764','#ffd79d','#ee7c44']));
      rect(x+1,82,3,74,'#fff7b387');
      rect(x,124,35,3,'#a85e3b');
      rect(x,139,35,12,'#94523b');
      for(let i=0;i<5;i++){
        const a=x+2+i*6,b=rand()*14;
        rect(a,139-b,4,b,['#794233','#8e5337','#b7703d','#a53e36'][i%4]);
      }
    }
    rect(682,57,11,112,'#312735');rect(868,58,10,115,'#312735');
    rect(725,76,67,97,'#222232');rect(730,79,56,86,'#ffd48a');
    rect(731,135,55,30,'#b96645');rect(777,115,3,23,'#5e342b');
    rect(628,35,318,30,'#6b2e36');rect(628,63,318,4,'#ffe9b8');
    for(let i=0;i<15;i++){
      const x=621+i*22;
      poly([x,59,x+23,59,x-6,92,x-29,92],i%2?'#d6523d':'#ffe2a2');
      rect(x-29,92,22,8,i%2?'#982b36':'#d89261');
      rect(x-29,100,22,3,'#652538');
    }
    rect(589,102,336,8,'#ab4f3736');
    rect(590,165,353,10,'#382a39');
    rect(590,169,353,2,'#b97454');
    for(const x of [586,948,1083,1161,1243]){
      rect(x,0,16,181,'#101a2c');rect(x+2,0,2,176,'#42506b');
      for(let i=0;i<4;i++)rect(x-3,46*i,22,7,'#2b354b');
    }
    for(const x of [500,982,1104,1182,1280]){
      const on=x!==982;
      rect(x,61,65,104,'#0a1828');
      if(on)rect(x+4,68,57,63,ramp(c,67,66,['#b5faff','#4491b7','#256898']));
      for(let i=0;i<6;i++)rect(x+4,74+12*i,57,3,'#192a42');
      rect(x+27,61,4,104,'#102234');
    }
    // Cold light of the vending machine.
    rect(986,97,52,81,'#153450');rect(983,94,50,81,'#2c5771');
    rect(987,98,42,9,'#cdffff');
    for(let j=0;j<3;j++){
      rect(987,111+j*13,42,10,'#1c384e');
      for(let i=0;i<6;i++)rect(989+i*6.7,112+j*13,4,7,['#d67355','#51b0ae','#f6daa0','#aeddeb'][(i+j)%4]);
    }
    rect(990,156,28,10,'#061c34');rect(1020,152,7,7,'#7bf5ff');
    glow(c,1006,113,78,80,'#38d6ff',.28);
    // Project the amber and cyan pools of light diagonally onto the wet road.
    glow(c,758,126,292,162,'#ff9e48',.36);
    for(const [x,tint] of [[672,'#ff9f45'],[767,'#ffbd7f'],[881,'#ff964d'],[1009,'#4bd4ee'],[1135,'#149ce9']]){
      poly([x-28,174,x+31,174,x+4,214,x-56,214],tint+'36');
      for(let i=0;i<93;i++){
        const a=rand(),rx=x-a*116+(rand()-.5)*86,ry=181+a*210;
        c.globalAlpha=(1-a)*rand()*.26;
        rect(rx,ry,3+rand()*39,rand()*2.7+.4,tint);
      }
      c.globalAlpha=1;
    }
    for(const x of [561,893,1130,1218]){
      oval(c,x-14,205,26,6,'#02091772');
      rect(x-5,171,10,36,'#11172a');rect(x-5,177,10,8,'#d1a960');rect(x-3,173,2,32,'#a2b6c255');
    }
    // An original shop sign mounted perpendicular to the frontage.
    c.save();c.translate(933,59);c.transform(1,-.54,0,1,0,0);
    box(c,-11,0,44,99,3,'#1e2136','#071222',3);
    box(c,-9,1,37,93,2,'#9a3040','#ff9761',2.3);
    for(const [j,ch] of [...'夜食堂'].entries())label(c,ch,9,18+j*29,23,'#fff2b5',900,'center');
    glow(c,12,48,56,91,'#f77d41',.24);
    c.restore();
    for(const x of [292,1126]){
      const y=355;
      oval(c,x-6,y,27,7,'#00091c85');
      rect(x-8,y-24,16,25,'#0d1324');rect(x-4,y-167,8,153,'#101929');
      rect(x-4,y-167,2,147,'#627489');
      path(c,[x,y-147,x,y-169,x-39,y-169],'#0a1427',8);
      path(c,[x,y-147,x,y-169,x-39,y-169],'#46546d',2.4);
      box(c,x-56,y-172,37,9,4,'#b7e7ff');
      glow(c,x-40,y-166,67,54,'#56b4ff',.6);
      poly([x-54,y-165,x-24,y-165,x+17,y+46,x-160,y+19],ramp(c,y-165,218,['#9ad9ff20','#c6ecff00']));
      glow(c,x-68,y+28,138,47,'#72b7fa',.14);
    }
    c.restore();

    // Low, faceted concrete barriers with a cyan strip under the top plate.
    function barrier(x,y,length,tilt,flip=1){
      c.save();c.translate(x,y);c.scale(unit*flip,unit);c.transform(1,tilt,0,1,0,0);
      const a=length;
      poly([-69,20,-37,-4,a+4,-6,a+19,18,a-23,37],'#02091a80');
      poly([-5,-34,a,-34,a+5,5,-12,5],'#17273e',ink,3);
      poly([-8,-38,a-2,-38,a-6,-6,-12,-6],'#2a4059','#090f22',2);
      poly([-14,-9,a-6,-9,a-10,6,-22,6],'#32445d','#0a1526',2);
      poly([a-2,-38,a+22,-53,a+22,-13,a-10,6],'#111f37','#071627',2);
      poly([-8,-38,17,-54,a+22,-54,a-2,-38],'#44969b','#122c40',2);
      poly([1,-40,19,-51,a+8,-51,a-5,-40],'#5fbbc2');
      rect(-7,-37,a-3,4,'#66fded');rect(1,-32,a-12,1,'#21899a');
      for(const tx of [3,a-21]){
        rect(tx,-38,9,34,'#18283a');rect(tx+1,-33,5,2,'#6ca1af');
        poly([tx,-38,tx+23,-54,tx+32,-54,tx+9,-38],'#285967');
      }
      for(let i=0;i<4;i++)poly([23+i*13,-27,29+i*13,-27,22+i*13,-14,16+i*13,-14],'#d8b66d');
      path(c,[-14,-6,a-7,-6],'#4d7288',1.6);
      glow(c,a*.5,-34,a*.77,27,'#23ffda',.21);
      glow(c,a*.4,23,a*.88,36,'#13a6ae',.22);
      for(let j=0;j<40;j++)rect(rand()*a-19,8+rand()*38,rand()*20,1.4,'#69ebdd1b');
      c.restore();
    }
    if(narrow){
      barrier(-31,328,110,.45);barrier(395,633,98,.42,-1);
      barrier(-18,602,75,-.43);barrier(429,360,88,-.44,-1);
    }else{
      barrier(50,310,149,.45);barrier(1221,467,123,-.44,-1);
      barrier(204,577,119,-.39);barrier(1118,613,123,-.35,-1);
      barrier(65,175,109,-.37);
    }
    function cone(x,y){
      c.save();c.translate(x,y);c.scale(unit,unit);
      oval(c,-11,3,20,5,'#080d236f');
      poly([-13,0,-4,-8,15,-4,6,4],'#301e35','#071027',1.2);
      poly([-8,0,-1,-26,3,-26,10,0],'#fa804a');
      poly([3,-26,10,0,4,0],'#b53b3f');
      poly([-5,-10,-4,-16,5,-16,7,-10],'#ffdaa3');
      c.restore();
    }
    if(narrow){cone(45,364);cone(356,666);}
    else{cone(207,350);cone(238,362);cone(1088,417);cone(973,577);}
    // Foreground edge, service markings and a few overhead cables.
    const vx=narrow?8:84,vy=narrow?581:493;
    c.save();c.translate(vx,vy);c.scale(unit,unit);c.transform(1,.39,-.54,.76,0,0);
    rect(-140,0,196,4,'#9faac052');rect(52,-163,4,164,'#9faac052');
    label(c,'06',41,-37,53,'#b9cbe14a',900,'right');
    for(let i=0;i<15;i++)poly([-123+i*12,6,-117+i*12,6,-125+i*12,18,-131+i*12,18],'#e9b4688c');
    c.restore();
    const vignette=c.createRadialGradient(w*.5,h*.49,h*.21,w*.5,h*.51,Math.hypot(w,h)*.56);
    vignette.addColorStop(0,'#02081900');vignette.addColorStop(.69,'#03102a22');vignette.addColorStop(1,'#030818cf');
    rect(-24,-24,w+48,h+48,vignette);
  }
  function symbol(c,i,x,y,size,tint){
    c.save();c.translate(x,y);c.scale(size/24,size/24);
    if(i===0){
      path(c,[-5,-10,5,-10,5,-6,3,-6,3,-2,10,8,8,10,-8,10,-10,8,-3,-2,-3,-6,-5,-6,-5,-10],tint,2.7);
      path(c,[-3,2,3,2,7,8,-7,8],null,1,tint);
    }else if(i===1){
      for(let k=0;k<6;k++){
        path(c,[0,0,0,-11],tint,2.5);path(c,[-3,-9,0,-6,3,-9],tint,2.1);
        c.rotate(tau/6);
      }
    }else if(i===2){
      path(c,[-11,-8,-3,0,-11,8,-5,8,3,0,-5,-8],null,0,tint);
      path(c,[-1,-8,7,0,-1,8,5,8,13,0,5,-8],null,0,tint);
    }else{
      path(c,[-10,2,-4,-6,-4,0,1,-6,1,-13,8,-5,11,2,8,8,2,11,5,5,1,0,-3,6,-1,11,-7,9,-10,5],null,0,tint);
    }
    c.restore();
  }
  function pad(c,a,t){
    const k=kinds[a.i], [x,y]=project(a.x,a.y);
    const lit=a.delay>0, loaded=!a.cool;
    const wake=hover===a.i||hover<0&&s.mode==='ready'&&a.i===0;
    if(lit||loaded&&wake){
      c.save();
      c.transform(sx,slope,0,sy,x,y);
      const progress=1-a.delay/fuse;
      const ring=radius*(lit?.12+.88*progress:1);
      oval(c,0,0,radius,radius,k.color+(lit?'14':'09'),k.color+(lit?'ed':'7e'),lit?2.4:1.3);
      c.setLineDash([13,10]);c.lineDashOffset=-t*26;
      oval(c,0,0,radius-6,radius-6,null,k.color+(lit?'bf':'4a'),1.3);
      c.setLineDash([]);
      if(lit){
        oval(c,0,0,ring,ring,k.color+'16',k.color,2.6);
        oval(c,0,0,ring-4,ring-4,null,k.rim+'87',1.7);
      }
      for(let n=0;n<8;n++){
        c.rotate(tau/8);
        path(c,[-10,-radius-11,0,-radius,10,-radius-11],k.color,2.7);
      }
      c.restore();
    }
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(loaded){
      glow(c,1,4,97,46,k.mid,lit?.65:.35);
      glow(c,-16,31,33,55,k.color,.13);
      for(let j=0;j<13;j++)box(c,-10+(j*11)%21-j*2,7+j*3.8,16+(j%7)*3,1.6,.7,k.color+'30');
    }
    oval(c,-9,2,40,14,'#030b20a8');
    oval(c,0,0,29,13,'#0d182c','#020918',2);
    oval(c,0,-3,27,12,'#243450',loaded?k.color:'#62708e',1.4);
    if(!loaded){
      c.save();c.scale(1,.46);c.beginPath();c.arc(0,-6,28,-tau/4,-tau/4+tau*(1-a.cool/recharge));
      c.strokeStyle=k.color;c.lineWidth=4.7;c.stroke();c.restore();
    }
    c.restore();
  }
  function canister(c,a,t){
    const k=kinds[a.i], [x,y]=project(a.x,a.y);
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(a.cool){
      oval(c,0,-5,19,9,ink,'#445672',2);
      label(c,Math.ceil(a.cool)+'s',0,-7,15,k.color,750,'center');
      c.restore();return;
    }
    const armed=a.delay>0;
    const flash=armed&&(!reduced&&a.delay<.2||Math.sin(t*20)>.15);
    if(armed)glow(c,0,-22,74,81,k.color,.65);
    // Metal collars around a translucent pressure cell.
    const body=c.createLinearGradient(-18,0,18,0);
    [k.dark,k.mid,k.color,k.mid,k.dark].forEach((v,i)=>body.addColorStop(i/4,v));
    oval(c,0,-6,20,9,ink,ink,2.4);
    box(c,-20,-43,40,37,3,'#192137','#061021',2);
    oval(c,0,-9,19,8,'#263248');
    box(c,-17,-40,34,30,2,flash?white:body);
    oval(c,0,-10,17,6.5,flash?white:body);
    path(c,[-17,-11,-11,-7,0,-5,12,-7,17,-11],k.rim,1.8);
    for(const dir of [-1,1]){
      box(c,dir*16-2,-37,4,27,1,'#141e33cc');
      box(c,dir*15-1,-36,1.6,12,.5,k.rim);
    }
    oval(c,0,-37,21,8.7,'#0f1527');
    oval(c,0,-41,21,8.6,'#4a5a6a','#070d1b',2);
    oval(c,0,-42,16,6,'#172232',k.color,1.2);
    oval(c,0,-43,9,3.6,flash?white:k.color);
    box(c,-12,-36,2.8,15,1.4,'#ffffffa8');
    symbol(c,a.i,0,-20,18,flash?k.mid:ink);
    const by=-68+(s.mode==='ready'&&a.i===0?3*Math.sin(t*5):0);
    path(c,[0,by+18,-5,by+12,5,by+12],null,0,k.color);
    box(c,-13,by-12,26,25,5,ink,k.color,1.8);
    label(c,String(a.i+1),0,by+1,19,k.color,800,'center');
    c.restore();
  }
  function drone(c,e,t){
    const [x,y]=project(e.x,e.y);
    const heavy=e.id>=16;
    const tint=e.frost?kinds[1].color:e.poison?kinds[0].color:e.burn?kinds[3].color:heavy?'#ffad45':pain;
    const frozen=e.frost>1.7, flicker=e.hit>.035;
    c.save();c.translate(x,y);c.scale(scale,scale);
    if(heavy)c.scale(1.19,1.19);
    oval(c,-4,1,22,7,'#020718a6');
    glow(c,1,-1,28,8,tint,.33);
    if(e.poison||e.burn){
      for(let i=0;i<5;i++){
        const a=t*4+i*tau/5;
        oval(c,Math.cos(a)*20,-18+Math.sin(a*2)*12,2.5,2.5,tint,'#182235',1);
      }
    }
    c.translate(0,-20+(frozen?0:Math.sin(t*4+e.id)*2.4));
    if(!frozen)c.rotate(Math.sin(t*2+e.id*.72)*.065);
    for(const sign of [-1,1]){
      c.save();c.scale(sign,1);
      if(!frozen){
        path(c,[12,6,17,15+Math.sin(t*11)*2,21,6],null,0,tint+'a8');
        path(c,[15,5,17,10,18,5],null,0,white);
      }
      path(c,[6,-7,15,-11,24,-14,22,1,17,7,12,6],ink,2.6,flicker?white:heavy?'#a1683b':'#9e3856');
      path(c,[12,-7,22,-12,20,-6,12,-3],null,0,flicker?white:tint);
      path(c,[18,7,22,0,22,9],ink,2);
      if(heavy)path(c,[8,-10,14,-20,19,-21,14,-6],ink,2,'#e39447');
      c.restore();
    }
    path(c,[-15,-5,-7,-14,7,-14,15,-5,13,6,6,12,-6,12,-13,6],ink,2.5,flicker?white:'#46516a');
    path(c,[-13,-3,-6,-12,7,-12,12,-7,7,-5,-7,-5],null,0,flicker?white:heavy?'#ffc35f':'#f68188');
    path(c,[-14,0,-8,8,3,11,12,5,13,-4],null,0,'#181d33');
    box(c,-10,-6,20,11,4,'#090e1c');
    const dir=clamp((project(s.hero.x,s.hero.y)[0]-x)/68,-1,1);
    oval(c,dir*3,-1,5,5,tint);
    oval(c,dir*3,-2,2.8,2.5,white);
    glow(c,dir*3,-1,14,10,tint,.36);
    if(e.frost){
      if(frozen)path(c,[-25,5,-19,-14,-3,-21,15,-15,26,1,16,14,-3,18,-18,14],tint,2.1,'#46caff65');
      for(const i of [-1,1])path(c,[i*7,12,i*19,-4,i*18,12],tint,1,'#e6feff91');
    }
    box(c,-18,-26,36,6,2,'#090f20');
    box(c,-16,-24.6,32*e.hp/e.max,3.2,1,tint);
    c.restore();
  }
  function runner(c,t){
    const p=s.hero,[x,y]=project(p.x,p.y),[ax,ay]=project(p.x+Math.cos(p.angle),p.y+Math.sin(p.angle));
    const angle=Math.atan2(ay-y,ax-x),sign=ax<x?-1:1;
    const walking=!!(p.vx||p.vy),step=walking?Math.sin(p.stride):0;
    c.save();c.translate(x,y);c.scale(scale,scale);
    oval(c,-8,0,32,10,'#020817b0');
    oval(c,0,0,30,13,'#65fedf0e',mint,1.5);
    glow(c,1,0,35,14,'#32dbdb',.33);
    if(walking){
      const [nx,ny]=project(p.x-p.vx*.11,p.y-p.vy*.11);
      for(const a of [-9,7])path(c,[a,1,(nx-x)/scale*1.34+a,(ny-y)/scale*1.34+1],'#b8fffb49',2.5);
    }
    c.translate(0,-3-Math.abs(step)*2);
    if(p.safe&&(!reduced&&Math.sin(t*25)>0))c.globalAlpha=.63;
    for(const dir of [-1,1]){
      const xx=dir*(8+step*4),yy=dir*step*5;
      path(c,[dir*6,-20,xx,-10+yy,xx,-2+yy],ink,11);
      path(c,[dir*6,-18,xx,-9+yy], '#405678',6);
      box(c,xx-4,-5+yy,10,6,2,'#cfdee1',ink,1.5);
    }
    c.save();c.scale(sign,1);
    const tail=Math.sin(t*8)*(walking?6:2.5);
    path(c,[-5,-33,-25,-34,-32,-27+tail,-44,-28+tail,-37,-23+tail,-44,-18+tail,-27,-19+tail,-16,-26,0,-25],ink,2,'#ff7042');
    path(c,[-14,-31,-24,-31,-32,-23+tail,-39,-26+tail],'#ffd678',2.8);
    path(c,[-15,-30,-5,-38,10,-33,14,-19,6,-13,-9,-14],ink,3,'#30446a');
    path(c,[-11,-31,-5,-26,8,-28,8,-17,0,-16,-10,-20],null,0,'#e9f6fa');
    box(c,-17,-28,10,15,4,'#ff9358',ink,2);
    box(c,-16,-27,8,5,2,'#ffdc77');
    box(c,-10,-36,22,8,4,'#ff753b',ink,1.9);
    // Ivory helmet, inset twin lenses, radio and lower cheek guard.
    path(c,[-16,-39,-17,-48,-11,-58,0,-61,11,-58,17,-49,15,-37,6,-32,-9,-34],ink,2.8,'#dcebed');
    path(c,[-13,-48,-9,-56,1,-59,10,-56,13,-51,-1,-53],null,0,'#ffffff');
    path(c,[-15,-46,-11,-37,0,-35,-4,-43],null,0,'#87a6bc');
    path(c,[-8,-46,-2,-51,15,-51,17,-45,15,-39,0,-38,-7,-41],ink,2.1,'#11263d');
    box(c,0,-47,5,6,2,'#92fffc');box(c,10,-47,4,6,1.8,'#92fffc');
    glow(c,6,-44,14,8,'#45fafa',.55);
    box(c,-19,-49,8,11,3,'#ff9b39',ink,2.1);
    path(c,[-16,-49,-18,-61],ink,2.8);oval(c,-18,-61,2,2,mint);
    c.restore();
    c.save();c.translate(Math.sin(angle)<-.6?sign*16:0,-23);c.rotate(angle);
    box(c,6,-5,16,10,4,'#c5d8e2',ink,2);
    box(c,16,-6,20,11,3,'#3b4a65',ink,2.6);
    box(c,20,-4,16,3,1,'#d8f4fa');
    box(c,34,-5,7,9,1,'#18283f',ink,1.5);
    box(c,37,-4,3,7,1,mint);
    if(p.shot>.185){
      const len=24*(p.shot-.185)/.085;
      path(c,[39,-1,44,-8,44,-3,44+len,0,45,3,44,8],null,1,white);
      glow(c,46,0,27,17,mint,.62);
    }
    c.restore();
    c.globalAlpha=1;
    if(p.safe)oval(c,0,-25,34,40,'#ff819513','#ff98a8',2);
    const yy=-79+Math.sin(t*4)*2;
    path(c,[-9,yy,9,yy,0,yy+10],ink,2,mint);
    c.restore();
  }
  // Use a fixed spray for each element. Seeking or skipping a paint never changes a hit.
  const spray=kinds.map((_,i)=>{
    let seed=4137+i*587;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    return Array.from({length:65},(_,j)=>{
      const a=tau*(j+random())/65;
      return {dx:Math.cos(a),dy:Math.sin(a),reach:126+random()*185,speed:.64+random()*.6,
        up:random()*275,size:random()*4+2,turn:random()*14,life:.32+.71*random()};
    });
  });
  function floorLight(c,b,t){
    const [x,y]=project(b.x,b.y), k=kinds[b.i], age=b.age;
    c.save();c.transform(sx,slope,0,sy,x,y);
    const hot=Math.max(0,1-age/1.4);
    if(hot){
      c.globalCompositeOperation='lighter';
      const force=reduced?.25:1;
      glow(c,0,-15,400,354,k.mid,hot*hot*.58*force);
      glow(c,0,13,195,158,k.color,.44*force*hot);
      for(let j=0;j<22;j++){
        const r=spray[b.i][j];
        const dy=70+r.up*.64;
        path(c,[r.dx*62-dy*.27,dy,r.dx*62-dy*.27+13+r.size*4,dy-1],k.color+'35',1+r.size*.31);
      }
      c.globalCompositeOperation='source-over';
      oval(c,0,1,122,91,'#02091c34');
      if(!reduced)for(let i=0;i<2;i++){
        const u=clamp((age-.08*i)/.51,0,1);
        if(!u||u===1)continue;
        const ring=14+(1-(1-u)**3)*(237-46*i);
        c.globalAlpha=(1-u)**1.27;
        oval(c,0,0,ring,ring,null,k.mid,17*(1-u)+1);
        oval(c,0,0,ring+8,ring+8,null,k.rim,4.6);
        c.setLineDash([36,8,12,14,47,66]);
        oval(c,0,0,ring+21,ring+21,null,k.color,2.2);
        c.setLineDash([]);
        c.globalAlpha=1;
      }
    }
    if(b.i===3){
      // The visible hot floor and the damage check use the same radius.
      const R=radius*.86;
      const fade=clamp((3.5-age)*4,0,1);
      c.globalAlpha=fade;
      glow(c,0,0,R*1.55,R*1.55,'#ff7211',.54);
      oval(c,0,0,R,R,'#cc3a1a29','#ffbd437c',1.4);
      for(let j=0;j<5;j++){
        const points=[];
        for(let n=0;n<78;n++){
          const a=n*tau/78;
          const r=R*(.89-j*.132+.058*Math.cos(5*a+t*3)+.032*Math.sin(13*a-t*7)+.037*Math.cos(8*a+t*4)+.021*Math.sin(21*a+t*2));
          points.push(Math.cos(a)*r+Math.sin(j)*10,Math.sin(a)*r);
        }
        path(c,points,null,0,['#501736','#c53528','#ef561c','#ff9e1a','#ffdc3a'][j]);
      }
      for(let j=0;j<23;j++){
        const a=spray[3][j*2],r=R*(.4+(j%7)*.09);
        oval(c,a.dx*r,a.dy*r,3+a.size*Math.abs(Math.sin(t*5+j)),a.size*.63,j%4?'#ffe84f':'#fff4a3');
      }
      for(let j=0;j<16;j++){
        const a=spray[3][j*4],u=(t*.94+j*.257)%1;
        const px=a.dx*(70+(j%5)*18),py=a.dy*(66+j%6*13);
        const ht=(27+Math.sin(u*4)*17)*(1+j%3*.48);
        const turn=Math.sin(j+t*7)*13;
        path(c,[px-12,py,px-18,py-ht*.46,px-8,py-ht*.39,px+turn,py-ht,px+9,py-ht*.54,px+13,py-5,px+6,py+4],null,0,'#ff6419');
        path(c,[px-7,py,px+turn*.6,py-ht*.68,px+8,py],null,0,'#ffde29');
        path(c,[px-4,py-1,px+2,py-ht*.31,px+5,py+1],null,0,'#fff7ab');
        oval(c,px+turn,py-u*132,a.size*(1-u),a.size*1.6*(1-u),'#ffdb55');
      }
    }
    c.restore();
  }

  // Each billow has a dark underside, a hot face and a ragged rim. The two
  // rows drift apart at different heights as the luminous gas cools to soot.
  const lobes=[
    [-118,-9,39], [110,-12,48], [-71,-49,64], [67,-63,56], [-8,-92,64],
    [-88,19,50], [87,22,39], [-32,-25,70], [43,-10,59], [-25,34,44], [30,32,36]
  ];
  function plume(c,k,age){
    const span=1-Math.exp(-age*9);
    for(let i=0;i<lobes.length;i++){
      const [x,y,r]=lobes[i];
      const a=age*(1+(i%5)*.076);
      const cool=clamp((a-.39)*1.9,0,1);
      const rise=1-Math.exp(-a*15);
      const radius=r*rise*(1+.14*Math.sin(a*5+i))*(1-cool*.62);
      if(radius<1||a>1.43)continue;
      const dx=x*span*(1+cool*.23)+15*Math.sin(i+a*3)*rise;
      const dy=(y+13)*span-22-a*(52+(i%3)*19);
      c.save();c.translate(dx,dy);c.scale((i%2?-1:1)*radius/50,radius/50);
      c.rotate((i%3-1)*.31+Math.sin(i+a*4)*.42);
      c.globalAlpha*=clamp((1.38-a)*2.45,0,1);
      c.beginPath();
      c.moveTo(-39,25);c.bezierCurveTo(-54,21,-52,-2,-41,-11);
      c.bezierCurveTo(-46,-29,-27,-42,-14,-38);
      c.bezierCurveTo(-5,-56,19,-51,27,-39);
      c.quadraticCurveTo(53,-34,45,-9);
      c.bezierCurveTo(62,8,47,33,32,33);
      c.bezierCurveTo(27,49,5,50,-6,42);
      c.bezierCurveTo(-24,52,-44,40,-39,25);
      c.fillStyle=cool>.61?'#111526':k.shade;c.fill();
      c.strokeStyle=cool>.63?'#070b18':k.dark;c.lineWidth=1.7;c.stroke();
      c.beginPath();
      c.moveTo(-41,18);c.bezierCurveTo(-52,12,-46,-8,-35,-13);
      c.bezierCurveTo(-38,-35,-17,-40,-11,-34);
      c.bezierCurveTo(0,-54,21,-48,26,-36);
      c.bezierCurveTo(44,-37,49,-18,41,-8);
      c.bezierCurveTo(59,14,37,29,27,26);
      c.quadraticCurveTo(20,47,-9,37);
      c.lineTo(-3,31);c.quadraticCurveTo(-32,41,-41,18);
      c.fillStyle=cool>.47?'#1b2136':k.dark;c.fill();
      c.globalAlpha*=1-cool*.93;
      c.beginPath();
      c.moveTo(-42,9);c.bezierCurveTo(-46,-5,-38,-11,-30,-14);
      c.bezierCurveTo(-39,-27,-23,-39,-9,-33);
      c.bezierCurveTo(-3,-51,20,-45,23,-32);
      c.bezierCurveTo(41,-37,52,-12,31,-7);
      c.lineTo(41,-6);c.quadraticCurveTo(54,8,38,21);
      c.quadraticCurveTo(34,5,11,11);c.lineTo(22,5);
      c.quadraticCurveTo(-5,1,-15,18);c.quadraticCurveTo(-12,4,-30,8);
      c.lineTo(-32,19);c.closePath();
      c.fillStyle=cool>.31?k.dark:k.mid;c.fill();
      c.beginPath();
      c.moveTo(-29,-13);c.quadraticCurveTo(-32,-34,-13,-31);
      c.lineTo(-6,-22);c.bezierCurveTo(-7,-45,12,-46,22,-29);
      c.quadraticCurveTo(42,-36,41,-13);
      c.bezierCurveTo(28,-26,18,-17,9,-4);
      c.lineTo(13,-15);c.quadraticCurveTo(-1,-22,-16,-10);
      c.lineTo(-13,-18);c.closePath();
      c.fillStyle=k.color;c.fill();
      if(a<.6){
        c.beginPath();c.moveTo(-6,-27);c.quadraticCurveTo(4,-46,18,-30);
        c.quadraticCurveTo(5,-34,-6,-27);c.fillStyle=k.rim;c.fill();
      }
      c.restore();
    }
  }
  function burst(c,b){
    const k=kinds[b.i],[x,y]=project(b.x,b.y),age=b.age;
    if(age>1.47)return;
    c.save();c.translate(x,y);c.scale(narrow?.67:1,narrow?.73:1);
    if(reduced){
      glow(c,0,-31,115,73,k.mid,.3*clamp(1-age,0,1));
      if(age<.65){c.globalAlpha=.46;plume(c,k,.24);}
      c.restore();return;
    }
    const particles=spray[b.i];
    if(age<.45){
      const f=1-age/.45;
      c.save();c.translate(0,-26);c.globalAlpha=f;
      for(const [j,q] of particles.entries()){
        if(j%2)continue;
        const len=q.reach*(.48+age*2.2),dx=q.dx*len,dy=q.dy*len*(b.i===2?.61:.78);
        const a=q.size*.045*f;
        path(c,[dx*.4-dy*a,dy*.4+dx*a,dx,dy,dx*.55+dy*a*.5,dy*.56-dx*a*.5,0,0],null,0,j%4?k.color:k.dark);
        path(c,[dx*.25,dy*.25,dx*.9,dy*.9,dx*.47+dy*.024,dy*.47-dx*.024],null,0,k.rim);
      }
      c.restore();
    }
    if(b.i===1&&age<.9){
      c.save();c.globalAlpha=clamp((.9-age)*3,0,1);
      for(let i=0;i<16;i++){
        const a=tau*i/16;
        const h=particles[i].size*29;
        const r=1-Math.exp(-age*12);
        const px=Math.cos(a)*138*r,py=Math.sin(a)*78*r;
        const tipX=px+Math.cos(a)*h*.47*r,tipY=py-h*r;
        path(c,[px-23,py-12,tipX,tipY,px+21,py-22,px+8,py+5],k.color,2,k.mid);
        path(c,[px-23,py-12,tipX,tipY,px-6,py+4],null,0,'#c9faff');
        path(c,[px-6,py+4,tipX,tipY,px+7,py],null,0,k.dark);
      }
      c.restore();
    }
    c.save();
    if(b.i===0)c.scale(1.04,.93);
    if(b.i===1)c.scale(.86,1.04);
    if(b.i===2)c.scale(1.11,.90);
    if(b.i===3)c.translate(0,-Math.min(42,age*82));
    plume(c,k,age);
    c.restore();
    if(age>.32&&age<1.2){
      // Thin, curling ribbons of soot peel away after the bright mass breaks up.
      c.save();
      c.globalAlpha=Math.sin((age-.32)*Math.PI/.88)*.86;
      for(let j=0;j<6;j++){
        const q=particles[j*11];
        const a=j*tau/6+age*.4;
        c.save();c.translate(Math.cos(a)*(64+age*86),Math.sin(a)*67-age*(66+q.up*.32)-29);
        c.rotate(a+q.turn*.07+age*1.9);
        const r=(1.22-age)*q.size*.17;
        c.scale(r,r);
        c.beginPath();
        c.moveTo(-31,-3);c.bezierCurveTo(-23,-27,10,-30,22,-9);
        c.bezierCurveTo(30,9,10,23,2,9);c.quadraticCurveTo(17,12,11,-4);
        c.lineTo(8,2);c.bezierCurveTo(6,-12,-9,-21,-31,-3);
        c.fillStyle=age>.67?'#080e1e':k.shade;c.fill();
        c.restore();
      }
      c.restore();
    }
    // Fast, branching arcs skirt the plume instead of filling it with lines.
    if(b.i===2&&age<.42){
      c.save();c.scale(1,.57);c.globalAlpha=1-age/.42;
      const R=72+215*(1-Math.exp(-age*9));
      for(let j=0;j<3;j++){
        c.rotate(tau/3+age*1.34);
        c.beginPath();c.arc(0,0,R,0,1.43);
        c.arc(0,0,R-18,1.34,.84,true);c.closePath();
        c.fillStyle='#ff4056';c.fill();
        c.beginPath();c.arc(0,0,R+5,.25,1.58);
        c.strokeStyle='#ffedda';c.lineWidth=3;c.stroke();
      }
      c.restore();
    }
    if(age<.66){
      c.save();c.globalAlpha=clamp((.66-age)*2.6,0,1);
      const r=(1-Math.exp(-age*14))*(142+age*88);
      for(let i=0;i<5;i++){
        const a=tau*i/5+.28*age+b.i*.7, p=[];
        for(let j=0;j<12;j++){
          const v=a+j*.071;
          const n=particles[(i*13+j+Math.floor(age*22)*5)%65];
          const len=r*(1+.09*Math.sin(j*2)+n.dx*.12);
          p.push(Math.cos(v)*len,-49+Math.sin(v)*len*.67);
        }
        path(c,p,k.mid,5.7);path(c,p,k.rim,2.4);
        if(i%2===0)path(c,[p[6],p[7],p[6]*1.15,p[7]*1.04,p[6]*1.14+7,p[7]*1.09,p[6]*1.32,p[7]*1.16],k.color,1.6);
      }
      c.restore();
    }
    for(const [j,q] of particles.entries()){
      const a=age/q.life;
      if(a>1)continue;
      const r=q.reach*(1-(1-a)**(2.6*q.speed)),xx=q.dx*r,yy=q.dy*r*.59-q.up*a*(1-a)*2.3-15;
      const len=3+27*(1-a)**2;
      c.save();c.translate(xx,yy);c.globalAlpha=clamp((1-a)*3,0,1);
      if(j%3===0){
        c.rotate(q.turn*age);
        const L=q.size*(1.4-a*.5);
        path(c,[-L,-L*.4,L*.4,-L,L,L*.5,-L*.35,L*.8],ink,1.2,j%2?k.dark:'#111728');
        path(c,[-L,-L*.4,L*.4,-L,-L*.21,L*.24],null,1,j%2?k.color:k.mid);
      }else if(b.i===0&&j%5===1){
        oval(c,0,0,q.size*1.55,q.size*1.55,'#77ff6652',k.color,1.5);
        oval(c,-2,-2,2,2,k.rim);
      }else{
        c.rotate(Math.atan2(q.dy-.5+a,q.dx));
        path(c,[-len,0,0,-q.size*.42,q.size,0,0,q.size*.42],null,0,k.color);
        path(c,[-len*.6,0,1,-1,q.size,0,0,1.5],null,0,white);
      }
      c.restore();
    }
    if(age<.18){
      const f=1-age/.18;
      c.save();c.translate(0,-36);c.globalCompositeOperation='lighter';
      glow(c,0,0,435,290,k.color,f*.73);
      glow(c,0,0,153,120,white,Math.min(1,f*1.35));
      c.globalAlpha=Math.min(1,f*1.45);
      const points=[];
      for(let j=0;j<28;j++){
        const a=j*tau/28,r=(j%2?62:184+Math.sin(j*4)*57)*f;
        points.push(Math.cos(a)*r,Math.sin(a)*r*.83);
      }
      path(c,points,null,1,white);
      path(c,[-395*f,0,-9,-7,0,-211*f,9,-7,389*f,0,6,6,0,134*f,-6,6],null,0,'#fdfaff');
      c.restore();
    }
    c.restore();
  }
  function feedback(c,t){
    for(const p of s.flashes){
      const [x,y]=project(p.x,p.y),f=p.age/.47;
      c.save();c.translate(x,y-19*scale);c.scale(scale,scale);
      c.globalAlpha=1-f;
      if(!reduced){
        oval(c,0,0,11+27*f,9+21*f,null,p.color,3-2*f);
        for(let j=0;j<10;j++){
          c.rotate(tau/10);
          const x=(21+j%3*15)*(1-(1-f)**3);
          path(c,[x,-4,x+10,0,x,5,x-4,1],ink,1.5,j%2?p.color:white);
        }
        glow(c,0,0,39,35,p.color,.6);
      }
      c.restore();
    }
    const occupied=[];
    for(let n=s.pops.length-1;n>=0;n--){
      const d=s.pops[n];
      if(d.age<.08||d.text.length>2&&d.age<.35)continue;
      const [x,y]=project(d.x,d.y),tag=d.text.length>2;
      const xx=clamp(x,tag?40:17,w-(tag?40:17));
      let yy=y-scale*(57+(reduced?0:38*d.age));
      const half=tag?35:14;
      const overlaps=()=>occupied.some(a=>Math.abs(xx-a[0])<half+a[2]&&Math.abs(yy-a[1])<20);
      if(tag&&overlaps())yy-=22;
      if(overlaps())continue;
      occupied.push([xx,yy,half]);
      c.save();c.globalAlpha=clamp((.68-d.age)*5,0,1);
      c.font='800 '+(narrow?13:tag?16:15)+'px '+uiFont;
      c.textAlign='center';c.textBaseline='middle';
      c.lineWidth=4;c.strokeStyle='#060e20';c.strokeText(d.text,xx,yy);
      c.fillStyle=d.color;c.fillText(d.text,xx,yy);
      c.restore();
    }
    if(reduced)return;
    // Batched rain streaks. Their speed varies with depth, independent of render rate.
    for(let j=0;j<3;j++){
      c.beginPath();
      for(let n=0;n<(narrow?28:55);n++){
        const x=((n*353+j*277)-t*(123+j*33))%(w+60);
        const y=(n*739.13+j*467+t*(622+j*171))%(h+70)-30;
        const px=x<0?x+w+48:x-12;
        c.moveTo(px,y);c.lineTo(px-2.5-j*1.3,y+10+j*5);
      }
      c.strokeStyle=['#c3e6ff18','#b3daff23','#b2dafa39'][j];c.lineWidth=.76+j*.17;c.stroke();
    }
    for(let i=0;i<(narrow?16:43);i++){
      const z=(t*1.94+i*.7161)%1;
      const x=(i*413+Math.floor(t*1.94+i*.7161)*117)%w;
      const y=144+((i*127+Math.floor(t*1.94+i*.7161)*51)%(h-195));
      oval(c,x,y,1+8*z,.7+3*z,null,z<.28?'#c3edff6b':'#b0d5ff2e',.88);
      if(z<.28)path(c,[x-3,y-3-z*16,x-1,y,x+4,y-4-z*19],'#c4e5ff77',.9);
    }
  }
  function hud(c){
    c.save();
    c.fillStyle=ramp(c,0,narrow?101:110,['#040c1ddd','#040c1d6f','#040c1d00']);
    c.fillRect(0,0,w,112);
    const left=narrow?15:28;
    c.save();c.translate(left,narrow?25:33);
    for(let j=0;j<2;j++){
      const dx=j*8;
      path(c,[dx,-11,dx+5,-11,dx,10,dx-5,10],null,1,j?mint:'#2fbaa9');
    }
    label(c,'余波街区',19,0,narrow?20:25,white,850);
    c.translate(0,narrow?27:32);
    path(c,[-3,-6,4,-9,12,-6,11,2,4,8,-2,2,-3,-6],mint,1.6,'#23455c');
    path(c,[4,-4,4,3,8,-1],mint,1.7);
    const seg=narrow?22:29;
    for(let j=0;j<4;j++){
      const x=19+j*seg;
      path(c,[x,-5,x+seg-4,-5,x+seg-6,5,x-2,5],null,0,j<s.hero.hp?(s.hero.hp===1?pain:mint):'#3b4b65');
    }
    c.restore();
    const mid=narrow?211:w/2,goalY=narrow?27:38;
    c.save();c.translate(mid,goalY);
    path(c,[-83,-14,-74,-23,82,-23,82,17,72,24,-83,24],null,1,narrow?'#061222b5':'#0a1223e0');
    label(c,'清除追兵',-67,0,narrow?14:16,'#d6e3ef',650);
    label(c,String(s.kills).padStart(2,'0'),23,-1,narrow?22:26,white,800,'center');
    label(c,'/ '+s.total,46,0,narrow?14:15,'#becfdf',600);
    for(let i=0;i<s.total;i++)box(c,-71+i*7.1,17,5.9,3,.4,i<s.kills?mint:'#46607d');
    c.restore();
    if(!narrow){
      const t=s.time;
      const readout=String(Math.floor(t/60)).padStart(2,'0')+' : '+String(Math.floor(t%60)).padStart(2,'0');
      label(c,readout,w-148,38,20,white,700,'right');
    }
    for(let i=0;i<2;i++){
      const x=w-39-i*54, y=narrow?33:38;
      const on=s.mode==='paused';
      box(c,x-21,y-21,43,43,10,'#081529dc','#8fb6d17d',1.3);
      if(i===1){
        if(on)path(c,[x-5,y-10,x+10,y,x-5,y+10],null,0,white);
        else for(const a of [-6,3])box(c,x+a,y-8,4,17,1,white);
      }else{
        c.beginPath();c.arc(x,y+1,8.8,-2.1,2.93);c.lineWidth=2.5;c.strokeStyle=white;c.stroke();
        path(c,[x-11,y-5,x-2,y-13,x-2,y-4],null,0,white);
      }
    }
    const bottom=h-(narrow?157:151);
    c.fillStyle=ramp(c,bottom,h-bottom,['#020b1900','#041025ba','#030a19f7']);c.fillRect(0,bottom,w,h-bottom);
    const ready=s.mode==='ready';
    let hint=ready?'先引爆 1 号绿罐，清除圈内追兵':s.statusTime?s.status:'把追兵引到装置旁，再引爆';
    let hintColor=ready?kinds[0].color:s.statusTime?s.tint:white;
    if(!ready&&s.statusTime<=0&&s.chain&&s.combo>=2){
      hint='连续击破  × '+s.combo;hintColor=mint;
    }
    if(hover>=0&&s.statusTime<=0){
      const a=s.stations[hover],k=kinds[hover];
      hint=k.name+'  ·  '+k.detail+(a.cool?'  ·  充能中':'  ·  点击引爆');
      hintColor=k.color;
    }
    if(narrow){
      label(c,'点地面移动  ·  自动开火  ·  点装置或下方按钮引爆',w/2,h-96,13,'#d6e4f3',600,'center');
    }else{
      label(c,'WASD  /  方向键移动',left,h-57,17,white,650);
      label(c,'也可点按或拖动地面',left,h-30,15,'#acc1d6',500);
      label(c,'1 – 4  /  点装置引爆',w-left,h-57,17,white,650,'right');
      label(c,'自动射击最近的追兵',w-left,h-30,15,'#acc1d6',500,'right');
    }
    const hintY=h-(narrow?124:109);
    box(c,w/2-161,hintY-17,322,34,17,'#070f20be');
    label(c,hint,w/2,hintY+1,narrow?16:17,hintColor,700,'center');
    const bw=narrow?99:161,hh=narrow?67:65;
    for(const a of s.stations){
      const x=w/2+(a.i-1.5)*bw,y=h-(narrow?79:80);
      const k=kinds[a.i],selected=a.delay||hover===a.i||hover<0&&ready&&a.i===0;
      const u=a.cool?1-a.cool/recharge:a.delay?1-a.delay/fuse:1;
      const L=(bw-(narrow?6:12))/2;
      c.save();c.translate(x,y);
      path(c,[-L,10,-L+10,0,L,0,L,hh-10,L-10,hh,-L,hh],selected?k.color:a.cool?'#51617b':k.color+'94',selected?2.2:1.35,'#091528f0');
      if(selected)path(c,[-L,10,-L+10,0,L,0,L,hh-10,L-10,hh,-L,hh],null,1,k.color+'21');
      const tone=a.cool?'#90a4c0':k.color;
      const tx=narrow?-19:-50,ty=narrow?21:31;
      box(c,tx-12,ty-12,24,24,5,tone);
      label(c,String(a.i+1),tx,ty+1,17,ink,850,'center');
      symbol(c,a.i,narrow?17:-12,ty,24,tone);
      const text=a.cool?(Math.ceil(a.cool*10)/10).toFixed(1)+'s':a.delay?'引爆中':k.name;
      label(c,text,narrow?0:34,narrow?46:32,narrow?15:18,a.cool?tone:white,740,'center');
      if(u>0)box(c,-L+10,hh-6,(2*L-21)*u,2.3,1,tone);
      c.restore();
    }
    if(s.mode==='paused'||s.mode==='won'||s.mode==='lost'){
      const paused=s.mode==='paused',won=s.mode==='won';
      const tint=paused?white:won?mint:pain;
      c.fillStyle='#030a19a6';c.fillRect(0,0,w,h);
      c.translate(w/2,h/2);
      const r=narrow?183:217;
      path(c,[-r,-105,-r+23,-128,r,-128,r,103,r-24,128,-r,128],tint,1.7,'#081427f8');
      path(c,[-r+28,-127,-r+101,-127],tint,4);
      label(c,paused?'战斗暂停':won?'街区安全':'护盾耗尽',0,-76,33,tint,800,'center');
      label(c,'清除 '+s.kills+' / '+s.total+'    ·    最高连击 '+s.best+'    ·    '+s.time.toFixed(1)+' 秒',0,-19,16,white,650,'center');
      label(c,paused?'引诱追兵靠近装置，爆炸对你无害':won?'追兵已清除，剩余 '+s.hero.hp+' 格护盾':'拉开距离，等追兵聚在一起再引爆',0,15,14,'#c3d5eb',500,'center');
      box(c,-124,54,248,51,8,tint);
      label(c,paused?'继续战斗':'再来一局',0,80,18,ink,800,'center');
    }
    c.restore();
  }
  function draw(c){
    if(!sidewalk){
      const dpi=clamp(c.getTransform().a,1,2);
      sidewalk=typeof document==='undefined'?new c.canvas.constructor(1,1):document.createElement('canvas');
      sidewalk.width=Math.ceil((w+48)*dpi);sidewalk.height=Math.ceil((h+48)*dpi);
      const back=sidewalk.getContext('2d');
      back.scale(dpi,dpi);back.translate(24,24);
      back.lineCap=back.lineJoin='round';
      street(back);
    }
    c.save();
    if(!reduced){
      const hit=Math.max(0,(s.hero.safe-1)*5);
      const shock=s.blasts.reduce((n,b)=>Math.max(n,1-b.age/.25),hit);
      if(shock>0)c.translate(Math.round(Math.sin(108*s.time)*shock*7),Math.round(Math.cos(141*s.time)*shock*5));
    }
    c.drawImage(sidewalk,-24,-24,w+48,h+48);
    const t=reduced?0:s.clock;
    for(const b of s.blasts)floorLight(c,b,t);
    for(const a of s.stations)pad(c,a,t);
    if(s.wave<entrances.length&&spawnAt[s.wave]-s.time<.8){
      const u=(spawnAt[s.wave]-s.time)/.8;
      const color=s.wave===4?'#ffb857':pain;
      c.save();
      c.globalAlpha=Math.min(1,(1-u)*4);
      for(const [wx,wy] of entrances[s.wave]){
        const [x,y]=project(wx,wy);
        const r=scale*(reduced?20:15+u*12);
        oval(c,x,y,r,r*.53,color+'31',color,1.7);
        path(c,[x-5,y-9,x,y-4,x+5,y-9],color,2.8);
        path(c,[x-5,y-16,x,y-11,x+5,y-16],color,2.8);
      }
      c.restore();
    }
    // Keep the impact flash in front. As the plume expands, reveal surviving targets.
    const reveal=.33;
    for(const b of s.blasts)if(b.age>reveal)burst(c,b);
    if(goal){
      const [dx,dy]=project(...goal);
      oval(c,dx,dy,15*scale,8*scale,'#70ffdf30',mint,1.6);
      oval(c,dx,dy,4,2.3,mint);
    }
    for(const shot of s.shots){
      const [x,y]=project(shot.x,shot.y),[ex,ey]=project(shot.x2,shot.y2);
      const a=shot.age/.13;
      const end=[ex,ey-22*scale];
      const pts=[mix(x,ex,a),mix(y-23*scale,end[1],a),...end];
      path(c,pts,'#69ffd771',4);path(c,pts,'#d5fffb',1.5);
      glow(c,ex,end[1],23,21,mint,1-a);
    }
    const actors=[...s.stations,...s.enemies];
    actors.sort((a,b)=>project(a.x,a.y)[1]-project(b.x,b.y)[1]);
    for(const a of actors){
      if(a.i!==undefined)canister(c,a,t);
      else drone(c,a,t);
    }
    for(const b of s.blasts)if(b.age<=reveal){
      burst(c,b);
      if(b.age<.135)continue;
      for(const e of s.enemies){
        if(Math.hypot(e.x-b.x,e.y-b.y)>radius)continue;
        const [x,y]=project(e.x,e.y),k=scale*(e.id>=16?1.19:1),color=kinds[b.i].rim;
        c.save();c.translate(x,y);c.scale(k,k);
        c.globalAlpha=clamp((b.age-.135)*5.4,0,.94);
        path(c,[-24,-34,-10,-30,0,-36,10,-30,24,-34,18,-13,0,-7,-18,-13,-24,-34],color,1.6,'#102339a8');
        box(c,-18,-46,36,6,2,ink);box(c,-16,-44.6,32*e.hp/e.max,3.2,1,color);
        c.restore();
      }
    }
    runner(c,t);
    feedback(c,t);
    c.restore();
    if(s.hero.safe>1){
      const edge=c.createRadialGradient(w/2,h/2,h*.25,w/2,h/2,Math.hypot(w,h)*.51);
      edge.addColorStop(0,'#ff204000');edge.addColorStop(1,'#ff2040a4');
      c.save();c.globalAlpha=(s.hero.safe-1)*5;c.fillStyle=edge;c.fillRect(0,0,w,h);c.restore();
    }
    hud(c);
  }
  reset();
  resize(1280);
  return view;
}
