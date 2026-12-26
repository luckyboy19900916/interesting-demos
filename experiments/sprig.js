// 同一只伙伴随你从地毯走到草地，再坐进小车。坐标和模拟都用逻辑像素。
function sprig(store,reduced=false){
  const {sin,cos,abs,min,max,hypot,exp,sqrt,PI}=Math;
  const approach=(a,b,k,dt)=>mix(a,b,1-exp(-k*dt));
  const ease=t=>t*t*(3-2*t);
  const rnd=i=>{const v=sin(i*85.227+24)*2393.429;return v-Math.floor(v);};
  const s={
    scene:'home', menu:'', active:0, asleep:false, stars:0, earned:0, lastTrip:0,
    pets:[
      {name:'芽芽',hat:0,food:68,joy:58,energy:79},
      {name:'泡泡',hat:1,food:74,joy:66,energy:83}
    ],
    home:{x:640,y:566,z:0,vz:0},field:null,car:null,
    note:'',action:'',draft:null
  };
  const hpet=s.home,pet=()=>s.pets[s.active];
  let w=1280,h=720,small=false,time=0,idle=0,phase=0,age=0,motion=0,tilt=0,leaf=0,gaze=0,eyeY=0;
  let target,press,hoverAt,ball,ripple,crumbs=[],noteAge=0,cheer=0,impact=0,poseTime=0,flash=0;
  const controls=new Map(),held=new Set();
  let hintHot='',nap=0,dressing=0,fade=0,settling=0;
  const stride=()=>small?.91:1;
  const zoom=()=>small?.78:1;
  const roadZoom=()=>small?.66:1;
  const petY=()=>h-(small?186:154);
  const footLimit=()=>small?106:104;
  function resize(width){
    const narrow=width<660;
    if(narrow===small)return;
    blur();
    const rel=hpet.x/w,y=hpet.y-petY();
    small=narrow;w=small?430:1280;h=small?800:720;
    hpet.x=clamp(rel*w,footLimit(),w-footLimit());hpet.y=petY()+y;
    if(s.scene==='field')camera(1);
    crumbs=[];ripple=null;
  }
  function note(message,duration=1.65){s.note=message;noteAge=duration;}
  function pose(which,duration){s.action=which;poseTime=duration;age=0;}
  function care(food,joy,energy){
    const p=pet();
    p.food=clamp(p.food+food,0,100);p.joy=clamp(p.joy+joy,0,100);p.energy=clamp(p.energy+energy,0,100);
  }
  function burst(x,y,kind,n=8){
    if(reduced)return;
    for(let j=0;j<n;j++){
      const a=(j+.3)*tau/n,v=50+rnd(j+time)*95;
      crumbs.push({x,y,vx:v*cos(a),vy:v*sin(a)-80,r:5+rnd(j+6)*6,kind,life:.77});
    }
  }
  function receive(x,y,count=1,pal=false){
    s.earned+=count;s.stars+=count;care(0,2,0);cheer=.76;flash=.45;
    if(s.scene==='field'){
      s.field.rewards.push({x,y,count,pal,life:count>1?.68:.43});
      if(pal)s.field.friend.cheer=.78;
    }else if(!reduced){
      const [u,v]=carPoint(s.car.x,s.car.y);
      crumbs.push({x:max(x,u+81*roadZoom()),y:min(y,v-85*roadZoom()),vx:34,vy:-310,r:10,kind:'star',life:.43});
    }
  }
  function awardRival(a){
    if(a.hp||a.banked)return;
    a.banked=true;
    receive(a.x,a.y,3);
  }
  function boundHome(x,y){return {x:clamp(x,footLimit(),w-footLimit()),y:clamp(y,petY()-54,petY()+29)};}
  function walkHome(x,y){
    if(s.asleep){s.asleep=false;pose('wake',.5);return;}
    target=boundHome(x,y);ball=null;
    ripple={...target,life:.52};idle=0;
  }
  function leap(speed){
    if(reduced)return;
    hpet.vz=speed;hpet.z=max(hpet.z,1);
  }
  function companions(){
    s.menu='dress';
    s.draft={active:s.active,hats:s.pets.map(p=>p.hat)};
    pose('',0);ball=null;cheer=0;target=boundHome(w/2,petY());
  }
  function trip(scene){
    if(s.scene==='field')s.field.rivals.forEach(awardRival);
    blur();pose('',0);s.menu='';s.asleep=false;nap=0;ball=null;hintHot='';
    motion=0;gaze=0;tilt=0;leaf=0;crumbs=[];ripple=null;cheer=0;dressing=0;settling=0;
    fade=reduced?0:.33;
    note('');idle=0;
    if(scene==='home'){
      s.lastTrip=s.earned;
      Object.assign(hpet,{x:s.scene==='car'?hpet.x:w/2,y:petY(),z:0,vz:0});
      if(s.earned){
        note('带回 '+s.earned+' 颗星星',1.88);cheer=1.45;settling=1.88;
      }else note('到家啦');
      pose('welcome',1.15);leap(440);s.earned=0;
    }else{
      if(s.scene==='home')s.earned=0;
      if(scene==='field'){
        s.field={x:735,y:583,camX:735,camY:526,friend:null,bell:0,pending:false,travel:0,shield:0,waves:[],rewards:[],
          rivals:[[1120,575],[355,941]].map(([x,y])=>({x,y,hp:12,bar:12,hit:0,flee:0,banked:false})),
          flowers:[[908,534,1],[565,693,0],[744,810,0],[1052,333,1],
            [1166,708,0],[1361,485,1],[1344,931,0],[320,784,1],[310,268,0],
            [1474,274,0]].map(([x,y,open])=>({x,y,open:!!open,picked:false}))};
        note('点爱心补体力，摇两次铃赶走刺栗',1.62);
      }else{
        startCar();note('按住加速，上坡时跳起',2.5);
      }
    }
    s.scene=scene;
  }
  function act(id){
    idle=0;
    if(s.menu==='dress'){
      const d=s.draft;
      if(id==='save'){
        s.active=d.active;s.pets.forEach((p,i)=>p.hat=d.hats[i]);
        s.menu='';s.draft=null;cheer=1.02;leap(330);pose('welcome',.95);note('');
      }else if(id==='close'){s.menu='';s.draft=null;note('');}
      else if(id==='pet0'||id==='pet1'){d.active=Number(id.at(-1));cheer=.65;pose('try',.46);}
      else if(id.startsWith('hat')){
        const n=Number(id.at(-1));
        if(n===3&&!s.stars)note('带回一颗星星就能戴上啦');
        else{d.hats[d.active]=n;cheer=.65;pose('try',.46);note('');}
      }
      return;
    }
    if(id==='home'){if(s.scene!=='home')trip('home');return;}
    if(id==='field'||id==='car'){trip(id);return;}
    if(s.scene==='home'){
      if(settling){settling=0;note('');}
      if(id==='close'){s.menu='';return;}
      if(id==='nap'){
        s.menu='';s.asleep=!s.asleep;target=ball=null;s.action='';nap=0;
        if(!s.asleep)pose('wake',.58);
        note(s.asleep?'点我就能醒来':'睡得真香');return;
      }
      s.asleep=false;
      if(id==='dress'){companions();note('');return;}
      if(id==='go'){s.menu='out';pose('',0);target=ball=null;note('');return;}
      if(id==='pet'){
        care(0,3,0);cheer=.86;leap(350);pose('welcome',.76);
        burst(hpet.x,hpet.y-hpet.z-164,'heart',6);
      }
      if(id==='feed'){
        if(s.action==='bite')return;
        target=ball=null;
        if(pet().food===100){note('肚子饱饱的啦');pose('full',.9);return;}
        pose('bite',1.16);note('');
      }
      if(id==='play'){
        s.action='';note('');
        const end=hpet.x>w/2?w*.21:w*.79;
        ball={start:hpet.x,x:hpet.x,y:hpet.y-97,end,t:0};
        target=boundHome(end,petY());
      }
    }else if(s.scene==='field'){
      const f=s.field;
      if(id==='bell'){
        if(f.bell){f.pending=true;return;}
        f.bell=.49;f.pending=false;note('');
        f.waves.push({x:f.x,y:f.y,age:0,pal:false,struck:new Set()});
        if(f.friend)f.waves.push({age:-.31,pal:true,struck:new Set()});
      }
      if(id==='friend'){
        if(f.friend){f.friend=null;note('一会儿见',.9);}
        else{
          // 从背向刺栗的一侧赶来，避免主人迎上对手时两只伙伴穿过彼此。
          const rival=f.rivals.find(a=>a.hp&&hypot(a.x-f.x,a.y-f.y)<555);
          const right=f.x<180||f.x<1520&&rival&&rival.x<f.x;
          f.friend={x:f.x+(right?114:-114),y:f.y+12,cheer:.6,bell:0,phase:1.4,motion:0};note('');
        }
      }
    }else if(id==='jump')jumpCar();
    else if(id==='retry'){blur();startCar(s.car.stars);note('已捡的星星都留着');}
  }
  // 只走到目标点，收到同一方向的新输入可以接着迈步。
  function travel(p,dx,dy,speed,dt){
    const len=hypot(dx,dy),step=min(len,speed*dt);
    if(len>.01){p.x+=dx/len*step;p.y+=dy/len*step;}
    phase+=step*.040;
    motion=approach(motion,step>0?1:0,16,dt);
    tilt=approach(tilt,len?dx/len:0,11,dt);
    return step;
  }
  function axes(){
    return [Number(held.has('arrowright'))-Number(held.has('arrowleft')),Number(held.has('arrowdown'))-Number(held.has('arrowup'))];
  }
  function tickHome(dt){
    const p=hpet;
    dressing=reduced?Number(s.menu==='dress'):approach(dressing,Number(s.menu==='dress'),16,dt);
    if(s.asleep){
      nap+=dt;
      if(nap>=.28){nap-=.28;care(0,0,3);}
      if(pet().energy>=100&&noteAge<=0){s.asleep=false;pose('wake',.8);note('睡饱啦');}
    }
    if(s.action==='bite'&&age>=.39&&age-dt<.39){
      care(24,4,0);cheer=.64;
      burst(p.x,p.y-p.z-117*stride(),'crumb',10);
    }
    const drag=press?.id==='pet'&&press.drag;
    const [dx,dy]=axes();
    if(!drag&&!s.menu&&!s.asleep&&(dx||dy)){ball=null;target=boundHome(p.x+dx*24,p.y+dy*24);}
    if(!drag&&!s.menu&&!s.asleep&&!ball&&!s.action&&!reduced&&idle>6.8){
      idle=0;target=boundHome(w*(.5+.29*sin(time*1.7)),petY()+24*cos(time));
    }
    const d=target?target.x-p.x:0,b=target?target.y-p.y:0;
    travel(p,d,b,small?290:395,dt);
    if(target&&hypot(target.x-p.x,target.y-p.y)<1)target=null;
    if(ball){
      const a=ball;
      a.t+=dt;
      const f=min(1,a.t/1.04),hops=f<.55?152*sin(PI*f/.55):f<.85?64*sin(PI*(f-.55)/.30):20*sin(PI*(f-.85)/.15);
      a.x=mix(a.start,a.end,f);a.y=petY()-25-(reduced?0:hops+77*max(0,1-f/.55));
      if(f===1&&abs(p.x-a.x)<43){
        ball=null;care(-4,18,-5);pose('catch',.73);leap(397);cheer=.8;
        burst(p.x,p.y-96,'heart',5);
      }
    }
    if(!drag&&(p.z||p.vz)){
      p.vz-=1600*dt;p.z+=p.vz*dt;
      if(p.z<=0){
        impact=min(1,abs(p.vz)/470);
        p.z=0;p.vz=p.vz< -310?-p.vz*.22:0;
      }
    }
    const look=ball||hoverAt;
    gaze=approach(gaze,drag?0:target?Math.sign(d):look?clamp((look.x-p.x)/160,-1,1):0,14,dt);
    eyeY=approach(eyeY,look?clamp((look.y-p.y+130)/200,-1,1):0,12,dt);
  }
  function camera(dt){
    const f=s.field;
    f.camX=approach(f.camX,clamp(f.x,w/(2*zoom()),1700-w/(2*zoom())),5,dt);
    f.camY=approach(f.camY,clamp(f.y-64,h/(2*zoom()),1200-h/(2*zoom())),5,dt);
  }
  function fieldPoint(x,y){
    const f=s.field;
    return [w/2+(x-f.camX)*zoom(),h/2+(y-f.camY)*zoom()];
  }
  function moveField(p){
    const f=s.field;
    const x=f.camX+(p.x-w/2)/zoom(),y=f.camY+(p.y-h/2)/zoom();
    const bud=f.flowers.find(b=>!b.picked&&hypot(b.x-x,b.y-y-42)<51);
    target=bud?{x:bud.x,y:bud.y,bud}:{x:clamp(x,75,1625),y:clamp(y,180,1058)};
    ripple={...target,life:.5};
  }
  function tickField(dt){
    const f=s.field;
    f.bell=max(0,f.bell-dt);
    if(f.pending&&!f.bell)act('bell');
    f.shield=max(0,f.shield-dt);
    const [dx,dy]=axes();
    if(dx||dy)target={x:clamp(f.x+dx*28,75,1625),y:clamp(f.y+dy*28,180,1058)};
    const step=travel(f,target?target.x-f.x:0,target?target.y-f.y:0,325,dt);
    f.travel+=step;
    if(f.travel>=285){f.travel-=285;care(-2,0,-1);}
    gaze=approach(gaze,tilt,14,dt);
    if(target&&hypot(target.x-f.x,target.y-f.y)<1){
      if(target.bud&&!target.bud.open)act('bell');
      target=null;
    }
    if(f.friend){
      const b=f.friend,x=f.x-b.x,y=f.y-b.y,d=hypot(x,y);
      let r=min(max(d-114,0),430*dt)/max(1,d);
      // 朝刺栗走来时伙伴稍微让一步，等它让出视线再跟上。
      for(const a of f.rivals){
        if(a.banked||abs(a.y-b.y)>134||(a.x-b.x)*x<=0)continue;
        r*=clamp(max((abs(a.x-b.x)-91)/38,(d-245)/64),0,1);
      }
      b.x+=x*r;b.y+=y*r;
      b.phase+=d*r*.045;b.motion=approach(b.motion,d*r>60*dt?1:0,16,dt);
      b.cheer=max(0,b.cheer-dt);
      b.bell=max(0,b.bell-dt);
    }
    camera(dt);
    for(const reward of f.rewards)reward.life-=dt;
    f.rewards=f.rewards.filter(a=>a.life>0);
    // 传播到目标处时才判定命中。伙伴稍后从自己的落脚点发出第二圈。
    for(const wave of f.waves){
      wave.age+=dt;
      if(wave.age<0)continue;
      if(wave.x===undefined){
        if(!f.friend){wave.age=1;continue;}
        wave.x=f.friend.x;wave.y=f.friend.y;f.friend.bell=.42;
      }
      wave.radius=385*min(1,wave.age/.36);
      for(const bud of f.flowers){
        if(!bud.open&&hypot(bud.x-wave.x,(bud.y-wave.y)/.86)<=wave.radius){bud.open=true;wave.opened=true;}
      }
      for(const a of f.rivals){
        if(!a.hp||wave.struck.has(a)||hypot(a.x-wave.x,(a.y-wave.y)/.86)>wave.radius)continue;
        wave.struck.add(a);
        a.hp-=6;a.hit=.59;a.flee=.36;a.pal=wave.pal;
        cheer=.4;
      }
      if(wave.age>=.36&&!wave.pal&&!wave.opened&&!wave.struck.size)note('走近刺栗或花苞再摇铃',1.14);
    }
    f.waves=f.waves.filter(w=>w.age<.36);
    for(const a of f.rivals){
      if(a.banked)continue;
      a.hit=max(0,a.hit-dt);
      a.bar=reduced?a.hp:approach(a.bar,a.hp,12,dt);
      if(!a.hp){
        if(a.hit<.1)awardRival(a);
        continue;
      }
      a.flee=max(0,a.flee-dt);
      const dx=f.x-a.x,dy=f.y-a.y,d=hypot(dx,dy);
      if(d<64&&!f.shield&&!a.flee){
        f.loss=min(8,pet().energy);care(0,-2,-f.loss);cheer=0;f.shield=2.2;a.flee=.29;
        f.knock=dx/max(d,1);note('');
        burst(...fieldPoint(f.x,f.y-32),'dust',4);
      }
      if(d<555){
        const step=dt*(a.flee?-470*a.flee-45:91)/max(1,d);
        a.x=clamp(a.x+(dx||1)*step,40,1660);a.y=clamp(a.y+dy*step,130,1145);
      }
    }
    for(const a of f.flowers){
      if(!a.open||a.picked)continue;
      const who=[f,f.friend].find(b=>b&&hypot(b.x-a.x,b.y-a.y)<(b===f?63:170));
      if(who){
        a.picked=true;
        receive(a.x,a.y-52,1,who!==f);care(0,0,7);
        if(f.flowers.every(b=>b.picked))note('收齐啦，开车去看月亮吧');
      }
    }
  }

  // 分段三次曲线，第三列是山坡在节点处的斜率。绘制与接触解算使用同一地面。
  const hills=[[-800,-120,0],[-200,0,0],[180,0,0],[695,-127,-.06],[1020,-74,.3],
    [1500,101,0],[1850,22,-.37],[2100,-121,-.62],[2205,-168,0],[2385,-85,.08],
    [2740,-140,0],[3390,153,0],[3690,61,-.48],[3980,-132,-.64],[4085,-178,0],
    [4250,-88,.05],[4520,-130,0],[5190,144,0],[5720,-9,-.38],[5995,-147,-.62],
    [6100,-192,0],[6290,-104,.09],[6670,-79,.2],[7070,0,0],[8400,0,0]];
  const finish=7040,rad=27,span=66;
  const trail=[[290,96],[420,103],[555,108],[696,108],[901,175],[1020,203],[1150,219],
    [1410,92],[1570,94],[1730,94],[1925,103],[2150,106],[2270,146],[2380,226],[2500,202],
    [2780,96],[3080,93],[3310,130],[3400,189],[3520,182],[3700,96],[4020,102],
    [4145,139],[4260,220],[4370,203],[4500,145],[4880,101],[5120,105],[5310,100],
    [5650,161],[5760,204],[5910,175],[6090,125],[6210,168],[6320,200],[6480,100],[6750,100]];
  function road(x,derivative=false){
    let i=1;
    while(x>hills[i][0]&&i<hills.length-1)i++;
    const [x0,y0,a]=hills[i-1],[x1,y1,b]=hills[i],dx=x1-x0,t=clamp((x-x0)/dx,0,1);
    if(derivative)return 6*t*(1-t)*(y1-y0)/dx+a*(3*t*t-4*t+1)+b*t*(3*t-2);
    return mix(y0,y1,ease(t))+dx*t*(1-t)*(a*(1-t)-b*t);
  }
  function hub(x){
    // 轮心在路面法线上。斜坡上把接触点横移，避免轮胎切进草皮。
    let contact=x;
    for(let i=0;i<3;i++){
      const k=road(contact,true);
      contact=x-rad*k/sqrt(1+k*k);
    }
    return road(contact)-sqrt(rad*rad-(x-contact)**2);
  }
  function startCar(stars=new Set()){
    s.car={x:0,y:-rad,v:0,a:0,spin:0,camY:0,camX:0,fuel:100,stars,cans:new Set(),
      wheels:[-1,1].map(side=>({side,x:side*span,y:-rad,vy:0,touch:true,dip:0,spring:0})),
      grounded:true,dip:0,pitch:0,nod:0,end:'',throttle:0,brake:0,coast:0};
  }
  function jumpCar(){
    const car=s.car;
    if(!car.grounded||car.end)return;
    // 蹬坡时后轴晚于前轴离地。保留上坡动量和抬头的角速度。
    const vy=-421+min(0,car.v*sin(car.a))*.6;
    const lift=clamp(-car.a*118+car.v*.021,-18,73);
    for(const a of car.wheels){a.vy=vy-a.side*lift;a.touch=false;}
    car.grounded=false;
  }
  function carPoint(x,y){
    const car=s.car,k=roadZoom();
    return [(small?130:370)+(x-car.x-car.camX)*k,(small?533:508)+(y-car.camY)*k];
  }
  const pedal=id=>[...controls.values()].includes(id)||held.has(id==='gas'?'arrowright':'arrowleft');
  function tickCar(dt){
    const c=s.car;
    if(c.end)return;
    const gas=pedal('gas')||c.throttle>0,brake=pedal('brake')||c.brake>0;
    c.throttle=max(0,c.throttle-dt);c.brake=max(0,c.brake-dt);
    const drive=brake?(c.v>0?-1320:-370):gas?705:0;
    const gravity=1450,rolling=gas||brake?59:205;
    if(c.grounded){
      c.v+=(drive+gravity*.41*sin(c.a)-c.v*.84)*dt;
      c.v=Math.sign(c.v)*max(0,abs(c.v)-dt*rolling);
    }
    c.v=clamp(c.v,-285,665);
    const prev=c.x;
    c.x=clamp(c.x+c.v*dt,0,finish);
    if(c.x===0&&c.v<0)c.v=0;
    c.spin+=(c.x-prev)/(rad*cos(c.a));
    c.fuel=max(0,c.fuel-abs(c.x-prev)*.0172);
    c.coast+=abs(c.x-prev);
    if(c.coast>=590){c.coast-=590;care(-1,0,-1);}
    const [rear,front]=c.wheels;
    // 两轮各自积分，接触时由坡面提供支持力，飞起时由角速度和重力控制俯仰。
    const diff=front.y-rear.y,rate=front.vy-rear.vy;
    // 跨过坡顶时后轮仍推着车头。离地后油门、刹车可改变俯仰，重力作用在重心。
    const pulling=rear.touch&&!front.touch&&front.vy<0&&c.a<-.06&&c.v>0;
    const lean=brake?34:gas?-min(84,max(0,c.v)*.17):0;
    const torque=pulling?-min(740,c.v*1.5):c.grounded?0:
      (lean-diff)*.98-rate*1.78-(diff-clamp(diff,-94,94))*29;
    for(const a of c.wheels){
      a.prev=a.y;a.vy+=(gravity+a.side*torque)*dt;a.free=a.y+a.vy*dt;a.y=a.free;
    }
    // 连跳时限制俯仰行程，保持重心轨迹和两轴间距不变。
    const excess=clamp((front.y-rear.y)/2,-54,54)-(front.y-rear.y)/2;
    front.y=front.free+=excess;rear.y=rear.free-=excess;
    for(let pass=0;pass<9;pass++){
      const separation=front.y-rear.y;
      const side=sqrt(span*span-(separation/2)**2);
      for(const a of c.wheels){
        a.x=c.x+a.side*side;
        const stop=hub(a.x);
        a.touch=a.free>=stop-.01;
        a.y=a.touch?stop:a.free;
      }
      if(abs(front.y-rear.y-separation)<.0001)break;
    }
    for(const a of c.wheels){
      const v=(a.y-a.prev)/dt;
      const impact=a.vy-v;
      if(!reduced&&a.touch&&impact>145){
        a.spring+=min(330,impact*.54);
        const [x,y]=carPoint(a.x-rad*road(a.x,true),a.y+rad*.84);
        for(let i=0;i<5;i++)crumbs.push({kind:'dust',x:x-10,y:y-1,vx:(-c.v*.5-66-i*27)*roadZoom(),
          vy:-69-rnd(i+1)*57,r:6+i*1.6,life:.29+rnd(i)*.11});
      }
      // 每个车轮只压缩本端的悬挂，前端随惯性下沉，回弹相位由各自触地时间决定。
      a.spring+=(-a.dip*325-a.spring*14)*dt;a.dip+=a.spring*dt;
      a.vy=v;
    }
    c.grounded=rear.touch||front.touch;
    c.a=Math.atan2(front.y-rear.y,front.x-rear.x);
    c.y=(front.y+rear.y)/2;
    c.dip=(rear.dip+front.dip)*.5;
    c.pitch=Math.atan2(front.dip-rear.dip,2*span);
    c.nod=approach(c.nod,c.a,9,dt);
    c.camY=approach(c.camY,(road(c.x)+road(c.x+186))*.5,4.5,dt);
    c.camX=approach(c.camX,small?clamp(c.v*.034,-18,19):c.v*.079,3.2,dt);
    for(const [x,y] of trail){
      if(c.stars.has(x)||abs(x-c.x)>100)continue;
      const height=road(x)-y;
      if(hypot(x-(c.x-15),height-(c.y-90))<76||hypot(x-c.x,height-(c.y-36))<82){
        c.stars.add(x);receive(...carPoint(x,height));
      }
    }
    for(const x of [1790,4625]){
      if(c.cans.has(x)||abs(x-c.x)>80||abs(c.y-road(x)+30)>91)continue;
      c.cans.add(x);c.fuel=min(100,c.fuel+29);
      burst(...carPoint(x,road(x)-78),'fuel');note('加到油啦',.8);
    }
    if((c.x>=finish||!c.fuel)&&rear.touch&&front.touch){
      c.end=c.x>=finish?'arrived':'empty';c.v=0;controls.clear();held.clear();
      if(c.end==='arrived'){cheer=1.5;burst(...carPoint(c.x+99,c.y-180),'star',10);}
      note('');
    }
  }
  function tick(delta){
    const dt=max(0,delta);
    time+=dt;idle+=dt;age+=dt;fade=max(0,fade-dt);settling=max(0,settling-dt);
    poseTime-=dt;if(poseTime<=0)s.action='';
    noteAge-=dt;if(noteAge<=0)s.note='';
    impact*=exp(-11*dt);cheer=max(0,cheer-dt);flash=max(0,flash-dt);
    if(ripple&&(ripple.life-=dt)<=0)ripple=null;
    for(const p of crumbs){p.life-=dt;p.x+=p.vx*dt;p.y+=p.vy*dt;p.vy+=243*dt;}
    crumbs=crumbs.filter(p=>p.life>0);
    if(s.scene==='car'){
      for(let t=dt;t>1e-7;t-=1/120)tickCar(min(t,1/120));
    }else if(s.scene==='field')tickField(dt);
    else tickHome(dt);
    leaf=approach(leaf,tilt*.36+motion*.16*sin(phase)-hpet.vz*.00048,7,dt);
    return !reduced||!!(press||controls.size||held.size||target||motion>.01||ball||s.asleep||s.action||
      s.note||cheer||flash||ripple||s.scene==='field'||s.scene==='car'&&!s.car.end);
  }

  // 命中、画面和回放共用这一套布置。窄屏把室内的次要操作移到状态条下方。
  function buttons(){
    const items=[];
    const add=(id,x,y,a,b,text,icon,color='white')=>items.push({id,x,y,w:a,h:b,text,icon,color});
    const row=(i,id,text,icon,color)=>add(id,w/2+i*(small?133:155),h-53,small?123:142,small?57:58,text,icon,color);
    if(s.menu==='dress'){
      const d=s.draft,x=small?215:1066,y=small?30:28;
      add('close',x+144,y+33,47,47,'','close','muted');
      for(let i=0;i<2;i++)add('pet'+i,x+(i-.5)*163,y+111,152,90,s.pets[i].name,'',d.active===i?'chosen':'muted');
      for(let i=0;i<4;i++)add('hat'+i,x+(i-1.5)*81,y+227,71,58,'','',d.hats[d.active]===i?'chosen':'muted');
      add('save',x,y+301,314,55,'穿好啦','','gold');
    }else if(s.scene==='home'){
      add('dress',w-(small?66:86),small?105:47,small?106:118,50,'装扮','bag');
      add('nap',w-(small?184:219),small?105:47,small?106:118,50,s.asleep?'醒来':'小睡','moon');
      if(s.menu==='out'){
        row(-1,'close','返回','back');row(0,'field','去草地','sprig','gold');row(1,'car','开小车','car','gold');
      }else{
        row(-1,'feed','喂点心','cookie');row(0,'play','抛球','ball');row(1,'go','出门','door','gold');
      }
    }else{
      add('home',w-(small?42:80),small?42:47,small?56:112,54,small?'':'回家','home');
      if(s.scene==='field'){
        row(-1,'bell','摇铃','bell');row(0,'friend',s.field.friend?'告别':'喊伙伴','paw');row(1,'car','开小车','car','gold');
      }else if(!s.car.end){
        add('brake',small?87:114,h-53,small?145:175,61,'刹车 / 倒车','back');
        add('jump',w/2,h-53,small?96:136,57,'跳起','jump','glass');
        add('gas',w-(small?79:105),h-53,small?128:149,63,'加速','gas','gold');
      }else{
        add('retry',w/2-80,h-65,145,57,'再跑一次','back');
        add('home',w/2+80,h-65,145,57,'回家','home','gold');
      }
    }
    return items;
  }
  const hot=p=>buttons().find(b=>abs(b.x-p.x)<=b.w/2&&abs(b.y-p.y)<=b.h/2)?.id;
  function down(p){
    const id=hot(p);idle=0;
    if(id==='gas'||id==='brake'){
      controls.set(p.id,id);
      s.car[id==='gas'?'throttle':'brake']=.19;
      return true;
    }
    if(press)return false;
    if(id){press={id,start:p};return true;}
    if(s.menu){
      if(s.menu==='dress'&&abs(p.x-(small?215:1066))<182&&p.y>28&&p.y<380)return false;
      press={id:'close',start:p};return true;
    }
    if(s.scene==='home'){
      const q=hpet;
      const lifted=!s.asleep&&abs(p.x-q.x)<85*stride()&&p.y>q.y-q.z-232*stride()&&p.y<q.y-q.z+18;
      press={id:lifted?'pet':'floor',start:p,origin:{...q}};
      if(lifted)target=ball=null;
      return true;
    }
    if(s.scene==='field'){press={id:'grass',start:p};moveField(p);return true;}
    return false;
  }
  function move(p){
    if(controls.has(p.id)){
      if(hot(p)!==controls.get(p.id))up(p,true);
      return true;
    }
    if(press?.start.id!==p.id)return false;
    if(press.id==='grass'){moveField(p);return true;}
    const dx=p.x-press.start.x,dy=p.y-press.start.y;
    if(hypot(dx,dy)>7)press.drag=true;
    if(press.id==='pet'&&press.drag){
      hpet.x=boundHome(press.origin.x+dx,0).x;
      hpet.z=clamp(press.origin.z-dy+14,0,hpet.y-250);hpet.vz=0;
    }
    return true;
  }
  function up(p,cancelled=false){
    if(cancelled&&controls.has(p.id))s.car[controls.get(p.id)==='gas'?'throttle':'brake']=0;
    if(controls.delete(p.id))return true;
    if(press?.start.id!==p.id)return false;
    const q=press;press=null;
    if(cancelled){
      if(q.id==='pet')Object.assign(hpet,q.origin);
      if(q.id==='grass')target=null;
      return true;
    }
    const end=p.x===undefined?q.start:p;
    if(q.id==='pet'&&q.drag){
      if(reduced)hpet.z=0;
      else if(hpet.z<10)leap(255);
      care(0,2,0);cheer=.61;
    }else if(q.id==='floor')walkHome(end.x,end.y);
    else if(q.id==='pet'||q.id==='close'&&!q.drag||hot(end)===q.id)act(q.id);
    return true;
  }
  function blur(){
    if(press)up(press.start,true);
    if(s.scene==='car')s.car.throttle=s.car.brake=0;
    if(s.scene==='field')s.field.pending=false;
    hoverAt=null;hintHot='';held.clear();controls.clear();target=null;
    if(ball&&s.scene==='home')ball=null;
    return true;
  }
  function key(k,repeat,e){
    if(e?.ctrlKey||e?.metaKey||e?.altKey)return false;
    k=k.toLowerCase();
    if(k==='escape'){
      if(press){up(press.start,true);return true;}
      if(s.menu)act('close');
      else if(s.scene!=='home')act('home');
      else if(s.asleep)act('nap');
      else blur();
      return true;
    }
    let id;
    if(s.menu==='dress'){
      if(k==='arrowleft'||k==='arrowright')id='pet'+(1-s.draft.active);
      else if('1234'.includes(k)&&k.length===1)id='hat'+(Number(k)-1);
      else if(k==='enter')id='save';
    }else if(s.menu==='out')id={1:'field',2:'car',enter:'field'}[k];
    else if(k.startsWith('arrow')){
      if(s.scene==='car'&&k!=='arrowleft'&&k!=='arrowright')return false;
      if(s.scene==='home')s.asleep=false;
      held.add(k);idle=0;return true;
    }else if(s.scene==='home')id={f:'feed',p:'play',b:'dress',n:'nap',enter:'go',' ':'pet'}[k];
    else if(s.scene==='field')id={' ':'bell',b:'friend',enter:'car'}[k];
    else id={' ':'jump',r:'retry',enter:s.car.end?'home':'jump'}[k];
    if(!id)return false;
    if(!repeat)act(id);
    return true;
  }
  function release(k){return held.delete(k.toLowerCase());}
  function hover(p){hoverAt=p;hintHot=p?hot(p):'';return true;}
  function describe(){
    const p=pet(),status=p.name+'，饱腹 '+p.food+'%，心情 '+p.joy+'%，体力 '+p.energy+'%，星星 '+s.stars;
    const place=s.scene==='field'?'草地，收集 '+s.earned+' 颗'+(s.field.friend?'，和伙伴同行':'')+
      '，刺栗剩余体力 '+s.field.rivals.map(a=>a.hp).join('、'):
      s.scene==='car'?'月夜小车，'+Math.floor(s.car.x/20)+' 米，收集 '+s.car.stars.size+' 颗，'+
        (s.car.end==='empty'?'油用完了':s.car.end?'到达终点':'油量 '+Math.ceil(s.car.fuel)+'%'):
      s.menu==='dress'?'装扮 '+s.pets[s.draft.active].name:s.menu==='out'?'选择出行':s.asleep?'睡觉':ball?'追球':'在家';
    return [place,status,s.note].filter(Boolean).join('。');
  }
  function replay(frame){
    const tap=(x,y)=>{const p={id:2,x,y};down(p);up(p);};
    const click=id=>{const b=buttons().find(b=>b.id===id);if(b)tap(b.x,b.y);};
    if(frame===8)tap(w*.65,petY()+22);
    if(frame===38)tap(w*.21,petY());
    if(frame===101)tap(w*.29,petY()+24);
    if(frame===191)click('feed');
    if(frame===278)click('play');
    if(frame===416)click('dress');
    if(frame===461)click('pet1');
    if(frame===511)click('pet0');
    if(frame===544)click('hat1');
    if(frame===586)click('save');
    if(frame===657||frame===1262)click('go');
    if(frame===702)click('field');
    if(frame===760||frame===902||frame===1028){
      const b=s.field.flowers[frame===760?0:frame===902?1:2];
      tap(...fieldPoint(b.x,b.y-47));
    }
    if(frame===826||frame===867||frame===956)click('bell');
    if(frame===894)click('friend');
    if(frame===1146||frame===2170)click('home');
    if(frame===1176)tap(w*.88,petY()-20);
    if(frame===1281)click('car');
    if(frame===1335)down({...buttons().find(b=>b.id==='gas'),id:1});
    if(frame===1462||frame===1593||frame===1786)click('jump');
    if(frame===2100)up({id:1});
    if(frame===2260)tap(w*.5,petY());
    return frame>=2360;
  }

  function draw(c){
    const t=reduced?0:time;
    const ink='#403049',fur='#503442',cream='#fff5d9',paper='#fffdf8',gold='#ffcc47',pink='#fc597d';
    const rect=(x,y,a,b,r,fill,edge,line)=>box(c,x,y,a,b,r,fill,edge,line);
    const disc=(x,y,r,fill,edge,line)=>oval(c,x,y,r,r,fill,edge,line);
    const ellipse=(x,y,a,b,fill,edge,line)=>oval(c,x,y,a,b,fill,edge,line);
    const txt=(v,x,y,size,color=ink,weight=780,align='center')=>label(c,v,x,y,size,color,weight,align);
    const grad=(y,end,...colors)=>ramp(c,y,end-y,colors);
    function light(x,y,r,color){
      const g=c.createRadialGradient(x,y,0,x,y,r);
      g.addColorStop(0,color);g.addColorStop(1,color.slice(0,7)+'00');
      disc(x,y,r,g);
    }
    function form(fill,stroke,width,first,...points){
      c.beginPath();c.moveTo(...first);
      for(const p of points){
        if(p.length===2)c.lineTo(...p);
        else if(p.length===4)c.quadraticCurveTo(...p);
        else c.bezierCurveTo(...p);
      }
      if(fill){c.closePath();c.fillStyle=fill;c.fill();}
      if(stroke){c.strokeStyle=stroke;c.lineWidth=width;c.stroke();}
    }
    const line=(color,width,...points)=>form(null,color,width,...points);
    function at(x,y,k=1,a=0){c.save();c.translate(x,y);c.scale(k,k);if(a)c.rotate(a);}
    function star(x,y,r,fill=gold,border,spin=0){
      const pts=[];
      for(let i=0;i<10;i++){
        const a=PI*(i*.2-.5)+spin,s=i%2?.56*r:r;
        pts.push(x+cos(a)*s,y+sin(a)*s);
      }
      path(c,pts,border||fill,r*.15,fill);
    }
    function twinkle(x,y,r,color='#fff6c8'){
      form(color,null,0,[x,y-r],[x+r*.13,y-r*.16,x+r*.75,y],[x+r*.15,y+r*.12,x,y+r],
        [x-r*.15,y+r*.12,x-r*.75,y],[x-r*.15,y-r*.12,x,y-r]);
    }
    function heart(x,y,r,color=pink,edge){
      at(x,y,r/20);
      form(color,edge,2.7,[0,-11],[9,-26,29,-12,17,3],[12,10,4,17,0,19],
        [-4,17,-12,10,-17,3],[-29,-12,-9,-26,0,-11]);
      line('#fff9',3.8,[-13,-6],[-12,-10,-8,-10]);
      c.restore();
    }
    function cookie(x,y,r){
      at(x,y,r/20,-.19);
      disc(0,0,19,'#d19257','#a76d44',2);
      disc(0,-2,17,'#ffc979');
      line('#ffe8ac',3,[-13,-6],[-10,-14,-3,-14]);
      for(const [a,b,z] of [[-7,-4,3.4],[6,-9,2.9],[9,3,3.4],[-4,9,2.9],[-12,4,1.6],[1,0,1.7]])disc(a,b,z,'#94533e');
      c.restore();
    }
    function beachball(x,y,r,a){
      at(x,y,r/20,a);
      disc(0,0,19,'#ff796a','#9a4b53',2.5);
      form('#ffdd70',null,0,[-17,-6],[-5,-8,6,-2,14,11],[4,23,-9,19,-15,8]);
      form('#fff7d5',null,0,[-17,6],[-13,1,0,7,5,17],[-11,20,-17,6]);
      ellipse(-6,-11,6,2.6,'#fff9');
      c.restore();
    }
    function blossom(x,y,r,color){
      at(x,y,r/20,.27);
      for(let a=0;a<5;a++)disc(11*cos(a*tau/5),11*sin(a*tau/5),9,color);
      disc(0,0,7,'#ffbc3d');disc(-2,-2,2.5,'#fff2a7');
      c.restore();
    }
    function headwear(id,x,y,k,a=0){
      at(x,y,k,a);
      if(id===0){
        line('#4e4941',8,[0,8],[-2,-7,4,-18]);
        line('#72b657',4,[0,8],[-2,-7,4,-18]);
        form('#87d573',fur,3.6,[-1,-8],[-24,-6,-27,-17,-28,-25],[-6,-30,0,-15,-1,-8]);
        form('#b5e767',fur,3.6,[0,-12],[19,-7,32,-18,33,-34],[14,-37,2,-29,0,-12]);
        line('#f0ffab',3,[12,-23],[17,-29,25,-29]);
      }else if(id===1){
        form('#72c780',fur,3,[0,0],[-18,0,-28,-10,-29,-22],[-6,-24,0,0]);
        for(let j=0;j<6;j++)disc(13*cos(j*PI/3),13*sin(j*PI/3),9,'#fffcdb',fur,3.2);
        disc(0,0,11,'#ffb83c',fur,3.2);disc(-3,-4,3,'#fff3a9');
      }else if(id===2){
        for(const side of [-1,1]){
          c.save();c.scale(side,1);
          form('#ff788a',fur,3.6,[0,0],[22,-24,33,-23,30,4],[29,20,20,17,0,0]);
          line('#d34874',3,[7,0],[16,-3]);
          c.restore();
        }
        disc(0,0,9,'#ffd26a',fur,3.4);
      }else{
        star(0,0,24,'#ffcb3c','#9d5337');star(-2,-3,14,'#fff292');twinkle(-14,-14,7,paper);
      }
      c.restore();
    }
    // 脚跟跟随行进距离。身体、手臂、头、耳朵和发饰使用不同的旋转中心。
    function pup(x,y,k,index,hat,mode='walk'){
      const mini=mode==='mini',driver=mode==='driver',pal=mode==='pal',room=s.scene==='home'&&!mini;
      const active=!mini&&!pal,asleep=room&&s.asleep,drag=room&&press?.id==='pet'&&press.drag;
      const alt=!!index,coat=alt?'#47adbf':'#fc6d63',hair=alt?'#7fddc4':'#ffd395';
      const blink=!reduced&&!mini&&(t+index*1.62+.4)%3.84<.121;
      const hurt=s.scene==='field'&&active&&s.field.shield>1.6;
      const feed=room&&s.action==='bite',happy=pal?s.field.friend.cheer>0:active&&cheer>0;
      const walk=mini||driver||reduced?0:pal?s.field.friend.motion:motion;
      const step=pal?s.field.friend.phase:phase;
      const gx=driver?1:mini?0:gaze,gy=driver||mini?0:eyeY;
      const bend=driver?s.car.nod-s.car.a:mini?0:tilt;
      const lift=room?clamp(hpet.z/48,0,1):0;
      const wave=mini?0:sin(t*3.4+index);
      const rock=walk*sin(step),hop=walk*abs(cos(step))*8;
      const trying=room&&s.action==='try'&&!reduced?sin(PI*age/.46):0;
      const cast=s.scene==='field'&&!reduced?(pal?s.field.friend.bell:s.field.bell):0;
      const raise=active&&!driver&&s.action==='welcome'&&!reduced?sin(min(PI,age*5.4)):trying*.92;
      const body=asleep?19:mini||driver?0:wave*2.3-hop+impact*11;
      at(x,y,k);
      if(!mini&&!driver){
        for(const side of [-1,1]){
          const dx=side*(22+rock*18*(bend<0?-1:1)),dy=-max(0,side*cos(step))*walk*18-lift*(6+side*3);
          line(fur,14,[side*20,-32+body],[dx+rock*7,-18+dy*.72,dx,-9+dy]);
          at(dx+side*3,-7+dy,1,rock*.26);
          ellipse(0,0,12,7,fur);ellipse(0,-1,7,3.5,'#775064');c.restore();
        }
        c.translate(0,-65+body);
        c.rotate(rock*.134+bend*.118+(drag?.10*wave:0));
        c.translate(0,65);
        form(coat,fur,5,[-29,-90],[-42,-69,-47,-30],[-26,-16,24,-17,46,-30],[38,-77,30,-89]);
        form(alt?'#3387ad':'#e14f61',null,0,[-43,-37],[-13,-25,17,-26,43,-37],[43,-31],[-1,-10,-43,-31]);
        line('#fff6ce',3.5,[-28,-76],[0,-64,28,-76]);
        line('#a94d3c',8,[27,-80],[-4,-57,-32,-48]);line('#ffd97b',4,[27,-80],[-4,-57,-32,-48]);
        at(-29+rock*3,-41+hop*.46,1,-.15+walk*.27*cos(step));
        rect(-13,-10,28,22,7,'#ffaf43',fur,3);
        form('#ffe68f',fur,2.5,[-13,-6],[-12,-13,13,-13,15,-6],[10,7,-10,7,-13,-6]);
        disc(0,0,3,fur);c.restore();
        for(const side of [-1,1]){
          const ring=side===1&&cast>0&&cast<.49;
          const a=-side*(ring?1.53+sin(cast*25)*.37:.30+walk*.38+side*.76*rock+raise*1.42+lift*.4+(drag?.82:0)+wave*.043);
          at(side*35,-73,1,a);
          const arm=[0,0],paw=[side*7,19,side*5,36+raise*11];
          line(fur,19,arm,paw);line(cream,11,arm,paw);
          if(ring){at(5,44,1,-a);icon('bell',0,0,1.35);c.restore();}
          c.restore();
        }
      }
      const chew=feed&&age>.39?sin(age*37):0;
      const headY=mini?0:-137+(asleep?9:0)+chew*1.6;
      at((driver?6:gx*3)-walk*cos(step)*3,headY+trying*5,1,
        driver?bend*.63+.03:asleep?-.13:walk*sin(step-.82)*-.105+gx*.05+wave*.021+trying*.08);
      const squash=mini||reduced?0:(room?impact*.102-lift*.034:0)+chew*.024;
      c.scale(1+squash,1-squash);
      for(const side of [-1,1]){
        at(side*43,-39,1,side*(.1+wave*.045-lift*.18)+walk*sin(step-.95)*.24+(mini?0:leaf*.48)+trying*.27);
        c.scale(side,1);
        if(alt){
          form('#72cfbb',fur,4.8,[-14,3],[17,-43,57,3,42,51],[37,72,7,63,1,18]);
          ellipse(28,28,10,19,'#eda6a4');
        }else{
          form(hair,fur,4.8,[-19,-4],[-10,-34,24,-45,29,-21],[33,-2,22,12,12,15]);
          form('#fda397',null,0,[-4,-8],[1,-24,20,-29,20,-17],[20,-6,13,1,6,2]);
        }
        c.restore();
      }
      form(alt?hair:cream,fur,5,[-65,12],[-67,-25,-49,-62,-1,-62],[43,-63,68,-31,67,12],
        [66,47,34,67,0,66],[-41,65,-65,45,-65,12]);
      if(alt){
        form('#fff7dc',null,0,[-58,14],[-58,-26,-19,-41,0,-12],[18,-38,57,-33,59,13],
          [62,46,28,61,1,61],[-30,61,-57,48,-58,14]);
      }else{
        form('#f9d7ac',null,0,[-61,15],[-48,58,43,66,63,11],[65,40,34,63,0,63],[-41,61,-60,42,-61,15]);
        form('#ffda98',null,0,[-31,-53],[-9,-63,20,-60,33,-51],[23,-36,12,-31,11,-43],
          [7,-31,-5,-30,-5,-42],[-13,-34,-22,-40,-31,-53]);
      }
      c.save();c.translate(gx*(driver?18:7),gy*5+(asleep?4:0));
      c.scale(driver?.83:1,1);
      for(const side of [-1,1]){
        ellipse(43*side,21,12,9.5,alt?'#ffaeaa':'#ff9f9c');
        for(let j=0;j<2;j++)line('#ffcfbc',2.2,[43*side-4+j*6,23],[43*side-2+j*6,19]);
        const ex=side*24,ey=6;
        if(hurt)line(fur,4,[ex+side*5,ey-5],[ex-side*5,ey],[ex+side*5,ey+5]);
        else if(asleep||blink)line(fur,4.2,[ex-7,ey+1],[ex,ey+7,ex+7,ey+1]);
        else if(room&&happy&&s.action==='welcome')heart(ex,ey,8.5);
        else if(happy&&cheer>.24)line(fur,4.5,[ex-7,ey+1],[ex,ey-10,ex+7,ey+1]);
        else if(room&&s.action==='full')line(fur,4,[ex-6,ey],[ex+6,ey]);
        else{
          ellipse(ex,ey,6.3,8.1,fur);disc(ex-1.7,ey-3.4,2.15,paper);
        }
      }
      ellipse(0,13,5.5,3.7,'#9b6249');
      if(happy&&!asleep&&!hurt&&!(feed&&age<.82)){
        form(fur,fur,2,[-10,20],[0,23,10,20],[9,36,-9,36,-10,20]);
        ellipse(0,28,5.6,3.4,'#ff94a2');
      }else if(asleep||drag||hurt||feed&&age<.46)ellipse(0,24,5,feed?9:4.2,fur);
      else line(fur,3.9,[-10,21],[0,31+chew*4,10,21]);
      c.restore();
      const flip=mini?0:driver?bend*.75:leaf+wave*.063+trying*.4;
      headwear(hat,(hat?33:0)+gx*7,hat?-48:-59,hat===1?.92:1,flip+(hat?.28:0));
      c.restore();c.restore();
    }
    function cloud(x,y,k,fill){
      at(x,y,k);
      form(fill,null,0,[-61,20],[-74,18,-71,-3,-54,-6],[-55,-20,-39,-31,-24,-24],
        [-11,-51,25,-43,31,-15],[50,-20,57,-9,55,0],[71,0,73,20,61,20]);
      c.restore();
    }
    function icon(kind,x,y,k=1){
      at(x,y,k);
      if(kind==='cookie')cookie(0,0,13);
      if(kind==='paw'){
        ellipse(0,5,10,7,'#8568b8');
        for(const d of [-1,1]){
          ellipse(d*11,-3,3.2,4,'#8568b8');ellipse(d*4,-9,3.2,4.7,'#8568b8');
        }
      }
      if(kind==='ball')beachball(0,0,13,.1);
      if(kind==='moon'){
        form('#ffc850',null,0,[6,-12],[-13,-17,-18,6,-4,12],[3,15,12,10,13,5],[-1,8,-5,-8,6,-12]);
        twinkle(9,-6,5,'#f2a239');
      }
      if(kind==='bag'){
        rect(-12,-6,24,20,5,'#b7a0e2','#624676',2.5);
        line('#624676',2.5,[-6,-5],[-6,-16,6,-16,6,-5]);
        star(0,4,6,cream);
      }
      if(kind==='door'){
        rect(-10,-12,19,25,[10,10,2,2],'#a8603d','#74402d',2.1);
        rect(-6,-7,11,19,[5,5,1,1],'#df8f4a');
        disc(2,3,2,cream);
      }
      if(kind==='home'){
        form(cream,ink,2.6,[-10,0],[-10,11],[10,11],[10,0]);
        line(ink,3,[-13,0],[0,-12],[13,0]);rect(-3,2,6,10,1,ink);
      }
      if(kind==='bell'){
        disc(0,10,4,'#ba6849');disc(0,-11,3,'#995438');
        form(gold,'#995438',2,[-12,8],[-9,2,-9,-2],[-8,-14,8,-14,9,-2],[9,2,12,8]);
        line('#fff0ab',3,[-5,0],[-5,-5,-2,-5]);
      }
      if(kind==='close'){
        line(ink,3,[-6,-6],[6,6]);line(ink,3,[6,-6],[-6,6]);
      }
      if(kind==='back')line(ink,3,[1,-8],[-7,0],[1,8]);
      if(kind==='back')line(ink,3,[8,0],[-5,0]);
      if(kind==='jump'){
        line(paper,3,[-9,2],[0,-7],[9,2]);line(paper,3,[0,-6],[0,10]);
      }
      if(kind==='gas')for(const d of [-4,5])line('#704024',3.3,[d-3,-8],[d+4,0],[d-3,8]);
      if(kind==='sprig')headwear(0,0,7,.46);
      if(kind==='car'){
        rect(-10,-9,17,14,[7,7,1,1],'#bde4ff',ink,2);
        rect(-15,-2,30,10,4,'#ff6b59',ink,2);
        disc(11,2,2,cream);
        for(const side of [-1,1]){disc(side*9,8,4.7,ink);disc(side*9,8,2,cream);}
      }
      if(kind==='flag'){
        line('#e7e2ff',2.7,[-6,-10],[-6,11]);
        form('#ff7876',null,0,[-5,-10],[12,-5],[-5,1]);
      }
      if(kind==='fuel'){
        rect(-5,-13,10,7,2,'#ffc091');rect(-10,-9,20,22,5,'#ff6967',cream,1.4);
        line(cream,3,[-4,2],[4,2]);line(cream,3,[0,-2],[0,6]);
      }
      if(kind==='lock'){
        line('#796580',2.6,[-6,-1],[-6,-14,6,-14,6,-1]);rect(-9,-2,18,14,4,'#796580');disc(0,4,2,paper);
      }
      c.restore();
    }
    function touchRing(){
      if(!ripple||reduced)return;
      const r=ripple.life*2;
      ellipse(ripple.x,ripple.y,45-27*r,15-7*r,null,'rgba(255,248,198,'+r+')',3);
    }
    function bedroom(){
      const split=small?521:491,dx=small?0:-170*dressing;
      rect(0,0,w,h,0,grad(0,split,'#8e8db4','#9695bb','#a09cbb'));
      light(w*.5+dx,split-110,small?300:520,'#ffdcce20');
      rect(0,split,w,h-split,0,grad(split,h,'#b399a0','#ae929c','#a68995'));
      rect(0,split-6,w,9,0,'#ded0cf78');
      rect(0,split+3,w,3,0,'#78576a1b');
      const winX=w*(small?.43:.518)+dx,winY=small?220:143;
      at(winX,winY,small?.91:1);
      light(0,10,205,'#d5d6ff68');
      rect(-81,-62,162,140,24,'#56507d4d');
      rect(-81,-66,162,134,24,'#e8dce4');
      rect(-76,-61,152,124,20,grad(-62,60,'#242059','#423979'));
      c.save();c.clip();
      for(let i=0;i<15;i++){
        const x=rnd(i+4)*150-75,y=rnd(i+5)*80-59;
        twinkle(x,y,(.79+.22*cos(i+t*2))*(i%3?2.3:4.8));
      }
      cloud(-34+sin(t*.17)*18,-5,.36,'#8379b9');
      at(41,-28,1.48,.19);icon('moon',0,0);c.restore();
      form('#526397',null,0,[-78,43],[-28,7,64,1,79,23],[80,65],[-79,65]);
      form('#384a73',null,0,[-78,34],[-21,18,63,50,79,47],[80,65],[-79,65]);
      rect(-3,-67,6,138,0,'#efe5ed');
      c.restore();
      rect(-87,60,174,11,6,'#f8edf1');
      c.restore();
      at(small?350:960+dx,small?231:147,small?.72:1);
      for(const y of [-41,26,86]){
        rect(-40,y+3,80,10,4,'#714c6545');rect(-41,y,82,6,3,'#d3a378');
        rect(-29,y+6,9,8,2,'#a5715e');rect(19,y+6,9,8,2,'#a5715e');
      }
      beachball(0,-59,18,.42);
      ellipse(0,20,15,6,'#9b6a5f');
      for(const side of [-1,1]){
        at(side*10,-7,1,-side*.72+.06*sin(t*1.5));
        ellipse(0,-8,8,16,'#76bf8e','#54847d',2);
        c.restore();
      }
      form('#da836c','#af6058',2,[-17,-3],[17,-3],[13,21],[-13,21]);
      rect(-20,-5,40,6,2,'#ffd199');heart(0,9,6,cream);
      icon('car',0,64,1.65);c.restore();
      const x=w/2+dx,y=petY()+2;
      at(x,y,small?.89:1);
      ellipse(0,4,141,35,'#76576a35');
      ellipse(0,0,140,35,'#a86a89');
      ellipse(0,0,133,31,'#d18ba4');
      ellipse(0,0,120,26,'#be7e9e');
      c.save();c.setLineDash([7,8]);ellipse(0,0,126,29,null,'#ffe1c894',2);c.restore();
      c.restore();
      touchRing();
      const p=hpet,k=stride(),cx=max(footLimit(),p.x+dx),cy=p.y;
      if(s.asleep)rect(0,0,w,h,0,'#25234b58');
      ellipse(cx,cy+1,max(34,68-p.z*.12)*k,13*k,'#58385737');
      ellipse(cx,cy+1,45*k,7*k,'#542f5227');
      const who=s.draft?.active??s.active,hat=s.draft?.hats[who]??pet().hat;
      pup(cx,cy-p.z,k,who,hat);
      if(ball){
        ellipse(ball.x,petY()+1,23,6,'#522f4b2b');
        beachball(ball.x,ball.y,25,reduced?0:ball.t*8);
      }
      if(s.action==='catch')beachball(cx,cy-p.z-53,24,age*3);
      if(s.action==='bite'&&age<.43){
        const f=reduced?1:ease(clamp(age/.39,0,1));
        cookie(mix(w/2-(small?133:155),cx,f),mix(h-74,cy-p.z-116*k,f)-sin(PI*f)*96,25*(1-.45*f));
      }
      if(s.asleep){
        for(let i=0;i<3;i++)txt('z',cx+(cx>w*.6?-1:1)*(57+i*9),cy-202-i*22+sin(t*2+i)*3,18+i*4,paper);
      }
      if(cheer>0&&!reduced){
        c.save();c.globalAlpha=min(1,cheer*6);
        const count=settling?9:6;
        for(let i=0;i<count;i++){
          const a=PI*(i/(count-1)*1.27-.135);
          const x=cx-k*(95+4*sin(t*6+i))*cos(a),y=cy-p.z-k*(140+101*sin(a))+cos(t*6+i)*7;
          if(i%2)twinkle(x,y,11+4*sin(t*4+i),'#fff1a1');
          else star(x,y,7+4*abs(sin(t*6+i)),gold,'#fff5bc',t+i);
        }
        c.restore();
      }
      if(settling){
        const x=w/2,y=small?325:181;
        c.save();c.globalAlpha=min(1,settling*4);
        rect(x-69,y-22,138,44,22,'#fffae5',cream,2);
        star(x-42,y,13);txt('+'+s.lastTrip+' 颗',x+13,y,19);
        if(!reduced){
          for(let i=0;i<3;i++){
            const u=clamp((1.88-settling-i*.13)/.61,0,1);
            if(u>0&&u<1)star(mix(x-42,small?361:550,u),mix(y,47,u)-sin(PI*u)*38,13-4*u,gold,'#fff7d4',u*2);
          }
        }
        c.restore();
      }else if(s.note&&s.menu!=='dress'){
        const width=min(w-22,48+s.note.length*19),bx=clamp(cx,width/2+9,w-width/2-9);
        const by=max(88,cy-p.z-270*k);
        rect(bx-width/2,by-22,width,44,22,paper);
        form(paper,null,0,[cx-11,by+19],[cx+10,by+19],[cx,by+32]);
        txt(s.note,bx,by,18);
      }
    }
    function meadow(){
      const f=s.field,k=zoom(),p=pet();
      rect(0,0,w,h,0,grad(0,h,'#8fca71','#95cf76','#8ec971'));
      at(w/2,h/2,k);c.translate(-f.camX,-f.camY);
      const near=(x,y,pad=0)=>abs(x-f.camX)<w/(2*k)+pad&&abs(y-f.camY)<h/(2*k)+pad;
      for(const [x,y] of [[506,435],[1054,348],[395,1050],[1375,870]])ellipse(x,y,158,72,'#588f4a30');
      for(let i=0;i<23;i++){
        const x=rnd(i+90)*1710,y=rnd(i+335)*1230;
        if(!near(x,y,20))continue;
        if(i%4===0){
          blossom(x,y,4.7+rnd(i)*3,i%3?'#fff4c7':'#ffb7a6');
          if(i%2===0)blossom(x+15,y+7,3.9,'#fff1b2');
        }else{
          const a=rnd(i+6)*9+4;
          line(i%3?'#6da75179':'#c1e480c4',3.4,[x-a*.65,y-a*.66],[x,y],[x+a*.41,y-a*.87]);
        }
      }
      touchRing();
      const layers=[];
      for(const [x,y,k] of [[645,317,.97],[938,170,.78],[1198,484,.96],[1511,645,1.07],
        [1502,906,1.08],[1591,1094,1.2],[946,1080,1.1],[1059,880,1.05],[594,1031,1.2],
        [322,975,1],[239,603,1.04],[705,1202,1.21]]){
        if(near(x,y,224))layers.push({x,y,k,kind:'tree'});
      }
      for(const [x,y] of [[827,382],[936,714],[1345,775],[1292,1061],
        [964,1084],[1355,168],[333,1112],[1515,460]]){
        if(near(x,y,85))layers.push({x,y,kind:x%3===0?'stone':'bush'});
      }
      for(const b of f.flowers)if(near(b.x,b.y,100))layers.push({...b,kind:'flower'});
      for(const a of f.rivals)if(!a.banked&&near(a.x,a.y,151))layers.push({...a,kind:'rival'});
      if(f.friend)layers.push({...f.friend,kind:'pal'});
      layers.push({x:f.x,y:f.y,kind:'player'});
      const bark='#514039';
      for(const wave of f.waves){
        if(wave.age<=0||reduced)continue;
        const {x,y,radius:r,pal}=wave,u=wave.age/.36;
        c.save();c.globalAlpha=1-u;
        ellipse(x,y,r,r*.86,null,pal?'#bcfaff':'#fff7b9',7);
        ellipse(x,y,r*.94,r*.81,null,pal?'#74c3d5':'#fde78a',2.5);
        for(let i=0;i<9;i++)twinkle(x+cos(i*tau/9)*r,y+sin(i*tau/9)*r*.86,10,paper);
        c.restore();
      }
      for(const b of layers.sort((a,b)=>a.y-b.y)){
        const {kind,x,y}=b;
        at(x,y,b.k||1);
        if(kind==='tree'){
          if(x-f.x<91&&x-f.x> -91&&y>f.y&&y-f.y<226)c.globalAlpha=.43;
          ellipse(0,0,64,13,'#487a47a9');
          rect(-15,-108,30,107,6,'#a5714d',bark,4.6);
          rect(-9,-62,5,48,2,'#e3ad71');
          ellipse(0,-117,66,60,'#76c765',bark,4.4);
          line('#b2df82',6,[-47,-140],[-38,-158,-15,-164]);
          ellipse(28,-90,41,37,'#66ae58',bark,4.4);
          ellipse(-30,-88,42,38,'#68b65f',bark,4.4);
          ellipse(-30,-105,13,5,'#91d56e');
          if(x%3===0){disc(27,-130,9,'#ffad52',bark,2.4);disc(24,-133,2.5,cream);}
        }else if(kind==='stone'){
          ellipse(0,0,54,9,'#487a476a');
          rect(-43,-52,86,52,25,'#afa89b',bark,4);
          ellipse(-14,-35,12,6,'#d8d2be');
        }else if(kind==='bush'){
          ellipse(0,0,50,8,'#487a476a');
          for(const side of [-1,1])ellipse(side*21,-18,23,18,'#66ac55',bark,3.3);
          ellipse(0,-31,25,22,'#80d167',bark,3.5);
          blossom(18,-41,8,'#fff3cc');
        }else if(kind==='flower'){
          ellipse(0,0,28,7,'#49783f66');
          for(const side of [-1,1]){
            at(side*11,-9,1,side*.31);
            ellipse(0,0,14,8,'#6cba58','#48604a',2.5);c.restore();
          }
          if(!b.picked){
            if(b.open){
              const y=-55+sin(t*3+x)*4;
              light(0,y,46,'#fff59d82');
              heart(0,y,23,'#ff5377','#ad3e61');
              twinkle(24,y-14,5+sin(t*3+x)*2,paper);
            }else{
              const sway=sin(t*2+x);
              at(0,-10,1,sway*.08);
              line('#427154',6,[0,0],[0,-20]);
              form('#ff925d','#663f45',3.5,[-24,-23],[-28,-35,-20,-52,-11,-43],[-4,-58,1,-58,11,-44],
                [22,-52,29,-34,24,-22],[21,-3,-20,-2,-24,-23]);
              line('#ffce72',3.7,[-16,-23],[-18,-29,-15,-33]);
              for(const d of [-1,1])line(ink,2.3,[d*8-3,-22],[d*8,-18,d*8+3,-22]);
              c.restore();
            }
          }else blossom(0,-18,12,'#fff2ca');
        }else if(kind==='rival'){
          const fleeing=b.flee>0||!b.hp;
          const recoil=reduced?0:max(0,b.hit-.29)/.3;
          if(b.hit)light(0,-41,107,b.pal?'#73f5e6ab':'#ff7959bd');
          if(!b.hp)c.globalAlpha=clamp((b.hit-.1)/.49,0,1);
          ellipse(0,0,46,10,'#4a653f6f');
          const a=sin(t*13+x*.02);
          at(0,-44-6*abs(a)-16*sin(recoil*PI),b.hp||reduced?1:.78+b.hit*.38,
            (fleeing?a*.17:a*.083)+sin(recoil*PI*3)*recoil*.26);
          for(const i of [-1,1])ellipse(i*22,38+i*5*a,12,7,bark);
          form('#ad4e45',ink,4.3,[-46,9],[-58,-11],[-46,-14],[-51,-37],[-28,-34],
            [-22,-57],[-7,-45],[6,-64],[18,-41],[39,-48],[38,-25],[56,-22],[47,-6],
            [54,10],[42,39,-37,50,-46,9]);
          ellipse(0,-3,44,39,'#d16948',ink,3.8);
          ellipse(0,9,36,25,'#ffe7bc',ink,3.5);
          ellipse(-14,-29,11,3.8,'#ffa55e');
          for(const i of [-1,1]){
            if(b.hit)line(ink,3.5,[i*18,1],[i*9,6],[i*18,11]);
            else if(fleeing)line(ink,3.2,[i*15-4,8],[i*15,3,i*15+5,8]);
            else{
              disc(i*14,6,3.5,ink);
              line(ink,3.4,[i*18,-1],[i*9,2]);
            }
          }
          if(fleeing)ellipse(0,19,4,6,ink);
          else line(ink,3.2,[-6,18],[0,13,6,18]);
          c.restore();
        }else{
          const friend=kind==='pal',i=friend?1-s.active:s.active;
          ellipse(0,0,friend?39:50,10,'#48634079');
          const shield=f.shield&&!friend;
          const flinch=shield&&!reduced?sin(clamp((2.2-f.shield)/.36,0,1)*PI):0;
          if(shield)ellipse(0,-74,76,91,'#fafefb38','#fff7bf',3);
          if(flinch)light(0,-34,108,'#ff8056c8');
          else if(friend?b.cheer:cheer)light(0,-44,110,friend?'#abffedbd':'#ffc24acc');
          if(flinch)c.translate(f.knock*flinch*12,-flinch*11);
          pup(0,0,friend?.53:.68,i,s.pets[i].hat,friend?'pal':'walk');
        }
        c.restore();
      }
      // 主角的绿条在头顶，刺栗的红条贴着脚下。擦肩时也不会跨过角色左右跳边。
      function number(x,y,text,color){
        c.font='800 23px '+uiFont;c.textAlign='center';c.textBaseline='middle';
        c.lineWidth=5;c.strokeStyle=ink;c.strokeText(text,x,y);c.fillStyle=color;c.fillText(text,x,y);
      }
      for(const a of f.rivals){
        if(a.banked||hypot(a.x-f.x,a.y-f.y)>555)continue;
        const behind=a.y<f.y-37&&abs(a.x-f.x)<96;
        const above=behind||a.y>f.camY+(h/2-93)/k-55;
        const x=a.x,y=behind?min(a.y-147,f.y-242):above?a.y-147:a.y+14;
        c.save();
        if(!a.hp)c.globalAlpha=clamp((a.hit-.1)*5,0,1);
        rect(x-41,y,82,12,6,ink,paper,1.5);
        if(a.bar>.1)rect(x-39,y+2,78*a.bar/12,8,4,'#ffc575');
        if(a.hp)rect(x-39,y+2,78*a.hp/12,8,4,'#ff606f');
        if(a.hit){
          const rise=reduced?0:(.59-a.hit)*23;
          number(x,y+(above?-18:41)-rise,'−6',a.pal?'#acffff':'#ffded4');
        }
        c.restore();
      }
      let barY=f.y-178;
      if(f.friend){
        const overlap=ease(clamp((109-abs(f.friend.x-f.x))/32,0,1));
        barY=mix(barY,min(barY,f.friend.y-139),overlap);
      }
      rect(f.x-52,barY,104,14,7,ink,paper,2);
      if(p.energy)rect(f.x-49,barY+3,98*p.energy/100,8,4,p.energy<=20?'#ff9850':'#69ee92');
      if(f.loss&&f.shield>1.58)number(f.x,barY-22-(reduced?0:(2.2-f.shield)*36),'−'+f.loss,'#ffc376');
      for(const a of f.rewards){
        const u=1-a.life/(a.count>1?.68:.43);
        c.save();c.globalAlpha=min(1,a.life*6);
        const owner=a.pal&&f.friend?f.friend:f;
        const base=a.count>1?a.x:owner.x+(owner.x>f.x?103:-103);
        const half=w/(2*k)-42,x=clamp(base,f.camX-half,f.camX+half);
        const slot=abs(a.x-f.x)<96&&a.y<f.y-37?min(a.y-120,f.y-237):a.y+16;
        const y=min(f.camY+(h/2-108)/k,a.count>1?slot:owner.y-76)-(reduced?0:u*32);
        if(a.pal&&f.friend&&u<.84&&!reduced){
          const step=ease(u/.84);
          const side=f.friend.x>f.x?1:-1;
          heart(mix(a.x,f.friend.x+31*side,step)+side*sin(step*PI)*104,
            mix(a.y,f.friend.y-50,step)-sin(step*PI)*33,14);
        }
        star(x-21,y,13,gold,'#fff9cd');number(x+11,y,'+'+a.count,a.pal?'#bffff3':'#fffac7');
        c.restore();
      }
      c.restore();
    }
    function highway(){
      const car=s.car,k=roadZoom(),offset=car.x;
      rect(0,0,w,h,0,grad(0,h*.77,'#191441','#322765','#584783'));
      const mx=(small?303:952)-offset*.005,my=(small?180:143)-car.camY*.018,mr=small?47:59;
      light(mx,my,3.8*mr,'#ffdd8b39');
      disc(mx,my,mr,grad(my-mr,my+mr,'#fffadd','#fff0a0'));
      for(let i=0;i<(small?26:42);i++){
        const x=((rnd(i+3)*(w+48)-offset*.017)%(w+48)+w+48)%(w+48)-24;
        const y=13+rnd(i+32)*(small?366:320);
        if(hypot(x-mx,y-my)<mr+7)continue;
        const size=1+.24*sin(i*23+t*2);
        if(i%5===0)star(x,y,5.4*size,'#fff9d9');
        else if(i%4===0)twinkle(x,y,5*size);
        else disc(x,y,(1+rnd(i)*1.4)*size,paper);
      }
      for(let i=-1;i<8;i++){
        const x=i*327+133-offset*.063+(reduced?0:sin(t*.14+i)*8);
        if(x< -140||x>w+140)continue;
        const y=(small?196:93)+rnd(i+88)*144;
        cloud(x,y,(1+rnd(i)*.54)*(small?.72:1),'#aca7c897');
      }
      // 月亮、云、远山和山脚各自以不同的速度经过镜头。
      for(let layer=0;layer<2;layer++){
        const factor=layer?.158:.078,dx=small?186:283;
        const base=(small?346:252)+layer*76-car.camY*factor;
        const step=offset*factor,start=Math.floor(step/dx)-1;
        for(let i=start;i<=start+Math.ceil(w/dx)+3;i++){
          const x=i*dx-step+(layer?0:dx*.43),y=base-74+rnd(i+layer*15+44)*138;
          const half=dx*.92;
          form(layer?'#5e668a':'#666692',null,0,[x-half,y+238],[x-15,y+10],[x-2,y-6,x+11,y+7],
            [x+half,y+238],[x+half,h],[x-half,h]);
          const cap=half*.155;
          if(!layer)form('#8784a8',null,0,[x-cap-8,y+41],[x-15,y+10],[x-2,y-6,x+11,y+7],
            [x+cap+7,y+41],[x+5,y+32],[x-7,y+41]);
        }
      }
      for(let layer=0;layer<2;layer++){
        const factor=layer?.43:.27,move=offset*factor,step=layer?119:211;
        const y=(small?480:431)+layer*66-car.camY*factor*.83;
        const curve=x=>y+sin((x+move)*.009+layer)*29+sin((x+move)*.0037)*46;
        const points=[-10,h];
        for(let x=-10;x<w+20;x+=10)points.push(x,curve(x));
        points.push(w+11,h);path(c,points,null,0,layer?'#455e71':'#536b7e');
        const start=Math.floor(move/step)-1;
        for(let i=start;i<start+w/step+3;i++){
          const x=i*step-move+rnd(75+i)*65;
          const scale=(.52+rnd(i+73)*.44)*(small?.78:1);
          at(x,curve(x)+12,scale);
          if(!layer&&i%3===0){
            rect(-25,-41,50,41,3,'#927e90');
            rect(10,-63,8,20,1,'#8d697e');
            form('#8d586e',null,0,[-34,-39],[-2,-68],[33,-39]);
            rect(-13,-29,16,29,[7,7,0,0],'#52466d');
            rect(8,-30,11,13,1,'#ffd18f');
          }else{
            const color=layer?'#3d576a':'#475e75';
            rect(-6,-64,12,64,3,'#383557');
            if(i%3!==0){
              for(let n=0;n<3;n++){
                const a=50-8*n;
                form(color,color,6,[-a,-26-31*n],[0,-108-25*n],[a,-26-31*n]);
              }
            }else{
              disc(-20,-56,31,color);disc(22,-63,35,color);disc(2,-88,38,color);
            }
          }
          c.restore();
        }
      }
      const [ox,oy]=carPoint(0,0);
      at(ox,oy,k);
      const left=Math.floor(-ox/k/8)*8-8,right=left+w/k+24;
      const points=[];
      for(let x=left;x<=right;x+=8)points.push(x,road(x));
      path(c,[left,900,...points,right,900],null,0,grad(-110,375,'#3a466d','#323d62','#2b3458'));
      c.save();c.clip();
      path(c,points,'#45666c',34);
      path(c,points,'#609277',7);
      for(let i=Math.floor(left/86);i<=right/86;i++){
        const x=i*86,y=road(x);
        ellipse(x,y+rnd(i)*128+34,2+rnd(i+40)*6,2+rnd(i+3)*2,'#68729747');
      }
      c.restore();
      for(let i=Math.floor(left/84);i<=right/84;i++){
        const x=i*84+13,y=road(x);
        at(x,y+1,1,Math.atan(road(x,true)));
        if(i%4===0){
          line('#64987d',3,[-7,0],[-8,-11,-12,-15]);
          line('#64987d',3,[0,0],[2,-10,9,-14]);
          line('#64987d',3,[-4,0],[-4,-20]);
        }else if(i%3===0){
          line('#699573',3,[0,0],[0,-15]);disc(0,-17,5,'#b7a3a1');
        }
        c.restore();
      }
      if(finish<right){
        at(finish+80,road(finish+80));
        rect(-6,-188,12,188,6,'#ebd6d0');
        form('#ff746d',null,0,[0,-180],[104,-148],[0,-116]);
        star(30,-148,14,cream);
        c.restore();
      }
      for(const [x,alt] of trail){
        if(car.stars.has(x)||x<left-24||x>right+24)continue;
        const y=road(x)-alt;
        light(x,y,38,'#ffd54845');
        star(x,y,20+sin(t*3+x)*1.1,'#ffcc37','#ffdf74',.09*sin(t*2+x));
        line('#fff2a3',3,[x-4,y-9],[x,y-15]);
      }
      for(const x of [1790,4625]){
        if(!car.cans.has(x)&&x>left-23&&x<right+23){
          const y=road(x)-79;
          light(x,y,45,'#ff6b6680');icon('fuel',x,y,1.7);
        }
      }
      for(const a of car.wheels){
        const height=abs(a.y+rad-road(a.x));
        ellipse(a.x,road(a.x)+5,max(6,28-height/5),6,'#2424406e');
      }
      if(!reduced&&abs(car.v)>80){
        for(let i=0;i<6;i++){
          const f=(time*3+i/6)%1;
          const x=car.x-93-f*104;
          ellipse(x,car.y-12-f*16+sin(i+time)*6,2+f*6,3+f*4,'rgba(242,220,185,'+(1-f)*.41+')');
        }
      }
      at(car.x,car.y,1,car.a);
      const dark='#33253f',cherry='#fa605b';
      for(const a of car.wheels)line(dark,9,[a.side*span,4],[a.side*span,a.dip-21]);
      c.translate(0,car.dip);c.rotate(car.pitch);
      const glow=c.createLinearGradient(93,-34,235,-25);
      glow.addColorStop(0,'#ffefaa6a');glow.addColorStop(1,'#ffe6a000');
      form(glow,null,0,[92,-44],[246,-72],[248,14],[92,-21]);
      line(dark,4,[-77,-48],[-86,-100]);
      at(-86,-95,1,.12+sin(t*7)*.10);
      form('#ffc856',null,0,[0,0],[-36,10],[-2,19]);disc(0,-5,5,'#ffe27f');
      c.restore();
      at(-55,-74,1,-.14);
      rect(-16,-29,29,81,13,'#ffe9c0',dark,3);rect(-12,-24,6,56,3,paper);
      c.restore();
      form('#e3535d',dark,3,[-47,-39],[-44,-85,-6,-90,11,-55],[14,-38]);
      pup(-27,-29,.535,s.active,pet().hat,'driver');
      line(dark,7,[49,-46],[35,-75]);
      line(dark,7,[21,-69],[45,-84]);
      line(fur,16,[-28,-68],[-4,-60,20,-67]);line(cream,10,[-28,-68],[-4,-60,20,-67]);
      line(fur,14,[-4,-72],[14,-80,32,-79]);line(cream,9,[-4,-72],[14,-80,32,-79]);
      form('#c6f6ff88','#e2f6ff',5,[49,-46],[39,-96],[54,-97],[73,-47]);
      line('#fff',3,[50,-90],[60,-64]);
      form(cherry,dark,4,[-103,-15],[-104,-45,-97,-58,-74,-58],[72,-58],[93,-58,106,-46,106,-20],
        [102,-8,96,-5,84,-5],[-92,-5],[-100,-5,-103,-15]);
      line('#ff9b7b',4,[-89,-50],[-15,-50]);
      line(cream,8,[-99,-21],[99,-21]);
      rect(-108,-17,23,10,4,'#d4d9ec');rect(89,-16,23,10,4,'#e5e8ef');
      ellipse(94,-37,10,12,'#ffe088','#e28c55',2.4);ellipse(96,-39,6,8,'#fffbd8');
      star(-2,-32,13,cream,'#db4e55');
      c.restore();
      for(const a of car.wheels){
        at(a.x,a.y,1,car.spin);
        disc(0,0,rad,dark);disc(0,0,21,'#4b3857');
        disc(0,0,16,cream);disc(0,0,6,dark);
        for(let i=0;i<5;i++)disc(11*cos(i*tau/5),11*sin(i*tau/5),2.7,'#e65450');
        c.restore();
      }
      c.restore();
    }
    function overlay(){
      function panel(x,y,a,b,fill,outline){
        rect(x-a/2,y-b/2+4,a,b,b/2,'#37274e28');
        rect(x-a/2,y-b/2,a,b,b/2,fill,outline,outline?2:0);
      }
      const night=s.scene==='car';
      if(s.menu==='dress'){
        const x=small?215:1066,y=small?30:28;
        rect(x-182,y+7,364,350,27,'#4335502f');rect(x-182,y,364,350,27,paper);
        txt('选伙伴',x-153,y+34,21,ink,780,'left');
        star(x+62,y+33,12);txt(s.stars,x+90,y+34,20);
        txt('戴什么',x-153,y+179,18,ink,750,'left');
        if(s.note)txt(s.note,x+153,y+179,14,'#995235',700,'right');
      }else if(night){
        const b=s.car,y=small?42:47,left=small?13:24;
        panel(left+(small?96:112),y,small?192:224,50,'#494578c9','#fff2');
        icon('flag',left+21,y,.93);
        txt(Math.floor(b.x/20)+' m',left+74,y,small?16.5:19,paper);
        star(left+(small?129:149),y,13+flash*6);txt(b.stars.size,left+(small?162:188),y,20,paper);
        const u=left+(small?266:310);
        panel(u,y,small?125:145,50,'#494578c9','#fff2');
        icon('fuel',u-(small?40:49),y,.92);
        const a=small?69:83;
        rect(u-a/2+14,y-5,a,10,5,'#282346');
        rect(u-a/2+14,y-5,b.fuel*a/100,10,5,b.fuel>20?'#79e2a0':'#ff726d');
      }else{
        const room=s.scene==='home',y=small?41:47,p=pet();
        const size=small?106:156,gap=small?5:10;
        const meters=[['cookie','饱腹',p.food,'#ffab44'],['heart','心情',p.joy,'#fa7398'],['moon','体力',p.energy,'#aa8bec']];
        meters.forEach(([id,title,value,color],i)=>{
          const x=room?(small?10:24)+i*(size+gap):w-(small?115:202)-(2-i)*(small?52:59);
          if(room){
            panel(x+size/2,y,size,50,paper);
            if(id==='heart')heart(x+(small?15:24),y,small?9.5:13);
            else icon(id,x+(small?15:24),y,small?.75:1.08);
            const start=x+(small?28:47),end=x+size-(small?8:17);
            txt(title,start,y-7,small?14:16,ink,750,'left');
            c.font='700 '+(small?12.5:15)+'px '+uiFont;c.textAlign='right';c.fillStyle='#655675';
            c.fillText(value+'%',end,y-7,end-start-(small?32:40));
            rect(start,y+7,end-start,7,4,'#eee8ed');
            if(value)rect(start,y+7,(end-start)*value/100,7,4,color);
          }else{
            disc(x,y,23,paper);
            c.beginPath();c.arc(x,y,19,-PI/2,tau*(value/100-.25));c.lineWidth=3.3;c.strokeStyle=color;c.stroke();
            if(id==='heart')heart(x,y,10);else icon(id,x,y,.76);
          }
        });
        const x=room?(small?382:568):(small?55:70);
        panel(x,y,small?78:93,50,paper);
        star(x-18,y,13+flash*7,gold,'#f6af3b');txt(s.stars,x+15,y,21);
      }
      if(s.scene!=='home'&&s.note){
        const width=40+s.note.length*17;
        panel(w/2,small?111:104,width,40,'#302846d9');
        txt(s.note,w/2,small?111:104,17,paper,680);
      }
      if(night&&s.car.end){
        const x=w/2,y=h-158;
        rect(x-163,y-45,326,95,25,'#242143e0','#fff5',1.5);
        txt(s.car.end==='empty'?'油用完啦':'到达月亮岭',x,y-14,23,paper);
        txt('这趟收集了 '+s.car.stars.size+' / '+trail.length+' 颗星星',x,y+20,17,'#fcdb79');
      }
      for(const b of buttons()){
        const {id,x,y,w:a,h:height,text,icon:art,color}=b;
        const pressed=press?.id===id||((id==='gas'||id==='brake')&&pedal(id));
        const hover=hintHot===id;
        const fill={white:paper,muted:'#eeeef7',chosen:'#fff2c8',gold:gold,glass:'#39345ec4'}[color];
        const fg=color==='glass'?paper:color==='gold'?'#673e28':ink;
        const edge=pressed?'#ec9641':hover?'#fff5af':color==='glass'?'#ffffff98':null;
        at(x,y+(pressed?3:0),pressed&&!reduced?.965:hover&&!reduced?1.025:1);
        if(id.startsWith('pet')||id.startsWith('hat')){
          rect(-a/2,-height/2,a,height,16,fill,color==='chosen'?'#f3b13e':edge,3);
          const i=Number(id.at(-1));
          if(id.startsWith('pet')){
            pup(0,-7,.394,i,s.draft.hats[i],'mini');
            txt(text,0,29,16);
          }else{
            const lock=i===3&&!s.stars;
            if(lock)c.globalAlpha=.32;
            headwear(i,0,i===0?10:0,.73);
            if(lock){c.globalAlpha=1;icon('lock',0,1,.84);}
          }
        }else{
          panel(0,0,a,height,id==='bell'&&s.field.pending?'#ffebac':fill,edge);
          if(id==='bell'&&s.field.bell){
            c.beginPath();c.arc(-(small?23.6:25.6),0,20,-PI/2,PI*1.5-tau*s.field.bell/.49);
            c.lineWidth=3.5;c.strokeStyle='#feae39';c.stroke();
          }
          if(art)icon(art,id==='brake'?(small?-49:-61):text?-(text.length*(small?8.8:9.8)+6):0,0,small?.94:1);
          if(text)txt(text,art?17:0,1,small?17.6:19.5,fg,800);
        }
        c.restore();
      }
    }
    c.save();c.lineCap=c.lineJoin='round';
    if(s.scene==='home')bedroom();
    else if(s.scene==='field')meadow();
    else highway();
    for(const p of crumbs){
      c.save();c.globalAlpha=min(1,p.life*3);
      if(p.kind==='heart')heart(p.x,p.y,p.r);
      if(p.kind==='star')star(p.x,p.y,p.r,gold,cream,p.life*4);
      if(p.kind==='crumb')disc(p.x,p.y,p.r*.47,'#e39646');
      if(p.kind==='dust')disc(p.x,p.y,p.r*.73,'#f9e3d18d');
      if(p.kind==='fuel')twinkle(p.x,p.y,p.r,'#a1ffae');
      c.restore();
    }
    overlay();
    if(fade){c.globalAlpha=.82*ease(fade/.33);rect(0,0,w,h,0,'#fffef2');}
    c.restore();
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,tick,describe,down,up,move,hover,key,release,blur,replay,buttons};
}
