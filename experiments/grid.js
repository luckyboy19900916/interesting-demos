// 澜湾 · 熄灯入弯。距离沿赛道中心线量，速度用 m/s，横向位置向右为正。
function grid(store,reduced=false){
  const pi=Math.PI,{sin,cos,abs,min,max,sqrt}=Math;
  const entry=370,radius=64,sweep=1.68,exit=entry+radius*sweep,finish=570;
  const turn=d=>clamp((d-entry)/radius,0,sweep);
  const smooth=t=>(t=clamp(t,0,1),t*t*(3-2*t));
  const cars=[],smoke=[],player={id:14},s={mode:'ready',paused:false,camera:0,cars,player,smoke};
  const held=new Set(),touches=new Map();
  let w,h,small,attempt=0,clock=0,lightTime,elapsed,accumulator=0,msg,notice=0;
  let photo=0;
  let steer=0,drag=null,brake=false,impact=0,command=0;
  function releaseAll(){
    held.clear();touches.clear();drag=null;steer=0;brake=false;
    command=player.x;s.braking=false;
  }
  function reset(){
    cars.length=smoke.length=0;
    for(let i=1;i<=20;i++){
      const side=i%2?1:-1,x=side*2.65,d=(14-i)*5.65;
      const car=i===14?player:{id:i};
      Object.assign(car,{x,d,v:0,yaw:0,braking:false,puff:0,slip:0,recoil:0,side,delay:.175+(i*13%19)*.009,
        thrust:14.16-(i*17%9)*.117,line:side*(2.56+(i*3%5)*.612),
        lane:side*(i%4===1||i%4===0?2.86:5.81),bias:(i*5%9-4)/4});
      cars.push(car);
    }
    releaseAll();photo=notice=impact=clock=elapsed=accumulator=0;
    Object.assign(s,{mode:'ready',paused:false,lights:0,rank:14,speed:0,time:0,
      reaction:null,hits:0,reason:'',braking:false,top:0});
  }
  function end(mode,reason){
    s.rank=1+cars.filter(a=>a.d>player.d).length;
    s.speed=Math.round(player.v*3.6);
    s.mode=mode;s.reason=reason;clock=0;releaseAll();
  }
  function pause(){
    if(['lights','go','race'].includes(s.mode)){s.paused=!s.paused;releaseAll();}
  }
  function start(){
    if(s.paused){pause();return;}
    if(s.mode==='lights'){end('false','抢跑');return;}
    if(s.mode==='go'){
      s.reaction=Math.round(elapsed*1000);s.mode='race';
      msg=s.reaction+' ms   ·   拖动切线';notice=1.65;
    }else if(s.mode!=='race'){
      reset();s.mode='lights';s.lights=1;
      lightTime=2.94+((attempt++*7)%9)*.08;
    }
  }
  function resize(width){
    small=width<660;w=small?430:1280;h=small?800:720;
    if(drag)releaseAll();
  }
  resize(1280);reset();
  function changeView(){s.camera=(s.camera+1)%3;}
  function down(p){
    if(s.paused){pause();return true;}
    if(!['false','dnf','finished'].includes(s.mode)&&p.y<(small?86:106)){
      if(s.mode!=='ready'&&p.x>w-(small?67:87)){pause();return true;}
      if(p.x>w-(small?141:193)&&p.x<w-(small?62:85)
        &&!(s.mode==='lights'&&clock<lightTime-.65&&!reduced)){changeView();return true;}
    }
    if(s.mode!=='race'){start();return true;}
    const zone=small?117:123;
    if(p.y>h-zone&&p.x>w-(small?137:189))touches.set(p.id,'brake');
    else if(p.y>h-zone&&p.x<(small?183:227)){
      const left=p.x<(small?94:121);
      touches.set(p.id,left?'left':'right');command=clamp(command+(left?-.47:.47),-9,9);
    }
    else if(!drag)drag={id:p.id,x:p.x,from:player.x};
    return true;
  }
  function move(p){
    if(drag&&p.id===drag.id){
      command=clamp(drag.from+(p.x-drag.x)/(small?24:62),-9,9);
      return true;
    }
    return false;
  }
  function up(p,cancelled){
    if(drag&&p.id===drag.id){drag=null;if(cancelled)command=player.x;return true;}
    return touches.delete(p.id);
  }
  function key(k,repeat){
    k=k.toLowerCase();
    if(![' ','enter','p','escape','r','c','1','2','3','arrowleft','arrowright','arrowdown','a','d','s'].includes(k))return false;
    if(repeat)return true;
    if(k==='r'){reset();s.camera=0;}
    else if(k==='p'||k==='escape')pause();
    else if(k==='c')changeView();
    else if(k==='1'||k==='2'||k==='3')s.camera=Number(k)-1;
    else if(k===' '||k==='enter'){
      if(s.mode!=='race'||s.paused)start();
      else if(k===' ')held.add(k);
    }else if(!s.paused&&s.mode==='race'){
      held.add(k);
      if(k==='a'||k==='arrowleft')command=max(-9,command-.47);
      if(k==='d'||k==='arrowright')command=min(9,command+.47);
    }
    return true;
  }
  function release(k){return held.delete(k.toLowerCase());}
  function blur(){if(!s.paused)pause();releaseAll();}
  function drive(dt){
    elapsed+=dt;s.time=elapsed;
    const p=player;
    for(const a of cars){
      a.lastV=a.v;
      if(a===p||elapsed<a.delay)continue;
      // The field opens up on the straight. Each driver brakes for their own line.
      const bendSpeed=29.7+a.bias*2.35;
      const brakeMark=entry-7+a.bias*6.2;
      let limit=exit-.46*bendSpeed-a.bias*.9<a.d?78:sqrt(bendSpeed*bendSpeed+max(0,brakeMark-a.d)*48);
      const straight=mix(a.side*2.65,a.line,smooth((a.d-(14-a.id)*5.65)/124));
      const apex=smooth((a.d-entry+26+a.bias*11)/67)*(1-smooth((a.d-exit+54+a.bias*15)/66));
      const lane=a.lane+(.48+.18*a.bias)*(1-apex)-.90*apex;
      const x=mix(straight,lane,smooth((a.d-208)/114));
      let dx=(clamp((x-a.x)*2.6,-2.6,2.6)+a.recoil)*dt;
      a.recoil*=1-6*dt;
      const scale=a.d>entry&&a.d<exit?1+a.x/radius:1;
      for(const b of cars){
        if(a===b||abs(a.x+dx-b.x)>2.56)continue;
        const gap=b.d-a.d;
        if(abs(gap)<6.4&&dx*(b.x-a.x)>0)dx=0;
        if(gap>0&&gap<13){
          // The inner line covers less ground per metre of centre-line progress.
          const pace=b.v*scale/(b.d>entry&&b.d<exit?1+b.x/radius:1);
          limit=min(limit,pace+max(0,gap-6.32)*1.6);
          if(gap<6.20)a.v=min(a.v,pace);
        }
      }
      a.braking=a.v>limit+1;
      a.v+=clamp(limit-a.v,-29*dt,(a.thrust-.079*a.v)*dt);
      a.x+=dx;a.yaw=dx/dt/max(8,a.v);
      a.d+=a.v*dt/scale;
    }
    if(s.mode==='go'){
      if(elapsed>2.5)end('dnf','错过起跑');
    }else{
      const actions=Array.from(touches.values());
      steer=Number(held.has('arrowright')||held.has('d')||actions.includes('right'))
        -Number(held.has('arrowleft')||held.has('a')||actions.includes('left'));
      brake=held.has('arrowdown')||held.has('s')||held.has(' ')||actions.includes('brake');
      p.braking=s.braking=brake;
      if(steer)command=clamp(command+steer*dt*7.5,-9,9);
      const bend=p.d>entry&&p.d<exit,edge=abs(p.x)>6.7;
      // Excess lateral acceleration cannot disappear as soon as the brake is
      // pressed. Carry the sideways velocity until the tyres regain traction.
      const overload=bend?p.v*p.v/radius-21.4:0;
      p.slip=clamp(p.slip+dt*(overload>0?overload:-10),0,19);
      const push=bend?max(0,p.v-37)*.34+p.slip:0;
      const accel=brake?-32:edge?-14:impact>.29?-1.6:bend?clamp((33-p.v)*1.5,0,14.4):14.4-.084*p.v;
      p.v=clamp(p.v+(accel-push*.86)*dt,edge?min(p.v,11):0,81);
      let dx=clamp((command-p.x)*9,-7,7)*min(1,p.v/12);
      if(push){dx=dx/(1+push*.4)+push;command=min(9,command+push*dt);}
      if(p.recoil){
        command=clamp(command+p.recoil*dt,-9,9);dx+=p.recoil;
        p.recoil=abs(p.recoil)<.02?0:p.recoil*(1-7*dt);
      }
      const next=p.x+dx*dt;
      p.yaw=mix(p.yaw,dx/max(16,p.v),dt*11);
      p.d+=p.v*dt/(1+(bend?p.x/radius:0));
      p.x=clamp(next,-8.8,8.8);
      if(abs(next)>8.8){
        if(p.v>41||p.slip>6){end('dnf','冲出赛道');return;}
        p.v*=.67;command=p.x=Math.sign(p.x)*7.3;msg='压上缓冲带';notice=1;
      }
      for(const a of cars){
        if(a===p||abs(a.x-p.x)>2.13||abs(a.d-p.d)>4.88)continue;
        const gap=a.d-p.d,front=gap>0,closing=p.v-a.v;
        if(front&&a.d-p.d>4.65&&closing>0){
          p.d=a.d-4.89;p.v=max(0,a.v-.8);
          if(closing>19){end('dnf','追尾退赛');return;}
        }else if(!front&&p.d-a.d>4.65){
          a.d=p.d-4.89;a.v=min(a.v,p.v);
        }else{
          p.x=a.x+(p.x<a.x?-2.14:2.14);command=p.x;
          // A sliding wheel-to-wheel impact transfers more energy than the
          // wing brushing the nose or rear corner of a neighbouring car.
          if(abs(gap)<3.55&&p.slip>1&&abs(dx-a.v*a.yaw)>6.6){
            end('dnf','侧撞退赛');return;
          }
        }
        if(!impact&&(front&&closing>3.8||abs(dx)>1.4)){
          // The cars separate under the same lane and collision constraints
          // as steering. Briefly coast before throttle comes back in.
          const away=Math.sign(p.x-a.x);
          p.recoil=away*3.62;a.recoil=-away*2.14;
          impact=.66;p.v*=.87;s.hits++;
          msg='擦碰   −'+max(1,Math.round((p.lastV-p.v)*3.6))+' km/h';notice=.88;
        }
      }
      s.speed=Math.round(p.v*3.6);s.top=max(s.speed,s.top);
    }
    s.rank=1+cars.filter(a=>a.d>p.d).length;
    if(!reduced){
      // Lock-up and wheelspin depend on actual acceleration. The wake is left
      // in track coordinates so a following car drives through it.
      while(smoke.length&&elapsed-smoke[0].time>.61)smoke.shift();
      for(const a of cars){
        if(a.puff>elapsed||abs(a.d-p.d)>22)continue;
        const acceleration=(a.v-a.lastV)/dt;
        const lock=a.braking&&acceleration<-21&&a.v>36||a.slip>4;
        const spin=a.d>exit-22&&a.d<exit+17&&acceleration>9&&a.v>23;
        if(!lock&&!spin)continue;
        a.puff=elapsed+(a===p?.066:.103+.012*(a.id%3));
        const side=sin(a.id*12+elapsed*21);
        smoke.push({x:a.x,d:a.d-1.47,v:a.v,time:elapsed,side,lock,player:a===p});
      }
    }
    if(p.d>=finish)end('finished','首弯完成');
  }
  function tick(dt){
    if(s.mode==='finished'||s.mode==='dnf'&&s.reaction!==null){
      const duration=s.mode==='finished'?1.24:.94;
      if(reduced||clock>=duration)return false;
      clock=min(duration,clock+dt);return true;
    }
    const previousLights=s.lights,wasClose=clock<lightTime-.65;
    if(s.paused||!['race','go','lights'].includes(s.mode))return false;
    accumulator+=dt;
    while(accumulator>=1/120-1e-10){
      const step=1/120;
      accumulator-=step;clock+=step;impact=max(0,impact-step);notice=max(0,notice-step);
      if(s.mode==='lights'){
        s.lights=min(5,1+Math.floor(clock/.52));
        if(clock>=lightTime){s.mode='go';s.lights=0;clock=0;}
      }else if(s.mode==='race'||s.mode==='go')drive(step);
      else break;
    }
    return s.mode!=='lights'||s.lights!==previousLights||(!reduced&&wasClose);
  }
  function describe(){
    const stage=s.paused?'暂停':s.reason||({ready:'准备发车',lights:s.lights+' 列红灯',go:'熄灯，立即发车',race:'竞速'})[s.mode];
    return stage+' · P'+s.rank+'/20 · '+s.speed+' km/h · '+Math.round(player.d)+' 米'+
      (s.reaction===null?'':' · 反应 '+s.reaction+' ms')+(s.braking?' · 刹车':'');
  }

  // Meshes are assembled from physical sections, including the shoulder and sidewall
  // of each tyre. The three cameras use the same mesh and depth test.
  const colours=[
    [0xc1d3dd,0x00d4b9,0x143450,0xff5924],
    [0x173695,0xffcb3a,0x0d215b,0xdcebff],
    [0x008862,0xc4f822,0x004635,0xc6ff27],
    [0xff751b,0x181e36,0xbd3510,0xe7faff],
    [0x244dff,0x30e2ff,0x0a2281,0xffda18],
    [0xbc0d28,0xffeac0,0x650b25,0xf7edc8],
    [0x1b2440,0xff447e,0x071021,0xffcd17],
    [0x13375b,0x63b6eb,0x07162f,0xe7fb3e],
    [0xffd8b0,0xff3140,0x942339,0x2fc3ff],
    [0x7f31ee,0xffaf34,0x351888,0xfcffbe],
  ].map(row=>row.concat([0x131a27,0x343d4a,0x080d18,0xd8ac3d,0xb3c4d1,0x090b12,0xe42715,0xfefeff]));
  const livery=[0,6,9,3,5,7,4,8,1,4,2,5,7,1,0,3,2,6,8,9,2];
  function mesh(level){
    const detail=level===2,vert=[],tris=[];
    const n=detail?22:level?14:8;
    function band(a,b,material){
      const k=vert.length/7;
      for(let i=0;i<a.length;i++){
        const j=k+i*2;
        vert.push(...a[i],material,...b[i],material);
        if(i)tris.push(j-2,j-1,j,j,j-1,j+1);
      }
    }
    function section(rings,arcs){
      let prev;
      for(const [angle,m] of arcs){
        const a=angle*pi/180;
        const row=rings.map(([z,x,y,rx,ry],j)=>{
          const first=rings[max(0,j-1)],last=rings[min(rings.length-1,j+1)];
          const nx=cos(a)*Math.sign(rx),ny=sin(a);
          const dz=last[0]-first[0],dx=last[1]-first[1]+(last[3]-first[3])*cos(a);
          const dy=last[2]-first[2]+(last[4]-first[4])*sin(a);
          const nz=-(nx*dx+ny*dy)/dz,inverse=1/sqrt(1+nz*nz);
          return [x+rx*cos(a),y+ry*sin(a),z,nx*inverse,ny*inverse,nz*inverse];
        });
        if(prev)band(prev,row,m);
        prev=row;
      }
    }
    function ellipsoid(x,y,z,rx,ry,rz,m,count=10){
      let prev;
      for(let i=0;i<=count/2;i++){
        const a=pi*i/(count/2),row=[];
        for(let j=0;j<=count;j++){
          const b=tau*j/count,u=sin(a)*cos(b),v=cos(a),r=sin(a)*sin(b);
          row.push([x+rx*u,y+ry*v,z+rz*r,u,v,r]);
        }
        if(i)band(prev,row,m);
        prev=row;
      }
    }
    function beam(x,y,z,X,Y,Z,r,m,n=6){
      const u=X-x,v=Y-y,t=Z-z,b=Math.hypot(u,v)||1,len=Math.hypot(u,v,t),from=[],to=[];
      for(let i=0;i<=n;i++){
        const a=i*tau/n,c=cos(a),s=sin(a);
        const nx=u||v?c*v/b+s*u*t/b/len:c,ny=u||v?-c*u/b+s*v*t/b/len:s,nz=-s*(u||v?b/len:0);
        from.push([x+nx*r,y+ny*r,z+nz*r,nx,ny,nz]);
        to.push([X+nx*r,Y+ny*r,Z+nz*r,nx,ny,nz]);
      }
      band(from,to,m);
    }
    function panel(m,p,q,r,t,x=0,y=1,z=0){
      const a=[x,y,z];
      band([[...p,...a],[...q,...a]],[[...r,...a],[...t,...a]],m);
    }
    for(const side of [-1,1]){
      for(const front of [false,true]){
        const cx=.879*side,cz=front?1.67:-1.65,R=front?.36:.395,width=front?.161:.205;
        let prev;
        const profile=detail?[
          [-1,0,-1,0,6],[-1,.89,-1,0,6],[-.97,.962,-.45,.9,4],[-.86,.993,-.24,.97,4],
          [-.61,1,-.05,1,5],[.49,1,.05,1,5],[.56,.998,.08,.99,4],[.85,.993,.2,.98,5],[.96,.96,.45,.9,4],[1,.9,1,.2,4],
          [1,.843,1,0,4],[1,.794,1,0,7],[1,.657,1,0,6],[1,.62,1,.15,5],[.963,.599,1,.11,8],
          [.86,.536,.45,.88,4],[.86,.25,1,0,6],[.973,.205,.9,.42,8],[1,.165,1,0,4],[1,.113,1,0,8],[1,0,1,0,3]
        ] :level?[[-1,0,-1,0,6],[-1,.94,-1,0,6],[-.72,1,0,1,4],[.84,1,0,1,5],[1,.9,1,0,4],
          [1,.817,1,0,4],[1,.766,1,0,7],[1,.45,1,0,6],[.9,.33,1,0,5],[.94,0,1,0,6]]
          :[[-1,.95,-1,0,6],[-.71,1,0,1,4],[.94,1,0,1,5],[1,0,1,0,6]];
        for(const [x,r,nx,nr,m] of profile){
          const row=[];
          for(let i=0;i<=n;i++){
            const a=i*tau/n;
            row.push([cx+x*side*width,R+R*r*cos(a),cz+R*r*sin(a),side*nx,nr*cos(a),nr*sin(a)]);
          }
          if(prev)band(prev,row,m);
          prev=row;
        }
        if(!level)continue;
        if(detail){
          const face=cx+side*width*.94;
          for(let i=0;i<7;i++){
            const a=i*tau/7;
            const spoke=(r,angle)=>[face,R+R*r*cos(angle),cz+R*r*sin(angle)];
            panel(5,spoke(.18,a-.24),spoke(.18,a+.12),spoke(.544,a-.07),spoke(.544,a+.12),side,.235,.112);
          }
        }
        for(const off of detail?[-.28,.24]:[0])beam(cx,R,cz,.1*side,.24,cz+off,.044,4,4);
        beam(cx,R+.03,cz,.19*side,.39,cz+.22,.029,4,4);
      }
      if(!level){
        for(const axle of [-1.65,1.67]){
          panel(4,[0,.25,axle-.18],[.88*side,.32,axle-.068],[0,.33,axle+.18],[.88*side,.37,axle+.068]);
        }
        panel(6,[0,.12,-1.94],[.66*side,.12,-1.66],[0,.15,1.67],[.55*side,.15,.78]);
        section([[-1.74,.22*side,.3,.16,.19],[-.28,.48*side,.39,.33,.28],[.76,.45*side,.39,.29,.22]],
          [[-90],[7,6],[37,2],[63,1],[116,0],[180,0]]);
        panel(4,[0,.1,2.62],[side*1.04,.1,2.5],[0,.16,2.15],[side*1.04,.185,2.09]);
        continue;
      }
      // Venturi floor, twin sidepods and an inlaid stripe on the upper shell.
      panel(4,[0,.09,-1.44],[.84*side,.09,-1.28],[0,.09,.94],[.81*side,.09,.94]);
      beam(.84*side,.11,-1.28,.81*side,.11,.94,.039,6,4);
      const pod=[[-1.59,.19,.29,.17,.14],[-1.1,.37,.34,.27,.20],[-.49,.532,.38,.282,.24],
        [.12,.553,.433,.303,.254],[.53,.536,.46,.289,.22],[.76,.506,.455,.246,.163],[.79,.526,.43,.16,.07]];
      section(pod.map(([z,x,y,rx,ry])=>[z,x*side,y,rx*side,ry]),
        [[-90],[-29,6],[7,2],[36,2],[48,1],[59,1],[77,0],[103,0],[130,0],[153,2],[206,4],[270,6]]);
      if(detail){
        ellipsoid(side*.529,.442,.774,.197,.101,.067,6);
        for(let j=0;j<6;j++){
          const z=.084-.094*j,x=side*(.55-.0032*j),y=.68-.0103*j;
          panel(4,[x-side*.058,y,z],[x+side*.058,y,z-.035],
            [x-side*.058,y+.006,z-.039],[x+side*.058,y+.006,z-.074]);
        }
        beam(side*.27,.584,.68,side*.565,.7,.656,.017,4,4);
        ellipsoid(side*.59,.703,.67,.099,.045,.055,1);
      }
      // Stacked front wing flaps and end plates.
      for(let j=0;j<(detail?3:1);j++){
        const z=2.61-.135*j,y=.07+j*.041;
        panel(j===1?2:4,[0,.068+.04*j,z],[side*1.026,y,z-.05],[0,.132+.034*j,z-.22],[side*1.026,y+.069,z-.24]);
        if(detail){
          beam(side*.11,.136+.034*j,z-.196,side*1.017,y+.069,z-.227,.009,j===2?1:8,4);
          panel(j===0?8:2,[side*.12,y,z],[side*.97,y,z-.048],[side*.12,y+.016,z-.023],[side*.97,y+.016,z-.07]);
        }
      }
      panel(2,[side*1.023,.06,2.57],[side*1.023,.07,2.04],[side*1.023,.14,2.49],[side*1.023,.267,2.08],side,0,0);
      if(detail){
        // Stiffening ribs, inner wing strut and crossed suspension links.
        panel(6,[side*.099,.069,2.531],[side*.097,.077,2.21],[side*.079,.174,2.45],[side*.104,.224,2.22],side,0,0);
        for(const u of [.435,.784]){
          panel(5,[side*u,.063,2.552],[side*u,.19,2.108],[side*u,.113,2.525],[side*u,.228,2.12],side,.31,.27);
          beam(side*u,.111,2.525,side*u,.23,2.133,.01,8,4);
        }
        beam(side*.204,.448,1.257,side*.724,.228,1.718,.027,5,5);
        beam(side*.213,.477,1.161,side*.694,.39,1.494,.016,8,4);
        beam(side*.144,.275,1.935,side*.755,.346,1.723,.022,4,4);
        beam(side*.173,.479,1.152,side*.323,.448,1.276,.032,2,5);
        // Turn the last flap upright at the tip and pick out the leading edge.
        panel(1,[side*.87,.12,2.505],[side*1.02,.14,2.475],[side*.86,.206,2.147],[side*1.02,.244,2.093]);
        beam(side*1.023,.147,2.485,side*1.023,.272,2.075,.013,8,4);
        beam(side*.19,.286,1.254,side*.795,.342,1.666,.021,5,5);
        beam(side*.14,.342,-1.376,side*.758,.387,-1.61,.024,8,4);
        panel(1,[side*.707,.426,-2.255],[side*.707,.518,-2.25],
          [side*.707,.54,-1.909],[side*.707,.645,-1.911],side,0,0);
      }
      // Rear suspension, struts and rear airfoil.
      beam(.18*side,.27,-1.51,.225*side,.86,-2.155,.035,4,4);
      panel(2,[side*.7,.42,-2.26],[side*.7,.5,-1.87],[side*.7,.978,-2.279],[side*.7,1,-1.971],side,0,0);
      for(const j of [0,1]){
        const u=.43-j*.119;
        panel(j?1:2,[u*side,.923,-2.271],[(u+.09)*side,.923,-2.271],
          [(u+.163)*side,.991,-2.025],[(u+.25)*side,.991,-2.025]);
      }
      if(detail){
        beam(.701*side,.99,-2.252,.701*side,.99,-1.958,.018,1,4);
        for(let j=0;j<=3;j++)beam(side*(.162+j*.116),.09,-2.249,side*(.162+j*.116),.16,-1.67,.037,4,4);
      }
    }
    if(!level){
      section([[-1.96,0,.38,.211,.19],[-.29,0,.63,.32,.46],[.9,0,.39,.321,.28],[2.5,0,.13,.135,.064]],
        [[0],[45,0],[84,1],[104,2],[144,1],[180,0]]);
      panel(0,[-.7,.857,-2.23],[.7,.857,-2.23],[-.7,.985,-1.91],[.7,.985,-1.91]);
      panel(4,[-.7,.68,-2.26],[.7,.68,-2.26],[-.7,.856,-2.26],[.7,.856,-2.26]);
      panel(6,[-.58,.108,-2.19],[.58,.108,-2.19],[-.34,.72,-1.95],[.34,.72,-1.95],0,0,-1);
      panel(10,[-.06,.156,-2.2],[.06,.156,-2.2],[-.06,.29,-2.2],[.06,.29,-2.2]);
      for(const side of [-1,1]){
        panel(4,[side*.7,.53,-2.26],[side*.7,.86,-2.26],[side*.7,.6,-1.94],[side*.7,.975,-1.94]);
        panel(1,[side*.36,.862,-2.233],[side*.512,.862,-2.233],[side*.53,.99,-1.91],[side*.683,.99,-1.91]);
      }
      ellipsoid(0,.815,.24,.182,.17,.195,3,6);
      return {v:new Float32Array(vert),f:new Uint16Array(tris),out:new Float32Array(vert.length/7*6)};
    }
    section([[-2.02,0,.292,.177,.19],[-1.52,0,.342,.28,.269],[-.72,0,.406,.383,.281],
      [0,0,.405,.39,.302],[.76,0,.378,.332,.283],[1.27,0,.365,.208,.2],[2.05,0,.241,.16,.135],
      [2.46,0,.153,.114,.081],[2.55,0,.138,.052,.035]],
      [[-90],[0,6],[32,2],[52,0],[72,0],[81,1],[99,2],[108,1],[128,0],[148,0],[180,2],[270,6]]);
    section([[-1.98,0,.48,.087,.111],[-1.36,0,.55,.146,.196],[-.59,0,.632,.217,.317],
      [-.27,0,.75,.197,.302],[-.135,0,.793,.17,.237]],
      [[0],[30,2],[55,0],[70,0],[82,1],[98,2],[110,1],[125,0],[150,0],[180,2],[360,4]]);
    ellipsoid(0,.68,.261,.316,.115,.49,6);
    ellipsoid(0,.821,.278,.176,.181,.179,3,detail?16:8);
    if(detail){
      ellipsoid(0,.837,.325,.18,.069,.162,6);
      ellipsoid(0,.966,.29,.102,.043,.11,11);
      ellipsoid(0,.911,-.13,.112,.105,.031,6);
      beam(0,1,-.31,0,1.082,-.31,.034,4,5);
      beam(-.177,1.101,-.31,.177,1.101,-.31,.037,3,7);
    }
    const steps=detail?24:8,count=detail?10:5;
    let prev;
    for(let i=0;i<=steps;i++){
      const a=pi*i/steps,row=[];
      const b=Math.atan2(.318*sin(a),.74*cos(a));
      for(let j=0;j<=count;j++){
        const t=j*tau/count;
        const nx=cos(b)*cos(t),ny=sin(b)*cos(t)*.164+sin(t)*.986;
        const nz=sin(b)*cos(t)*.986-sin(t)*.164;
        row.push([.318*cos(a)+nx*.036,.754+sin(a)*.121+ny*.036,.011+.729*sin(a)+nz*.036,nx,ny,nz]);
      }
      if(prev)band(prev,row,detail&&abs(i-steps*.5-.5)<1?2:0);
      prev=row;
    }
    beam(0,.88,.742,0,.593,.826,.021,4);
    panel(6,[-.686,.688,-2.214],[.686,.688,-2.214],[-.686,.889,-1.931],[.686,.889,-1.931]);
    panel(0,[-.689,.917,-2.269],[.689,.917,-2.269],[-.689,.983,-2.029],[.689,.983,-2.029]);
    panel(2,[-.69,.81,-2.273],[.69,.81,-2.273],[-.69,.916,-2.273],[.69,.916,-2.273],0,.26,-.96);
    beam(-.682,.907,-2.289,.682,.907,-2.289,.014,1,4);
    if(detail){
      beam(-.675,.983,-2.03,.675,.983,-2.03,.011,8,4);
      beam(0,.454,-2.115,0,.454,-2.165,.109,8,10);
      for(const side of [-1,1]){
        panel(5,[side*.096,.132,-2.228],[side*.392,.132,-2.228],
          [side*.076,.275,-2.13],[side*.291,.275,-2.13],side*.412,.124,-.901);
      }
    }
    beam(-.667,.635,-2.176,.667,.635,-2.176,.036,4,4);
    beam(0,.449,-1.771,0,.449,-2.159,.102,5,8);
    beam(0,.45,-2.14,0,.45,-2.172,.081,9,8);
    panel(6,[-.488,.103,-2.223],[.488,.103,-2.223],[-.265,.41,-1.948],[.265,.41,-1.948],0,-.12,-.99);
    panel(10,[-.051,.121,-2.281],[.051,.121,-2.281],[-.051,.235,-2.281],[.051,.235,-2.281],0,0,-1);
    return {v:new Float32Array(vert),f:new Uint16Array(tris),out:new Float32Array(vert.length/7*6)};
  }

  function ground(x,d){
    const a=turn(d),after=max(0,d-exit),r=radius+x;
    return [r*cos(a)-radius-after*sin(a),min(d,entry)+r*sin(a)+after*cos(a)];
  }
  let cx,cy,cz,sa,ca,sp,cp,yaw,f,ox,oy,angle,close,portrait,crash;
  function camera(){
    const p=player,bend=smooth((p.d-entry+101)/53)*(1-smooth((p.d-exit+12)/39));
    const [x,z]=ground(p.x,p.d),a=turn(p.d);
    portrait=s.mode==='finished';
    crash=s.mode==='dnf'&&s.reaction!==null&&!reduced;
    photo=portrait?(reduced?1:smooth(clock/1.24)):0;close=s.mode==='lights'&&clock<lightTime-.65&&!reduced;
    angle=portrait?3:close?4:s.camera;
    let back;
    ox=w*.5;oy=h*.5;
    if(angle===4){
      const d=9.84-clock*.59;
      yaw=0;cx=0;cz=85-d;cy=6.02;f=small?521:906;
      ox=w*.5;oy=small?337:325;
      sp=0;cp=1;ca=1;sa=0;return;
    }else if(angle===3){
      // The finish camera revolves around the live finishing order. Do not
      // respawn, recolour or remove rivals to frame the result.
      const rise=sin(pi*photo);
      yaw=a-(small?2.69:2.73)*photo;
      back=mix(small?8.7:9.65,small?10.7:9.45,photo)-rise*1.86;
      cy=mix(small?5.75:4.455,small?4.1:2.39,photo)+rise*6.31;
      f=mix(small?546:916,small?605:1165,photo);
      ox=w*mix(.5,small?.5:.321,photo);oy=h*mix(small?.646:.653,small?.397:.52,photo);
    }else if(angle===2){
      yaw=a+1.09;back=small?8.6:10;cy=small?11.9:10;f=small?693:811;
      oy=h*.51;
    }else if(angle===1){
      yaw=a-p.yaw*.56;back=small?-.176:.03;cy=small?1.265:1.19;f=small?308:601;
      oy=h*(small?.447:.41);
    }else{
      yaw=a+.055*bend-p.yaw*.23;
      back=small?8.7+bend*1.3:9.65+bend*2.92;
      cy=small?5.75+bend:.462*back;
      f=small?546:916;
      oy=h*(small?.646:.653);
      if(!reduced)oy+=min(p.v/48,1)*sin(p.d*1.04)*.76+impact*7*sin(100*clock);
      if(crash){
        // Keep the final car poses and clock intact. Move to a slightly higher
        // view of the contact patch before the result covers the right side.
        const u=smooth(clock/.54),side=clamp(p.yaw*12,-1,1);
        back-=u*(small?.74:1.55);cy+=u*.76;yaw+=side*u*.19;
        ox-=w*u*side*(small?.107:.095);oy-=h*u*.09;
      }
    }
    cx=x+sin(yaw)*back;cz=z-cos(yaw)*back;
    const pitch=angle===1?.081:Math.atan2(cy-(angle===3?.47:.324),back);
    sp=sin(pitch);cp=cos(pitch);ca=cos(yaw);sa=sin(yaw);
  }
  function project(x,y,z){
    const u=x-cx,v=z-cz,d=ca*v-sa*u,depth=d*cp+(cy-y)*sp,k=f/max(.12,depth);
    return [ox+(u*ca+v*sa)*k,oy+((cy-y)*cp-d*sp)*k,k,depth];
  }
  function onTrack(x,y,d){
    const [u,v]=ground(x,d);
    return project(u,y,v);
  }
  function canvas(c,a,b){
    if(typeof OffscreenCanvas!=='undefined')return new OffscreenCanvas(a,b);
    if(typeof document!=='undefined'){const el=document.createElement('canvas');el.width=a;el.height=b;return el;}
    return new c.canvas.constructor(a,b);
  }
  let layer,zbuf,imageData,packed,models,frame,rolling;
  // Gouraud scan conversion into a transparent layer. Store 1/z for overlapping
  // bodywork, wheels and neighbouring cars. One transfer per frame.
  function raster(m,car,width,height,scale){
    const {v,f:indices,out:A}=m;
    const palette=colours[livery[car.id]],alpha=turn(car.d)-car.yaw;
    const cosA=cos(alpha),sinA=sin(alpha),cs=cos(yaw-alpha),sn=sin(yaw-alpha);
    const [x,z]=ground(car.x,car.d);
    const deltaX=x-cx,deltaZ=z-cz;
    const u=deltaX*ca+deltaZ*sa,d=deltaZ*ca-deltaX*sa;
    const dist=max(1,sqrt(u*u+d*d+cy*cy));
    const haze=clamp((dist-18)/148,0,.72),shade=car.d<151&&car.x>3.4?.72:1;
    const lightX=-deltaX/dist,lightZ=-deltaZ/dist,lightY=cy/dist;
    const kf=f*scale,X=ox*scale,Y=oy*scale;
    const rotSin=sin(car.d/.385),rotCos=cos(car.d/.385);
    for(let i=0,j=0;i<v.length;i+=7,j+=6){
      const dx=v[i],dy=cy-v[i+1],dz=v[i+2],forward=d+dz*cs-dx*sn;
      const depth=forward*cp+dy*sp;
      A[j+2]=depth>.103?1/depth:-1;
      if(depth<=.103)continue;
      A[j]=X+(u+dx*cs+dz*sn)*kf/depth;
      A[j+1]=Y+(dy*cp-forward*sp)*kf/depth;
      const nx=v[i+3]*cosA-v[i+5]*sinA,ny=v[i+4],nz=v[i+5]*cosA+v[i+3]*sinA;
      const id=v[i+6],base=palette[id],rubber=id===4||id===5||id===6;
      const diffuse=max(0,.43*nx+.786*ny+.44*nz);
      const N=nx*lightX+ny*lightY+nz*lightZ;
      const refl=2*N*ny-lightY,sky=max(0,refl);
      const tyreMark=id===7&&abs((v[i+1]-(dz>0?.36:.395))*rotCos-(dz-(dz>0?1.67:-1.65))*rotSin)>.249;
      const light=(.26+ny*.212+diffuse*.55)*(1-haze)*shade+(tyreMark?.78:0)+(id===7?.19:id===8?.29:0);
      const glint=max(0,2*N*diffuse-.43*lightX-.786*lightY-.44*lightZ);
      const l2=glint*glint,l4=l2*l2,l16=l4*l4*l4*l4;
      const highlight=((rubber?14:40)*sky+(rubber?35:181)*l16*l16+max(0,1-abs(refl-.28)*12)*(rubber?11:47)
        +(id===5?max(0,1-abs(ny-.868)*7)*(54+nx*28):0)
        +(id===4?max(0,1-abs(ny-.84)*7)*14:0)
        +(id===0||id===1?max(0,1-abs(ny-.955)*24)*39:0))*(1-haze);
      A[j+3]=min(255,((base>>16)&255)*light+highlight+186*haze);
      A[j+4]=min(255,((base>>8)&255)*light+highlight*1.09+210*haze);
      A[j+5]=min(255,(base&255)*light+highlight*1.23+223*haze);
      if(id===10){A[j+3]=car.braking?255:164;A[j+4]=car.braking?48:17;A[j+5]=10;}
    }
    for(let i=0;i<indices.length;i+=3){
      let a=indices[i]*6,b=indices[i+1]*6,c=indices[i+2]*6,t;
      if(A[a+2]<0||A[b+2]<0||A[c+2]<0)continue;
      if(A[a+1]>A[b+1]){t=a;a=b;b=t;}
      if(A[a+1]>A[c+1]){t=a;a=c;c=t;}
      if(A[b+1]>A[c+1]){t=b;b=c;c=t;}
      const y0=A[a+1],y1=A[b+1],y2=A[c+1],x0=A[a],x1=A[b],x2=A[c];
      const start=max(0,Math.ceil(y0)),end=min(height,Math.ceil(y2));
      if(end<=start||min(x0,x1,x2)>=width||max(x0,x1,x2)<0)continue;
      const mid=(y1-y0)/(y2-y0),span=x1-x0-(x2-x0)*mid;
      if(abs(span)<.0001)continue;
      const dz=(A[b+2]-A[a+2]-(A[c+2]-A[a+2])*mid)/span;
      const dr=(A[b+3]-A[a+3]-(A[c+3]-A[a+3])*mid)/span;
      const dg=(A[b+4]-A[a+4]-(A[c+4]-A[a+4])*mid)/span;
      const db=(A[b+5]-A[a+5]-(A[c+5]-A[a+5])*mid)/span;
      for(let y=start;y<end;y++){
        const p=(y-y0)/(y2-y0);
        const xL=x0+(x2-x0)*p,xR=y<y1?x0+(x1-x0)*(y-y0)/(y1-y0):x1+(x2-x1)*(y-y1)/(y2-y1);
        const xA=max(0,Math.ceil(min(xL,xR))),xB=min(width,Math.ceil(max(xL,xR)));
        if(xA>=xB)continue;
        const z0=A[a+2]+(A[c+2]-A[a+2])*p,r0=A[a+3]+(A[c+3]-A[a+3])*p;
        const g0=A[a+4]+(A[c+4]-A[a+4])*p,b0=A[a+5]+(A[c+5]-A[a+5])*p;
        let idx=y*width+xA;
        for(let x=xA;x<xB;x++,idx++){
          const t=x-xL,z=z0+dz*t;
          if(z<=zbuf[idx])continue;
          zbuf[idx]=z;
          packed[idx]=0xff000000|((b0+db*t)<<16)|((g0+dg*t)<<8)|((r0+dr*t)|0);
        }
      }
    }
  }
  function field(c){
    if(close)return;
    const visible=[],sc=rolling?(small?1:.75):(small?1.4:portrait?1.47:1.12);
    const W=Math.round(w*sc),H=Math.round(h*sc);
    let top=H,bottom=0;
    for(const car of cars){
      const [x,z]=ground(car.x,car.d),[u,v,k,d]=project(x,.45,z);
      if(d<.3&&car!==player||d>167||u+k*4<0||u-k*4>w||v+k*4<0||v-k*4>h)continue;
      const a=turn(car.d)-car.yaw,b=cos(a),e=sin(a);
      const P=(l,r)=>project(x+l*b-r*e,0,z+r*b+l*e);
      if(k<22){
        const p=P(0,0);
        oval(c,p[0],p[1],1.25*k,.338*k,'#06111973');
      }else if(d>2.5){
        const p=P(0,0),l=P(-1.59,0),r=P(1.59,0),f=P(0,.5),t=P(0,-.5);
        c.save();c.translate(p[0],p[1]);
        c.transform((r[0]-l[0])/160,(r[1]-l[1])/160,(t[0]-f[0])/53,(t[1]-f[1])/53,0,0);
        c.globalAlpha=.51;c.drawImage(scenery.shadow,-80-19*(b+e),-160+19*(b-e));
        c.globalAlpha=.83;c.drawImage(scenery.shadow,-80,-160);c.restore();
      }
      visible.push([car,k]);
      const near=k*2.75;
      top=min(top,max(0,Math.floor((v-near)*sc)));
      bottom=max(bottom,min(H,Math.ceil((v+near)*sc)));
    }
    if(smoke.length){
      for(const wake of smoke){
        const age=s.time-wake.time,t=age/.61;
        const alpha=(1-t)*(1-t)*(wake.player?.69:wake.lock?.33:.54);
        if(alpha<.037)continue;
        // An expanding slipstream moves in the direction in which it was
        // shed. The sprayed rubber slows, drifts across the road and rises.
        const d=wake.d+wake.v*age*(.89-.37*t);
        const x=wake.x+age*(2.41+wake.side*.91),y=.084+age*1.09;
        const a=onTrack(x,y,d);
        if(a[3]<3.5||a[1]>h+50||a[0]+a[2]*3<0||a[0]-a[2]*3>w)continue;
        const b=onTrack(x+.41+wake.side*.33,y+.11,d-min(3.12,wake.v*.075+t*.9));
        if(b[3]<1.6)continue;
        const edge=onTrack(x+1.85+1.65*t,y,d);
        c.save();c.globalAlpha=alpha;
        c.transform((edge[0]-a[0])/80,(edge[1]-a[1])/80,(b[0]-a[0])/100,(b[1]-a[1])/100,a[0],a[1]);
        c.drawImage(scenery.puff,-80,-9);
        c.restore();
      }
    }
    top=max(top,Math.floor((oy-f*sp/cp-6)*sc));
    top=max(0,top-2);bottom=min(H,bottom+2);
    if(!models)models=[mesh(0),mesh(1),mesh(2)];
    if(!layer||layer.width!==W){
      layer=canvas(c,W,H);frame=layer.getContext('2d',{willReadFrequently:true});imageData=frame.createImageData(W,H);packed=new Uint32Array(imageData.data.buffer);zbuf=new Float32Array(W*H);
    }
    if(bottom>top){
      imageData.data.fill(0,top*W*4,bottom*W*4);zbuf.fill(0,top*W,bottom*W);
      for(const [car,k] of visible){
        const quality=car===player||k>130?2:k>(angle>=2?34:rolling?49:37)?1:0;
        raster(models[quality],car,W,H,sc);
      }
      frame.putImageData(imageData,0,0,0,top,W,bottom-top);
      const first=top?top+1:0,last=bottom===H?H:bottom-1;
      c.drawImage(layer,0,first,W,last-first,0,first/sc,w,(last-first)/sc);
    }
    // The chassis numbers sit on the rear airfoil. Test the depth at their
    // anchor before painting so that an overtaking car can hide them.
    for(const [car,k] of visible){
      if((car===player?angle===1:k<(angle>=2?34:rolling?49:37))||angle===3&&photo>.49&&photo<=.7)continue;
      const [x,z]=ground(car.x,car.d),a=turn(car.d)-car.yaw;
      const point=(u,y,t)=>project(x+u*cos(a)-t*sin(a),y,z+u*sin(a)+t*cos(a));
      if(angle===3&&photo>.7){
        const p=point(-.864,.445,.09),i=Math.round(p[1]*sc)*W+Math.round(p[0]*sc);
        if(p[3]>1&&p[0]>0&&p[0]<w&&p[1]>0&&p[1]<h&&zbuf[i]<1/p[3]+.003){
          const l=point(-.863,.445,.39),r=point(-.863,.445,-.21),b=point(-.863,.349,.09);
          c.save();c.transform((r[0]-l[0])/60,(r[1]-l[1])/60,(b[0]-p[0])/10,(b[1]-p[1])/10,p[0],p[1]);
          number(c,String(car.id).padStart(2,'0'),0,0,20,'#f3fafa');
          c.restore();
        }
        continue;
      }
      const p=point(0,.951,-2.148),i=Math.round(p[1]*sc)*W+Math.round(p[0]*sc);
      if(p[3]<1||p[0]<0||p[0]>w||p[1]<0||p[1]>h||zbuf[i]>1/p[3]+.009)continue;
      const l=point(-.61,.951,-2.148),r=point(.61,.951,-2.148),b=point(0,.911,-2.27);
      c.save();
      c.transform((r[0]-l[0])/122,(r[1]-l[1])/122,(b[0]-p[0])/8,(b[1]-p[1])/8,p[0],p[1]);
      number(c,String(car.id).padStart(2,'0'),0,2,14.4,car===player||livery[car.id]===8?'#122944':'#fffff1');
      c.restore();
      if(car.braking){
        const tail=point(0,.16,-2.3),q=tail[2],g=c.createRadialGradient(tail[0],tail[1],0,tail[0],tail[1],q*.26);
        g.addColorStop(0,'#fff2b9');g.addColorStop(.25,'#ff2923d9');g.addColorStop(1,'#ff131000');
        oval(c,tail[0],tail[1],q*.26,q*.26,g);
      }
    }

  }

  // Paint repeating scenery once, then project it in strips along the course.
  let scenery;
  function paint(c){
    let seed=184;
    const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>8)/16777216;
    const grass=canvas(c,1024,512),g=grass.getContext('2d');
    const noise=g.createImageData(1024,512);
    for(let i=0;i<noise.data.length;i+=4){
      const b=rnd()>.5?220:0;
      noise.data[i]=noise.data[i+1]=noise.data[i+2]=b;noise.data[i+3]=rnd()*17;
    }
    g.putImageData(noise,0,0);
    const grand=canvas(c,1024,456),t=grand.getContext('2d');
    t.fillStyle=ramp(t,0,456,['#cbced1','#e7e4df','#36516b','#213452','#253650']);t.fillRect(0,0,1024,456);
    t.fillStyle='#132b47';t.fillRect(0,76,1024,317);
    for(let i=0;i<12;i++){
      const x=i*102;
      t.fillStyle='#8598a7';t.fillRect(x,37,6,257);
      t.fillStyle='#253243';t.fillRect(x+4,37,3,257);
      path(t,[x,135,x+64,47],'#555965',4);
    }
    t.fillStyle='#546371';t.fillRect(0,0,1024,58);
    for(let i=0;i<10;i++)path(t,[i*102.4,7,i*102.4+30,58],'#1d2833',3);
    t.fillStyle='#9aaaad';t.fillRect(0,6,1024,7);t.fillStyle='#ed7036';t.fillRect(0,1,1024,5);
    t.fillStyle='#f7ffeb';t.fillRect(0,0,1024,2);
    const crowd=['#b04b41','#d48138','#dde6dd','#08649a','#bb303b','#293851','#3485ba','#edde42','#314e51','#558986'];
    for(let j=0;j<11;j++){
      const y=139+j*20;
      t.fillStyle='#415063';t.fillRect(0,y+13,1024,2);
      for(let i=0;i<77;i++){
        const x=i*13.8+3*rnd();
        if(rnd()<.17||abs(x-511)<18)continue;
        const q=y-rnd()*5;
        t.fillStyle=crowd[Math.floor(rnd()*crowd.length)];
        t.fillRect(x,q,8+rnd()*4,8+rnd()*7);
        t.fillStyle=rnd()<.7?'#c49778':'#743f2a';t.fillRect(x+2,q-6,6,7);
        t.fillStyle=rnd()<.57?'#2b2632':'#d0ccca';t.fillRect(x+1,q-6,7,2);
      }
    }
    t.fillStyle='#0925448e';t.fillRect(0,60,1024,285);
    for(let x=493;x<542;x+=37){
      path(t,[x,120,x+1,361],'#e0edf0',4);
    }
    for(let y=131;y<363;y+=14)path(t,[493,y,531,y],'#babfc9',3);
    t.fillStyle='#091832';t.fillRect(0,338,1024,118);
    for(let i=0;i<4;i++){
      t.fillStyle=['#c24629','#243959','#134c55','#a6b8be'][i];t.fillRect(i*256,346,255,62);
      label(t,['≪ ≪ ≪','BAY 01','LANWAN','▲  SPRINT'][i],128+i*256,379,29,i===3?'#173752':'#e8eeee',850,'center');
    }
    const pit=canvas(c,1024,456),r=pit.getContext('2d');
    r.fillStyle=ramp(r,0,456,['#e6eff4','#718294','#314867']);r.fillRect(0,0,1024,456);
    for(let j=0;j<3;j++){
      r.fillStyle='#243f58';r.fillRect(0,22+67*j,1024,49);
      r.fillStyle='#9aabbe';r.fillRect(0,22+67*j,1024,4);
      r.fillStyle='#12283e';r.fillRect(0,57+67*j,1024,9);
    }
    for(let i=0;i<14;i++){
      r.fillStyle='#667c8d';r.fillRect(i*76,5,5,228);
    }
    r.fillStyle='#ed582d';r.fillRect(0,211,1024,16);
    for(let i=0;i<4;i++){
      r.fillStyle=ramp(r,247,208,['#091624','#092840','#011224']);r.fillRect(i*256+9,247,238,209);
      r.fillStyle=['#1abcc2','#ed582d','#4777ec','#ffbb24'][i];r.fillRect(i*256+9,249,238,23);
      r.fillStyle='#e6ffff';r.fillRect(i*256+9,277,238,5);
      label(r,'0'+(i+1),i*256+128,321,33,'#647080',800,'center');
    }
    const wall=canvas(c,768,74),a=wall.getContext('2d');
    for(let i=0;i<3;i++){
      a.fillStyle=['#143249','#205060','#173a50'][i];a.fillRect(256*i,0,256,74);
      label(a,['LANWAN','▲  BAY 01','≪ ≪ ≪'][i],i*256+128,37,33,i===1?'#bdcdd0':'#c7ced5',720,'center');
    }
    a.fillStyle='#f8eee3';a.fillRect(0,0,768,6);
    a.fillStyle='#162c42';a.fillRect(0,68,768,6);
    const lattice=new Float32Array(256*256);
    for(let i=0;i<lattice.length;i++)lattice[i]=rnd();
    function value(x,y){
      const a=x|0,b=y|0,i=a&255,j=(a+1)&255,q=(b&255)<<8,r=((b+1)&255)<<8;
      const u=x-a,v=y-b;
      return mix(mix(lattice[q+i],lattice[q+j],u),mix(lattice[r+i],lattice[r+j],u),v);
    }
    const trees=[];
    for(let i=0;i<4;i++){
      const item=canvas(c,232,315),b=item.getContext('2d');
      const crown=b.createImageData(232,260),leaf=crown.data;
      for(let y=1;y<260;y++)for(let x=1;x<232;x++){
        const u=(x-116)/92,v=(y-126)/(85+i*5);
        const a=x+94*i,w=value(a*.039,y*.035),s=value(a*.131,y*.105),t=value(a*.4,y*.36);
        const l=1-u*u-v*v+(w-.5)*.74+(s-.5)*.38+(t-.5)*.2;
        if(l<=0)continue;
        const light=clamp(.42-v*.44+u*.15+(w-.5)*.57+(s-.5)*.33+(t-.5)*.29,0,1);
        const j=(y*232+x)*4;
        leaf[j]=10+light*(46+i*6)+t*9;
        leaf[j+1]=33+light*78+t*14;
        leaf[j+2]=27+light*7+t*11;
        leaf[j+3]=min(255,l*1840);
      }
      b.putImageData(crown,0,0);
      b.globalCompositeOperation='destination-over';
      path(b,[103,315,108,288,111,218,53,122,116,196,175,112,120,239,124,302,132,315],null,0,'#222d26');
      path(b,[64,138,114,243,175,133],'#1c2822',6);
      path(b,[112,213,86,155,99,116],'#2e3523',4);
      const blur=canvas(c,42,106);
      blur.getContext('2d').drawImage(item,0,0,42,106);
      item.fast=blur;trees.push(item);
    }
    const sky=canvas(c,2112,350),b=sky.getContext('2d');
    b.fillStyle=ramp(b,0,350,['#669ccd','#abcfe9','#fff2db']);b.fillRect(0,0,2112,350);
    const wisps=canvas(c,1056,175),q=wisps.getContext('2d'),cloud=q.createImageData(1056,175);
    for(let y=0;y<175;y++)for(let x=0;x<1056;x++){
      const u=x*.023,v=y*.064;
      const t=value(u,v)*.57+value(u*2,v*2)*.24+value(u*4,v*4)*.12+value(u*8,v*8)*.07;
      const i=4*(y*1056+x);
      cloud.data[i]=255;cloud.data[i+1]=251;cloud.data[i+2]=242;
      cloud.data[i+3]=smooth((t-.411)*4.3)*222;
    }
    q.putImageData(cloud,0,0);b.drawImage(wisps,0,0,2112,350);
    for(let i=0;i<3;i++){
      const points=[0,350];
      for(let x=0;x<=2112;x+=8)points.push(x,284+i*18+sin(x*.007+i*8)*29+sin(x*.018+i*7)*11+rnd()*7);
      path(b,points.concat([2112,350]),null,0,['#cedee0','#a5bdc6','#8ca6aa'][i]);
    }
    for(const tex of [grand,pit,wall]){
      tex.tex=new Uint32Array(tex.getContext('2d').getImageData(0,0,tex.width,tex.height).data.buffer);
      // Short exposure along the direction of travel. Bake the coarse image
      // once so rushing past a billboard never requires a full-frame blur.
      const reduced=canvas(c,tex===wall?54:115,tex.height);
      reduced.getContext('2d').drawImage(tex,0,0,reduced.width,reduced.height);
      const blur=canvas(c,tex.width,tex.height),ctx=blur.getContext('2d');
      ctx.drawImage(reduced,0,0,tex.width,tex.height);
      ctx.globalAlpha=.25;ctx.drawImage(tex,0,0);
      tex.fast=new Uint32Array(ctx.getImageData(0,0,tex.width,tex.height).data.buffer);
    }
    const shadow=canvas(c,160,320),s=shadow.getContext('2d');
    // Layered light penumbra and tyre contact patches in the road plane.
    for(let j=7;j>=0;j--){
      const l=j*1.7;
      box(s,37-l,60-l,87+2*l,213+2*l,21,'#020f263b');
      box(s,32-l,31-l,97+2*l,22+2*l,4,'#04162a2e');
      box(s,34-l,224-l,92+2*l,59+2*l,13,'#02122637');
      for(const k of [-1,1])for(const e of [-1,1]){
        oval(s,80+k*43,160+e*82,11+l,17+l,'#01091543');
      }
    }
    // Two thin jets close to the wheels merge into a turbulent sheet. One
    // textured draw per sample keeps the number of translucent layers bounded.
    const puff=canvas(c,160,100),mist=puff.getContext('2d'),wake=mist.createImageData(160,100);
    for(let y=0;y<100;y++)for(let x=0;x<160;x++){
      const t=y/100,u=x/80-1;
      const flicker=value(x*.066,y*.052)*.64+value(x*.17,y*.18)*.24+value(x*.48,y*.39)*.12;
      const offset=u-.099*(flicker-.5)*t;
      const width=.105+t*.56;
      const cone=1-abs(abs(offset)-.468*(1-.24*t))/width;
      const blend=smooth(1.35-abs(u)*1.94)*t;
      const density=clamp(max(cone,blend)+(flicker-.54)*1.08,0,1);
      const k=(y*160+x)*4;
      wake.data[k]=231+flicker*21;wake.data[k+1]=237+flicker*17;wake.data[k+2]=236+flicker*16;
      wake.data[k+3]=density*smooth(1-abs(u)*.97)*smooth(t*7)*smooth((1-t)*1.73)*222;
    }
    mist.putImageData(wake,0,0);
    const vignette=canvas(c,256,256),edge=vignette.getContext('2d');
    edge.scale(256,256);
    const grad=edge.createRadialGradient(.50,.45,.28,.50,.44,.735);
    grad.addColorStop(0,'#000d2000');grad.addColorStop(1,'#02162c45');
    edge.fillStyle=grad;edge.fillRect(0,0,1,1);
    return {grass,grand,pit,wall,trees,sky,shadow,puff,vignette};
  }
  function lamps(c,x,y,k){
    c.save();c.translate(x,y);c.scale(k,k);
    if(close)c.transform(1,.012,-.028,1,0,0);
    box(c,-298,-185,596,374,5,'#0b1826','#465972',5);
    for(let i=0;i<5;i++){
      const a=(i-2)*115;
      box(c,a-56,-179,112,360,4,'#030d19','#17273d',2);
      if(close)for(const side of [-1,1]){
        oval(c,a+side*46,-169,2.6,2.6,'#526379');
        oval(c,a+side*46,171,2.6,2.6,'#25303e');
      }
      for(let j=-1;j<=1;j++){
        const b=j*111;
        oval(c,a,b-2,51,51,'#020815','#1d2d42',3);
        oval(c,a,b,48,48,'#0c1320','#01071b',3);
        oval(c,a,b,43,43,'#261420','#421d2c',3);
        if(i<s.lights){
          const g=c.createRadialGradient(a,b,36,a,b,68);
          g.addColorStop(0,'#ff3838');g.addColorStop(.34,'#ff0019bf');g.addColorStop(1,'#fb031100');
          oval(c,a,b,68,68,g);
          oval(c,a,b,42,42,'#ffb1a7','#ff7779',1.4);
        }else{
          oval(c,a,b-9,38,24,'#661c237c');
          if(close)path(c,[a-30,b-21,a-14,b-31,a+15,b-31,a+31,b-18],'#ffcec224',2.2);
        }
      }
    }
    c.restore();
  }
  // Texture the circuit architecture by inverse projection. One sample per
  // background pixel keeps the lines of the roof, seats and barriers continuous.
  let walls,wallCtx,pixels;
  function architecture(c,start,high){
    const {grand,pit,wall}=scenery;
    const scale=rolling?(small?.66:.49):(small?1:.925),W=Math.ceil(w*scale),H=Math.ceil(h*scale);
    if(!walls||walls.width!==W){
      walls=canvas(c,W,H);wallCtx=walls.getContext('2d',{willReadFrequently:true});pixels=wallCtx.createImageData(W,H);
    }
    const buffer=new Uint32Array(pixels.data.buffer);
    buffer.fill(0);let ymin=H,ymax=0;
    function facade(asset,x,height,d0,d1,offset,length){
      const a=ground(x,d0),b=ground(x,d1);
      const u0=(a[0]-cx)*ca+(a[1]-cz)*sa,v0=(a[1]-cz)*ca-(a[0]-cx)*sa;
      const u1=(b[0]-cx)*ca+(b[1]-cz)*sa,v1=(b[1]-cz)*ca-(b[0]-cx)*sa;
      if(max(v0,v1)<.35)return;
      const a0=(v0*cp+cy*sp),a1=v1*cp+cy*sp,b0=a0-height*sp,b1=a1-height*sp;
      const y0=b0>.15?oy+f*((cy-height)*cp-v0*sp)/b0:0;
      const y1=b1>.15?oy+f*((cy-height)*cp-v1*sp)/b1:0;
      const z0=a0>.15?oy+f*(cy*cp-v0*sp)/a0:h;
      const z1=a1>.15?oy+f*(cy*cp-v1*sp)/a1:h;
      const begin=max(0,Math.floor(min(y0,y1)*scale)),end=min(H,Math.ceil(max(z0,z1)*scale));
      if(begin>=end)return;
      const dir=u0*v1-u1*v0,du=u1-u0,dv=v1-v0;
      const data=(!reduced&&player.v>38&&angle<2)?asset.fast:asset.tex,cols=asset.width,rows=asset.height;
      for(let y=begin;y<end;y++){
        const sy=(y/scale-oy)/f;
        const fy=cp-sy*sp;
        if(fy<=0)continue;
        const slope=(sp+cp*sy)/fy;
        let left=0,right=1;
        const bottom=cy-v0*slope,delta=dv*slope;
        if(delta>0){left=max(0,(bottom-height)/delta);right=min(1,bottom/delta);}
        else if(delta<0){left=max(0,bottom/delta);right=min(1,(bottom-height)/delta);}
        else if(bottom<0||bottom>height)continue;
        if(right<=left)continue;
        const from=(ox+f*fy*(u0+du*left)/max(.05,v0+dv*left))*scale;
        const to=(ox+f*fy*(u0+du*right)/max(.05,v0+dv*right))*scale;
        const first=max(0,Math.floor(min(from,to))),last=min(W,Math.ceil(max(from,to)));
        if(first>=last)continue;
        ymin=min(ymin,y);ymax=max(ymax,y+1);
        const bias=ox*scale,k=f*scale*fy;
        let numerator=u0*k-(first-bias)*v0,denominator=(first-bias)*dv-du*k;
        const xStart=dir>0?cols*(1-offset/length):cols*offset/length,dx=(dir>0?-cols:cols)/length;
        const yStart=(1-bottom/height)*rows,dy=delta*rows/height,yOff=y*W;
        for(let i=first;i<last;i++){
          const t=numerator/denominator;
          numerator-=v0;denominator+=dv;
          const xx=xStart+dx*t,yy=yStart+dy*t;
          buffer[yOff+i]=data[(yy<0?0:yy>=rows?rows-1:yy|0)*cols+(xx<0?0:xx>=cols?cols-1:xx|0)];
        }
      }
    }
    // When the camera turns back along the straight, draw the stands and
    // safety wall in the reverse order so their nearer panels stay in front.
    const firstSegment=Math.floor(start/24)*24,lastSegment=Math.floor(high/24)*24;
    const reverse=portrait&&cos(yaw-turn(player.d))<0;
    for(let u=firstSegment;u<=lastSegment;u+=24){
      const d=reverse?u:lastSegment-u+firstSegment;
      const splits=d>=entry-24&&d<exit?3:1;
      for(let i=splits-1;i>=0;i--){
        const a=d+i*24/splits,b=d+(i+1)*24/splits;
        if(angle!==2){
          if(d<144||d>=336)facade(grand,15,11.3,a,b,i,splits);
          else facade(pit,16.8,9.25,a,b,i,splits);
        }
        facade(wall,-10.7,1.02,a,b,i,splits);
        if(angle!==2)facade(wall,10.7,1.02,a,b,i,splits);
      }
    }
    if(ymax>ymin){
      ymin=max(0,ymin-2);ymax=min(H,ymax+2);
      wallCtx.putImageData(pixels,0,0,0,ymin,W,ymax-ymin);
      // Keep a transparent texel outside a cropped edge for bilinear sampling.
      const first=ymin?ymin+1:0,last=ymax===H?H:ymax-1;
      c.drawImage(walls,0,first,W,last-first,0,first/scale,w,(last-first)/scale);
    }
  }
  function world(c){
    if(!scenery)scenery=paint(c);
    const {sky,trees,grass}=scenery;
    const horizon=oy-f*sp/cp,bottom=max(0,horizon+9);
    c.fillStyle='#a3c4d4';c.fillRect(0,0,w,h);
    if(bottom>0)c.drawImage(sky,clamp(411-yaw*210,0,2112-w),0,w,350,0,bottom-350,w,350);
    c.fillStyle=ramp(c,bottom,h,['#647e4a','#315725','#557d2b']);c.fillRect(0,bottom,w,h);
    const low=close?75:portrait?exit+1:player.d-(angle===2?39:angle===1?0:8);
    const high=close?319:portrait?player.d+(photo>.74?22:174):player.d+(angle===2?54:258);
    const start=Math.floor(low/3)*3;
    const Q=(pts,col)=>{
      // Clip the track at the camera plane in 3D. Clamping the projected
      // endpoints would narrow the tarmac during the finish camera orbit.
      let l=w,r=0,t=h,b=0;
      const polygon=[];
      let p=pts[pts.length-1];
      for(const q of pts){
        if((p[3]<.12)!==(q[3]<.12)){
          const a=(.12-p[3])/(q[3]-p[3]);
          const u=max(.12,p[3])*(1-a)/.12,v=max(.12,q[3])*a/.12;
          const x=ox+(p[0]-ox)*u+(q[0]-ox)*v,y=oy+(p[1]-oy)*u+(q[1]-oy)*v;
          polygon.push(x,y);l=min(l,x);r=max(r,x);t=min(t,y);b=max(b,y);
        }
        if(q[3]>=.12){
          polygon.push(q[0],q[1]);l=min(l,q[0]);r=max(r,q[0]);t=min(t,q[1]);b=max(b,q[1]);
        }
        p=q;
      }
      if(l<w&&r>0&&t<h&&b>0)path(c,polygon,null,0,col);
    };
    function band(a,b,col,d=low,e=high,y=0){
      const pts=[onTrack(a,y,d)];
      for(let i=max(entry,d)+3;i<min(exit,e);i+=3)pts.push(onTrack(a,y,i));
      if(e>entry&&d<exit&&e>exit)pts.push(onTrack(a,y,exit));
      pts.push(onTrack(a,y,e),onTrack(b,y,e));
      if(e>entry&&d<exit&&e>exit)pts.push(onTrack(b,y,exit));
      for(let i=min(exit,e)-3;i>max(entry,d);i-=3)pts.push(onTrack(b,y,i));
      pts.push(onTrack(b,y,d));Q(pts,col);
    }
    band(-9.4,9.4,'#087d85');
    band(-7.78,7.78,ramp(c,max(0,horizon),h,['#82848a','#656972','#4e535b']));
    for(const side of [-1,1]){
      band(side*7.59,side*7.75,'#fffcf0');
      band(side*7.45,side*7.59,'#3a465077');
      for(let i=0;i<3;i++){
        const x=side*(1.42+i*1.25);
        band(x-.36,x+.36,'#0e16230f');
        band(x-.08,x+.19,'#0e162310');
      }
    }
    for(let d=max(294,start);d<min(514,high);d+=3)for(const side of [-1,1])
      band(7.35*side,8.56*side,d%6?'#e03723':'#f9f3dc',d,d+3.06);
    for(let i=1;i<=20;i++){
      const x=(i%2?1:-1)*2.65,d=(14-i)*5.65;
      if(d<low-2||d>high)continue;
      band(x-1.27,x+1.27,'#fffcef',d+1.97,d+2.09);
      for(const j of [-1,1])band(x+j*1.27,x+j*1.37,'#fffcef',d-.67,d+2.09);
      band(x+1.39,x+1.95,'#ffd645',d+.83,d+.94);
      const p=onTrack(x+1.77,0,d-1.7);
      if(p[3]>2){
        c.save();c.translate(p[0],p[1]);c.scale(1,.64);
        label(c,i,0,0,p[2]*.376,'#ebe8dc',900,'center');c.restore();
      }
    }
    if(low<152)band(3.41,9.6,'#05163d64',low,min(152,high));
    for(const gate of [85,271,finish]){
      if(gate<low||gate>high)continue;
      band(-9.7,9.7,'#151e3c52',gate-5.4,gate-3.67);
      band(-7.7,7.7,'#f5f5e1',gate-.22,gate+.07);
      for(let i=-19;i<19;i++)band(i*.4,i*.4+.4,'#16212d',gate+(i%2?.09:.46),gate+(i%2?.46:.82));
    }
    const speed=reduced?0:min(player.v/66,1);
    const sy=1+speed*4;
    c.save();c.beginPath();c.rect(0,bottom,w,h);c.clip();
    for(let x=0;x<w;x+=1024){
      const y=bottom+(player.d*18%(512*sy)-512*sy);
      for(let i=y;i<h;i+=512*sy)c.drawImage(grass,x,i,1024,512*sy);
    }
    c.restore();
    for(let d=Math.floor(high/24)*24;d>=low-24;d-=24){
      const q=onTrack(0,0,d+12);
      if(q[3]<-9)continue;
      c.globalAlpha=clamp(1-(q[3]-39)/220,.035,1);
      if(angle!==2&&(!portrait||photo<.25)&&(d<329||d>521)){
        for(let j=3;j>=0;j--){
          const t=d+j*6,idx=abs(t/6*13+29)%4,p=onTrack(-14-idx*.7,0,t);
          if(p[3]<.5)continue;
          const size=p[2]*(8.7+idx*.85);
          if(p[0]+size<0||p[0]-size>w)continue;
          oval(c,p[0]-size*.125,p[1]-.008*size,size*.387,.035*size,'#0d292671');
          c.drawImage(!reduced&&player.v>41?trees[idx].fast:trees[idx],p[0]-size*.375,p[1]-size,size*.75,size);
        }
      }
    }
    c.globalAlpha=1;
    architecture(c,low,high);
    for(let d=Math.floor(high/24)*24;d>=low-24;d-=24){
      const q=onTrack(0,0,d+12);
      if(q[3]<-9)continue;
      c.globalAlpha=clamp(1-(q[3]-39)/155,.05,1);
      for(const side of [-1,1]){
        if(angle===2&&side===1)continue;
        const edge=10.7*side;
        if(q[3]<114){
          for(let j=0;j<24;j+=4){
            const p=onTrack(edge,1,d+j),u=onTrack(edge,3.81,d+j);
            const b=onTrack(edge,3.81,d+j+4);
            if(u[3]<.7||b[3]<.7)continue;
            path(c,[p[0],p[1],u[0],u[1],b[0],b[1]],'#243644ab',max(.65,p[2]*.036));
            path(c,[p[0],mix(p[1],u[1],.63),b[0],mix(onTrack(edge,1,d+j+4)[1],b[1],.63)],'#30415373',.74);
          }
        }
        if(d%48===0){
          const p=onTrack(edge*1.15,0,d),z=onTrack(edge*1.15,9.4,d),b=onTrack(edge*.94,10,d);
          if(z[3]>0){
            path(c,[p[0],p[1],z[0],z[1],b[0],b[1]],'#34505d',max(.86,p[2]*.072));
            oval(c,b[0],b[1],b[2]*.48,b[2]*.121,'#284258');
          }
        }
      }
    }
    c.globalAlpha=1;
    if(horizon>-90&&!portrait){
      c.save();c.globalAlpha=1-.89*smooth((player.d-242)/68)*(1-smooth((player.d-exit+19)/39));c.translate(w/2,horizon+17);c.scale(1,.388);
      const fog=c.createRadialGradient(0,0,0,0,0,small?206:305);
      fog.addColorStop(0,'#e4edf6d9');fog.addColorStop(1,'#e0e9ef00');
      c.fillStyle=fog;c.fillRect(-306,-306,612,612);c.restore();
    }
    for(let i=1;i<=3;i++)for(const side of [-1,1]){
      const d=entry-i*50,q=onTrack(side*8.92,1.55,d);
      if(d<low||d>high||q[3]<1||q[3]>159)continue;
      const k=q[2];box(c,q[0]-.85*k,q[1]-k,1.7*k,1.2*k,.03*k,'#fffde8','#152432',.034*k);
      label(c,i*50,q[0],q[1]-.4*k,.768*k,'#122134',900,'center');
    }
    for(let d=entry+8;d<exit;d+=17){
      const p=onTrack(9.62,2.38,d);
      if(p[3]<.9||p[3]>114||d<low||d>high)continue;
      const v=p[2];box(c,p[0]-v*1.31,p[1]-v*.743,2.62*v,1.486*v,.052*v,'#c14225');
      label(c,'≪',p[0],p[1],1.24*v,'#fff4dc',900,'center');
    }
    for(const d of [finish,271,85]){
      if(d<low||d>high)continue;
      // The taller portrait chase camera must pass below the bottom row of
      // lights. Give the starting bridge clearance as it enters the foreground.
      const lift=small&&angle===0&&d===85?2.69*smooth((player.d-26)/36):0;
      const p=onTrack(0,6.029+lift,d);
      if(p[3]<2.25||p[3]>215||angle===2||portrait)continue;
      const k=p[2];c.save();c.translate(p[0],p[1]);c.scale(k,k);
      const height=lift?1.6+(onTrack(0,0,d)[1]-p[1])/k:7.88;
      for(const j of [-1,1])box(c,9.9*j-.15,-1.6,.3,height,.02,'#2c4558');
      box(c,-10.15,-1.52,20.3,2.1,.012,'#0c233a','#859aab',.053);
      if(close){
        box(c,-10.15,-2.75,20.3,3.27,.012,'#0a2038','#7488a4',.059);
        box(c,-10.15,.49,20.3,.19,0,'#051326');
      }
      box(c,-10.04,close?-2.58:-1.36,20,.025,0,'#708794');
      for(const j of [-1,1]){
        box(c,9.95*j-.2,-1.5,.25,2.03,0,'#ed552d');
        if(close&&small){
          for(let i=0;i<3;i++)path(c,[(2.84+i*.23)*j,-1.17,(2.99+i*.23)*j,-.61],'#92acc4',.088);
        }else if(close)number(c,j>0?'SPRINT':'BAY 01',4.56*j,-.87,1.075,'#d6e3ef');
        else label(c,d===finish?'BAY   /   01':'LANWAN',6.49*j,-.45,.826,'#f1f6ff',900,'center');
      }
      if(d===85)lamps(c,0,0,.009);
      else if(d===finish)for(let i=0;i<12;i++)for(let j=0;j<4;j++)
        box(c,i*.51-3.05,j*.51-1.49,.526,.526,0,(i+j)%2?'#eef5f3':'#132736');
      c.restore();
    }
  }

  const ink='#081829ee',mint='#62f6d2';
  function skew(c,x,y,a,b,col,edge){
    const k=b*.14;
    path(c,[x+k,y,x+a,y,x+a-k,y+b,x,y+b,x+k,y],edge,1.5,col);
  }
  function number(c,t,x,y,size,col,align='center'){
    c.save();c.translate(x,y);c.transform(.81,0,-.123,1,0,0);
    label(c,t,0,0,size,col,900,align);c.restore();
  }
  function button(c,x,y,width,text){
    skew(c,x-width/2+2,y-26,width,62,'#031320b4');
    skew(c,x-width/2,y-32,width,62,mint);
    label(c,text,x-7,y-1,small?21:23,'#092e35',800,'center');
    path(c,[x+width/2-35,y-7,x+width/2-29,y,x+width/2-37,y+7],'#06433b',3);
  }
  function hud(c){
    const gx=small?16:35,gy=small?24:35;
    const distance=entry-player.d;
    const done=['dnf','false','finished'].includes(s.mode);
    const fade=crash?smooth((clock-.51)/.43):0;
    if(!close&&!s.paused&&(!done||portrait&&photo<.98||crash&&fade<1)){
      c.save();c.translate(gx,gy);
      if(portrait)c.globalAlpha=1-smooth((photo-.75)/.23);
      if(crash)c.globalAlpha=1-fade;
      if(small)c.scale(.796,.796);
      skew(c,0,0,294,63,ink);skew(c,0,0,9,63,mint);
      number(c,'P'+s.rank,24,32,39,'#f8fbff','left');
      number(c,'/ 20',116,36,23,'#a4bed2');
      path(c,[154,11,149,52],'#415262',1.3);
      number(c,s.speed,225,32,42,impact?'#ff966b':s.braking?'#ffc65e':'#f7fbff','right');
      number(c,'KM/H',252,38,17,'#dfe9ec');
      if(s.mode==='race')box(c,157,60,126*s.speed/292,3,0,s.braking?'#ffb74f':mint);
      c.restore();
    }
    if(portrait&&photo<.49||crash&&fade===0)return;
    if(done||s.paused){
      if(portrait)c.globalAlpha=smooth((photo-.49)/.48);
      if(crash)c.globalAlpha=fade;
      const success=s.mode==='finished',x=small?w/2:965,y=small?456:184;
      const g=c.createLinearGradient(small?0:525,small?319:0,small?0:1125,small?672:portrait?135:0);
      g.addColorStop(0,'#04122100');g.addColorStop(.54,'#041322df');g.addColorStop(1,'#061325');
      c.fillStyle=g;c.fillRect(0,0,w,h);
      const gain=14-s.rank;
      label(c,'澜 湾    /    首 弯 挑 战',x,y,small?15:19,'#b4cbd9',700,'center');
      if(success){
        number(c,'P14',x-(small?88:111),y+70,small?58:78,'#dcecf9');
        path(c,[x-17,y+67,x+14,y+67,x+3,y+56,x+14,y+67,x+3,y+78],mint,4);
        number(c,'P'+s.rank,x+(small?79:106),y+70,small?78:103,'white');
        label(c,gain===0?'守住发车位':gain>0?'上升 '+gain+' 位':'下降 '+(-gain)+' 位',x,y+135,26,mint,800,'center');
      }else{
        label(c,s.paused?'已暂停':s.reason,x,y+65,small?43:55,'white',850,'center');
        label(c,s.paused?'继续后保留当前位置':s.mode==='false'?'等五列红灯全部熄灭再起跑':s.reaction===null?'熄灯后 2.5 秒内点按起跑':'弯前刹车，避开前车和路肩',x,y+130,small?17:21,'#ffb372',650,'center');
      }
      if(success||s.reaction!==null){
        label(c,'反应 '+s.reaction+' ms    /    用时 '+s.time.toFixed(2)+' s',x,y+179,small?17:21,'#c7d6e5',600,'center');
      }
      button(c,x,y+(small?250:266),small?230:256,s.paused?'继续比赛':'重新发车');
      return;
    }
    const ready=s.mode==='ready';
    const yy=gy+26,xx=w-(small?101:136);
    if(!close){
      skew(c,xx-(small?35:48),gy,small?75:99,52,ink,'#c3eaf446');
      label(c,['跟车','座舱','俯视'][s.camera],xx-2,yy,small?15:18,'#eef9ff',700,'center');
      path(c,[xx+(small?20:26),yy-3,xx+(small?24:30),yy+1,xx+(small?28:34),yy-3],mint,2);
    }
    if(!ready){
      const x=w-(small?37:58);
      skew(c,x-26,gy,53,52,ink);
      for(const j of [-1,1])box(c,x+j*5-2,yy-9,4.5,18,1,'white');
    }
    if(s.mode!=='race'){
      c.fillStyle=ramp(c,h-145,145,['#02152500','#021525aa','#03101dcf']);c.fillRect(0,h-145,w,145);
      if(ready){
        const x=w/2,y=h-(small?87:54);
        button(c,x,y,small?247:274,'准备发车');
        label(c,'五列红灯全部熄灭后，再点一次起跑',x,y+(small?54:-49),small?16:19,'#f9ffff',670,'center');
      }else if(s.mode==='lights'){
        if(!close)lamps(c,w/2,small?144:86,small?.327:.385);
        label(c,'等待熄灯',w/2,h-65,small?23:26,'#ffffff',750,'center');
      }else button(c,w/2,h-(small?87:57),small?247:274,'立即起跑');
      return;
    }
    const y=h-(small?77:64);
    for(const j of [-1,1]){
      const x=(small?94:121)+j*(small?39:48),on=steer===j;
      skew(c,x-(small?36:39),y-(small?33:29),small?72:78,small?67:58,on?mint:'#06172b96','#e7faff66');
      path(c,[x-5*j,y-12,x+8*j,y,x-5*j,y+12],on?ink:'white',4.5);
    }
    const x=w-(small?74:103);
    skew(c,x-(small?56:62),y-(small?33:29),small?112:124,small?67:58,s.braking?'#fd9d49':'#081527a6','#fff1d582');
    label(c,'刹车',x,y,small?20:23,s.braking?ink:'#fff6db',800,'center');
    let text=notice?msg:'';
    const hot=distance<105&&distance>0&&s.speed>130;
    if(distance<147&&distance>=105)text='左弯  '+Math.ceil(distance)+' m   ·   准备刹车';
    else if(hot)text='左弯  '+Math.ceil(distance)+' m   ·   刹到 130';
    else if(s.braking&&distance<105&&s.speed<=130)text='松开刹车，沿弯道加速';
    else if(distance<0&&player.d<exit&&player.v>41)text='速度过高，按住刹车';
    else if(abs(player.x)>6.7)text='驶回赛道';
    else if(!text&&player.d<69)text='左右拖动，寻找空隙';
    if(impact)text=msg;
    if(text){
      const tx=w/2,ty=small?133:h-64;
      const span=small?276:314;
      skew(c,tx-span/2,ty-23,span,46,impact?'#ff9f70':hot?'#ffcb65':ink);
      label(c,text,tx,ty,small?17.5:20,hot||impact?ink:'white',750,'center');
    }
  }
  let background,bg,lastScene;
  function draw(c){
    camera();c.save();
    const key=[angle,w,s.mode,s.time,s.lights,close?clock:crash?min(clock,.54):0,s.paused,photo].join('/');
    // Input events can trigger several paints between physics steps. Reuse
    // the track, lighting and car buffers until the actual camera pose changes.
    if(key!==lastScene){
      rolling=(s.mode==='race'||portrait&&photo<1||crash&&clock<.54)&&!s.paused&&lastScene!==undefined;
      const scale=rolling&&!small?.75:1;
      const W=Math.round(w*scale),H=Math.round(h*scale);
      if(!background||background.width!==W){
        background=canvas(c,W,H);bg=background.getContext('2d',{alpha:false});
        bg.setTransform(W/w,0,0,H/h,0,0);bg.lineCap=bg.lineJoin='round';
      }
      // Composite the cars and the track once at a shared resolution. Only
      // the final image and the sharp HUD are drawn to the display surface.
      world(bg);field(bg);bg.drawImage(scenery.vignette,0,0,w,h);lastScene=key;
    }
    c.drawImage(background,0,0,w,h);hud(c);c.restore();
  }
  function replay(i){
    const tap=(x,y)=>{down({x,y,id:1});up({id:1});};
    if(i===24||i===211)tap(w/2,h-63);
    if(i===221)down({x:w/2,y:h*.63,id:1});
    if(i>221&&i<=288)move({x:w/2+(small?24:62)*2.65*smooth((i-221)/67),y:h*.63,id:1});
    if(i===289)up({id:1});
    if(i===549)key('2');
    if(i===628||i===842)key('1');
    if(i===765)key('3');
    if(i===629)down({x:w-89,y:h-73,id:2});
    if(i===727)down({id:1,x:w/2,y:h*.58});
    if(i>727&&i<=752)move({x:w/2-(small?24:62)*.7*smooth((i-727)/25),y:h*.58,id:1});
    if(i===713)up({id:2});
    if(i===753)up({id:1});
    return i>=1206;
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,blur,key,release,tick,replay};
}
