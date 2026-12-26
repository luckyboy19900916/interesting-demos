// An original optical puzzle. Row strings describe the deck, not a pre-recorded solution.
// E / S sources, o receivers, # breakwaters, A / B mirrors, a / b half-silvered splitters.
function beacon(store,reduced=false){
  const levels=[
    ['向海而生',['...B.o','.#....','E..B..','..... ']],
    ['回声湾',[' ... o.','E.A.#..','..~..~.','..A..B.']],
    ['北极星',['.S...  ','...B..A','.~#...~','.A.B...',' ...#.o']],
    ['双子冰礁',['...o.A.','.#.....','E.a..B.','..~.#..','..o..B ']],
    ['余烬航道',[' ..S.. ','..#..Bo','.B.A...','.~..#~.','.A...B.']],
    ['火山回廊',[' .#... ','E.a..A.','o.B.#..','.#.B.B.',' ..o.. ']],
    ['天穹之门',['.o...A.','..#..~.','E.a..bo','..~.#..','..A.o. ']],
    ['归航之夜',[' ..SoA ','oA..#..','...a.bo','.~..#..','.A.B.. ']]
  ];
  // Deck, water, trim, shadows and sunset highlights shift together between harbours.
  const worlds=[
    {name:'珊瑚湾',sky:['#44c8bd','#8ff1d8','#48c8c1'],floor:['#ffd992','#ffe4a9','#ffd797'],side:'#c87f4b',base:'#155a59',trim:'#f9b95c',dark:'#563837',post:'#ce7045',cap:'#ffeca7',mist:'#fff9cf',light:'#38ffda',ray:'#027566',accent:'#ff7643'},
    {name:'霜蓝峡',sky:['#18518b','#44b8d2','#105899'],floor:['#b1e3f5','#d1f2ff','#afddef'],side:'#4e93bf',base:'#183161',trim:'#6ddffb',dark:'#152547',post:'#3268a5',cap:'#f1ffff',mist:'#cbf5ff',light:'#84fffb',ray:'#086cc4',accent:'#ffad36'},
    {name:'熔岩岛',sky:['#861a20','#ef6331','#4e1430'],floor:['#e98d61','#f4b477','#ed9b68'],side:'#75202b',base:'#41192d',trim:'#ffa944',dark:'#251629',post:'#733138',cap:'#ffdc65',mist:'#ffb04e',light:'#fefc6d',ray:'#b32334',accent:'#36dfec'},
    {name:'浮云港',sky:['#f88e65','#fed69c','#b2739f'],floor:['#c4a9d5','#edcdd8','#ceb7df'],side:'#7c4c79',base:'#3c2655',trim:'#ffae34',dark:'#2b1a46',post:'#8f3f6e',cap:'#ffe382',mist:'#fff3bc',light:'#fff2a1',ray:'#b23072',accent:'#ff6449'}
  ];
  // Gold receivers power a lift. Until that receiver is lit the beam stops inside the shutter.
  const lifts={
    3:{x:5,y:1,relay:30,deck:[3,0,5,0]},
    5:{x:4,y:1,relay:14,deck:[5,1,6,3]},
    7:{x:4,y:2,relay:7,deck:[4,0,6,2]}
  };
  const dirs=[[1,0],[0,1],[-1,0],[0,-1]],storage='studies:beacon:best:v1';
  const s={level:0,mode:'play',turns:0,best:[],selected:0,hint:-1,stars:0};
  try{
    const saved=JSON.parse(store?.getItem(storage)||'[]');
    if(Array.isArray(saved))s.best=saved.slice(0,levels.length);
  }catch{}
  const unlocked=()=>Math.min(levels.length-1,s.best.length);
  const won=()=>s.mode==='won';
  let w,h,small,grid,rows,cols,theme,world,start,goals,mirrors,tiles,history,beam,clock=0,elapsed=0,
      press,hot=-1,tip=0,pulses=[],rays=0,keeper,prevMode,pan=0,lift,raised=0;
  function trace(bits,open=false){
    const queue=[start],segments=[],lit=new Set(),seen=new Set(),touched=[];
    let depth=0;
    for(const [x,y,d,n] of queue){
      const key=(y*cols+x)*4+d;
      if(seen.has(key))continue;
      seen.add(key);
      const u=x+dirs[d][0],v=y+dirs[d][1],cell=grid[v]?.[u];
      if(!cell||cell===' '){segments.push([x,y,x+dirs[d][0]*.58,y+dirs[d][1]*.58,n]);continue;}
      segments.push([x,y,u,v,n]);depth=Math.max(depth,n+1);
      if(cell==='o'){lit.add(v*cols+u);continue;}
      if('ES#'.includes(cell)||(!open&&lift&&u===lift.x&&v===lift.y))continue;
      const i=mirrors.findIndex(m=>m.x===u&&m.y===v);
      if(i!==-1){
        if(!touched.includes(i))touched.push(i);
        queue.push([u,v,d^((bits>>i&1)?1:3),n+1]);
        if(!mirrors[i].split)continue;
      }
      queue.push([u,v,d,n+1]);
    }
    // Trace a second time only after the independent branch has actually reached the relay.
    if(lift&&!open&&lit.has(lift.relay))return trace(bits,true);
    return {segments,lit,touched,depth,open,ok:lit.size===goals.length};
  }
  function shortest(){
    const todo=[[s.bits,[]]],seen=new Set([s.bits]);
    // A mirror outside the present beam can always wait until the beam reaches it.
    for(const [mask,moves] of todo){
      const result=trace(mask);
      if(result.ok)return moves;
      for(const id of result.touched){
        const next=mask^(1<<id);
        if(!seen.has(next)){seen.add(next);todo.push([next,[...moves,id]]);}
      }
    }
    throw Error('No path through '+levels[s.level][0]);
  }
  function load(i){
    s.level=i;s.mode='play';s.turns=0;s.hint=-1;s.bits=0;s.stars=0;s.selected=0;
    lift=lifts[i];
    grid=levels[i][1];rows=grid.length;cols=grid[0].length;
    world=Math.floor(i/2);theme=worlds[world];tiles=[];goals=[];mirrors=[];
    grid.forEach((row,y)=>[...row].forEach((cell,x)=>{
      if(cell===' ')return;
      const tile={x,y,cell,index:y*cols+x};
      tiles.push(tile);
      if(cell==='o')goals.push(tile);
      if(cell==='E'||cell==='S')start=[x,y,cell==='E'?0:1,0];
      if('aAbB'.includes(cell)){
        const angle=cell.toLowerCase()==='b'?1:0;
        s.bits|=angle<<mirrors.length;
        tile.m=mirrors.length;mirrors.push({x,y,angle,split:cell===cell.toLowerCase()});
      }
    }));
    history=[];pulses=[];press=null;hot=-1;elapsed=0;tip=0;pan=0;
    beam=trace(s.bits);s.lit=beam.lit.size;s.total=goals.length;rays=beam.depth;
    s.open=beam.open;raised=Number(beam.open);
    const target=shortest();s.par=target.length;s.selected=target[0];
    keeper={};perch(start[0],start[1]);keeper.x=keeper.gx;keeper.y=keeper.gy;keeper.hop=0;keeper.z=heightAt(Math.round(keeper.x),Math.round(keeper.y));
  }
  function heightAt(x,y){
    if(lift){
      const [a,b,u,v]=lift.deck;
      if(x===lift.x&&y===lift.y)return raised*.27;
      if(a<=x&&x<=u&&b<=y&&y<=v)return .074+raised*.43;
    }else if(s.level===4&&x>=4&&y<=2)return .41;
    else if(s.level===6&&x>=3&&y<=2)return .48;
    return 0;
  }
  function perch(x,y){
    // Keep the moving keeper on an adjacent clear tile, away from the next input.
    const choices=[[-1,0],[1,0],[0,1],[0,-1],[-1,1],[1,-1],[-1,-1],[1,1]];
    const [dx,dy]=choices.find(([a,b])=>['.','~'].includes(grid[y+b]?.[x+a])&&!(lift&&lift.x===x+a&&lift.y===y+b))||[-1,0];
    keeper.gx=x+dx*.95;keeper.gy=y+dy*.95+.09;
    keeper.hop=.51;
  }
  function update(id){
    const m=mirrors[id];
    s.selected=id;s.hint=-1;tip=0;
    s.bits^=1<<id;s.turns=history.length;
    perch(m.x,m.y);
    const next=trace(s.bits);
    rays=beam.segments.find(a=>a[2]===m.x&&a[3]===m.y)?.[4]??0;
    beam=next;s.lit=next.lit.size;s.open=beam.open;
    for(let i=0;i<12;i++)pulses.push({x:m.x,y:m.y,a:i*tau/12,life:1,goal:false});
    if(beam.ok){
      s.mode='lighting';elapsed=0;
    }
  }
  function rotate(i){
    if(s.mode!=='play'||!mirrors[i])return;
    history.push(i);update(i);
  }
  function finish(){
    s.mode='won';elapsed=0;
    s.stars=s.turns===s.par?3:s.turns<=s.par+2?2:1;
    s.best[s.level]=Math.min(s.turns,s.best[s.level]||Infinity);
    try{store?.setItem(storage,JSON.stringify(s.best));}catch{}
    for(const g of goals)for(let i=0;i<34;i++)pulses.push({x:g.x,y:g.y,a:i*tau/34,life:1,goal:true});
  }
  function action(id){
    if(id==='map'){
      if(s.mode==='map')s.mode=prevMode;
      else{prevMode=s.mode;s.mode='map';}
    }else if(id==='reset')load(s.level);
    else if(id==='undo'&&history.length&&s.mode==='play')update(history.pop());
    else if(id==='hint'&&s.mode==='play'){
      s.selected=s.hint=shortest()[0];tip=reduced?0:4;
    }else if(id==='next'&&won()){
      if(s.level===levels.length-1)action('map');
      else load(s.level+1);
    }else if(typeof id==='number'){
      if(s.mode==='map'){if(id<=unlocked())load(id);}
      else rotate(id);
    }
  }
  function resize(width){
    small=width<660;w=small?440:1280;h=small?770:720;
  }
  // Orbit a pinhole camera about the centre of the floating deck.
  let scale,cos,sin,tilt,cosPitch,ox,oy;
  function camera(){
    const a=.345+pan;
    cos=Math.cos(a);sin=Math.sin(a);
    const pitch=small?.87:.755;
    tilt=Math.sin(pitch);cosPitch=Math.cos(pitch);
    scale=small?422/(cols*cos+rows*sin+1.21):Math.min(114,(h-105)/((rows*cos+cols*sin)*tilt+1.42));
    ox=w*.5;oy=small?359:356;
  }
  function cameraPoint(x,y,z=0){
    const a=x-(cols-1)/2,b=y-(rows-1)/2,d=a*sin+b*cos;
    const k=scale/(1-(d*cosPitch+z*tilt)/21);
    return [ox+(a*cos-b*sin)*k,oy+(d*tilt-z*cosPitch)*k];
  }
  function mirrorPoint(i){
    camera();const m=mirrors[i];return cameraPoint(m.x,m.y,heightAt(m.x,m.y)+.29);
  }
  function buttons(){
    const out=[['map',small?99:157,small?55:58,small?166:251,small?54:58]];
    const cy=h/2;
    if(s.mode==='map'){
      for(let i=0;i<8;i++)out.push([i,w/2+(i%2?1:-1)*(small?92:137),cy-114+Math.floor(i/2)*84,small?174:258,72]);
      out.push(['map',w/2,cy+218,172,45]);
    }else if(won()){
      out.push(['next',w/2+(small?56:72),h-(small?98:73),small?222:258,60]);
      out.push(['reset',w/2-(small?125:144),h-(small?98:73),small?115:140,60]);
    }else if(s.mode==='play'){
      ['undo','reset','hint'].forEach((id,i)=>out.push([id,small?82+i*138:w-308+i*107,h-(small?76:51),small?126:98,small?54:48]));
    }
    return out;
  }
  function hit(p){
    if(!p)return;
    for(const [id,x,y,a,b] of buttons()){
      if(Math.abs(p.x-x)<=a/2&&Math.abs(p.y-y)<=b/2)return id;
    }
    if(s.mode!=='play')return;
    let nearest,best=small?26:scale*.48;
    mirrors.forEach((m,i)=>{
      const [x,y]=mirrorPoint(i),[u,v]=cameraPoint(m.x,m.y,heightAt(m.x,m.y)+.85);
      const d=Math.min(Math.hypot(x-p.x,(y-p.y)*1.1),Math.hypot(u-p.x,v-p.y));
      if(d<best){best=d;nearest=i;}
    });
    return nearest;
  }
  function down(p){press={...p,which:hit(p)};}
  function move(p){if(p.id===press?.id&&Math.hypot(p.x-press.x,p.y-press.y)>16)press.cancel=true;}
  function up(p,cancel){
    if(!press||p.id!==press.id)return;
    const d=press;press=null;
    if(!cancel&&!d.cancel&&d.which!==undefined&&(d.which===hit(p)||Math.hypot(p.x-d.x,p.y-d.y)<6))action(d.which);
  }
  function key(k,repeat){
    if(repeat)return false;
    if(k==='Escape'||k.toLowerCase()==='m')action('map');
    else if(s.mode==='map'){
      if(/^[1-8]$/.test(k))action(+k-1);else return false;
    }else if(k.toLowerCase()==='r')action('reset');
    else if(k==='Enter'||k===' ')won()?action('next'):rotate(s.selected);
    else if(k==='h'||k==='H')action('hint');
    else if(k==='z'||k==='Z'||k==='Backspace')action('undo');
    else if(/^[1-9]$/.test(k))rotate(+k-1);
    else if(k.startsWith('Arrow')){
      const delta=k==='ArrowLeft'||k==='ArrowUp'?-1:1;
      s.selected=(s.selected+delta+mirrors.length)%mirrors.length;
    }else return false;
    return true;
  }
  function tick(dt){
    clock+=dt;
    if(s.mode==='map')return false;
    elapsed+=dt;
    if(tip>0){tip-=dt;if(tip<=0)s.hint=-1;}
    pan=reduced?0:Math.sin(clock*.28)*.042+(1-Math.min(1,elapsed*1.4))**3*(s.turns===0?-.095:0);
    const top=Number(beam.open);
    raised=reduced?top:clamp(top,raised-dt*2.6,raised+dt*2.6);
    const gate=beam.open&&raised<1?beam.segments.find(a=>a[2]===lift.x&&a[3]===lift.y):null;
    rays=Math.min(gate?gate[4]+1:beam.depth+1,rays+dt*(reduced?160:17));
    for(const [i,m] of mirrors.entries()){
      m.angle=mix(m.angle,(s.bits>>i)&1,reduced?1:1-Math.exp(-dt*24));
    }
    for(const p of pulses)p.life-=dt*(p.goal?.7:1.8);
    pulses=pulses.filter(p=>p.life>0);
    for(const k of ['x','y'])keeper[k]=mix(keeper[k],keeper['g'+k],reduced?1:1-Math.exp(-dt*6));
    keeper.z=mix(keeper.z,heightAt(Math.round(keeper.gx),Math.round(keeper.gy)),reduced?1:1-Math.exp(-dt*7));
    keeper.hop=Math.max(0,keeper.hop-dt);
    if(s.mode==='lighting'&&rays>=beam.depth&&elapsed>.69)finish();
    return !reduced||pulses.length>0||s.mode==='lighting'||elapsed<1.1||raised!==top||tip>0||rays<beam.depth+1;
  }

  // Draw the scene back to front, projecting solid decks, mirrors, boats and the keeper.
  function draw(c){
    camera();
    let floorZ=0;
    const project=(x,y,z=0)=>cameraPoint(x,y,z+floorZ);
    const t=reduced?2:clock,T=theme,ice=world===1,lava=world===2,sky=world===3,
      ink=T.dark,cream='#fff4cc',gold='#ffcd49',white='#fffef7',sea=sky?.55:.82,
      swaying=Math.sin(t*1.64)*.038;
    const rnd=i=>Math.abs(Math.sin(i*309.33+78.1)*8713.41)%1;
    function face(points,fill,stroke,width=.75){
      const ps=points.flatMap(p=>project(...p));
      path(c,stroke?[...ps,...ps.slice(0,2)]:ps,stroke,width,fill);
    }
    function line(points,color,width){
      path(c,points.flatMap(p=>project(...p)),color,width*scale);
    }
    function shade(x,y,z,rx,ry,fill,edge,line=1){
      const [a,b]=project(x,y,z),d=scale*(1+(b-oy)*.00051);
      oval(c,a,b,rx*d,ry*d,fill,edge,line);
    }
    function glow(x,y,z,r,col,m=.68){
      const [u,v]=project(x,y,z),k=r*scale;
      const gradient=c.createRadialGradient(u,v,0,u,v,k);
      gradient.addColorStop(0,col);gradient.addColorStop(1,col+'00');
      c.save();c.globalAlpha=m;c.globalCompositeOperation='lighter';
      oval(c,u,v,k,k,gradient);c.restore();
    }
    function block(x,y,z,a,b,d,top,front,side,edge){
      const x0=x-a/2,x1=x+a/2,y0=y-b/2,y1=y+b/2;
      const p=[x0,y0,z],q=[x1,y0,z],r=[x1,y1,z],u=[x0,y1,z];
      if(d>0){
        face([u,r,[x1,y1,z-d],[x0,y1,z-d]],front,edge);
        face([r,q,[x1,y0,z-d],[x1,y1,z-d]],side,edge);
      }
      face([p,q,r,u],top,edge);
    }
    function drum(x,y,z,r,d,top,front,side,edge){
      const [a,b]=project(x,y,z),[u,v]=project(x,y,z-d);
      const radius=r*scale*(1+(b-oy)*.0006);
      const ry=radius*tilt*.92;
      if(d){
        oval(c,u,v,radius,ry,side,edge,.8);
        path(c,[a-radius,b,a+radius,b,u+radius,v,u+radius*.66,v+ry*.8,u,v+ry,u-radius*.66,v+ry*.8,u-radius,v],null,0,side);
        path(c,[a-radius,b,a+.31*radius,b,u+.31*radius,v+ry*.93,u,v+ry,u-radius*.66,v+ry*.8,u-radius,v],null,0,front);
      }
      oval(c,a,b,radius,ry,top,edge,.85);
    }
    function pennant(x,y,z,size,col){
      line([[x,y,z],[x,y,z+size]],ink,.028);
      const tip=z+size;
      face([[x,y,tip],[x+.49*size,y+.1*Math.sin(t*3.1),tip-.15*size],[x,y,tip-.33*size]],col,ink);
      shade(x,y,tip,.047,.048,gold);
    }
    function floe(x,y,k,col,shadow){
      const points=Array.from({length:9},(_,i)=>[x+k*Math.cos(i*tau/9)*(1+.13*Math.sin(i*10)),y+k*.76*Math.sin(i*tau/9),-sea+.06]);
      face(points.map(([x,y,z])=>[x+.07,y+.09,z-.18]),shadow);
      face(points,col,white,1.2);
    }
    function crystal(x,y,z,k,col,deep,lit){
      const peak=[x+.12*k,y,z+k];
      for(let i=0;i<3;i++){
        const a=(i-1)*1.04,b=i*1.04;
        face([[x+Math.sin(a)*k*.26,y+Math.cos(a)*k*.26,z],[x+Math.sin(b)*k*.26,y+Math.cos(b)*k*.26,z],peak],[lit,col,deep][i],deep,.54);
      }
    }
    function palm(x,y,z,k){
      const p=[x-.19*k,y,z+k];
      line([[x,y,z],[x-.17*k,y,z+k*.54],p],'#783733',.134*k);
      line([[x-.022,y,z],[x-.19*k,y,z+k*.54],p],'#d28244',.064*k);
      for(let j=0;j<8;j++){
        const a=tau*j/8+Math.sin(t*1.1)*.05,u=Math.cos(a)*k,v=Math.sin(a)*k;
        const q=[p[0]+u*.43,y+v*.43,p[2]+.19*k];
        const b=[p[0]+u*.86,y+v*.86,p[2]-.12*k];
        face([p,[q[0]-v*.22,q[1]+u*.22,q[2]-.1],q,b],j%2?'#189767':'#158556');
        face([p,q,b,[q[0]+v*.2,q[1]-u*.2,q[2]-.09]],j%2?'#61c846':'#9fdc4e');
      }
      shade(p[0],y+.06,p[2]-.08,.08,.073,'#d58831');
    }

    // Broken wave crests and patches of light move independently of the camera.
    box(c,0,0,w,h,0,ramp(c,0,h,T.sky));
    const horizon=c.createRadialGradient(.51*w,.39*h,10,.51*w,.39*h,w*.56);
    horizon.addColorStop(0,sky?'#fff6b999':ice?'#98faffaa':lava?'#ff8e56aa':'#dbffbfe6');
    horizon.addColorStop(1,'#f5ffe100');box(c,0,0,w,h,0,horizon);
    if(sky){
      for(let i=0;i<26;i++){
        const u=((rnd(i+60)*w*1.6+t*(i%3+1)*1.8)%(w*1.6))-w*.35,
          v=(rnd(i+34)*1.14-.08)*h,k=(i%4+.91)*scale*.37;
        for(let j=0;j<4;j++){
          const x=u+j*k*.73,y=v+Math.cos(j*2.39+i)*k*.26;
          oval(c,x+4,y+12,k*1.28,.52*k,'#bb5e7569');
          oval(c,x,y,k*1.31,.52*k,ramp(c,y-.55*k,k,[i%2?'#ffeeb2':'#fff5dc','#ffc58c','#ee9486']),'#ea846c',.7);
        }
      }
    }else{
      // Broad caustics give the water depth under the shorter crests.
      for(let i=0;i<16;i++){
        const x=w*rnd(i+336),y=h*rnd(i+452),k=scale*(1.25+rnd(i)*2.23);
        c.save();c.translate(x+Math.sin(i+t*.33)*19,y);c.rotate(.17);c.scale(1,.26);
        const rip=c.createRadialGradient(0,0,.01,0,0,k);
        rip.addColorStop(0,i%3?'#ffffff4d':lava?'#ffaf008a':'#10497149');rip.addColorStop(1,'#ffffff00');
        oval(c,0,0,k,k,rip);c.restore();
      }
      for(let i=0;i<118;i++){
        const y=rnd(i+200)*h,x=rnd(i+147)*w+Math.cos(t*.33+i)*18,
          k=.25+rnd(i+164)*1.42,l=k*scale*(lava?1.5:1.05);
        path(c,[x-l,y-l*.15,x-l*.28,y-l*.06,x+l*.13,y-3,x+l,y+l*.16,x+l*.16,y+2,x-l*.34,y-l*.027],null,0,
          i%4===0?'#ffffff20':lava?'#471d3533':ice?'#04518522':'#05796512');
      }
      for(let j=0;j<55;j++){
        const x=w*rnd(j+606),y=h*rnd(j+431),size=(.5+.46*Math.cos(t*1.7+j*17));
        path(c,[x-27*size,y-4,x-7*size,y,x+11*size,y-2,x+26*size,y+1],lava?'#ffb341aa':'#edffffb5',1+size*1.44);
      }
    }
    const left=-1.63,right=cols+.62,back=-1.48,front=rows+.41;
    function island(x,y,k){
      if(!sky)floe(x,y,k,ice?'#eaffff':lava?'#59263b':'#ffdf90',lava?'#fe9e35':'#12628e4a');
      if(ice||lava){
        for(const [i,a] of [.7,1.2,.52].entries()){
          crystal(x+(i-1)*.32,y-.04+i*.1,-sea+.07,k*a,ice?'#63c9ef':'#ae4136',ice?'#276ab0':'#411b2b',ice?'#e5feff':'#ff9840');
        }
        if(lava)glow(x,y,.04,.76,'#ff6828');
      }else if(!sky){
        palm(x,y,-sea+.02,k*1.36);
        for(const i of [-1,0,1])shade(x+i*.18,y+.28,-sea+.12,.14,.106,['#f59476','#edab4c','#edc56d'][i+1]);
      }else{
        const z=.14+swaying;
        drum(x,y,z-.3,k*.82,.26,ink,'#452451',ink);
        drum(x,y,z+.75,k*.53,1.1,'#ffde61','#a75675','#763b6c',ink);
        for(let j=-1;j<=1;j++){
          const a=.86*j;shade(x+k*.51*Math.sin(a),y+k*.49*Math.cos(a),z+.15,.106,.172,'#fffba4',ink);
        }
        drum(x,y,z+.88,k*.71,.18,gold,'#f28a32',ink);
        drum(x,y,z+1,k*.49,.18,'#ff7878','#b93255',ink);
        pennant(x,y,z+1,.56,gold);
      }
    }
    island(left,.25,.97);
    island(right+.23,rows-2.13,.79);
    if(!sky){
      floe(right-.62,-.9,.42,lava?'#ae4441':ice?'#e9fbff':'#f9e197','#14456740');
      pennant(right-.62,-.9,-sea+.04,.72,T.accent);
    }
    function skiff(x,y,z){
      const hull=[[x-1.54,y-.24,z],[x+1.19,y-.41,z],[x+1.74,y,z],[x+1.25,y+.42,z],[x-1.53,y+.29,z]];
      const drop=hull.map(([x,y,z])=>[x+.08,y+.05,z-.33]);
      if(!sky){
        shade(x+.09,y-.13,-sea,1.88,.51,'#06325252');
        for(let i=0;i<3;i++){
          const phase=(t*.6+i/3)%1;
          line([[x-1.38-phase,y-.22-phase*.33,-sea],[x-1.61-phase,y,-sea],[x-1.35-phase,y+.19+phase*.37,-sea]],'#ffffffad',.024);
        }
      }else{
        for(const i of [-1,1])line([[x+i*1.02,y,z],[x+i*.91,y,z+1.26]],ink,.048);
        for(let i=-7;i<=7;i++){
          const r=.68*Math.sqrt(1-(i/7.5)**2);
          shade(x+i*.234,y,z+1.64,r*.73,r,i%3?'#ffc857':'#ef5447',ink);
        }
      }
      face([...hull,...drop.reverse()],ink,ink);
      face(hull,'#efb465',ink,1.3);
      block(x+.52,y,z+.68,1.17,.68,.69,'#ffedd3','#ffd493','#c17b61',ink);
      block(x+.52,y,z+.78,1.34,.83,.13,ink,'#405055',ink);
      block(x+.53,y+.356,z+.57,.8,.02,.32,T.light,ice?'#acf8ff':'#fff5ab',ink,ink);
      line([[x+.52,y+.39,z+.57],[x+.52,y+.39,z+.25]],ink,.043);
      block(x+.64,y,z+1.14,.24,.27,.38,ink,T.accent,ink);
      pennant(x-.78,y,z,1.25,T.accent);
      for(const i of [-1,1])shade(x+i*.96,y+.36,z-.03,.092,.114,'#223643',cream,2.1);
      shade(x-.24,y+.33,z+.03,.134,.128,cream,'#e56536',3.1);
      glow(x+.48,y+.38,z+.36,.64,'#ffc25c',.28);
    }
    skiff(cols*.58,back-.31,sky?-.32+swaying:-.4+swaying);
    function buoy(x,y){
      const z=-sea+.15+Math.sin(x*4+t*2)*.041;
      shade(x,y,-sea,.42,.23,null,'#ffffffad',1.6);
      drum(x,y,z+.11,.24,.14,ink,T.accent,ink);
      drum(x,y,z+.36,.108,.27,cream,gold,T.accent);
      shade(x,y,z+.43,.094,.112,T.light,ink);
      glow(x,y,z+.49,.48,T.light,.4);
    }
    buoy(left+.35,rows-1.5);buoy(cols-.93,front+.31);

    const border=cols-.43;
    function rail(a,b,u,v,count){
      for(let i=0;i<count;i++){
        const x=mix(a,u,i/count),y=mix(b,v,i/count),xx=mix(a,u,(i+1)/count),yy=mix(b,v,(i+1)/count);
        const pts=[[x,y,.08],[(x+xx)/2,(y+yy)/2,.025],[xx,yy,.08]];
        line(pts,ink,.078);line(pts,T.trim,.035);
      }
      for(let i=0;i<=count;i++){
        const x=mix(a,u,i/count),y=mix(b,v,i/count);
        drum(x,y,.16,.094,.56,T.cap,T.post,ink,ink);
        drum(x,y,.09,.107,.065,cream,T.trim,ink);
        drum(x,y,.242,.11,.123,T.cap,T.trim,T.post,ink);
      }
    }
    if(!sky){
      const p=[[-.8,-.9,-sea],[cols,-.9,-sea],[cols,rows-.03,-sea],[-.8,rows-.03,-sea]];
      face(p,ice?'#0030527a':lava?'#68182b8a':'#18716169');
      for(let i=0;i<30;i++){
        const x=-.71+((rnd(i+542)+t*.038)%1)*(cols+.37),y=rows-.26+Math.sin(i*7+t*2)*.036;
        line([[x,y,-sea],[x+.25,y+.012,-sea],[x+.42,y-.025,-sea]],i%3?'#fffffeaa':T.mist,.012+.028*rnd(i+25));
      }
    }
    const mx=(cols-1)/2,my=(rows-1)/2;
    block(mx,my,-.46,cols+.48,rows+.48,.29,T.base,ink,ink,ink);
    block(mx,my,-.39,cols+.43,rows+.42,.08,T.cap,T.trim,T.post,ink);
    block(mx,my,-.25,cols+.39,rows+.39,.165,T.base,T.post,ink,ink);
    for(let i=0;i<cols;i++){
      block(i,rows-.29,-.38,.36,.05,.116,T.cap,T.light,T.cap,ink);
      if(sky||lava)glow(i,rows-.25,-.43,.38,T.trim,.48);
    }
    rail(-.59,-.58,border,-.58,Math.ceil(cols/1.85));
    rail(-.59,-.58,-.59,rows-.47,Math.ceil(rows/1.72));
    const order=[...tiles].sort((p,q)=>((p.x-q.x)*sin+(p.y-q.y)*cos));
    for(const p of order){
      const {x,y,cell}=p;
      floorZ=heightAt(x,y);
      if(cell==='~'){
        block(x,y,-.18,.97,.97,.08,ink,T.side,ink);
        for(let j=-2;j<=2;j++)block(x,y+j*.2,-.018,.9,.165,.145,T.trim,T.side,ink,ink);
        for(const a of [-.37,.37])for(const b of [-.37,.37])shade(x+a,y+b,0,.034,.024,ink);
      }else{
        const fill=T.floor[(x+y*2)%3];
        block(x,y,0,.975,.975,.258+floorZ,fill,T.side,T.post,ink);
        if(floorZ>.21){
          const edge=lift&&raised>.1?T.light:T.trim;
          line([[x-.48,y+.49,-.073],[x+.47,y+.49,-.073]],edge,.055);
          if(lift&&x>=lift.deck[0]&&x<=lift.deck[2]){
            if(y===lift.deck[3]){
              line([[x-.48,y+.46,.012],[x+.46,y+.46,.012]],edge,.032);
              glow(x,y+.48,-.14,.37,edge,.44);
            }
            if(x===lift.deck[0])line([[x-.46,y-.46,.016],[x-.46,y+.46,.016]],edge,.034);
          }
          for(const d of [-.28,.28])block(x+d,y+.497,-.189,.142,.018,.085,cream,T.cap,ink);
        }
        line([[x-.454,y+.425,.012],[x-.454,y-.453,.012],[x+.43,y-.453,.012]],'#ffffff8c',.019);
        for(let j=0;j<3;j++){
          const dx=rnd(p.index+j*51)*.67-.33,dy=rnd(p.index+j*18)*.6-.31;
          line([[x+dx,y+dy,.007],[x+dx+.056,y+dy,.01]],ink+'25',.018);
        }
      }
    }
    // Soft contact shadows and hard light cast across tile seams.
    for(const {x,y,cell,m} of tiles){
      if('.~'.includes(cell))continue;
      floorZ=heightAt(x,y);
      const l=cell==='o'?.5:cell==='#'?.38:.25;
      face([[x-.33,y-.16,.013],[x+.24,y-.27,.013],[x+.37+l,y+.06+l*.39,.017],[x+.26+l,y+.38+l*.39,.017],[x+.03,y+.39,.017]],'#34193735');
      shade(x+.04,y+.05,.016,.48,m!=null?.282:.305,'#34183745');
    }
    floorZ=0;
    for(const [a,b,x,y,n] of beam.segments){
      const q=clamp(rays-n,0,1);if(!q)continue;
      const u=mix(a,x,q),v=mix(b,y,q),h0=heightAt(a,b),h1=heightAt(x,y),ht=mix(h0,h1,q);
      line([[a,b,h0+.035],[u,v,ht+.035]],T.ray+'55',.157);
      line([[a,b,h0+.295],[u,v,ht+.295]],T.ray,.116);
      line([[a,b,h0+.302],[u,v,ht+.302]],T.light,.076);
      line([[a,b,h0+.312],[u,v,ht+.312]],white,.025);
      const pulse=(t*1.83)%1;
      if(pulse<q){
        const fx=mix(a,x,pulse),fy=mix(b,y,pulse);
        const z=mix(h0,h1,pulse)+.33;glow(fx,fy,z,.234,T.light,.6);shade(fx,fy,z,.05,.042,white);
      }
    }
    for(const {x,y,cell,m,index} of order){
      floorZ=heightAt(x,y);
      if(lift&&x===lift.x&&y===lift.y){
        const gateZ=.66-.58*raised,side=s.level===3;
        const at=(a,b,z)=>[x+(side?a:b),y+(side?b:a),z];
        const col=beam.open?T.light:gold;
        for(const a of [-.37,.37]){
          const [u,v]=at(a,0,0);block(u,v,.76,.12,.12,.76,T.cap,T.post,ink,ink);
          shade(u,v,.81,.071,.064,col,ink);
        }
        block(x,y,gateZ,side?.69:.145,side?.145:.69,gateZ,ink,T.post,ink,ink);
        line([at(-.34,.073,gateZ+.01),at(.34,.073,gateZ+.01)],col,.052);
        if(raised<.72)for(let d=-.25;d<.27;d+=.17)line([at(d-.07,.08,gateZ*.34),at(d+.05,.08,gateZ*.81)],gold,.067);
        else glow(x,y,.28,.31,T.light,.5);
        continue;
      }
      if('.~'.includes(cell))continue;
      if(cell==='#'){
        if(ice||lava){
          drum(x,y,.18,.396,.18,ink,T.post,ink,ink);
          for(const [a,b,r] of [[-.2,-.1,.52],[.18,0,.71],[-.06,.18,.38]]){
            crystal(x+a,y+b,.18,r,ice?'#67bcf6':'#b54740',ice?'#244990':'#391334',ice?'#eeffff':'#fa8843');
          }
        }else{
          block(x,y,.52,.672,.682,.52,'#daa175','#a05c45','#65374a',ink);
          for(const i of [-1,1]){
            block(x+i*.24,y,.56,.078,.714,.58,T.trim,T.post,ink,ink);
            line([[x-.21,y+.35,.29+i*.18],[x+.21,y+.35,.29-i*.18]],cream,.052);
          }
        }
      }else if(m!=null){
        const prism=mirrors[m],lit=beam.touched.includes(m),selected=m===s.selected,
          hint=m===s.hint,hover=hot===m,guide=(!s.turns&&s.level===0&&selected)||hint;
        if(guide||hover||selected){
          const k=.505+.032*Math.sin(t*6);
          shade(x,y,.048,k,k*tilt,null,hint?'#ff531f':white,guide?4:2);
        }
        drum(x,y,.11,.39,.106,ink,T.post,ink,ink);
        drum(x,y,.161,.327,.08,prism.split?'#aa3976':'#33556f',lit?T.light:T.trim,ink);
        const a=-Math.PI/4+prism.angle*Math.PI/2;
        const glass=(d,z,f=0)=>[x+Math.cos(a)*d-Math.sin(a)*f,y+Math.sin(a)*d+Math.cos(a)*f,z];
        const u=prism.split?'#ff80e7':lit?'#43ffe6':'#74cfff';
        face([glass(-.384,.164),glass(.384,.164),glass(.384,.53),glass(-.384,.53)],u,ink,2.3);
        face([glass(-.33,.196),glass(.02,.196),glass(.29,.49),glass(-.11,.49)],'#ffffffc6');
        line([glass(-.405,.54),glass(.405,.54)],ink,.105);
        line([glass(-.389,.551),glass(.389,.551)],u,.059);
        for(const d of [-.38,.38]){
          const [a,b]=glass(d,0);
          drum(a,b,.54,.057,.373,gold,'#fd9b42',ink,ink);
          shade(a,b,.56,.071,.056,cream,ink);
        }
        if(lit)glow(x,y,.33,.412,u,.42);
        const [u1,v1]=project(x,y,.849),k=small?10.5:13.5;
        line([[x,y,.53],[x,y,.85]],ink,.022);
        oval(c,u1,v1,k,k,selected||hint?'#ffce45':ink,white,1.7);
        label(c,m+1,u1,v1+.25,small?12:15,selected||hint?'#1d1835':white,800,'center');
        if(prism.split){
          const ny=v1-k-9;
          path(c,[u1,ny-6,u1+6,ny,u1,ny+6,u1-6,ny,u1,ny-6],white,1.35,'#e443ad');
        }
        if(guide){
          const top=v1-k-(prism.split?24:9)+2*Math.sin(t*6);
          path(c,[u1-11,top-9,u1,top,u1+11,top-9],ink,7);path(c,[u1-11,top-9,u1,top,u1+11,top-9],gold,4);
        }
      }else if(cell==='o'){
        const active=beam.lit.has(index)&&beam.segments.some(q=>q[2]===x&&q[3]===y&&rays>=q[4]+1);
        if(index===lift?.relay){
          shade(x,y,.092,.46,.331,null,ink,small?5:8);shade(x,y,.092,.46,.331,null,gold,small?3:5);
          pennant(x-.34,y-.1,.045,.87,gold);
        }
        drum(x,y,.148,.362,.145,ink,T.post,ink,ink);
        drum(x,y,.39,.27,.27,cream,white,'#cfb2ae',ink);
        drum(x,y,.59,.243,.22,T.trim,T.accent,'#9e443c',ink);
        drum(x,y,.762,.22,.2,white,white,'#cfb2ae',ink);
        drum(x,y,.88,.302,.138,ink,T.trim,ink,ink);
        drum(x,y,1.182,.194,.316,gold,active?'#fff57c':'#58627f',active?'#ffac43':'#364366',ink);
        if(!active)line([[x-.068,y+.182,1.11],[x+.068,y+.182,.96]],cream,.026);
        drum(x,y,1.23,.248,.082,T.accent,T.accent,ink,ink);
        crystal(x,y,1.24,.238,T.accent,ink,cream);
        if(active){
          const a=t*1.9+x;
          face([[x,y,1],[x+Math.cos(a-.19)*1.38,y+Math.sin(a-.19)*1.38,.94],
            [x+Math.cos(a+.19)*1.38,y+Math.sin(a+.19)*1.38,1.13]],'#fff8ac7b');
          glow(x,y,1.03,1.08,'#ffe836',.74);glow(x,y,1,.41,cream,1);
        }
      }else{
        drum(x,y,.14,.38,.145,ink,T.post,ink,ink);
        drum(x,y,.241,.283,.097,T.trim,T.trim,ink,ink);
        drum(x,y,.52,.178,.277,T.light,T.light,white,ink);
        drum(x,y,.59,.273,.093,ink,T.trim,ink,ink);
        const a=start[2];
        face([[x-.128,y-.139,.609],[x+.126,y-.135,.609],[x+.13,y+.13,.609],[x-.131,y+.135,.609]],T.light);
        const d=dirs[a],f=dirs[1-a];
        line([[x+.13*d[0]+.176*f[0],y+.13*d[1]+.176*f[1],.63],[x+.365*d[0],y+.365*d[1],.63],[x+.13*d[0]-.176*f[0],y+.13*d[1]-.176*f[1],.63]],white,.054);
        glow(x,y,.39,.678,T.light,.47);
      }
    }

    // A little winged lamp mechanic follows the last mirror and hops at ignition.
    const kx=keeper.x,ky=keeper.y,km=Math.hypot(keeper.gx-kx,keeper.gy-ky),
      jump=reduced?0:.88*Math.sin(Math.PI*keeper.hop/.51)+(won()?Math.abs(Math.sin(t*5))*.32:0),
      kz=jump+.17+.042*Math.sin(t*4.3);
    floorZ=keeper.z;
    shade(kx+.064,ky+.019,.035,.225,.106,'#2219344e');
    c.save();
    // Passing over another prism must not hide its number or hit target.
    const [ux,uy]=project(kx,ky,kz+.42);
    for(const m of mirrors){
      const [px,py]=cameraPoint(m.x,m.y,heightAt(m.x,m.y)+.57);
      const d=Math.hypot((ux-px)/(.52*scale),(uy-py)/(.68*scale));
      c.globalAlpha=Math.min(c.globalAlpha,clamp(.32+(d-.63)*1.65,.32,1));
    }
    for(const i of [-1,1]){
      const swing=Math.sin(t*11)*Math.min(km*.17,.16);
      shade(kx+i*.107,ky+.043+i*swing,kz-.034,.08,.067,ink,ink);
      line([[kx+i*.089,ky,kz+.127],[kx+i*.119,ky+i*swing,kz-.026]],ink,.076);
      const span=won()?.49:.24+Math.sin(t*5)*.05;
      line([[kx+i*.148,ky,kz+.299],[kx+i*.264,ky,kz+span]],ink,.1);
      shade(kx+i*.262,ky+.02,kz+span,.078,.078,'#fff4cf',ink,1.35);
    }
    drum(kx,ky,kz+.34,.194,.281,gold,'#ffb633','#e06732',ink);
    drum(kx,ky,kz+.39,.189,.085,cream,'#ff5b4c','#973243',ink);
    const head=kz+.569;
    shade(kx,ky,head,.242,.226,'#ffc330',ink,1.67);
    shade(kx+.061,ky+.11,head,.205,.136,ink,ink);
    const blink=t%3.5<.118?.014:.054;
    for(const i of [-1,1])shade(kx+.067+i*.073,ky+.18,head+.024,.032,blink,'#8effff');
    drum(kx,ky,head+.155,.208,.061,'#ffe69a',gold,ink,ink);
    line([[kx,ky,head+.16],[kx,ky,head+.327]],ink,.032);
    const a=t*(km>.23?25:8);
    line([[kx+.258*Math.cos(a),ky+.258*Math.sin(a),head+.327],[kx-.258*Math.cos(a),ky-.258*Math.sin(a),head+.327]],ink,.037);
    shade(kx,ky,head+.35,.061,.043,'#f54c3e',ink);
    c.restore();floorZ=0;
    rail(border,-.58,border,rows-.42,Math.ceil(rows/1.62));
    rail(-.59,rows-.42,border,rows-.42,Math.ceil(cols/1.85));
    if(!reduced){
      for(const p of pulses){
        const k=1-p.life,d=(p.goal?1.38:.547)*k,f=Math.sin(Math.PI*k);
        const x=p.x+Math.cos(p.a)*d,y=p.y+Math.sin(p.a)*d,z=(p.goal?1.02:.53)*(1+f)+f*rnd(p.a)*.52;
        const [a,b]=project(x,y,z+heightAt(p.x,p.y)),size=(small?3.1:5)*p.life;
        c.save();c.translate(a,b);c.rotate(p.a+k*4);
        box(c,-size,-size*.56,2*size,size*1.12,1,[T.light,cream,gold,white][Math.floor(p.a*19)%4]);c.restore();
      }
      if(ice||lava)for(let i=0;i<67;i++){
        const y=((rnd(i+20)*h+t*(18+rnd(i)*35))%(h+20))-10;
        const x=rnd(i+16)*w+Math.sin(t*1.42+i)*17;
        oval(c,x,lava?h-y:y,1.08+rnd(i)*2.15,1.52+rnd(i)*1.98,ice?'#ffffffb9':'#ffda70c9');
      }
      if(!lava&&!sky)for(let i=0;i<3;i++){
        const x=w+40-((t*46+225+27*i)%(w+150)),y=118+Math.sin(t+i)*8+i*13;
        const wing=6*Math.sin(t*6+i);
        path(c,[x-10,y+wing,x,y+2,x+10,y+wing-3],'#3d4a67b5',3.6);
        path(c,[x-10,y+wing-1,x,y,x+10,y+wing-4],white,2.4);
      }
    }
    // HUD is anchored in screen space, independent of camera pitch.
    const dark='#171935',panel='#16192eea';
    const text=(v,x,y,size,color=white,weight=680,align='center')=>label(c,v,x,y,size,color,weight,align);
    const badge=(x,y,a,b,r,fill,edge)=>{
      c.save();c.shadowColor='#10132743';c.shadowBlur=9;c.shadowOffsetY=4;
      box(c,x-a/2,y-b/2,a,b,r,fill,edge,1.25);c.restore();
    };
    const [map,...rest]=buttons(),[,mx0,my0,mw,mh]=map;
    badge(mx0,my0,mw,mh,16,panel,'#fff7');
    const startX=mx0-mw/2+7;
    box(c,startX,my0-mh/2+6,small?39:56,mh-12,11,gold);
    text('0'+(s.level+1),startX+(small?19.5:28),my0,small?17:21,dark,840);
    text(levels[s.level][0],startX+(small?49:74),my0,small?16:23,white,760,'left');
    text('⌄',mx0+mw/2-17,my0-3,17,'#d4def6');
    badge(startX+(small?44:61),my0+mh/2+21,small?96:132,29,13,cream);
    text(T.name,startX+(small?44:61),my0+mh/2+21,small?14:16,dark,800);
    badge(w-(small?116:159),my0,small?197:254,mh,16,panel,'#fff6');
    text('灯塔',w-(small?185:245),my0,small?14:17,'#b9deda');
    text(s.lit+'/'+s.total,w-(small?145:192),my0,small?18:23,white,780);
    path(c,[w-(small?116:155),my0-11,w-(small?116:155),my0+11],'#fff4',1.4);
    text('步数',w-(small?91:120),my0,small?14:17,'#b9deda');
    text(s.turns,w-(small?46:70),my0,small?19:24,gold,800);
    if(s.mode==='map'){
      box(c,0,0,w,h,0,'#10132ea7');
      badge(w/2,h/2+4,small?403:605,527,30,panel,'#fff5');
      text('灯 港 航 图',w/2,h/2-213,26,cream,800);
    }else if(won()){
      const top=small?h-191:h-141;
      badge(w/2,top+(small?52:32),small?398:460,small?161:145,25,panel,'#fff7');
      text(s.stars===3?'完美点亮':'灯塔已点亮',w/2-86,top-3,small?19:22,white,780);
      text('★'.repeat(s.stars)+'☆'.repeat(3-s.stars),w/2+78,top-3,25,gold);
      text('本次 '+s.turns+' 步     目标 '+s.par+' 步     最佳 '+s.best[s.level]+' 步',w/2,top+28,small?15:16,cream);
    }else{
      const tip1=s.mode==='lighting'?'航道已接通':s.hint!==-1?'转动 '+(s.hint+1)+' 号镜，沿光束继续':
        lift&&!s.open?'先点亮金旗塔，升起平台、放下闸门':
        lift&&s.open?'升降台已接通，继续引光到其他灯塔':
        !s.turns&&s.level===0?'点数字旋转镜面，让光束照到灯塔':
        mirrors.some(m=>m.split)?'粉钻是分光镜，直行与反射同时生效':'转动镜面，让光束照到灯塔';
      const tx=small?w/2:253,ty=h-(small?155:51);
      badge(tx,ty,small?377:443,48,17,panel,'#fff4');
      text(tip1,tx,ty,small?16:19);
      if(small)text('本关目标  '+s.par+' 步',w/2,153,17,dark,750);
    }
    for(const [id,x,y,a,b] of rest){
      const mapItem=typeof id==='number',open=!mapItem||id<=unlocked(),pressing=press?.which===id,
        active=id==='hint'||id==='next'||(mapItem&&s.level===id);
      const color=active?dark:open?white:'#a2a4ba';
      c.save();if(id==='undo'&&!history.length)c.globalAlpha=.52;
      badge(x,y,a,b,15,pressing?'#ffd96e':active?gold:mapItem?'#30324d':panel,'#fff5');
      if(mapItem){
        text((id+1)+'  '+levels[id][0],x,y-12,small?16:18,color);
        text(!open?'尚未解锁':s.best[id]?'最佳 '+s.best[id]+' 步':worlds[Math.floor(id/2)].name,x,y+13,14,color);
      }else{
        const title={reset:'重试',undo:'撤销',hint:'提示',next:s.level===levels.length-1?'回看航图':'下一关  →',map:'继续游戏'}[id];
        text(title,x,y,small?17:18,color,740);
      }
      c.restore();
    }
  }
  load(unlocked());resize(1280);
  return {get w(){return w;},get h(){return h;},state:s,get phaseSeconds(){return elapsed;},draw,resize,tick,down,move,up,key,mirrorPoint,buttons,
    hover(p){hot=hit(p);},blur(){press=null;hot=-1;},
    describe(){return levels[s.level][0]+'，第 '+(s.level+1)+' 关，'+s.turns+' 步，已点亮 '+s.lit+'/'+s.total+(lift?(s.open?'，升降台接通':'，等候金旗塔'):'')+
      (s.mode==='map'?'，选择关卡':won()?'，过关 '+s.stars+' 星':s.hint!==-1?'，请转 '+(s.hint+1)+' 号镜':'，当前 '+(s.selected+1)+' 号镜');}};
}
