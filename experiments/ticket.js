// Touch takes over the current pose, including partial expansion; the centroid is a local anchor.
function ticket(reduced=false) {
  const w=420,h=736, ink='#112332', coral='#ff784d', cream='#fff4d9';
  const state={x:210,y:160,p:0,angle:0,open:false,reduced};
  const speed={x:0,y:0,p:0,angle:0};
  const contacts=new Map();
  let anchor, dragged=false, slow=false, active=false;
  function target() {
    return {x:210,y:state.open?489:160,p:state.open?1:0,angle:0};
  }
  function settle(open) {
    state.open=open;
    contacts.clear();
    active=!state.reduced;
    if (!active) {Object.assign(state,target());for (const k in speed)speed[k]=0;}
  }
  const dims = () => [mix(134,356,state.p),mix(54,344,state.p)];
  const coords = pt => {
    const dx=pt.x-state.x,dy=pt.y-state.y;
    return [dx*Math.cos(state.angle)+dy*Math.sin(state.angle),dy*Math.cos(state.angle)-dx*Math.sin(state.angle)];
  };
  function centroid(){
    const [a,b]=contacts.values();
    if (!b) return {...a,angle:0};
    return {x:(a.x+b.x)/2, y:(a.y+b.y)/2, angle:Math.atan2(b.y-a.y,b.x-a.x)};
  }
  function rebase(){
    anchor={...centroid(), pose:{...state}};
  }
  function down(p) {
    if (contacts.size>=2) return;
    const [x,y]=coords(p),[width,height]=dims();
    if(!contacts.size){
      if(p.y>673 && p.x<210){slow=!slow;return;}
      if(p.y>673 && p.x>=210){state.reduced=!state.reduced;settle(state.open);return;}
      if(Math.abs(x)>width/2+6 || Math.abs(y)>height/2+6)return;
      dragged=false;
      for(const k in speed)speed[k]=0;
    }else dragged=true;
    contacts.set(p.id,p);
    rebase();active=false;
  }
  function move(p) {
    if(!contacts.has(p.id))return;
    contacts.set(p.id,p);
    const t=centroid(),s=anchor.pose;
    const dx=t.x-anchor.x,dy=t.y-anchor.y;
    if(!dragged && Math.hypot(dx,dy)<3)return;
    dragged=true;
    const d=t.angle-anchor.angle;
    const turn=contacts.size===2?Math.atan2(Math.sin(d),Math.cos(d)):dx*.0045;
    const a=clamp(s.angle+turn,-Math.PI*.65,Math.PI*.65);
    state.p=clamp(s.p+dy/329,0,1);
    const rx=(s.x-anchor.x)*mix(134,356,state.p)/mix(134,356,s.p);
    const ry=(s.y-anchor.y)*mix(54,344,state.p)/mix(54,344,s.p);
    state.x=clamp(t.x+rx*Math.cos(a-s.angle)-ry*Math.sin(a-s.angle),74,346);
    state.y=clamp(t.y+rx*Math.sin(a-s.angle)+ry*Math.cos(a-s.angle),72,630);
    state.angle=a;
  }
  function up(p,cancel) {
    if (!contacts.delete(p.id))return;
    if(cancel){ settle(state.open);return; }
    if(contacts.size){rebase();return;}
    if(!dragged && state.open && state.p>.9 && coords(p)[1]>96) {slow=!state.reduced;settle(false);}
    else settle(dragged ? state.p>.48 : !state.open);
  }
  function tick(dt) {
    if(!active || contacts.size) return false;
    const end=target();
    let remaining=dt*(slow ? .25 : 1);
    // Critically damped at a small fixed maximum step to give 30 and 120 Hz the same landing.
    while(remaining>0) {
      const t=Math.min(remaining,1/240);
      for(const k in speed) {
        speed[k]+=((end[k]-state[k])*225-speed[k]*30)*t;
        state[k]+=speed[k]*t;
      }
      state.p=clamp(state.p,0,1);
      remaining-=t;
    }
    if(Object.keys(speed).every(k=>Math.abs(end[k]-state[k])<.0005 && Math.abs(speed[k])<.01)) {
      Object.assign(state,end);
      for(const k in speed)speed[k]=0;
      active=false;
    }
    return true;
  }
  function key(k,repeat) {
    if(repeat)return false;
    if(k==='Enter'||k===' ') settle(!state.open);
    else if(k==='Escape')settle(false);
    else if(k==='s')slow=!slow;
    else if(k==='m'){state.reduced=!state.reduced;settle(state.open);}
    else return false;
    return true;
  }
  function draw(c) {
    box(c,0,0,w,h,0,ramp(c,0,455,['#07121f','#112d48','#41667d','#e9a588']));
    c.save();
    for (let i=1;i<85;i++) {
      const x=(Math.sin(i*63)+1)*210,y=(i*101)%290;
      oval(c,x,y,i%9===0?1.3:.7,.8,'#fff4d99c');
    }
    const a=c.createRadialGradient(320,232,18,320,232,110);
    a.addColorStop(0,'#ffeac45f');a.addColorStop(1,'#ffead200');
    box(c,208,116,212,232,0,a);
    oval(c,319,232,39,39,cream);
    for(let j=0;j<3;j++){
      const pts=[0,451];
      for(let x=0;x<=422;x+=3)pts.push(x,342+j*31-54*Math.cos(x/72+j*.65)-26*Math.sin(x/38+j)+3*Math.sin(x*.44+j*17));
      path(c,[...pts,426,451],null,0,['#667a8f','#38536a','#132d42'][j]);
    }
    box(c,0,423,420,h-423,0,ramp(c,423,305,['#2e546c','#0b253a','#071725']));
    for(let i=0;i<140;i++){
      const x=(i*109)%430,y=426+(i*i*13)%235;
      path(c,[x,y,x+4+(i%14),y],x>260&&x<355?'#ffe4b675':'#dde8fa23',1.35);
    }
    // Lighthouse and wharf.
    c.beginPath();c.moveTo(80,330);c.lineTo(293,268);c.lineTo(278,313);c.closePath();
    c.fillStyle='#ffddad21';c.fill();
    path(c,[0,416,37,395,102,391,159,413,171,439,0,461],null,0,'#0c2231');
    for(let j=0;j<5;j++){
      const x=14+j*24,y=367+Math.sin(j*5)*20;
      path(c,[x-14,y+32,x,y-21,x+14,y+32],null,0,'#0d2737');
      path(c,[x-15,y+48,x,y-6,x+15,y+48],null,0,'#0d2737');
    }
    path(c,[68,399,75,337,89,337,96,399],ink,2,'#f6d9ac');
    path(c,[70,379,72,362,92,362,94,379],null,0,coral);
    box(c,72,322,20,16,1,'#ffde85',ink,3);
    path(c,[67,322,82,307,97,322],ink,1,coral);
    path(c,[81,313,81,303],ink,2);
    path(c,[66,337,98,337],ink,4);
    for(let j=0;j<2;j++)box(c,81,343+10*j,3,5,1,ink);
    // Small ferry.
    const boatX=245;
    path(c,[boatX-46,475,boatX+48,470,boatX+32,487,boatX-30,487],null,0,'#0a1a26');
    box(c,boatX-31,457,55,17,3,cream);box(c,boatX-14,444,29,14,2,'#dfc79b');
    box(c,boatX-23,438,6,19,1,coral);
    for(let j=0;j<6;j++)box(c,boatX-26+j*8,461,4,6,1,ink);
    c.restore();
    label(c,'N°  02    /    NIGHT   FERRY',26,38,12,cream,600);
    label(c,'向  晚  航  线',394,38,12,cream,600,'right');
    label(c,'点票价展开，途中可拖动或双指旋转',210,84,15,cream,500,'center');
    if(state.p<.1){
      label(c,'晚风到岸',210,553,32,cream,700,'center',printFont);
      label(c,'雾 岛   —   星 湾    /    19:40',210,598,14,cream,500,'center');
    }
    c.save();c.translate(state.x,state.y);c.rotate(state.angle);
    const [width,height]=dims(),x=-width/2,y=-height/2;
    c.shadowColor='#00000075';c.shadowBlur=25;c.shadowOffsetY=12;
    box(c,x,y,width,height,26,cream);
    c.shadowColor='transparent';c.clip();
    const reveal=clamp((state.p-.34)/.66,0,1);
    c.globalAlpha=reveal;
    label(c,'登 船 票    /    FERRY  PASS',x+24,y+31,12,ink,700);
    label(c,'×',width/2-29,y+29,26,ink,500,'center');
    label(c,'单程票价',0,y+59,13,'#696254',600,'center');
    path(c,[x+10,y+128,width/2-10,y+128],'#d6c6ad',1);
    for (const i of [-1,1])oval(c,i*width/2,y+128,10,10,'#1b384d');
    const rows=[['出发','雾岛  19:40'],['到达','星湾  20:15'],['登船口','03  /  A 区']];
    rows.forEach(([n,v],j)=>{
      label(c,n,x+28,y+158+j*34,15,ink,500);
      label(c,v,width/2-28,y+158+j*34,17,ink,700,'right');
    });
    box(c,x+21,y+263,width-42,59,14,coral);
    label(c,state.reduced?'收起船票':'慢放折叠动效   × 0.25',0,y+292,16,ink,700,'center');
    c.globalAlpha=1;
    label(c,'¥ 26.00',0,mix(0,-81,state.p)+1,mix(20,34,state.p),ink,700,'center');
    c.restore();
    for (const [j,text] of [slow?'慢动作  ·  开':'慢动作  ·  关',state.reduced?'减少动态  ·  开':'减少动态  ·  关'].entries()){
      box(c,24+j*190,679,181,39,20,'#081929c9','#ffffff47');
      label(c,text,115+j*190,699,13,cream,600,'center');
    }
  }
  return {w,h,state,draw,down,move,up,key,tick,
    blur(){settle(state.open);},
    describe(){return '雾岛到星湾，票价 26 元。'+(contacts.size?'手势接管':state.open?'已展开':'已收起')+(state.reduced?'，减少动态':'')+(slow?'，慢动作':'');}};
}
