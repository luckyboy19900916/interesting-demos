// A single price tag grows into a ferry ticket. Contacts hold the current transform.
function ticket(reduced=false) {
  const w=420,h=736,ink='#14201d',muted='#58665f',paper='#f9f9f7',green='#54e893';
  const top=120,bottom=478,span=bottom-top;
  const state={x:w/2,y:top,p:0,angle:0,open:false,reduced};
  const speed={x:0,y:0,p:0,angle:0};
  const contacts=new Map();
  let anchor,dragged=false,slow=false,slowFold=false,active=false,resting=0;
  const target=()=>({x:w/2,y:state.open?bottom:top,p:state.open?1:0,angle:state.open?0:resting});
  function settle(open,angle=0) {
    state.open=open;
    resting=open?0:angle;
    contacts.clear();
    active=!state.reduced;
    if(!active){slowFold=false;Object.assign(state,target());for(const k in speed)speed[k]=0;}
  }
  // Project the rounded card into the viewport. Rotating a large ticket must not cut off its corners.
  function shape(){
    const width=mix(144,376,state.p),height=mix(48,372,state.p),r=mix(24,32,state.p);
    const c=Math.abs(Math.cos(state.angle)),s=Math.abs(Math.sin(state.angle));
    const dx=(width/2-r)*c+(height/2-r)*s+r,dy=(width/2-r)*s+(height/2-r)*c+r;
    const scale=Math.min(1,(w/2-10)/dx);
    return {width,height,r,scale,dx:dx*scale,dy:dy*scale};
  }
  function fit(){
    const {dx,dy}=shape();
    state.x=clamp(state.x,dx+10,w-10-dx);
    state.y=clamp(state.y,dy+10,666-dy);
  }
  function coords(pt){
    const x=pt.x-state.x,y=pt.y-state.y,a=state.angle,k=shape().scale;
    return [(x*Math.cos(a)+y*Math.sin(a))/k,(y*Math.cos(a)-x*Math.sin(a))/k];
  }
  function centroid(){
    const [a,b]=contacts.values();
    if(!b)return {...a,angle:0};
    return {x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x)};
  }
  function rebase(){
    const t=centroid(),[x,y]=coords(t),{width,height}=shape();
    anchor={...t,u:x/width,v:y/height,pose:{...state}};
  }
  function down(p){
    if(contacts.size>=2)return;
    if(!contacts.size){
      if(p.y>=674){
        if(p.x<w/2)slow=!slow;
        else{state.reduced=!state.reduced;settle(state.open,resting);}
        return;
      }
      const [x,y]=coords(p),{width,height}=shape();
      if(Math.abs(x)>width/2+6 || Math.abs(y)>height/2+6)return;
      dragged=false;slowFold=false;
      for(const k in speed)speed[k]=0;
    }else dragged=true;
    contacts.set(p.id,p);
    rebase();active=false;
  }
  function move(p){
    if(!contacts.has(p.id))return;
    contacts.set(p.id,p);
    const t=centroid(),s=anchor.pose,dx=t.x-anchor.x,dy=t.y-anchor.y;
    if(!dragged && Math.hypot(dx,dy)<3)return;
    if(dx===0 && dy===0 && t.angle===anchor.angle){Object.assign(state,s);return;}
    dragged=true;
    const d=t.angle-anchor.angle;
    const turn=contacts.size===2?Math.atan2(Math.sin(d),Math.cos(d)):dx*.0105;
    const a=state.angle=clamp(s.angle+turn,-Math.PI*.65,Math.PI*.65);
    state.p=clamp(s.p+dy/span,0,1);
    const {width,height,scale}=shape();
    const rx=anchor.u*width*scale,ry=anchor.v*height*scale;
    state.x=t.x-rx*Math.cos(a)+ry*Math.sin(a);
    state.y=t.y-rx*Math.sin(a)-ry*Math.cos(a);
    fit();
  }
  function up(p,cancel){
    if(!contacts.delete(p.id))return;
    if(cancel){settle(state.open,resting);return;}
    if(contacts.size){rebase();return;}
    if(dragged)settle(state.p>.48,state.angle);
    else{
      slowFold=state.open && state.p>.9 && coords(p)[1]>96;
      settle(!state.open);
    }
  }
  function tick(dt){
    if(!active || contacts.size)return false;
    if(state.reduced){settle(state.open,resting);return true;}
    const end=target();
    let remaining=dt*(slow||slowFold ? .25 : 1);
    while(remaining>0){
      const t=Math.min(remaining,1/240);
      for(const k in speed){
        speed[k]+=((end[k]-state[k])*121-speed[k]*22)*t;
        state[k]+=speed[k]*t;
      }
      state.p=clamp(state.p,0,1);
      remaining-=t;
    }
    fit();
    if(Object.keys(speed).every(k=>Math.abs(end[k]-state[k])<.0005 && Math.abs(speed[k])<.01)){
      Object.assign(state,end);
      for(const k in speed)speed[k]=0;
      active=false;slowFold=false;
    }
    return true;
  }
  function key(k,repeat){
    if(repeat)return false;
    if(k==='Enter'||k===' ')settle(!state.open);
    else if(k==='Escape')settle(false);
    else if(k==='s')slow=!slow;
    else if(k==='m'){state.reduced=!state.reduced;settle(state.open,resting);}
    else return false;
    slowFold=false;
    return true;
  }
  function draw(c){
    box(c,0,0,w,h,0,'#090a0c');
    c.save();c.translate(state.x,state.y);c.rotate(state.angle);
    const {width,height,r,scale}=shape(),x=-width/2,y=-height/2;
    c.scale(scale,scale);
    box(c,x,y,width,height,r,paper);
    // The price stays at full opacity. All other content scales with the space available.
    const ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
    const p=state.p,detail=ease((p-.48)/.39);
    if(p>.26){
      c.save();
      c.scale(width/376,height/372);
      c.globalAlpha=detail;
      label(c,'晚风到岸  /  单程',0,-138,15,muted,550,'center');
      box(c,130,-162,33,33,17,'#e9ebe9');
      for(const i of [-1,1])path(c,[141,-145+i*5,152,-145-i*5],ink,1.7);
      // Two pier stops, separated from the fare by a perforated edge.
      for(let i=-166;i<165;i+=10)path(c,[i,-49,i+5,-49],'#c4cbc7',1.4);
      for(const i of [-1,1])oval(c,i*188,-49,8,8,'#090a0c');
      path(c,[-145,-10,-145,27],'#9daea7',1.8);
      oval(c,-145,-10,5,5,paper,'#21775a',2.3);
      oval(c,-145,27,5,5,'#21775a');
      for(const [i,[name,time]] of [['雾岛码头','19:40'],['星湾港','20:15']].entries()){
        label(c,name,-126,-10+i*37,16,ink,550);
        label(c,time,151,-10+i*37,18,ink,600,'right');
      }
      label(c,'登船口',-151,68,16,muted,500);
      label(c,'A 区  ·  03',151,68,16,ink,650,'right');
      c.globalAlpha=ease((p-.26)/.48);
      box(c,-153,103,306,56,15,green);
      c.globalAlpha=detail;
      label(c,state.reduced?'收起船票':'慢放收起   × 0.25',0,132,17,ink,650,'center');
      c.restore();
    }
    label(c,'¥ 26.00',0,mix(1,-92,p),mix(20,37,p),ink,650,'center');
    c.restore();
    path(c,[210,690,210,710],'#36373a',1);
    for(const [j,text,on] of [[0,'慢动作',slow||slowFold],[1,'减少动态',state.reduced]]){
      const x=j?262:72;
      label(c,text,x,700,14,on?paper:'#b5babd',500);
      box(c,x+69,690,34,20,10,on?green:'#414447');
      oval(c,x+(on?93:79),700,7,7,on?ink:paper);
    }
  }
  return {w,h,state,draw,down,move,up,key,tick,
    blur(){settle(state.open,resting);},
    describe(){return '雾岛到星湾，票价 26 元。'+(contacts.size?'手势接管':state.open?'已展开':'已收起')+
      (!state.open && resting?'，保留旋转 '+Math.round(resting*180/Math.PI)+' 度':'')+
      (state.reduced?'，减少动态':'')+(slow||slowFold?'，慢动作':'');}};
}
