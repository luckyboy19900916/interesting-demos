// A local ride simulation. The street plan and the chase camera draw the same trip at two scales.
function trip(store, reduced=false) {
  const w=416,h=850,black='#121316',gray='#666a70',green='#159365',blue='#2897fa';
  const sights=[
    ['海港艺术中心','沿海路 16 号','Harbourfront',2.1,11],
    ['松林图书馆','角山路 72 号','Library',3.4,16],
    ['西岸火车站','桥西大道 9 号','Station',6.8,27],
    ['晨光植物园','林泉街 11 号','Garden',4.6,22]
  ];
  const types=[
    ['轻享','白色轿车',3,1,'#f1f3f7'],['拼车','深灰掀背车',5,.74,'#393d43'],
    ['舒适','银色旅行车',2,1.24,'#a5adb9'],['出租车','黄色轿车',4,1.08,'#ffbf31']
  ];
  const s={phase:'home',query:'',dest:0,car:0,elapsed:0,age:0,meter:0,history:[],sheet:false,late:false,tip:'',tipEnd:0};
  const storage='studies:along:trips';
  try{ s.history=JSON.parse(store?.getItem(storage)||'[]'); }catch{}
  let clock=0,press,root,input,scroll=0,traffic=0,entered=0,fromHistory=false;
  const rows=()=>sights.map((_,i)=>i).filter(i=>sights[i].join(' ').toLowerCase().includes(s.query.trim().toLowerCase()));
  const price=(car=s.car)=>Math.round((8+sights[s.dest][3]*3.5)*types[car][3]*10)/10;
  function notify(text){s.tip=text;s.tipEnd=clock+3;}
  const wait=()=>Math.max(0,120-Math.floor(s.age));
  const timeLeft=()=>Math.floor(wait()/60)+':'+String(wait()%60).padStart(2,'0');
  const onRoad=()=>['pickup','arrived','waiting','riding'].includes(s.phase);
  const pickupLength=()=>[280,350,220,320][s.car];
  const duration=()=>s.phase==='riding'?11+s.dest*1.25:pickupLength()/17.5;
  // The last 40 metres use constant deceleration. Keep each car's total approach time.
  const brakeDistance=()=>s.phase==='riding'?.1:40/pickupLength();
  function approach(){
    const t=clamp(s.elapsed/duration(),0,1),d=brakeDistance();
    const remaining=(1-t)*(1+d);
    return remaining<2*d?1-remaining*remaining/(4*d):t*(1+d);
  }
  const speedRatio=()=>Math.min(1,Math.sqrt((1-approach())/brakeDistance()),s.phase==='riding'?s.elapsed/2:1);
  const notes=()=>s.phase==='riding'?['请停在目的地入口','我有行李，请稍等','到达时请提醒我']:['我在路口等候','带有行李','请停在路边'];
  const inButton=(x,y)=>Math.hypot(Math.max(0,Math.abs(x-208)-154.5),y-789.5)<=30.5;
  function go(phase){
    if(phase!=='waiting')s.age=0;
    entered=clock;
    if(phase==='choose'&&['history','search'].includes(s.phase))fromHistory=s.phase==='history';
    s.phase=phase;s.sheet=false;s.tip='';
    if(phase==='home'){s.query='';s.elapsed=0;s.meter=0;s.late=false;}
    if(phase==='search'&&input)input.value=s.query;
    if(phase==='pickup'||phase==='riding'){
      if(phase==='pickup')traffic=0;
      else s.note='';
      s.elapsed=0;s.meter=phase==='pickup'?pickupLength():Math.round(sights[s.dest][3]*1000);
    }
    if(phase==='arrived'){s.meter=0;s.elapsed=duration();}
    if(phase==='receipt'){
      s.history.unshift({dest:s.dest,car:s.car,fare:price()});s.history=s.history.slice(0,12);
      try{store?.setItem(storage,JSON.stringify(s.history));}catch{}
    }
    if(input){
      input.hidden=phase!=='search';
      if(phase==='search'){input.focus({preventScroll:true});}
      else if(root)root.querySelector('canvas')?.focus({preventScroll:true});
    }
  }
  function back(){
    if(s.sheet){s.sheet=false;return;}
    if(onRoad()&&s.phase!=='riding'){s.sheet='cancel';return;}
    if(s.phase==='riding'){s.sheet='route';return;}
    if(s.phase==='choose'){go(fromHistory?'history':'search');return;}
    if(s.phase==='finding'||s.phase==='scheduled'){s.late=false;go('choose');return;}
    if(s.phase==='search'||s.phase==='receipt'||s.phase==='history')go('home');
  }
  function choose(i){s.dest=i;s.car=0;go('choose');}
  function tap(x,y){
    const inside=(u,v,a,b)=>x>=u&&x<=u+a&&y>=v&&y<=v+b;
    if(s.sheet){
      if(s.sheet==='cancel'&&inside(27,689,362,63)){go('home');notify('行程已取消，未计费');return;}
      if(s.sheet==='notes'&&inside(10,568,396,196)){s.note=notes()[Math.floor((y-568)/66)];notify('已备注 · '+s.note);}
      s.sheet=false;return;
    }
    if(inside(9,15,64,66)&&s.phase!=='home'&&s.phase!=='receipt'){back();return;}
    if(onRoad()&&inside(341,14,64,64)){s.sheet='route';return;}
    switch(s.phase){
      case 'home':
        if(inside(208,755,192,76)){scroll=0;go('history');}
        else if(inside(27,539,178,110)||inside(211,539,178,110)||inside(27,660,362,68)||inside(112,253,186,44)||Math.hypot(x-205,y-336)<25){
          s.late=inside(211,539,178,110);
          go('search');
        }
        break;
      case 'search':
        if(inside(26,111,366,60)){if(x>345){s.query='';if(input)input.value='';}input?.focus({preventScroll:true});}
        if(inside(14,210,388,296)){const i=rows()[Math.floor((y-210)/74)];if(i!=null)choose(i);}
        if(y>534)back();
        break;
      case 'history':
        if(inside(14,160,388,625)&&(y-160)%79<=72){
          const last=s.history[Math.floor((y-157)/79)+scroll];
          if(last){choose(last.dest);s.car=last.car;}
        }
        break;
      case 'choose':
        if(inside(22,423,372,273))s.car=Math.floor((y-423)/69);
        else if(inside(22,702,192,48))s.late=!s.late;
        else if(inButton(x,y)){s.note='';go(s.late?'scheduled':'finding');}
        break;
      case 'scheduled':
        if(inButton(x,y))go('finding');
        else if(inside(23,687,180,54))back();
        else if(inside(213,687,180,54)){go('home');notify('预约已取消，未计费');}
        break;
      case 'finding': if(inside(28,751,360,60))back();break;
      case 'pickup': case 'riding':
        if(inside(27,771,362,54))s.sheet='notes';
        break;
      case 'arrived':
        if(inButton(x,y))go('waiting');
        else if(inside(27,637,362,54))s.sheet='notes';
        break;
      case 'waiting':
        if(inButton(x,y))go('riding');
        else if(inside(27,666,362,70))s.sheet='notes';
        break;
      case 'receipt':
        if(inButton(x,y))go('home');
        break;
    }
  }
  function down(p){if(!press)press=p;}
  function move(p){
    if(press?.id!==p.id)return;
    if(Math.hypot(p.x-press.x,p.y-press.y)>12)press.drag=true;
  }
  function up(p,cancel){
    if(!press||press.id!==p.id)return;
    const a=press;press=null;
    const distance=Math.hypot(p.x-a.x,p.y-a.y);
    if(cancel)return;
    if(s.phase==='history'&&Math.abs(p.y-a.y)>30){
      scroll=clamp(scroll+Math.round((a.y-p.y)/79),0,Math.max(0,s.history.length-8));return;
    }
    if(s.phase==='choose'&&inButton(a.x,a.y)&&inButton(p.x,p.y)&&p.x>a.x+50&&Math.abs(p.y-a.y)<35)tap(301,790);
    else if(!a.drag&&distance<13)tap(p.x??a.x,p.y??a.y);
    else if(p.x==null&&!a.drag)tap(a.x,a.y);
    else if(a.x<26&&p.x-a.x>90)back();
  }
  function key(k,repeat){
    if(repeat)return false;
    if(k==='Escape')back();
    else if(s.sheet){if(k==='Enter')tap(200,723);else return false;}
    else if(k==='Enter'){
      if(s.phase==='home')go('search');
      else if(s.phase==='search'&&rows().length)choose(rows()[0]);
      else tap(227,785);
    }else if(s.phase==='search'&&k.length===1){
      s.query+=k;if(input)input.value=s.query;
    }else if(s.phase==='choose'&&/^[1-4]$/.test(k))s.car=Number(k)-1;
    else return false;
    return true;
  }
  function tick(dt){
    clock+=dt;s.age+=dt;
    if(onRoad()&&!reduced)traffic+=9*dt;
    if(s.tip&&clock>=s.tipEnd)s.tip='';
    if(s.phase==='scheduled'&&s.age>=15)go('finding');
    else if(s.phase==='finding'&&s.age>=2.25)go('pickup');
    else if(s.phase==='pickup'||s.phase==='riding'){
      s.elapsed+=dt;
      const p=approach(),total=s.phase==='pickup'?pickupLength():Math.round(sights[s.dest][3]*1000);
      const left=total*(1-p);
      s.meter=left<10?Math.ceil(left):Math.ceil(left/10)*10;
      if(p>=1)go(s.phase==='pickup'?'arrived':'receipt');
    }else if((s.phase==='arrived'||s.phase==='waiting')&&wait()===0){go('home');notify('免费等候时间已结束');}
    return true;
  }
  function attach(canvas,paint){
    root=canvas.parentElement;
    input=document.createElement('input');input.placeholder='输入目的地';input.autocomplete='off';
    input.setAttribute('aria-label','目的地');input.maxLength=32;input.value=s.query;
    input.style.cssText='position:absolute;left:13.5%;width:67%;top:13.9%;height:4.85%;font:600 16px system-ui;border:0;background:#fff;outline:none;color:#17191d;padding:0';
    input.hidden=s.phase!=='search';
    input.addEventListener('input',()=>{s.query=input.value;paint();});
    input.addEventListener('keydown',e=>{
      if(!e.isComposing&&['Enter','Escape'].includes(e.key)){e.preventDefault();key(e.key);paint();}
    });
    root.append(input);
    return ()=>{input.remove();input=null;root=null;};
  }

  // Side, rear and overhead views use the same vehicle colours and trim.
  function car(c,x,y,k,color,side=false,steer=0,braking=false){
    c.save();c.translate(x,y);c.scale(k,k);
    const light=color==='#f1f3f7'||color==='#a5adb9';
    if(side){
      oval(c,0,20,68,6,'#1f273948');
      const body=ramp(c,-24,44,[light?'#f7f9ff':color,color,light?'#adb3bf':'#272833']);
      path(c,[-65,6,-59,-7,-39,-11,-23,-25,11,-26,39,-10,62,-5,69,5,66,15,-63,15,-65,6],'#535965',1.2,body);
      path(c,[-33,-10,-20,-22,-6,-22,-6,-9],'#7a848f',1,'#313c4b');
      path(c,[-2,-22,10,-22,33,-9,-2,-9],null,0,'#384151');
      path(c,[-59,1,59,0],'#fff8',1.5);path(c,[-3,-8,-1,11],'#2226',1);
      box(c,54,-3,10,5,2,'#fefcf3');box(c,-65,-1,8,6,2,'#e75551');
      for(const a of [-42,43]){
        oval(c,a,13,13,13,'#23262d');oval(c,a,13,8.7,8.7,'#adb3bc');oval(c,a,13,4,4,'#4e535e');
        for(let j=0;j<5;j++)path(c,[a,13,a+Math.cos(j*tau/5)*8,13+Math.sin(j*tau/5)*8],'#e5e8ec',1.9);
      }
      c.restore();return;
    }
    // Project the roof, glass, shoulders and wheels through the same yaw angle.
    const angle=clamp(steer,-1,1)*.19,sn=Math.sin(angle),cs=Math.cos(angle);
    const view=(u,z,h)=>{
      const depth=z*cs-u*sn,scale=1/(1+.0008*depth);
      return [(u*cs+z*sn)*scale,25-(h+depth*.215)*scale];
    };
    const panel=(points,fill,stroke,line)=>path(c,points.map(p=>view(...p)).flat(),stroke,line,fill);
    const shade=light?'#adb7c7':color==='#ffbf31'?'#d28b10':'#282c36';
    const paint=ramp(c,-83,103,[light?'#fcfdff':color,color,color,shade]);
    c.save();c.translate(4+sn*68,11);c.scale(1,.34);
    const shadow=c.createRadialGradient(0,0,0,0,0,86);
    shadow.addColorStop(0,'#1f2e4355');shadow.addColorStop(.63,'#20314a33');shadow.addColorStop(1,'#20314a00');
    oval(c,0,0,86,86,shadow);c.restore();
    for(const d of [-1,1]){
      for(const z of [20,163]){
        const [xx,yy]=view(d*51,z,0);
        oval(c,xx,yy,12,2.2,'#2431453d');
        box(c,xx-9,yy-30,18,30,6,'#292d35');
        oval(c,xx+6*d,yy-14,2+Math.abs(sn)*6,11,'#676e7c');
      }
      panel([[57*d,0,12],[60*d,20,41],[58*d,142,44],[56*d,183,35],[55*d,187,13],[50*d,101,9]],
        ramp(c,-51,65,[color,shade,color,shade]));
      panel([[59*d,6,45],[43*d,57,75],[41*d,125,74],[56*d,167,43]],shade);
      panel([[56*d,22,48],[46*d,61,70],[43*d,119,70],[55*d,153,48]],'#444d5e','#ced4df',1.1);
      panel([[46*d,79,71],[56*d,78,47]],null,'#272e3b',3);
      panel([[59*d,10,42],[59*d,165,42]],null,'#ffffff8c',1.3);
      const [mx,my]=view(d*69,134,46);
      path(c,[mx,my+2,...view(d*54,131,42)],'#444953',4);
      box(c,mx-7,my-5,14,8,4,color,'#93a0b4',.8);
    }
    c.beginPath();c.moveTo(...view(-58,0,10));
    c.quadraticCurveTo(...view(-65,0,30),...view(-58,3,46));
    c.lineTo(...view(-45,53,74));c.quadraticCurveTo(...view(-41,130,76),...view(-32,130,76));
    c.quadraticCurveTo(...view(0,136,79),...view(32,130,76));
    c.quadraticCurveTo(...view(41,130,76),...view(45,53,74));
    c.lineTo(...view(58,3,46));c.quadraticCurveTo(...view(65,0,30),...view(58,0,10));
    c.quadraticCurveTo(...view(0,0,1),...view(-58,0,10));c.fillStyle=paint;c.fill();
    c.strokeStyle='#46567855';c.lineWidth=.8;c.stroke();
    panel([[-40,60,73],[-32,124,74],[29,124,74],[39,60,73]],'#ffffff3b');
    c.beginPath();c.moveTo(...view(-47,19,53));c.lineTo(...view(-38,50,70));
    c.quadraticCurveTo(...view(-36,57,74),...view(-29,57,74));
    c.lineTo(...view(29,57,74));c.quadraticCurveTo(...view(36,57,74),...view(38,50,70));
    c.lineTo(...view(47,19,53));c.quadraticCurveTo(...view(0,18,51),...view(-47,19,53));
    c.fillStyle=ramp(c,-60,33,['#96a3b7','#525c6c']);c.fill();
    panel([[-43,20,54],[-34,54,72],[-22,54,72],[-33,20,54]],'#e4eeff44');
    c.rotate(angle*.215);
    path(c,[-50,-22,0,-20,50,-22],'#fffb',1.6);
    for(const d of [-1,1]){
      c.save();c.scale(d,1);c.shadowColor='#fe282f';c.shadowBlur=braking?11:2;
      path(c,[20,-14,56,-19,55,-12,50,-9,25,-8,20,-14],null,0,braking?'#ff0014':'#d81938');
      c.shadowColor='transparent';path(c,[25,-13,53,-17,49,-14,28,-11],braking?'#ffb29f':'#ff4557',2);
      path(c,[58,-4,43,-2,38,3,0,3],'#42465242',1.2);
      box(c,35,9,18,4,2,'#3f4754');
      c.restore();
    }
    box(c,-17,-5,34,9,1,'#fcfdff','#677282',.5);
    label(c,'AK  482',0,.3,5.2,'#3f464e',700,'center');oval(c,0,-14,4,3,'#8a94a2','#fff9');
    path(c,[-50,16,-28,12,28,12,50,16,-50,16],null,0,'#303744');
    c.restore();
  }

  function city(c,route=false){
    box(c,0,0,w,h,0,'#e8e9ed');
    if(route){
      c.save();c.translate(213,225);c.rotate(-.245);
      for(let i=-8;i<8;i++)for(let j=-6;j<7;j++){
        box(c,i*65,j*43,60,38,3,'#f8f8f8');
        for(let t=0;t<2;t++)box(c,i*65+4+27*t,j*43+4,24,27,2,'#f2f2f3');
      }
      path(c,[-360,142,-185,144,-125,169,-63,142,0,156,134,142,347,126,369,450,-349,450],null,0,'#d7e4e6');
      for(let x=-290;x<300;x+=62)box(c,x,136,20,x%3?36:45,2,'#f9f9fa');
      box(c,-150,-132,190,32,6,'#dfebe3');
      for(const [x,y,n] of [[-116,-57,'明珠街'],[58,-14,'花园大道'],[-88,116,'滨　　河　　路'],[93,224,'西　　湾']])
        label(c,n,x,y,11,'#9fa6ad',500,'center');
      c.restore();
      const end=[[342,297],[313,155],[357,212],[322,126]][s.dest];
      const [a,b]=end,steps=[50,215,123,198,151,260,211,246,216,222,a-56,202,a-38,b+10,a,b];
      if(s.phase==='receipt'){c.save();c.translate(0,-71);}
      path(c,steps,'#fff',8);path(c,steps,black,4);
      oval(c,50,215,17,17,'#2bb77344');oval(c,50,215,9,9,green,'white',3);
      pin(c,a,b);
      box(c,117,271,134,32,16,black);label(c,sights[s.dest][3]+' km  ·  '+sights[s.dest][4]+' 分钟',184,287,14,'white',600,'center');
      if(s.phase==='receipt')c.restore();
      return;
    }
    const t=reduced?0:clock;
    const project=(x,y,z=0)=>[204+x-y,333+(x+y)*.63-z];
    const plane=(a,f)=>path(c,a.flat(),null,0,f);
    for(const i of [-1,1])for(const j of [-1,1]){
      const p=(x,y,z)=>project(i*x,j*y,z);
      plane([p(67,67),p(615,67),p(615,615),p(67,615)],'#f6f7f9');
      for(let a=0;a<6;a++){
        plane([p(82,a*10),p(93,a*10),p(93,a*10+5),p(82,a*10+5)],'#fdfdff');
        plane([p(a*10,82),p(a*10,93),p(a*10+5,93),p(a*10+5,82)],'#fdfdff');
      }
      for(let a=100;a<550;a+=46){
        path(c,[...p(a,33),...p(a+17,33)],'#fff',2);
        path(c,[...p(33,a),...p(33,a+17)],'#fff',2);
      }
      path(c,[...p(67,490),...p(67,67),...p(490,67)],'#d1d3d8',1.5);
    }
    function block(x,y,b,d,z){
      const a=project(x,y,z),u=project(x+b,y,z),v=project(x+b,y+d,z),t=project(x,y+d,z);
      plane([project(x,y),project(x+b,y),project(x+b+20,y+d),project(x,y+d+18)],'#18283b0a');
      plane([t,v,project(x+b,y+d),project(x,y+d)],'#eceef3');
      plane([u,v,project(x+b,y+d),project(x+b,y)],'#dee1e8');
      plane([a,u,v,t],'#ffffff');
      path(c,[...u,...v,...t],'#f0f1f5',1);
    }
    for(const [x,y,b,d,z] of [[-338,-316,210,130,146],[-267,-172,135,50,154],[-120,-215,16,95,62],[-214,111,104,138,186],[114,-296,203,172,182],[117,-117,103,17,83],[112,204,146,103,71]]){
      block(x,y,b,d,z);
    }
    for(let i=0;i<9;i++){
      const [x,y]=project(i%3===1?95:135+i*25,i%3===1?111+i*29:101);
      oval(c,x,y,20,9,'#1f355014');path(c,[x,y-2,x,y-41],'#b6bcc7',3);
      for(const [xx,yy,a] of [[-4,-24,14],[5,-27,14],[0,-41,13]])oval(c,x+xx,y+yy,a,a,'#fff','#e9edf2',.7);
    }
    for(const [x,y] of [[-79,75],[-76,-75],[82,-78],[77,77]]){
      const [u,v]=project(x,y);
      path(c,[u,v,u,v-31],'#6f757d',1.6);box(c,u-2.8,v-34,5.6,12,2,'#252e38');
      oval(c,u,v-29,1.8,1.8,Math.sin(t*.6+x)>0?'#54e9ad':'#f75e45');
    }
    // Lanes have their own phase so traffic queues and crosses the junction.
    for(let i=0;i<11;i++){
      const dir=i%2?1:-1,vertical=i%3===0;
      let d=((t*(30+i%3*6)+113*i+68)%710)-355;
      if(vertical)d=-110-((i*37-t*12)%245+245)%245;
      const shift=(i%4<2?17:48)*dir;
      const [x,y]=vertical?project(-shift,d*dir):project(d*dir,shift);
      c.save();c.translate(x,y);c.transform(dir,dir*.63,-1,.63,0,0);if(vertical)c.rotate(Math.PI/2);
      box(c,-17,-7,39,18,5,'#1a253427');
      const tint=i%4===1?'#343a42':i%4===2?'#999fa9':'#fff';
      box(c,-20,-10,38,17,4,tint,'#b5bbc2',.45);
      box(c,-13,-9,21,15,3,'#424955');box(c,-9,-9,12,15,2,tint);
      box(c,-20,-9,2,4,1,'#f85262');box(c,-20,2,2,4,1,'#f85262');
      c.restore();
    }
    oval(c,205,336,24,24,'#2698ff16');oval(c,205,336,8,8,blue,'white',3);
  }
  function pin(c,x,y){
    path(c,[x-12,y-18,x,y-1,x+12,y-18],null,0,black);
    oval(c,x,y-20,14,14,black);oval(c,x,y-20,5,5,'white');
  }
  function drive(c){
    const p=approach(),riding=s.phase==='riding',paused=s.phase==='arrived'||s.phase==='waiting';
    const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
    const left=(1-p)*(riding?400:pickupLength());
    const departing=riding?1-ease(s.elapsed/2.3):0;
    const parking=ease(1-left/65),pull=Math.max(departing,parking);
    const lift=Math.max(departing,ease(1-left/14));
    const traveled=reduced?100:(p+Number(riding))*274;
    const curve=z=>4.4*Math.sin(z/18)+1.2*Math.cos(z/8.5);
    const horizon=153+(reduced?0:Math.sin(Math.PI*p)*26)-43*lift;
    const facing=(curve(traveled+6)-curve(traveled-4))/10;
    const bend=z=>mix(curve(traveled+z)-curve(traveled+6)-(z-6)*.68*facing,-.075*(z-6),pull);
    const cameraX=207-22*lift;
    const place=(x,z,y=0)=>[cameraX+(bend(z)+x-8.2*pull)*696/(z+8),horizon+(5020-y*710)/(z+8)];
    const lane=(x1,x2,z,t,color)=>path(c,[...place(x1,z),...place(x1,t),...place(x2,t),...place(x2,z)],null,0,color);
    box(c,0,0,w,h,0,ramp(c,0,375,['#c2def8','#eef4fb','#e6e9ee']));
    const start=-traveled%9;
    for(let z=120;z>=-2;z-=2){
      lane(-4.9,10,z,z+2.2,'#d8dae1');
      if(pull<1){
        c.globalAlpha=.8*(1-pull);
        lane(-1.22,1.22,z,z+2.2,'#a7d5ff');
        lane(-1.16,1.16,z,z+2.2,'#bfdef8');
        lane(1.17,1.23,z,z+2.2,'#86bef0');
        c.globalAlpha=1;
      }
      for(const x of [-5,10]){
        const b=x<0?-1:1;
        lane(x,x+b*12,z,z+2.2,'#f4f5f7');lane(x,x+.14,z,z+2.2,'#fff');
      }
    }
    for(let z=start+99;z>-1;z-=9){
      for(const x of [-2.42,2.52,6.24])lane(x,x+.12,z,z+4,'#fff');
    }
    const nextCross=(-(traveled+29)%95+95)%95;
    if(nextCross<70)for(let j=-2;j<=6;j++)lane(j*1.7,j*1.7+.78,nextCross,nextCross+2,'#fff8');
    for(let j=0;j<13;j++){
      const z=start+(13-j)*9;
      const id=Math.round((traveled+z)/9);
      for(const side of [-1,1]){
        const x=side<0?-7:15;
        const tall=5+(id*37+(side+1)*7)%14;
        const u=place(x,z+8.95),v=place(x,z),a=place(x,z+8.95,tall),b=place(x,z,tall);
        const gray=id%3===0?'#eef0f5':'#fafbfc';
        path(c,[...u,...v,...b,...a],null,0,gray);
        path(c,[...v,...b,...place(x+side*11,z,tall),...place(x+side*11,z)],null,0,'#e2e5ed');
        path(c,[...u,...v],'#d0d5df',1.4);
        const [tx,ty]=place(side<0?-5.66:13.4,z),q=110/(z+8);
        if(id%2===0){
          path(c,[tx,ty,tx,ty-20*q],'#bcc6d2',1*q);
          oval(c,tx,ty-22*q,7*q,9*q,'#e7ebf0');
          oval(c,tx-q,ty-24*q,6*q,8*q,'#fff');
        }else{
          path(c,[tx,ty,tx,ty-q*29,tx-side*6*q,ty-q*30],'#aab6c4',Math.max(1,.52*q));
          oval(c,tx-side*6*q,ty-30*q,2*q,.42*q,'#626e83');
        }
      }
    }
    box(c,0,horizon-30,w,128,0,ramp(c,horizon-30,128,['#eaf3fc00','#eaf3fcc4','#eaf3fc00']));
    for(let j=0;j<3;j++){
      // The car in the merging lane stays ahead as the driver moves to the kerb.
      const z=j===1?40+12*Math.sin(traveled/31)+75*pull:64-((j*24+traveled-traffic)%72+72)%72;
      if(z<1)continue;
      const [x,y]=place(j===1?4.4:-3.7,z);car(c,x,y,10/(z+8),j===0?'#393d43':'#f1f3f7');
    }
    const q=riding||reduced?1:1-Math.pow(Math.max(0,1-p*6),3);
    const z=mix(mix(14,5.8,q),14.2,lift);
    if(left<84||departing>0){
      const markerZ=z+2+(departing>0?-p*274:left);
      if(markerZ>0){
        const [x,y]=place(12.5,markerZ),k=26/(markerZ+8);
        oval(c,x,y,15*k,5*k,'#50d99364');path(c,[x,y,x,y-67*k],green,2*k);
        oval(c,x,y-68*k,9*k,9*k,'#22c680','#fff',2);oval(c,x-2*k,y-71*k,3*k,3*k,'#a5fcca');
      }
    }
    const yaw=reduced?0:(bend(13)-bend(2))*.46+.5*Math.sin(pull*Math.PI)*(departing?-1:1);
    const scale=mix(mix(.65,1.34,q),.71,lift);
    car(c,cameraX,horizon+5020/(z+8),scale,types[s.car][4],false,yaw,paused||!departing&&speedRatio()<.9);
  }

  function draw(c){
    const title=(v,x,y,size=16,col=black,bold=600,align='left')=>label(c,v,x,y,size,col,bold,align);
    const center=(v,x,y,size,col,bold)=>title(v,x,y,size,col,bold,'center');
    const card=(x,y,b,d,r=24,fill='#fff')=>{
      c.save();c.shadowColor='#1022381b';c.shadowOffsetY=5;c.shadowBlur=16;
      box(c,x,y,b,d,r,fill);c.restore();
    };
    const divider=(y,x=35,x1=381)=>path(c,[x,y,x1,y],'#e8e9ec',1);
    const arrow=(x,y,dir=1,col=black)=>path(c,[x-dir*4,y-6,x+dir*2,y,x-dir*4,y+6],col,1.9);
    const bottom=(v,y=759)=>{
      box(c,23,y,370,61,32,black);
      title(v,49,y+30,18,'white');
      oval(c,361,y+30,22,22,'white');arrow(362,y+30);
    };
    const selected=types[s.car],dest=sights[s.dest];
    const fromTo=(y,small=false)=>{
      const x=small?49:39;
      path(c,[x,y,x,y+47],'#c6cbd2',1.6);oval(c,x,y,7,7,'white',green,4);
      box(c,x-6,y+41,12,12,3,black);
      title('滨河路 214 号',x+23,y,16);
      title(dest[0],x+23,y+47,16);
    };
    const icon=(x,y,mode,col=black)=>{
      c.save();c.translate(x,y);c.lineWidth=2;
      if(mode==='time'){
        oval(c,0,0,10,10,null,col,1.7);path(c,[0,-6,0,0,5,3],col,1.7);
      }else if(mode==='home'){
        path(c,[-11,-1,0,-11,11,-1,9,0,9,10,3,10,3,3,-3,3,-3,10,-9,10,-9,0],null,0,col);
      }else if(mode==='search'){
        oval(c,-2,-2,7,7,null,col,2);path(c,[3,3,9,9],col,2.5);
      }else if(mode==='map'){
        path(c,[-11,-8,-4,-11,4,-8,11,-11,11,8,4,11,-4,8,-11,11,-11,-8],col,1.6);
        for(const d of [-4,4])path(c,[d,-8,d,8],col,1.3);
      }else if(mode==='message'){
        box(c,-12,-10,24,18,8,null,col,1.8);path(c,[-6,8,-8,13,0,8],col,1.7);
        for(const d of [-1,0,1])oval(c,d*5,-1,1.3,1.3,col);
      }else{
        box(c,-9,-10,18,20,4,null,col,1.8);
        for(let j=-1;j<2;j++)path(c,[-5,j*4,5,j*4],col,1.35);
      }
      c.restore();
    };
    if(onRoad())drive(c);else city(c,['choose','scheduled','receipt'].includes(s.phase));
    // Ease the new sheet into place without restarting the parking timer.
    const slide=reduced?0:Math.pow(clamp(1-(clock-entered)/.31,0,1),3);
    c.save();
    if(s.phase==='home'){
      card(112,253,186,44,22);center('滨河路 214 号',205,275,16);
      path(c,[205,295,205,314],black,1.4);
      card(16,527,384,217,33,'#f5f6f7ee');
      for(let j=0;j<2;j++){
        const x=27+j*184;
        card(x,539,178,110,24);
        oval(c,x+31,570,19,19,j?'#f1f3f6':black);
        if(j)icon(x+31,570,'time');
        else car(c,x+31,570,.205,'#fff',true);
        arrow(x+152,568,1,gray);
        title(j?'稍后出发':'现在出发',x+15,602,13,gray);
        title(j?'预约行程':'3 分钟上车',x+15,629,19);
      }
      card(27,660,362,68,33);icon(57,694,'search');
      title('你要去哪里？',82,694,18,gray,500);box(c,281,675,93,38,22,'#f1f2f4');
      icon(301,694,'time');title('现在',320,694,14);
      card(16,755,384,76,31);
      icon(110,780,'home');center('叫车',110,809,14);
      icon(304,780,'history',gray);center('行程',304,809,14,gray);
    }else if(s.phase==='search'){
      const list=rows();
      const height=Math.max(308,list.length*74+228);
      card(14,17,388,height,32);
      center(s.late?'预约行程':'规划行程',208,56,20);
      oval(c,37,107,7,7,'white',green,3.3);
      path(c,[37,118,37,132],'#b8bcc3',1.5);
      box(c,31,135,12,12,3,black);
      title('滨河路 214 号',57,103,17);
      if(!input)title(s.query||'输入目的地',57,140,17,s.query?black:gray);
      if(s.query)center('×',370,141,23,gray);
      divider(171);
      title(s.query?'查找地点':'附近目的地',34,193,14,gray);
      if(!list.length)title('没有匹配地点，试试「海港」',35,250,16,gray);
      list.forEach((id,j)=>{
        const v=sights[id],y=244+j*74;
        oval(c,53,y,21,21,'#f1f2f5');pin(c,53,y+9);
        title(v[0],88,y-9,17);title(v[1],88,y+15,14,gray,500);
        title(v[3]+' km',346,y,14,gray,550,'right');arrow(368,y,1,gray);
        if(j!==list.length-1)divider(y+36,88);
      });
    }else if(s.phase==='choose'){
      card(77,25,317,54,27);center('滨河路   →   '+dest[0],232,52,16);
      c.translate(0,slide*85);
      card(8,371,400,489,32);
      center('选择车型',208,400,17);
      types.forEach(([name,model,mins,,tint],i)=>{
        const y=458+i*69;
        if(i===s.car)box(c,22,y-32,372,64,17,'#f4f5f6');
        car(c,67,y,.48,tint,true);title(name,117,y-10,17);
        title(mins+' 分钟 · '+model,117,y+13,13,gray,500);
        title('¥'+price(i).toFixed(1),344,y,18,black,700,'right');
        oval(c,370,y,10,10,i===s.car?black:null,i===s.car?black:'#d1d4d7',1.5);
        if(i===s.car)path(c,[365,y,369,y+4,375,y-4],'white',2);
      });
      divider(702);icon(44,727,'time');
      title(s.late?'预约 · 15 分钟后':'现在出发',64,727,15);
      title('模拟行程  ·  不扣款',377,727,13,gray,500,'right');
      bottom((s.late?'预约':'呼叫')+selected[0]+'    ¥'+price().toFixed(1));
    }else if(s.phase==='scheduled'){
      c.translate(0,slide*54);
      card(9,396,398,476,32);
      center('已预约'+selected[0]+'   ·   ¥'+price().toFixed(1),208,445,22);
      center(Math.ceil(15-s.age)+' 分钟后出发',208,492,30);
      center('模拟时钟，每秒推进 1 分钟',208,535,15,gray);
      divider(564);fromTo(596,true);
      for(const i of [0,1]){
        box(c,23+i*190,687,180,54,29,'#f1f2f4');
        center(i?'取消预约':'改为现在出发',113+i*190,714,16,i?'#bd372f':black);
      }
      bottom('快进至预约时间');
    }else if(s.phase==='finding'){
      c.translate(0,slide*64);
      card(9,442,398,424,32);
      title('正在为你匹配司机',34,493,25);title(s.late?'已到预约时段，正在派车':'已发送请求，预计几秒钟',35,530,15,gray,500);
      box(c,35,553,346,4,3,'#eef0f2');box(c,35,553,346*clamp(s.age/2.25,0,1),4,3,black);
      car(c,76,598,.56,selected[4],true);title(selected[0],140,596,17);
      title('¥'+price().toFixed(1),370,596,18,black,700,'right');
      divider(634);fromTo(662,true);box(c,28,751,360,60,31,'#f0f2f4');center('取消请求',208,781,18);
    }else if(onRoad()){
      const riding=s.phase==='riding',arrived=s.phase==='arrived',waiting=s.phase==='waiting';
      card(145,22,126,48,25);center(riding?'乘车中':waiting?'等待上车':'我的行程',208,46,16);
      card(349,22,48,48);icon(373,46,'map');
      if(!waiting&&!arrived){
        card(19,93,141,70,17);
        title((s.meter>=1000?(s.meter/1000).toFixed(1)+' km':s.meter+' m'),34,116,25,black,750);
        title(riding?'距目的地':'距上车点',34,144,13,gray);
        oval(c,363,124,35,35,blue,'#fff',3);
        center(String(Math.round(((riding?42:38)+3*Math.sin(s.elapsed*1.38))*speedRatio())),363,118,21,'white',700);
        center('km/h',363,139,11,'white');
      }
      const cover=waiting?478:arrived?444:643;
      c.translate(0,slide*(waiting?89:57));
      card(9,cover,398,h-cover+32,32);
      if(waiting){
        center('已到滨河路 214 号',208,cover+37,17,green);
        const left=wait();
        center(timeLeft(),208,cover+95,57,black,700);
        center('剩余免费等候时间',208,cover+138,15,gray);
        box(c,34,cover+163,348,6,3,'#eceef1');box(c,34,cover+163,348*left/120,6,3,green);
      }else if(arrived){
        title('司机已到达',33,484,25,black,720);
        title('请到滨河路 214 号上车',33,516,16,gray);
        title(timeLeft(),379,484,24,black,700,'right');
        title('免费等候',379,515,14,gray,500,'right');
        divider(544);
        car(c,347,591,.52,selected[4],true);
        title(dest[0],34,723,17);title('¥'+price().toFixed(1),379,723,17,black,650,'right');
      }else{
        title(riding?'前往'+dest[0]:s.meter<=40?'正在靠边停车':'约 '+Math.max(1,Math.ceil((1-approach())*selected[2]))+' 分钟后到达',33,cover+39,21);
        car(c,347,cover+36,.52,selected[4],true);
      }
      const yy=waiting?702:arrived?590:cover+91;
      oval(c,53,yy,22,22,'#e9e3db');oval(c,53,yy+1,11,13,'#cd9369');
      oval(c,53,yy-8,12,7,'#362d2b');path(c,[39,yy+16,47,yy+9,60,yy+9,68,yy+16],null,0,'#404552');
      title('许师傅  ·  '+selected[1],90,yy-10,16);
      title('AK 482    ★ 4.96',90,yy+13,14,gray,550);
      if(arrived||waiting)bottom(waiting?'我已上车':'我正走过去');
      if(waiting)icon(355,yy,'message');
      else{
        const y=arrived?664:cover+155;
        box(c,27,y-27,362,54,27,'#f3f5f6');title(s.note||'给司机留言',48,y,16,gray,500);
        oval(c,362,y,19,19,black);arrow(363,y,1,'white');
        if(!arrived){
          box(c,35,764,346,3,2,'#e9eaec');box(c,35,764,346*approach(),3,2,black);
        }
      }
    }else if(s.phase==='receipt'){
      c.translate(0,slide*80);
      card(15,293,386,565,34);
      oval(c,208,359,32,32,green);path(c,[194,359,204,369,222,348],'#fff',4.6);
      center('行程已完成',208,428,26);center('¥'+price().toFixed(1),208,494,44);
      center(dest[3]+' km  ·  '+dest[4]+' 分钟  ·  '+selected[0],208,550,16,gray);
      divider(586);fromTo(622,true);center('本机模拟，无实际扣款',208,720,14,gray);
      bottom('完成');
    }else{
      box(c,0,0,w,h,0,'#f3f5f7');center('我的行程',208,55,22);title('点选一条记录，再叫一次',25,121,16,gray);
      if(!s.history.length)center('还没有完成的行程',208,408,19,gray);
      s.history.slice(scroll,scroll+8).forEach(({dest,car:idx,fare},j)=>{
        const y=196+j*79;card(14,y-36,388,72,19);
        car(c,55,y,.4,types[idx][4],true);
        title(sights[dest][0],96,y-10);title(types[idx][0]+'  ·  '+sights[dest][3]+' km',96,y+13,14,gray);
        title('¥'+fare.toFixed(1),370,y,18,black,600,'right');
      });
    }
    c.restore();
    if(['search','choose','history','scheduled','finding'].includes(s.phase)||onRoad()){
      if(s.phase!=='search')card(17,23,48,48);
      arrow(44,s.phase==='search'?56:47,-1);
    }
    if(s.tip){
      const y=s.phase==='pickup'||s.phase==='riding'?180:104;
      card(50,y,316,44,22,black);center(s.tip,208,y+22,16,'white');
    }
    if(s.sheet){
      if(s.sheet==='route'){
        city(c,true);card(17,23,48,48);arrow(44,47,-1);
        card(77,25,317,54,27);center('滨河路   →   '+dest[0],232,52,16);
      }else box(c,0,0,w,h,0,'#1720354a');
      card(10,484,396,375,32);
      center(s.sheet==='route'?'行程路线':s.sheet==='notes'?'给司机留言':'取消本次行程？',208,531,21);
      if(s.sheet==='notes'){
        notes().forEach((t,i)=>{center(t,208,601+i*66,18);divider(632+i*66);});
        center('关闭',208,791,17,gray);
      }else{
        fromTo(594,true);
        if(s.sheet==='cancel'){box(c,27,689,362,63,32,'#ffedeb');center('确认取消',208,721,17,'#bd372f');}
        else center(dest[3]+' km   ·   ¥'+price().toFixed(1),208,710,18);
        center('返回行程',208,791,17);
      }
    }
  }
  return {w,h,state:s,draw,down,move,up,key,tick,attach,
    blur(){press=null;},
    describe(){return ({home:'选择出发时间与目的地',search:'搜索目的地，'+rows().length+' 个结果',history:'行程记录 '+s.history.length+' 条',
      choose:'选择车型',scheduled:'已预约，等待出发',finding:'匹配司机',pickup:'车辆接近，距上车点 '+s.meter+' 米',arrived:'司机已到达',waiting:'等候上车',riding:'行驶中',receipt:'行程已完成'})[s.phase]+
      (['home','history','search'].includes(s.phase)?'':'，'+sights[s.dest][0]+'，'+types[s.car][0]+'，¥'+price().toFixed(1))+
      (s.phase==='arrived'||s.phase==='waiting'?'，免费等候剩余 '+timeLeft():'')+(s.tip?'，'+s.tip:'');}};
}
