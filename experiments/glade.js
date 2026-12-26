// A light keeper crosses a root bridge. The route and the net share world space.
function glade(store,reduced=false){
  const {sin,cos,hypot,atan2,abs,PI}=Math;
  const edge=424,base=674,top=178,foot=807;
  const pins=[[402,232],[625,298]],stake=[[396,368],[573,409]],lamp=[676,116];
  const s={
    get zone(){return s.y<=306?'树梢灯台':'引灯深林';},
    // Only an on-target beam picks out a knot. No ammunition or inventory.
    get inFlight(){return s.cast?.t>=.4?s.cast.i:-1;},
    get solved(){return 2-(s.knots&1)-(s.knots>>1);},
    get wisps(){return 2-s.solved-Number(s.cast?.t>=.4);},
    // The final three footfalls follow the centers of the shelf steps.
    get step(){return (666-s.y)/32;},
    get feet(){
      const walking=reduced?0:s.walk,stairs=smooth((306-s.y)/46);
      return [-1,1].map(side=>{
        const u=s.step+(side<0?1:0),phase=u-2*Math.floor((u+.31)/2);
        const swing=smooth((phase-.31)/1.38),planted=phase<=.31;
        const mark=666-(s.step-phase+2*swing)*32;
        return {side,planted,x:mix(s.x,road(mark),walking)+side*6,
          y:mix(s.y,mark,walking)+side*1.35,lift:sin(swing*PI)*(8+stairs*6)*walking};
      });
    }
  },history=[];
  let w,h,scale,small,press,held,clock,c,seed;
  function smooth(t){
    t=clamp(t,0,1);
    return t*t*(3-2*t);
  }
  // The same curved wood surface is used for footprints, collision and drawing.
  function road(y){
    return 331+318*smooth((690-y)/570)+108*smooth((y-673)/250)+8*sin(y/61);
  }
  function reset(){
    Object.assign(s,{mode:'play',knots:3,slack:[0,0],collapse:0,open:false,light:0,
      y:base,target:base,x:road(base),speed:0,facing:1,walk:0,cast:null,flash:[0,0],
      impact:0,misses:0,fizzle:null,note:'',cue:0,after:0,finish:false,trail:[],aim:null});
    history.length=0;
    press=held=null;
    clock=0;
  }
  function resize(width){
    small=width<660;
    w=small?430:900; h=small?720:900; scale=small?.67:1;
    press=null;
    s.aim=null;
  }
  const left=()=>small?128+123*smooth((604-s.y)/406):0;
  const upOffset=()=>small?104:0;
  const project=(x,y)=>[(x-left())*scale,(y+upOffset())*scale];
  const locate=p=>[p.x/scale+left(),p.y/scale-upOffset()];
  function note(text){
    s.note=text;s.cue=1.9;
  }
  function halt(){
    held=null;s.finish=false;s.speed=0;s.target=s.y;
  }
  function remember(){
    const prev=history.at(-1);
    if(prev&&prev.y===s.y&&prev.knots===s.knots&&prev.misses===s.misses)return;
    history.push({y:s.y,knots:s.knots,misses:s.misses,facing:s.facing});
    if(history.length>24)history.shift();
  }
  function undo(){
    const last=history.pop();
    if(!last){note('已在起点');return;}
    halt();
    s.y=s.target=last.y;s.x=road(s.y);
    s.knots=last.knots;s.misses=last.misses;s.facing=last.facing;s.cast=s.aim=s.fizzle=press=null;
    s.slack=[Number(!(s.knots&1)),Number(!(s.knots&2))];
    s.open=!s.knots;s.collapse=Number(s.open);
    s.impact=s.light=s.walk=0;s.flash=[0,0];s.trail=[];
    s.mode='play';note('已退回上一步');
  }
  function walk(y,finish=false){
    if(!held)remember();
    s.target=clamp(y,top,foot);s.finish=finish;
    s.cue=0;
  }
  function aimDirection(x,y){
    const dx=x-s.x,dy=y-s.y+49,len=Math.max(49,hypot(dx,dy));
    return [dx/len,dy/len];
  }
  function shoot(i,xy,drawn=false){
    if(s.mode!=='play')return;
    if(i>=0&&!(s.knots&(1<<i))){note(s.knots?'这里已松开，试试另一端':'网已收起，向上走');return;}
    if(s.cast){
      if(s.cast.i!==i&&i>=0)s.cast.next=i;
      return;
    }
    if(!s.knots){note('沿桥去点亮树灯');return;}
    halt();remember();s.facing=1;
    const target=xy||pins[i],dir=aimDirection(...target);
    s.cast={i,t:0,xy:target,dir,drawn,from:[s.x+17+21*dir[0],s.y-33+19*dir[1]]};
    s.cue=0;
  }
  function hit(p){
    const [x,y]=locate(p),r=small?48:37;
    if(s.mode==='won'&&abs(p.x-w/2)<82&&abs(p.y-h+62)<30)return 'again';
    if(p.x>w-(small?60:72)&&p.y<(small?62:72))return 'undo';
    if(s.mode!=='play')return '';
    if(s.knots)for(let i=0;i<2;i++)if(hypot(pins[i][0]-x,pins[i][1]-y)<r)return i;
    if(hypot(x-lamp[0],y-lamp[1])<r+20)return 'lamp';
    if(hypot(x-s.x-7,y-s.y+37)<r+5)return 'self';
    if(s.knots&&x>379&&x<636&&y>220&&y<399)return 'silk';
    return 'walk';
  }
  function down(p){
    if(press)return false;
    press={id:p.id,which:hit(p),x:p.x,y:p.y};
    if(press.which==='self'||typeof press.which==='number')halt();
    return true;
  }
  function move(p){
    if(press?.id!==p.id)return false;
    if(hypot(p.x-press.x,p.y-press.y)>8)press.drag=true;
    if(press.drag&&press.which==='self'&&s.knots)s.aim=locate(p);
    return true;
  }
  function up(p,cancelled){
    if(!press||p.id!==press.id)return false;
    const {which,drag}=press;
    press=s.aim=null;
    if(cancelled||p.x==null||p.y==null||p.x<0||p.x>w||p.y<0||p.y>h)return true;
    const now=hit(p),[x,y]=locate(p);
    if(drag&&which==='self'&&s.knots){
      if(typeof now==='number')shoot(now,null,true);
      else shoot(-1,[x,y],true);
    }else if(which===now&&!drag){
      if(which==='again')reset();
      else if(which==='undo')undo();
      else if(typeof which==='number')shoot(which);
      else if(which==='lamp')walk(top,true);
      else if(which==='silk')shoot(-1,[x,y]);
      else if(which==='walk')walk(y);
      else if(which==='self')note(s.knots?'从手灯拖到发光的丝结':'点桥面继续走');
    }else if(drag&&which==='walk'&&s.mode==='play')walk(y);
    return true;
  }
  function key(k,repeat=false){
    k=k.toLowerCase();
    if(k==='r'&&!repeat){reset();return true;}
    if(k==='z'&&!repeat){undo();return true;}
    if(k==='escape'){stop();return true;}
    if(s.mode==='won'&&(k==='enter'||k===' ')){if(!repeat)reset();return true;}
    if(s.mode!=='play')return false;
    const forward=['arrowup','arrowright','d','w'].includes(k);
    if(forward||['arrowleft','arrowdown','a','s'].includes(k)){
      if(!repeat){
        walk(forward?top:foot);
        held=k;
      }
    }else if(k==='1'||k==='2'){if(!repeat)shoot(+k-1);}
    else if(k===' '||k==='enter'){
      if(!repeat){
        if(s.knots)shoot(s.knots&1?0:1);
        else walk(top,true);
      }
    }else return false;
    return true;
  }
  function stop(){
    halt();press=s.aim=null;
    if(!s.cast)return;
    if(s.cast.t<.4)s.cast=null;
    else s.cast.next=null;
  }
  function release(k){
    if(k.toLowerCase()===held)halt();
  }
  function tick(dt){
    if(!dt)return false;
    const active=!!(s.cast||s.fizzle||s.impact||s.cue||s.slack.some((v,i)=>v<1&&!(s.knots&(1<<i)))||
      (!s.knots&&!s.open)||s.y!==s.target||s.walk||s.mode==='ignite'||s.finish||s.flash.some(Boolean));
    if(reduced&&!active)return false;
    if(!reduced)clock+=dt;
    s.cue=Math.max(0,s.cue-dt);
    s.impact=Math.max(0,s.impact-dt);
    for(let i=0;i<2;i++){
      if(!(s.knots&(1<<i)))s.slack[i]=Math.min(1,s.slack[i]+dt*(reduced?24:1.9));
      s.flash[i]=Math.max(0,s.flash[i]-dt);
    }
    if(s.fizzle&&(s.fizzle.t+=dt)>.49)s.fizzle=null;
    if(s.cast){
      const shot=s.cast;
      shot.t+=dt*(reduced?25:2);
      if(shot.t>=1){
        if(shot.i>=0){
          s.knots&=~(1<<shot.i);s.flash[shot.i]=reduced?0:.66;
        }else{
          const [x,y]=shot.xy;
          s.misses++;
          if(!reduced)s.fizzle={x,y,t:0};
          if(x>385&&x<630&&y>223&&y<406)s.impact=.52;
          note('光散了，要照准网边亮结');
        }
        s.cast=null;
        if(shot.next!=null)shoot(shot.next);
      }
    }
    if(!s.knots&&!s.open){
      s.collapse=Math.min(1,s.collapse+dt*(reduced?24:1.65));
      if(s.collapse===1)s.open=true;
    }
    const dy=s.target-s.y;
    if(dy&&!s.cast&&s.mode==='play'){
      s.speed=Math.min(174,s.speed+dt*1520);
      s.facing=dy<0?1:-1;
      const lastStep=Math.floor(s.step*s.facing+.31);
      s.y+=Math.sign(dy)*Math.min(abs(dy),dt*s.speed);
      if(!s.open&&s.y<edge){
        s.y=edge;s.speed=0;
        if(s.knots){
          halt();s.impact=.64;
          note(s.knots===3?'丝网拦路，点亮两端的结':'还有一端没松开');
        }
      }
      s.x=road(s.y);
      const landed=Math.floor(s.step*s.facing+.31);
      if(!reduced&&landed!==lastStep){
        const y=666-landed*s.facing*32,side=landed%2?-1:1;
        s.trail.push([road(y)+side*6,y+side*1.35,1]);
      }
    }
    if(s.y===s.target)s.speed=0;
    s.walk=clamp(s.walk+(s.speed?1:-1)*dt*8,0,1);
    for(const q of s.trail)q[2]-=dt;
    if(s.trail[0]?.[2]<=0)s.trail.shift();
    if(s.y===top&&s.finish&&s.open){
      s.finish=false;s.mode='ignite';s.facing=1;
    }
    if(s.mode==='ignite'){
      s.light=Math.min(1,s.light+dt*(reduced?12:1.18));
      if(s.light===1){s.mode='won';s.after=0;held=null;}
    }
    if(s.mode==='won')s.after+=dt;
    return true;
  }
  function replay(f){
    const tap=([x,y])=>{const p={x,y,id:1};down(p);up(p);};
    if(f===93)tap(project(...pins[0]));
    if(f===217)tap(project(...pins[1]));
    if(f===347)tap(project(road(top),top+8));
    if(f===548)tap(project(...lamp));
    return f>=654;
  }

  // Seeded brushwork is drawn once. Actors, shadows, silk and pools of light stay live.
  const rnd=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const rand=(a,b)=>mix(a,b,rnd());
  const pick=arr=>arr[Math.floor(arr.length*rnd())];
  const poly=(fill,...pts)=>path(c,pts,null,1,fill);
  const line=(color,width,...pts)=>path(c,pts,color,width);
  function curve(col,width,x,y,b,d,u,v){
    c.beginPath();c.moveTo(x,y);c.quadraticCurveTo(b,d,u,v);
    c.lineWidth=width;c.strokeStyle=col;c.stroke();
  }
  function glow(x,y,rx,ry,color,mid){
    c.save();c.translate(x,y);c.scale(rx,ry);
    const g=c.createRadialGradient(0,0,0,0,0,1);
    g.addColorStop(0,color);if(mid)g.addColorStop(.48,mid);g.addColorStop(1,(mid||color).slice(0,7)+'00');
    c.fillStyle=g;c.fillRect(-1,-1,2,2);c.restore();
  }
  function leaf(x,y,len,angle,width,col,vein){
    const a=cos(angle)*len,b=sin(angle)*len,u=sin(angle)*width,v=cos(angle)*width;
    poly(col,x,y,x+a*.38+u,y+b*.38-v,x+a*.73+u*.75,y+b*.73-v*.75,
      x+a,y+b,x+a*.48-u*.71,y+b*.48+v*.71);
    if(vein)poly(vein,x,y,x+a*.36-u*.64,y+b*.36+v*.64,x+a,y+b);
  }
  function fern(x,y,size,palette,lean=0){
    for(let j=-3;j<=3;j++){
      const a=j*.485+lean,L=size*rand(.68,1.06)*(1-.06*abs(j));
      const dx=sin(a)*L,dy=-cos(a*.66)*L;
      const px=t=>x+dx*(.32*t+.68*t*t),py=t=>y+dy*(1.6*t-.63*t*t)+t*t*abs(dx)*.56;
      curve(palette[1],size*.017,x,y,x+dx*.16,y+dy*.8,px(1),py(1));
      for(let n=2;n<=10;n++){
        const t=n*.094,len=L*(.047+.162*sin(t*PI))*rand(.83,1.17);
        const dir=atan2(py(t+.05)-py(t),px(t+.05)-px(t));
        for(const sign of [-1,1])
          leaf(px(t),py(t),len,dir+sign*(1.32-.77*t),len*.21,pick(palette),palette[0]);
      }
    }
  }
  function rosette(x,y,size,colors){
    for(let i=0;i<9;i++){
      const a=i*2.4,L=rand(.6,1.15)*size;
      leaf(x,y,L,atan2(sin(a)*.57-.48,cos(a)),L*rand(.12,.29),pick(colors),colors[0]);
    }
  }
  const pine=['#13292c','#183c3e','#244948','#32585a','#456666'];
  const mint=['#244145','#3f615d','#4b7b6b','#769684','#9db9a2'];
  const shade=['#0a1521','#102537','#1a3241','#213a49','#2d4651'];
  function moss(x,y,r,palette){
    for(let pass=0;pass<3;pass++){
      for(let j=0;j<r*.57;j++){
        const dx=rand(-1,1),dy=rand(-1,1),a=rand(.13,.36)*r;
        const u=x+dx*r,v=y+(dy*(1-abs(dx))*.51+.27-pass*.21)*r;
        const color=palette[Math.min(palette.length-1,Math.floor(rand(0,2.5))+pass)];
        poly(color,u-a*.9,v+a*.18,u-a*.48,v-a*.33,u+a*.32,v-a*.44,
          u+a,v-a*.05,u+a*.43,v+a*.29,u-a*.51,v+a*.45);
        if(j%5===0)line(palette[pass+2],.8,u-a*.56,v-a*.3,u+a*.29,v-a*.42);
      }
    }
  }
  function trunk(x,b,w,near){
    const rows=[],slant=rand(-.22,.22);
    for(let j=0;j<=15;j++){
      const y=mix(b,-150,j/15),r=w*(1+.76*Math.exp(-j*.96)+rand(-.067,.046));
      rows.push([x+(b-y)*slant+sin(j*.51+x)*w*.08,y,r]);
    }
    const get=(i,a)=>[rows[i][0]+rows[i][2]*a,rows[i][1]];
    const cols=near?['#0b1424','#101a2b','#121c2c','#182333','#212d3b','#253544']:
      ['#132433','#182a39','#203241','#263b49','#2a4351','#30505b'];
    const pts=[...rows.flatMap((_,i)=>get(i,-1)),...rows.flatMap((_,i)=>get(15-i,1))];
    poly(cols[0],...pts);
    c.save();c.clip();
    for(let i=0;i<11;i++){
      const side=-1+.18*i;
      const tone=Math.round(1.5+1.53*cos(side*3+1)+rnd());
      const left=rows.flatMap((_,j)=>get(j,side+rand(-.045,.045)));
      const right=rows.flatMap((_,j)=>get(15-j,side+rand(.17,.28)));
      poly(cols[tone],...left,...right);
    }
    for(let i=0;i<w*1.35;i++){
      const t=rand(-1,1),j=Math.floor(rand(0,13)),a=rand(.015,.11);
      poly(pick(['#263a4457','#999db008','#0007162e','#0107154f']),...get(j,t),...get(j+1,t+a*.8),
        ...get(j+3,t+a*.67),...get(j+1,t-a*.11));
      if(rnd()>.86)line('#5264722b',rand(.6,1.5),...get(j,t),...get(j+1,t+a*.63));
    }
    c.restore();
    for(const side of [-1,1]){
      const u=x+side*w*.8;
      poly(cols[1],u,b-w*1.9,u+w*.54*side,b-42,u+w*1.59*side,b+12,u,b);
      poly(cols[3],u,b-w*1.9,u+w*.53*side,b-38,u+w*1.5*side,b+11,u+w*.29*side,b-21);
    }
    for(let i=0;i<w*.075;i++)moss(x+rand(-w*1.4,w*1.4),b-rand(0,66),rand(18,54),rnd()<.45?shade:pine);
  }
  function rock(x,y,r,lit=false){
    c.save();c.translate(x,y);c.scale(r,r);
    const edge=lit?'#718ba0':'#405365',top=lit?'#90aabd':'#405369';
    glow(0,.21,1.48,.67,'#010819cf');
    poly('#162435',-1,-.44,-.74,-.93,-.21,-1.11,.51,-.99,.92,-.56,1,-.13,.63,.29,-.34,.38,-.89,.12);
    poly('#2d3b54',-.34,.38,-.26,-.31,.37,-.46,.92,-.56,1,-.13,.63,.29);
    poly('#394964',-.9,.08,-1,-.44,-.26,-.31,-.33,.31);
    poly('#455a73',-.95,-.39,-.73,-.93,-.21,-1.11,.51,-.99,.92,-.56,.35,-.32,-.48,-.26);
    poly(edge,.38,-.39,.91,-.55,.46,-.97,-.31,-.84,-.67,-.63);
    poly(top,-.87,-.6,-.72,-.94,-.23,-1.13,.45,-.97,.08,-.71,-.33,-.46);
    if(lit){
      poly('#bad7ff',-.95,-.5,-.77,-.9,-.48,-1.04,-.22,-1.07,.26,-.99,.41,-1,.68,-.73,.37,-.49,.02,-.44,-.28,-.18,-.61,-.28);
      poly('#d4ebff',-.9,-.65,-.78,-.9,-.52,-.99,-.39,-.78,-.42,-.52,-.63,-.39);
      poly('#607798',-.74,-.96,-.61,-.98,-.19,-.54,.13,-.49,.19,-.39,-.18,-.41,-.34,-.58);
      poly('#4a6081',-.23,-.72,.09,-.87,.2,-.81,.04,-.72);
      poly('#536b87',.34,-.69,.46,-.66,.59,-.72,.5,-.59,.23,-.54);
    }
    for(let j=0;j<24;j++){
      const u=rand(-.78,.79),v=rand(-.88,-.01);
      line(rnd()<.44?'#0b152845':'#a8ced52a',rand(.008,.024),u,v,u+rand(.03,.12),v+rand(-.04,.04));
    }
    c.restore();
  }
  function mushroom(x,y,r,lit){
    c.save();c.translate(x,y);c.scale(r,r);c.rotate(rand(-.3,.3));
    const high=rand(1.17,2.04);
    glow(0,-high+.12,2.1,1.93,lit?'#a1eaff35':'#56849b18');
    const mid=lit?'#90b4c4':'#506b84';
    curve('#263448',.35,0,0,-.18,-high*.42,0,-high);
    curve(mid,.17,-.11,0,-.29,-high*.58,-.11,-high);
    c.translate(0,-high);
    oval(c,0,.03,1,.32,'#495f74');
    for(let j=-4;j<=4;j++)line(mid,.036,0,.08,j*.22,.18-abs(j)*.05);
    const g=ramp(c,-.89,1,lit?['#fcfff5','#cce1eb','#9ac3d4']:['#8faabd','#7089a5','#3f586f']);
    c.beginPath();c.moveTo(-1,.04);c.bezierCurveTo(-.98,-.98,.64,-1.32,1,.04);
    c.quadraticCurveTo(.03,-.16,-1,.04);c.fillStyle=g;c.fill();
    curve(lit?'#e0fcff':'#91b3be',.055,-.93,-.16,-.53,-.96,.3,-.71);
    for(let j=0;j<5;j++)oval(c,rand(-.55,.62),rand(-.51,-.21),.088,.057,lit?'#f5ffffbe':'#88a7c4a1');
    c.restore();
  }
  function grove(){
    c.fillStyle=ramp(c,-120,1100,['#18273a','#314b59','#142534','#0c1828','#1c2a35']);
    c.fillRect(0,-120,900,1100);
    for(let i=0;i<20;i++)trunk(i*49,rand(209,420),rand(11,37),false);
    glow(210,140,320,413,'#779baa68');
    for(const a of [[26,421,68],[189,307,47],[348,432,61],[510,380,109],[748,373,124],[952,332,72],
      [75,378,54],[282,409,62]])trunk(...a,true);
    for(let i=0;i<19;i++){
      const x=rand(0,930),y=rand(-64,195),a=rand(-.6,.6);
      if(x>368&&x<701)continue;
      curve('#152d35',rand(1,3),x,-128,x-42,y*.4,x+a*97,y);
      for(let j=0;j<11;j++){
        const t=j/11;
        leaf(x*(1-t)**2+(x-42)*2*t*(1-t)+(x+a*97)*t*t,
          -128*(1-t)**2+y*.8*t*(1-t)+t*t*y,rand(9,21),rand(.25,2.41),5,pick(pine));
      }
    }
    for(let x=0;x<940;x+=17){
      const y=rand(-98,-49);
      moss(x,y,rand(23,83),shade);rosette(x,y+19,rand(42,116),shade);
    }
    // A break in the canopy, with two bands interrupted by leaves and trunks.
    for(let j=0;j<18;j++){
      const x=rand(146,347),r=rand(6,72);
      poly(ramp(c,-106,558,['#97c6dc04','#a1d9f20a','#82b7ce06','#d0edff00']),
        x,-106,x+r,-106,x+r-178,452,x-197,452);
    }
    const soil=ramp(c,345,606,['#1c2a31','#152330','#121e2b','#1c2a32','#101e29']);
    poly(soil,0,362,133,399,258,396,416,476,712,339,900,317,912,987,-25,986);
    for(let i=0;i<700;i++){
      const x=rand(-30,947),y=rand(369,984);
      if(y<430&&x>241&&x<640)continue;
      const a=rand(3,52),b=rand(4,29);
      poly(pick(['#3f55542d','#3044483c','#0a1b2987','#46645d22']),x-a,y+b*.44,x-a*.31,y-b,x+a,y-b*.65,x+a*.44,y+b*.39);
    }
    // Fork of the forest path and worn stones, below the raised crossing.
    const bank=(x,y)=>Math.min(abs(y-(482+.53*x)),abs(x-road(y)));
    poly('#443e39',-11,403,71,432,155,502,247,534,357,591,369,705,217,648,85,550,-11,533);
    const sides=[[],[]];
    for(let y=584;y<=1000;y+=9){
      const x=road(y);
      sides[0].push(x-rand(53,77),y);sides[1].unshift(x+rand(56,81),y);
    }
    poly(ramp(c,607,338,['#302e31','#454039','#594b42','#473e39','#302f2f']),...sides.flat());
    for(let j=0;j<690;j++){
      const x=rand(-10,558),y=rand(442,978);
      if(bank(x,y)>65)continue;
      const a=rand(2,21),b=rand(2,10);
      poly(pick(['#c6a8831c','#ae92782a','#221f2c37','#1c212c2b','#97877427']),
        x-a,y,x+a*.17,y-b,x+a,y-1,x+a*.74,y+b*.66,x-a*.36,y+b*.83);
      if(rnd()<.41)line('#af936b61',rand(.6,1.7),x,y,x+rand(2,6),y-.6);
    }
    for(let i=0;i<170;i++){
      const x=rand(0,924),y=rand(380,953);
      if(bank(x,y)<66||x>390&&x<639&&y<465)continue;
      if(i%6===0)rock(x,y,rand(16,57));
      else moss(x,y,rand(17,56),pick([pine,shade,shade,pine]));
    }
    for(let i=0;i<140;i++){
      const x=rand(-22,925),y=rand(346,940);
      if(bank(x,y)<75||x>381&&x<634&&y<468)continue;
      rosette(x,y,rand(11,46),pick([shade,pine,pine,mint]));
    }
    for(const [x,y,size] of [[143,412,101],[224,426,71],[311,478,84],[38,590,46],[65,643,87],
      [223,703,65],[612,523,69],[824,447,113],[880,782,94],[586,764,51],[669,902,102],[186,825,41]]){
      fern(x,y,size,x>729||x<214?mint:pine,.17);
    }
    rock(757,572,75,true);
    rock(684,588,38);rock(826,571,31);
    for(const [x,y,r] of [[721,497,28],[755,486,23],[791,512,22],[702,566,28],[824,585,33],[708,617,27]])
      moss(x,y,r,pine);
    rosette(717,480,35,mint);
    for(let j=0;j<10;j++)leaf(721,476,rand(12,22),j*2.4,6,pick(['#c0c6ef','#8397c8','#7088b4']),'#536b94');
    for(let j=0;j<60;j++){
      const x=rand(417,850),y=rand(584,885);
      if(abs(x-road(y))<74)continue;
      const t=rand(9,41);
      line('#597764',1,x,y,x+t*.11,y-t);
      for(let i=0;i<3;i++)leaf(x,y-t*i*.28,t*.37,-.78+(i%2)*-1.68,3,pick(mint));
      if(j%2===0)oval(c,x+t*.11,y-t,1.7,3,pick(['#bfbc80','#b1b89b','#7db09d']));
    }
    for(const [x,y,r,lit] of [[210,481,15,1],[190,486,10],[233,499,7,1],[53,391,24],[75,402,12],
      [553,645,16],[578,640,25],[612,651,17,1],[785,662,33,1],[832,656,19,1],[743,675,19],
      [846,683,13,1],[871,661,26],[751,692,10,1],[667,661,20],[683,672,13,1],[575,764,17],
      [595,778,11,1],[559,792,27],[536,800,12],[581,830,18],[610,846,23,1],[653,891,12,1],
      [247,827,16,1],[273,834,10,1],[305,922,22],[329,903,13,1]])mushroom(x,y,r,lit);
    for(const [x,y,r] of [[153,425,110],[253,814,115],[742,529,162],[853,686,136]])
      glow(x,y,r,r*.91,'#85d9ff20');
    for(const [x,y] of [[121,461],[240,864]]){
      glow(x+7,y,98,49,'#deffe252');
      glow(x+13,y-58,87,89,'#b1e8fb1e');
      curve('#0a1d2a',8,x,y,x-16,y-133,x+18,y-101);
      curve('#45666a',4,x-1,y,x-16,y-133,x+18,y-101);
      curve('#9bcbc4',1,x-3,y,x-18,y-133,x+17,y-102);
      for(let i=0;i<6;i++)leaf(x,y-6-i*9,rand(11,33),i%2?-.56:-2.5,6,pick(mint));
      rosette(x,y,22,pine);
      line('#91babb',1,x+18,y-101,x+18,y-85);
    }
  }
  // The worn outer planks wander a little. Light and timber use the very same contour.
  const board=(y,a=0,tilt=0)=>{
    const cut=2.4*sin(y*.072+a*2.2)+1.7*sin(y*.183-a)+1.1*cos(y*.33+a*4);
    return [road(y)+a*(71+4*smooth((300-y)/75)+a*a*cut),y+a*(17+tilt)];
  };
  const braces=[[469,2],[543,-3],[604,3]];
  const landings=Array.from({length:8},(_,i)=>{
    const y=252-i*30;
    return {x:road(y)+i*8+sin(i*7)*4,y,r:100-i*3+sin(i*11)*5,tilt:.27+.047*sin(i*4)};
  });
  function landing(r){
    c.beginPath();c.moveTo(-r-2,-35);c.lineTo(r,-32);
    c.bezierCurveTo(r+31,-4,r-14,13,11,14);
    c.quadraticCurveTo(-r-35,7,-r-2,-35);
  }
  function bridge(){
    const strip=(a,b,y1,y2,col)=>{
      const pts=[];
      for(let y=y1;y<y2;y+=7)pts.push(...board(y,a));
      pts.push(...board(y2,a),...board(y2,b));
      for(let y=y2-7;y>y1;y-=7)pts.push(...board(y,b));
      poly(col,...pts,...board(y1,b));
    };
    strip(.54,1.34,123,625,'#0a1120c5');
    strip(-1.19,1.11,105,637,'#08111c');
    strip(-1.14,1.07,122,629,'#20202c');
    strip(-1.04,1.04,124,620,ramp(c,145,497,['#443138','#1e232f','#181d2a','#444250','#5d5354','#53483d']));
    for(const a of [-1,-.89,-.52,-.18,.11,.47,.83,1]){
      const b=a+rand(.01,.028);
      strip(a,b,166,620,'#070c1b76');
      strip(b,b+.014,192,601,'#c6bcc422');
    }
    for(let i=0;i<1103;i++){
      const a=rand(-1,1),y=rand(173,611),b=a+rand(-.026,.026);
      const ln=Math.min(616-y,rand(4,65));
      const tint=y>406?['#0707142b','#d1bec91c','#efd4b529','#2023343a']:['#14142355','#01051218','#8e819016'];
      poly(pick(tint),...board(y,a),...board(y+ln*.43,b-.016),...board(y+ln,b),
        ...board(y+ln*.54,b+rand(0,.047)));
    }
    for(const i of [-1,1]){
      strip(i,i*1.113,165,610,'#231f29');
      strip(i,i*1.055,165,615,ramp(c,224,407,['#373341','#2c2a36','#514943','#453b32']));
    }
    for(const [y,tilt] of braces){
      const [x0,y0]=board(y,-1,tilt),[x1,y1]=board(y,1,tilt);
      line('#211f2c',7,x0,y0,x1,y1);
      line('#695e57',6,x0,y0-3,x1,y1-3);
      line('#a08b7277',1.6,x0,y0-6,x1,y1-6);
      for(const a of [-.88,.88]){
        const [u,v]=board(y,a,tilt);
        oval(c,u,v-3,2.5,1.6,'#332e35','#998470',.7);
      }
    }
    for(const [y,d,len] of [[344,1,13],[425,-1,9],[441,-1,16],[493,1,24],[556,-1,9],[582,1,13],[612,-1,18]]){
      poly('#121925',...board(y,d*1.16),...board(y+len*.35,d*.96),...board(y+len*.91,d*1.08),...board(y+len,d*1.13));
      line('#9b846e80',1.5,...board(y+len*.35,d*.96),...board(y+len,d*1.08));
    }
    // Curved, overhanging shelf steps at the other end of the bridge.
    for(const [i,{x,y,r,tilt}] of landings.entries()){
      c.save();c.translate(x,y);c.rotate(tilt);
      c.beginPath();c.moveTo(-r,-27);c.lineTo(r,-23);c.bezierCurveTo(r+39,6,r-23,24,11,24);
      c.quadraticCurveTo(-r-33,16,-r,-27);c.fillStyle='#17151d';c.fill();
      landing(r);
      c.fillStyle=i>4?'#1c2030':i%2?'#2b2433':'#27212e';c.fill();
      c.strokeStyle=i>4?'#34343f':'#4d4550';c.lineWidth=5;c.stroke();
      curve('#68535c',1.5,-r+13,-8,-11,28,r-3,-3);
      for(let j=0;j<26;j++){
        const a=rand(-r+12,r-12),b=rand(-24,-3);
        line(pick(['#230e2341','#b7856733']),rand(.7,3),a,b,a+rand(-6,9),b+rand(4,11));
      }
      c.restore();
    }
    poly('#0c12256c',503,-112,866,-112,698,137,590,137,639,111,602,103,660,53,626,43);
    for(const [x,y,r] of [[747,199,31],[769,186,38],[800,178,46],[567,155,28],[552,170,24],
      [301,526,24],[296,543,19],[283,572,23],[443,603,25],[411,628,23],[396,638,17]])
      moss(x,y,r,pick([pine,shade]));
    for(const [x,y,r] of [[389,418,23],[582,439,19],[438,602,31],[251,643,25],[750,178,39],[791,182,53]])
      rosette(x,y,r,pine);
    for(const [x,y,r] of [[422,637,10],[442,627,7],[413,637,6],[793,169,17],[771,178,10]])mushroom(x,y,r,false);
    for(const side of [0,1]){
      const [x,y]=stake[side],[u,v]=pins[side],dir=side?1:-1;
      const px=x+dir*20;
      glow(x,y,32,17,'#08091799');
      poly('#0f1423',px-16,y+4,px-12,y-68,u-6,v-24,u+5,v-28,u+9,v-6,px+13,y-61,px+18,y-3);
      poly('#24303b',px-12,y+2,px-9,y-52,u-5,v-24,u+5,v-28,px+6,y-62,px+4,y-2);
      line('#4a5152',2.2,px-11,y-4,px-10,y-66,u-6,v-22);
      line('#746857',2,px+3,y-67,u+5,v-27);
      for(let i=0;i<3;i++)line('#57594d',2.7,px-13,y-21-i*5,px+12,y-14-i*6);
      for(let i=0;i<7;i++)leaf(px,y-28-i*9,rand(12,32),i%2?-.74:-2.12,4,pick(pine));
      line('#57594d',3,x,y-10,px,y-42);
      moss(px,y+3,19,pine);
    }
    // Ambient pools, including the sharp strip of blue light on the lower planks.
    strip(-1.04,.97,413,589,ramp(c,402,174,['#9bace421','#aabade0b','#e6ecff00']));
    for(let j=0;j<288;j++){
      const x=rand(0,900),y=rand(434,983),z=rand(1.3,6.7);
      if(abs(x-road(y))<69&&y<615)continue;
      leaf(x,y,z*1.7,rand(0,PI),z*.37,pick(['#8598826b','#aac7b466','#a38b666b','#63797c3b']));
    }
  }
  function createLand(ctx){
    const make=(width,height)=>typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(width,height):
      typeof document==='undefined'?new ctx.canvas.constructor(width,height):Object.assign(document.createElement('canvas'),{width,height});
    seed=9815604;
    const land=make(900,1100);
    c=land.getContext('2d');
    c.lineJoin=c.lineCap='round';c.translate(0,120);
    grove();bridge();
    // Dappled light breaks up the edges of the trail, leaving a dark bank behind the silk.
    for(const [x,y,r] of [[42,481,71],[173,509,46],[129,547,31],[334,752,23],[401,827,58],[472,899,38]]){
      for(let n=0;n<27;n++){
        const u=x+rand(-r,r),v=y+rand(-r*.55,r*.55);
        leaf(u,v,rand(9,37),rand(-.38,.64),rand(4,10),pick(['#d2af6e35','#d7d5b827','#130f222c','#1f1f3062']));
      }
    }
    for(const [x,y,size] of [[141,351,102],[194,386,122],[233,370,66],[275,462,69],[93,779,97],[879,336,83]]){
      c.save();c.translate(x,y);c.scale(.83,1.15);
      for(let j=0;j<11;j++){
        const u=j/10,a=size*(.07+u*.17);
        moss(-size*.17*(1-u)+sin(j*5)*5,-size*(1-u),a,x>150?pine:shade);
      }
      c.restore();
    }
    for(const [x,y,r] of [[32,440,44],[90,477,24],[204,528,27],[131,521,17],[272,682,24],
      [337,788,33],[197,826,31],[498,866,19],[555,716,27],[835,798,32],[799,767,15],[732,884,31]]){
      rosette(x,y,r,mint);
      for(let j=0;j<5;j++){
        const u=x+rand(-r,r),v=y+rand(-13,12),t=rand(14,33);
        leaf(u,v,t,rand(-2.4,-.74),rand(1,3),pick(mint));
      }
    }
    for(let n=0;n<54;n++){
      const x=rand(448,873),y=rand(685,902),r=rand(2,6);
      if(abs(x-road(y))>63)rosette(x,y,r*2,pick([pine,mint]));
    }
    glow(756,813,222,164,'#a3d4c233');
    glow(332,887,141,134,'#bfdebc30');
    // A single, deterministic layer of stippled pigment ties together stone, leaf and timber.
    const paint=c.getImageData(0,0,900,1100),rgba=paint.data;
    for(let i=0;i<rgba.length;i+=4){
      const grain=(rnd()+rnd()-1)*(4+Math.min(18,rgba[i+1]*.18));
      rgba[i]+=grain;rgba[i+1]+=grain;rgba[i+2]+=grain*1.12;
    }
    c.putImageData(paint,0,0);
    const front=make(900,320);
    c=front.getContext('2d');c.lineJoin=c.lineCap='round';c.translate(0,-660);
    for(const [x,y,r] of [[12,905,154],[63,898,79],[157,968,112],[643,960,105],[879,909,138],[911,782,92]]){
      fern(x,y,r,shade,.43);rosette(x,y+26,r*.86,shade);
    }
    for(let j=0;j<40;j++){
      const x=rand(-80,946);
      if(abs(x-436)<116)continue;
      moss(x,rand(912,981),rand(36,64),shade);
    }
    mushroom(93,945,37,false);mushroom(131,949,21,false);
    // Keep the overhanging leaves in front of the reflected light from the steps.
    const boughs=make(405,260);
    c=boughs.getContext('2d');c.translate(-475,29);c.lineCap='round';
    for(const [x,y,d] of [[844,-7,-1],[515,32,1]]){
      curve('#0b1929',13,x,y,x+d*72,y+38,x+d*97,y+116);
      curve('#253846',2.5,x,y+1,x+d*72,y+39,x+d*97,y+117);
      for(let i=0;i<24;i++){
        const t=i/24,u=x+d*t*(144-47*t),v=y+76*t+40*t*t;
        leaf(u,v,rand(11,36),rand(.4,2.7),rand(5,13),pick(shade),shade[0]);
      }
    }
    for(const [x,y,r] of [[537,156,25],[569,149,22],[557,177,17],[753,187,30],[772,160,24],[798,183,44]])
      moss(x,y,r,pine);
    c=ctx;
    return {land,front,boughs};
  }
  function firefly(x,y,r,bright=false){
    glow(x,y,r*5,r*5,bright?'#c7efff99':'#e6ff8469');
    oval(c,x,y,r,r,bright?'#f8ffff':'#ebffb4');
  }
  function silk(){
    const collapse=smooth(s.collapse);
    const q=s.slack.map(v=>smooth(v)+(reduced?0:sin(v*PI*3)*v*(1-v)*.42));
    const tense=reduced?0:s.impact*sin(s.impact*42);
    const gap=[
      [mix(pins[0][0],481,q[0]),mix(pins[0][1],321,q[0])],
      [mix(pins[1][0],562,q[1]),mix(pins[1][1],355,q[1])],
      [stake[1][0]-15*q[1],stake[1][1]-10],
      [stake[0][0]+18*q[0],stake[0][1]-10]
    ];
    const uv=(u,v)=>{
      const x=mix(mix(gap[0][0],gap[1][0],u),mix(gap[3][0],gap[2][0],u),v);
      const y=mix(mix(gap[0][1],gap[1][1],u),mix(gap[3][1],gap[2][1],u),v);
      return [mix(x,mix(417,556,u),collapse)+sin(v*PI)*sin(u*PI)*tense*16,
        mix(y,mix(364,396,u),collapse)+(1-collapse)*sin(u*PI)*(13-19*v+13*tense)];
    };
    const center=uv(.44,.53);
    const spokes=[];
    for(let i=0;i<24;i++){
      const a=i%6?(i%6+.29*sin(i*7.14))/6:0;
      const b=i<6?uv(a,0):i<12?uv(1,a):i<18?uv(1-a,1):uv(0,1-a);
      spokes.push(b);
    }
    const tone=s.impact&&s.knots?'#d2f5ff':'#809fdf';
    if(!s.open){
      c.save();
      c.globalAlpha=1-collapse*.87;
      glow(...center,86,69-56*collapse,'#779fff57');
      const point=(j,t)=>[mix(center[0],spokes[j][0],t)+sin(j*9+t*3)*1.7,
        mix(center[1],spokes[j][1],t)+(1-collapse)*(sin(j*7+t*11)*1.8+sin(t*PI)*2)];
      for(let j=0;j<24;j++){
        const [u,v]=point(j,.5);
        curve(j%6?'#829eddc4':'#adcbf9',j%6?.68:1.34,...center,u,v+2,...spokes[j]);
        if(j%3===0)oval(c,...point(j,(clock*.34+j*.137)%1),1.3,1.3,'#f8ffff');
      }
      for(let i=1;i<=10;i++){
        const t=(i/10)**1.21,k=i===10?.8:.94;
        const ring=spokes.map((_,j)=>point(j,t*(.972+.038*sin(j*17+i*4))));
        c.beginPath();
        for(let j=0;j<24;j++){
          if(i>=8&&(j===9||j===17)||i===9&&j%6===0||i===7&&j===3)continue;
          const [x,y]=ring[j],[u,v]=ring[(j+1)%24];
          c.moveTo(x,y);c.quadraticCurveTo(mix(center[0],(x+u)/2,k),mix(center[1],(y+v)/2,k),u,v);
          if((i+j)%3!==1){
            c.fillStyle=(i*j)%5?'#a1bffa':'#e2f4ff';
            c.fillRect(x-.79,y-.79,1.6,1.6);
          }
        }
        c.strokeStyle=i===10?'#94aae29b':'#778fd782';c.lineWidth=i===10?1.1:.78;c.stroke();
      }
      glow(...center,29,22,'#c6e3ff93');
      if(s.impact)for(let j=0;j<6;j++)
        line(tone,.7,...spokes[j*4],...center);
      c.restore();
    }
    if(s.collapse){
      const y=362+abs(sin(s.collapse*PI*2))*(1-collapse)*9;
      if(!s.open||s.y>=330){
        for(let i=0;i<47;i++){
          const t=i/46;
          oval(c,415+t*141+sin(i)*5,mix(y,397,t)+sin(i*16)*2,1.3,.68,'#92aee680');
        }
      }
      if(!reduced&&s.collapse<1){
        const t=s.collapse;
        for(let i=0;i<66;i++){
          const x=505+sin(i*4)*(74+t*30),v=353+cos(i*21)*(58-t*25)+24*t;
          oval(c,x,v,1.56*(1-t),1.92*(1-t),'#bacfff');
        }
      }
    }
    for(let i=0;i<2;i++){
      const [x,y]=pins[i],a=s.flash[i]/.66;
      if(s.knots&(1<<i)){
        const focus=s.aim&&hypot(x-s.aim[0],y-s.aim[1])<(small?48:37)||press?.which===i||s.inFlight===i;
        const pulse=sin(clock*3.8+i*PI),r=focus?17:12+1.3*pulse;
        glow(x,y,42,42,'#97cefec9','#749fff25');
        oval(c,x,y,r+3,r+3,'#18263f66',focus?'#ffefb8':'#9ed4fa81',1);
        poly('#b0d9ef',x,y-r,x+r*.66,y,x,y+r,x-r*.66,y);
        poly('#405980',x,y-r+3,x+r*.66-2,y,x,y+r-3,x-r*.66+2,y);
        firefly(x,y,3.51,true);
        line('#e1fcff',.9,x-r-4,y,x+r+4,y);
        line('#ffffffb7',.87,x,y-12,x,y+12);
      }else if(a>0&&!reduced){
        glow(x,y,68*a,68*a,'#ffce8089');
        const burst=1-a;
        if(burst<.46){
          oval(c,x,y,13+burst*66,13+burst*66,null,'#ffebaca6',2.4*(1-burst/.46));
          oval(c,x,y,6*a,6*a,'#fffbd2');
        }
        for(let j=0;j<18;j++){
          const angle=j*2.42,len=(1-a)*(37+26*sin(j+1));
          const u=x+cos(angle)*len,v=y+sin(angle)*len+(1-a)*17;
          line(j%2?'#a8deff':'#ffeaba',1.65*a,u,v,u+a*cos(angle)*7,v+a*sin(angle)*7);
        }
      }
    }
  }
  function moths(x,y,low){
    // Long glides by the lower lamp, short rising flurries at the woodland edge.
    const t=clock,group=low?1.17*t+2.1+.43*sin(t*.87):2.25*t+.32*cos(t*3.1);
    const shine=1-smooth(.52+.58*sin(group));
    c.save();c.globalAlpha=.32+.27*shine;
    glow(x-9,y+75,81,33,'#e3fded5b','#dcfff924');c.restore();
    bulb(x,y,11,1,true);
    for(let n=0;n<5;n++){
      const spread=smooth(.47+.53*sin(group-n*.48)),pulse=t*(low?8.7:13.4)+n*3.84;
      const phase=n*tau/5+(low?-1.36*t+2.1:2.22*t)+.31*sin(group+n*1.6)+.21*sin(t*n*.7);
      const wings=abs(sin(pulse+sin(t+n))),r=42+n*2+spread*(low?41:32);
      const u=x+cos(phase)*r*(low?1.19:.88);
      const v=y+sin(phase)*r*(low?.76:1.04)-7-spread*(low?7:24);
      const light=smooth(1-hypot(u-x,v-y)/134),size=(18.7-2*n)*(.81+.29*light);
      const span=(.29+.89*wings)*size;
      c.save();
      c.globalAlpha=.42+.53*light;
      oval(c,u-9,v+74,span*.55,2.5,'#0b1b2448');
      c.translate(u,v);c.rotate((low?.45:.7)*sin(phase)+.23*cos(pulse*.3));
      if(n<3)glow(0,0,size*1.22,size*1.14,'#d1ffff3f');
      for(const side of [-1,1]){
        const a=side*span,b=size*(.94-.53*wings);
        poly(light>.49?'#f8fff9':'#cfe4eb',0,0,a*.51,-b,a,-b*1.2,a*.88,-b*.21,a*.31,size*.13);
        poly('#dbf2ed',0,0,a*.65,-b*.04,a*.63,size*.29,a*.3,size*.42,0,size*.22);
        line('#80a5b59b',.78,0,0,a*.91,-b*1.08);
        oval(c,a*.67,-b*.56,size*.11,size*.075,'#7a98a9ba');
        line('#dbefe9',.7,0,-size*.28,side*size*.19,-size*.56);
      }
      oval(c,0,-.9,1.6,size*.39,'#d5e5df');c.restore();
    }
  }
  function bulb(x,y,r,power,cold=false){
    c.save();c.translate(x,y);c.scale(r,r);
    if(power){
      c.save();c.globalAlpha=power;
      if(cold)glow(0,0,3.45,3.8,'#daffffb8','#a3dcfb2f');
      else glow(0,0,5,5,'#ffd570b9','#ff8b293c');
      c.restore();
    }
    const bright=power>.24,glass=bright?(cold?'#f4ffff':'#fff5b1'):'#496272';
    oval(c,0,0,.76,1,glass,bright?'#fffbdd':'#96a698',.09);
    for(const d of [-1,1]){
      curve(cold?'#8aaabb':'#94704a',.116,0,-1,d*.79,0,0,1);
      line(cold?'#5b7587':'#9b723b',.14,0,-1.18,d*.72,-.77);
    }
    oval(c,0,-.94,.53,.17,cold?'#7194a1':'#ba8a55');
    oval(c,0,1,.52,.13,cold?'#8aacb6':'#bc8543');
    if(bright){
      glow(0,0,1.95,1.82,cold?'#dbffffdf':'#ffdf82d9');
      oval(c,0,0,.49,.76,cold?'#f2ffff':'#fff8ce');
      oval(c,-.09,-.05,.24,.58,'#ffffff');
    }
    else oval(c,-.19,-.17,.16,.47,'#cee3e5b0');
    c.restore();
  }
  function lanternPool(){
    const x=s.x+12+4*sin(s.step*PI)*s.walk,y=s.y-11;
    const pulse=1+.023*sin(clock*5.2),lit=smooth((s.light-.36)/.64);
    // Light on the trail can reach the soil, but light above the ravine stops at the plank edges.
    c.save();
    c.globalAlpha=.22+.78*smooth((s.y-520)/149);
    glow(x,y,141,117,'#ee8a2786','#e167163a');
    c.restore();
    if(y>180){
      c.save();
      c.beginPath();
      for(let j=184;j<=624;j+=11)c.lineTo(...board(j,-1.06));
      c.lineTo(...board(624,1.06));
      for(let j=624;j>=184;j-=11)c.lineTo(...board(j,1.06));
      c.closePath();c.clip();
      c.globalAlpha=smooth((y-191)/110);
      glow(x,y,114,110*pulse,'#ff9e3189','#e28e2a52');
      for(const [edge,tilt] of braces){
        const amount=smooth(1-abs(y-edge)/106);
        if(!amount)continue;
        c.globalAlpha=amount*.75;
        line('#f6b560',2,...board(edge-4,-1,tilt),...board(edge-4,1,tilt));
        line('#1b16295e',5,...board(edge+3,-1,tilt),...board(edge+3,1,tilt));
      }
      c.restore();
    }
    if(y>434){
      c.save();c.globalAlpha=smooth((y-434)/117);
      glow(x-5,y+7,77,54,'#ffb14259');c.restore();
    }
    if(y>387)return;
    // The lamp paints each tread separately. Its overhanging lip shields the step beneath it.
    for(const step of landings){
      const a=step.tilt,r=step.r;
      const px=x-step.x,py=y-step.y;
      const dx=px*cos(a)+py*sin(a),dy=py*cos(a)-px*sin(a);
      const flame=smooth(1-abs(dy-14)/105),beacon=lit*smooth(1-abs(step.y-104)/121);
      const power=Math.min(1,flame+beacon*.89);
      if(power<.005)continue;
      const focus=mix(dx,lamp[0]-step.x,beacon*.74);
      c.save();c.translate(step.x,step.y);c.rotate(a);
      c.globalAlpha=power;
      c.beginPath();c.rect(-r-8,-17,r*2+20,49);c.clip();
      landing(r);c.save();c.clip();
      glow(focus,4,119,47,'#bf5c19d3','#88421b9c');
      curve('#ffbe6c4a',2,-r+17,-13,15,20,r-5,-10);
      curve('#ffbc6a3c',1,-r+19,-16,3,16,r-13,-17);
      c.restore();
      const edge=c.createRadialGradient(focus,7,3,focus,8,102);
      edge.addColorStop(0,'#ffe391');edge.addColorStop(.48,'#ffbc54df');edge.addColorStop(1,'#ff944300');
      landing(r);c.strokeStyle=edge;c.lineWidth=5.2;c.stroke();
      c.restore();
    }
  }
  function beacon(){
    const [x,y]=lamp,t=smooth((s.light-.36)/.64);
    c.save();c.translate(x,y);
    glow(36,61,42,18,'#120f1ba6');
    curve('#191a25',14,42,68,63,-88,-2,-38);
    curve('#7c6249',8,38,66,60,-87,-2,-38);
    curve('#ae9972',2,34,62,56,-85,-2,-38);
    for(const u of [27,31,38,55])line('#a39666',3,37,u-2,50,u+2);
    line('#ae996f',2.7,-1,-39,0,-16);
    poly('#aa8452',0,-30,8,-23,0,-15,-8,-23);
    line('#aa8452',1.5,0,16,0,27);
    oval(c,0,30,2.3,4,'#ebc277');
    if(t){
      c.save();c.globalAlpha=t;
      curve('#e29c49',3.5,35,57,58,-82,-2,-38);
      glow(0,3,72,66,'#ffb3486b','#ff973222');c.restore();
    }else{
      const r=19+sin(clock*2)*2;
      glow(0,0,50,45,'#87d4ef75');
      if(s.open)oval(c,0,0,r+5,r+5,null,'#e6fbffb9',1.5);
    }
    bulb(0,0,17,smooth((s.light-.32)/.62));
    c.restore();
    if(!reduced&&s.light){
      for(let i=0;i<33;i++){
        const t=(s.light+s.after+i*.364)%1,a=i*2.41+clock*.58;
        firefly(x+cos(a)*(27+t*73),y+sin(a)*(28+t*51)-36*t,1.88*sin(t*PI));
      }
    }
  }
  function keeper(){
    const up=s.facing>0,x=s.x,y=s.y,moving=reduced?0:s.walk,stairs=smooth((306-y)/46);
    const stride=sin(s.step*PI)*moving,weight=cos(s.step*PI)*moving;
    const rise=cos((s.step-s.facing*.05)*tau)*moving;
    const t=s.cast?.t||0,goal=s.aim||(s.mode==='ignite'?lamp:null);
    const [nx,ny]=s.cast?.dir||(goal?aimDirection(...goal):[0,0]);
    const charge=s.cast?mix(s.cast.drawn?.86:0,1,smooth(t/.4))*(1-smooth((t-.44)/.46)):
      s.aim?.86*smooth(hypot(s.aim[0]-x,s.aim[1]-y+38)/95):s.mode==='ignite'?sin(s.light*PI):0;
    const kick=reduced?0:sin(PI*clamp((t-.4)/.34,0,1))-.26*sin(PI*clamp((t-.74)/.26,0,1));
    const turn=clamp(nx*1.67,-1,1)*charge,lean=charge*-.16+kick*.34;
    // Hold the hips over the supporting tread while the rear foot rises to meet it.
    const step=Math.round(s.step),phase=s.step-step;
    const load=moving*(step===13||step===15?1:step===14?.56:0)*(1-smooth((abs(phase)-.22)/.28));
    const mark=666-32*step;
    const bob=mix(rise*(1.9+1.9*stairs)-moving*(.8+stairs),mark-y+3.5,load)+sin(clock*2.5)*.8+3*charge-5*kick;
    const shift=mix(weight*2.6+moving*s.facing*1.9,road(mark)-x+(step%2?-3:3),load)+turn*2-kick*3.2;
    const angle=lean+.11*moving*s.facing+weight*.044+load*.062;
    const handX=mix(21+stride*5+shift,17+21*nx,charge)+kick*6;
    const handY=mix(-38+stride*5+bob,-45+19*ny,charge)-kick*4;
    const lightX=handX+(sin(clock*3.6)*1.3-stride*4-moving*3)*(1-charge)+kick*5,lightY=handY+12;
    for(const [u,v,life] of s.trail){
      oval(c,u,v,4.5*life,1.73*life,'#cd9e683d');
      if(v<265&&life>.81){
        const t=(1-life)/.19;
        for(const a of [-2.54,-1.93,-.71,-.32])
          oval(c,u+cos(a)*(7+t*16),v+sin(a)*7*sin(t*PI),1.36*(1-t),1.1*(1-t),'#f4c781');
      }
    }
    glow(x-3,y,38,13,'#15101aaa');
    oval(c,x-1,y,16,4,'#1d102571');
    const shade=clamp((y-486)*.23,-45,31);
    c.save();c.translate(x,y);c.transform(1,0,shade/45,1,0,0);
    c.beginPath();c.moveTo(-8,0);c.lineTo(8,0);c.lineTo(15,24);c.lineTo(11,30);
    c.bezierCurveTo(22,36,10,40,9,40);c.quadraticCurveTo(0,50,-10,39);
    c.lineTo(-18,37);c.lineTo(-11,28);c.lineTo(-14,20);c.closePath();
    c.fillStyle=ramp(c,0,46,['#110c22a1','#160d295e','#100b2444']);c.fill();c.restore();
    c.save();c.translate(x,y);
    const d=up?1:-1;
    for(const f of s.feet){
      const u=f.x-x,v=f.y-y-f.lift;
      const hip=f.side*5+shift,knee=mix(hip,u,.5)+d*(3+f.lift*.38);
      const bend=mix(-23+bob,v-4,.55)-f.lift*.24;
      oval(c,u,f.y-y,5,1.6,f.planted?'#150d21b1':'#17092144');
      line('#22202a',6.5,hip,-23+bob,knee,bend,u,v-5);
      line('#7a4930',5.4,knee,bend,u,v-4);
      line('#cf9557',2,knee-2,bend+1,knee+2,bend+1);
      oval(c,u+d*1.5,v-3,5,3.5,'#281f25');
      line('#b37641',1.35,u-2,v-4,u+2,v-5,u+4*d,v-3);
    }
    // Pitch around the hips. The free arm and scarf counterbalance the lantern.
    c.save();c.translate(shift,-20+bob);c.rotate(angle);c.translate(0,20);
    const hem=-13+stride*2-moving*(4+stairs*2);
    const elbow=-16-stride*4-charge*6+kick*3;
    line('#1c3040',7,-9,-38,elbow,-29-stride*5,-14-charge*9,-21-stride*8+charge*3);
    oval(c,-14-charge*9,-21-stride*8+charge*3,3,4,'#b08761');
    poly('#0f232b',-2,-50,13,-41,16,-24,19,hem,-2,hem+4,-19,hem,-12,-36);
    poly('#215362',-5,-49,12,-41,16,-21,14,hem,-11,hem,-17,hem-2,-12,-34);
    poly('#316f70',-10,-46,3-8*turn,-44,-1-4*turn,-22,-9,hem,-15,hem-3);
    poly('#b58b50',-17,hem-4,-9,hem-2,10,hem-3,17,hem-6,16,hem-3,5,hem,-15,hem-1);
    line('#0d2c39',2,-3,-26,-3+stride*2,-16);
    line('#a67848',3.3,8,-43,-13,-25);
    box(c,-15,-33,14,12,3,'#573828','#301e1f',1.2);
    box(c,-15,-33,14,6,2,'#995e38');oval(c,-8,-27,1.15,1.6,'#efc582');
    const wave=sin(clock*3.27)*2+stride*4+charge*3-kick*10;
    poly('#af4926',-5,-44,-9,-40,-24,-38+wave,-29-moving*9-charge*4,-30+wave,-18,-33+wave,-6,-33,10,-40);
    line('#e99147',2,-25,-34+wave,-17,-36+wave,-9,-37,10,-41);
    c.translate(4*turn+kick*2,-2*charge);
    oval(c,1,-53,13,13,'#182633');
    if(!up){
      oval(c,5,-51,10,10,'#cf9569');
      for(const u of [2,10])oval(c,u,-50,1.53,2.1,'#301d27');
    }else{
      line('#936a41',2,-9,-45,-3,-42,7,-44);
      const profile=clamp(abs(turn)*1.4+moving*.52,0,1);
      if(profile){
        const side=turn<-.3?-1:1;
        oval(c,side*(12-profile*1.8),-51,3.4*profile,6.3*profile,'#edac74');
        oval(c,side*11.9,-51,1.1*profile,1.74*profile,'#321827');
      }
    }
    c.save();c.translate(0,-58);c.rotate(.12+stride*.052+turn*.21-kick*.144);
    oval(c,.4,2,19,6,'#393032','#e8bd72',1.15);
    poly('#855036',-18,1,-11,-5,-7,-13,-2,-15,5,-13,11,-6,18,0,11,3,-4,5,-14,3);
    poly('#ce8643',-16,0,-9,-5,-5,-13,2,-14,6,-9,7,2,-6,4);
    poly('#efb062',-8,-6,-3,-14,2,-14,-1,-6,-6,1,-13,0);
    curve('#673222',3,-11,-5,1,-1,11,-6);
    curve('#ffcc75',1.3,-18,1,4,9,18,0);
    curve('#4a7c59',2,0,-14,0,-21,-8,-23);
    leaf(-1,-18,12,-.69,3.7,'#87b37e','#5b9775');
    leaf(-1,-20,12,-2.95,3.75,'#b7d695','#648e65');c.restore();
    c.restore();
    const shoulder=shift+10*cos(angle)+20*sin(angle),collar=-20+bob+10*sin(angle)-20*cos(angle);
    const forearm=mix(shoulder,handX,.61)+charge*5,bend=mix(collar,handY,.63)+mix(8,3,charge);
    line('#142936',9,shoulder,collar,forearm,bend,handX,handY);
    line('#2b6064',6.5,shoulder,collar,forearm,bend,handX,handY);
    line('#b08a50',2,handX-2,handY-1,handX+2,handY+2);
    oval(c,handX,handY,3.35,3.6,'#e9af74');
    c.restore();
    line('#714828',1.55,x+handX,y+handY,x+lightX,y+lightY-4);
    glow(x+lightX,y+lightY,31,31,'#ffb01987');
    bulb(x+lightX,y+lightY,7,1);
    if(s.aim){
      const [u,v]=s.aim;
      curve('#ffe598ce',1.7,x+lightX,y+lightY,(x+u)/2-36,(y+v)/2-88,u,v);
      firefly(u,v,3);
    }
    const toLamp=s.mode==='ignite'&&s.light<.42;
    if(s.cast&&s.cast.t<.4){
      const t=s.cast.t/.4,u=x+lightX,v=y+lightY;
      glow(u,v,35*t,35*t,'#ffd173c9');
      if(!reduced)for(let j=0;j<9;j++){
        const a=2.4*j+t,b=(1-t)*(28+18*sin(j*3));
        firefly(u+cos(a)*b,v+sin(a)*b,1.4+t*.75);
      }
    }
    if(s.fizzle){
      const {t,x,y}=s.fizzle,fade=1-t/.49;
      for(let i=0;i<16;i++){
        const a=i*2.41,r=(1-fade)*(42+19*sin(i));
        const px=x+cos(a)*r,py=y+sin(a)*r*.52+t*t*244;
        line('#ffd284',2.7*fade,px,py,px-2*cos(a),py-t*12);
      }
    }
    if((s.cast&&s.cast.t>=.4)||toLamp){
      const t=toLamp?s.light/.42:(s.cast.t-.4)/.6;
      const [u,v]=toLamp?lamp:s.cast.xy,[a,b]=toLamp?[x+lightX,y+lightY]:s.cast.from;
      if(!reduced&&!toLamp&&t<.36){
        const rise=t/.36;
        oval(c,a,b,8+rise*13,6+rise*8,null,'#ffedafc7',1.6*(1-rise));
      }
      for(let i=0;i<13;i++){
        const q=Math.max(0,t-i*.013),arc=sin(PI*q);
        const px=mix(a,u,q)-(toLamp?3:25)*arc,py=mix(b,v,q)-(toLamp?9:58)*arc;
        if(i===0)glow(px,py,32,32,'#ffcf49d1');
        oval(c,px,py,4*(1-i/13),4*(1-i/13),i<4?'#ffffeb':'#ffba56');
      }
    }
  }
  function message(){
    if(s.mode==='won')return '树灯已亮，归途有光';
    if(s.mode==='ignite')return '点亮树灯';
    if(s.cue)return s.note;
    if(s.aim)return '对准亮结，松开引光';
    if(s.knots===3)return '点亮网边的两枚丝结';
    if(s.knots)return s.knots===1?'左边的丝结还亮着':'右边的丝结还亮着';
    if(!s.open)return '丝网正在松开';
    return s.y<=306?'点亮上方的树灯':'点桥面上坡，点亮树灯';
  }
  function hud(){
    const pad=small?19:27,x=w-(small?31:38),y=small?35:42;
    c.fillStyle=ramp(c,0,small?107:134,['#050a15c2','#07112068','#07112000']);
    c.fillRect(0,0,w,small?107:134);
    const cream='#eff8ef',silver='#bfcfd9',gold='#ffda89';
    label(c,s.zone.split('').join(' '),pad,y-7,small?20:27,cream,650,'left',printFont);
    label(c,message(),pad,y+(small?19:25),small?15:18,s.cue||s.mode==='won'?gold:silver);
    const undoable=history.length>0;
    oval(c,x,y,small?19:22,small?19:22,'#07112093',undoable?'#c6d9e2ac':'#90a4a544',1.3);
    const col=undoable?cream:'#adbbbf89';
    c.beginPath();c.arc(x,y+1,8,-2.31,2.11);c.lineWidth=2;c.strokeStyle=col;c.stroke();
    line(col,2,x-6,y-10,x-7,y-4,x-.5,y-4);
    const u=x-(small?88:116);
    label(c,'已解 '+s.solved+'/2',u-(small?19:26),y,small?15:18,silver,550,'right');
    for(let i=0;i<2;i++){
      const a=u+i*(small?25:31),r=small?8:10,open=!(s.knots&(1<<i));
      if(open)glow(a,y,22,22,'#f7b35e6b');
      path(c,[a,y-r-3,a+r,y,a,y+r+3,a-r,y,a,y-r-3],open?gold:'#90aac9',1.53,open?'#d28d49':'#192b45');
      oval(c,a,y,2.6,2.6,open?'#fffdd1':'#bedbfd');
    }
    if(s.mode==='won'){
      box(c,w/2-74,h-86,148,48,24,'#0b1d28eb','#e3c28e',1.5);
      label(c,'再走一次',w/2,h-62,small?17:20,gold,650,'center',printFont);
    }
  }
  function draw(ctx){
    // All comparison markers use the same immutable forest painting.
    const {land,front,boughs}=glade.layers??=createLand(ctx);
    c=ctx;c.save();c.scale(scale,scale);c.translate(-left(),upOffset());
    c.drawImage(land,0,-120);
    lanternPool();c.drawImage(boughs,475,-29);
    moths(139,382,false);moths(258,785,true);
    // The tip of each seed stalk catches the keeper's moving light.
    for(const [x,y,l,dir] of [[517,648,106,-1],[222,474,71,1],[480,849,85,1]]){
      const swing=sin(clock*1.7+x)*3.8+dir*13;
      c.save();c.translate(x,y);c.rotate(swing/l);
      curve('#071322',6,0,0,-12,-l*.54,1,-l);
      curve('#486473',3,-2,0,-14,-l*.54,-1,-l);
      for(let j=0;j<8;j++){
        const a=j*.118;
        leaf(-4,-a*l,l*(.26-.14*a),j%2?-.69:-2.39,l*(.05-.02*a),j%2?'#416461':'#314c51','#193a42');
      }
      const lit=smooth((177-hypot(s.x-x,s.y-y+l))/88);
      for(let layer=0;layer<=(lit?1:0);layer++){
        if(layer)c.globalAlpha=lit;
        for(let j=-2;j<=2;j++)leaf(0,-l,17,-PI*.5+j*.44,4.7,layer?'#efb863':'#8197b4',layer?'#b97643':'#455a77');
        glow(0,-l-11,23,26,layer?'#ffc23883':'#7cbffc49');
      }
      c.restore();
    }
    for(let i=0;i<46;i++){
      const u=i*91.83,x=450+437*sin(u)+sin(u+clock*.53)*20,
        y=493+389*cos(u*17.36)+18*cos(clock*.73+u);
      const power=.53+.41*sin(clock*(1+i%4*.2)+u);
      if(i%4===1)firefly(x,y,power*2.7);
      else oval(c,x,y,1.7*power,1.7*power,'#cbe3e3b5');
    }
    beacon();silk();
    if(s.target!==s.y&&!held){
      c.save();c.globalAlpha=smooth((abs(s.target-s.y)-14)/50);
      oval(c,road(s.target),s.target,15+sin(clock*4)*1.6,7,null,'#ffdb9db0',1.65);c.restore();
    }
    keeper();
    c.drawImage(front,0,660);
    c.restore();
    const vignette=c.createRadialGradient(w*.51,h*.51,w*.24,w*.5,h*.53,h*.77);
    vignette.addColorStop(0,'#02081600');vignette.addColorStop(1,'#03071672');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    hud();
  }
  reset();resize(900);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,down,move,up,key,release,tick,replay,
    blur:stop,
    describe(){return s.zone+'，'+message()+'。已松开 '+s.solved+' 枚丝结。';}};
}
