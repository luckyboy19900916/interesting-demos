// Geometry lives in a 512 × 512 artboard. Each layer is a list of even-odd polygon contours.
function inContours(rings,x,y){
  let inside=false;
  for(const points of rings){
    for(let i=0,j=points.length-1;i<points.length;j=i++){
      const [a,b]=points[i],[c,d]=points[j];
      if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)inside=!inside;
    }
  }
  return inside;
}

// Split at intersections. An edge belongs to the result only if its two sides have different fills.
// Orient with the filled side on the left and join the surviving edges, including interior holes.
function combineContours(layers,subtract){
  const edges=[];
  for(const {rings} of layers)for(const ring of rings){
    ring.forEach(([x,y],i)=>{
      const [u,v]=ring[(i+1)%ring.length],dx=u-x,dy=v-y,len=Math.hypot(dx,dy);
      if(len>1e-6)edges.push({x,y,dx,dy,len,at:[0,1]});
    });
  }
  function add(edge,t){if(t>0&&t<1)edge.at.push(t);}
  for(let i=0;i<edges.length;i++){
    const a=edges[i];
    for(let j=i+1;j<edges.length;j++){
      const b=edges[j],x=b.x-a.x,y=b.y-a.y;
      const det=a.dx*b.dy-a.dy*b.dx;
      if(Math.abs(det)<1e-9){
        if(Math.abs(x*a.dy-y*a.dx)<1e-8){
          for(const t of [0,1]){
            add(a,((x+t*b.dx)*a.dx+(y+t*b.dy)*a.dy)/(a.len*a.len));
            add(b,((t*a.dx-x)*b.dx+(t*a.dy-y)*b.dy)/(b.len*b.len));
          }
        }
        continue;
      }
      const t=(x*b.dy-y*b.dx)/det,u=(x*a.dy-y*a.dx)/det;
      if(t>=-1e-8&&u>=-1e-8&&t<=1+1e-8&&u<=1+1e-8){add(a,t);add(b,u);}
    }
  }
  const front=subtract?layers.at(-1):null,back=subtract?layers.slice(0,-1):layers;
  const filled=(x,y)=>back.some(l=>inContours(l.rings,x,y))&&!(front&&inContours(front.rings,x,y));
  const key=([x,y])=>Math.round(x*1e6)+','+Math.round(y*1e6);
  const graph=new Map();
  for(const {x,y,dx,dy,at,len} of edges){
    at.sort((a,b)=>a-b);
    for(let i=1;i<at.length;i++){
      const t=at[i-1],u=at[i],m=(t+u)/2;
      if((u-t)*len<1e-6)continue;
      const off=Math.min(1e-5/len,(u-t)*.01),mx=x+m*dx,my=y+m*dy;
      const left=filled(mx-off*dy,my+off*dx),right=filled(mx+off*dy,my-off*dx);
      if(left===right)continue;
      const a=left?t:u,b=left?u:t,p=[x+dx*a,y+dy*a],q=[x+dx*b,y+dy*b];
      const id=key(p);
      if(!graph.has(id))graph.set(id,new Map());
      graph.get(id).set(key(q),p);
    }
  }
  const rings=[];
  while(graph.size){
    const start=graph.keys().next().value;
    let next=start;
    const ring=[];
    do{
      const out=graph.get(next);
      if(!out)return null;
      const [end,point]=out.entries().next().value;
      ring.push(point);
      out.delete(end);
      if(!out.size)graph.delete(next);
      next=end;
    }while(next!==start);
    if(ring.length>=3)rings.push(ring);
  }
  return rings;
}

function vector(){
  const ink='#f3f4fb',muted='#979eb5',edge='#283044',hot='#ff1689',green='#23dc9e';
  const palette=[hot,green,'#8964fc','#ffb63d','#4dd6fa','#fbf8ed'];
  const s={layers:[],selected:[],tool:'pen',color:green,dots:[],modal:false,format:'SVG',message:'',saved:0};
  const past=[],future=[];
  let mobile=false,board,drag,pointer,canvas,age=0,uid=0;
  const selected=()=>s.layers.filter(l=>s.selected.includes(l.id));
  const current=()=>selected().at(-1);
  const toStage=([x,y])=>[board.x+x*board.z,board.y+y*board.z];
  const toBoard=({x,y})=>[(x-board.x)/board.z,(y-board.y)/board.z];
  const bounded=point=>point.map(n=>clamp(n,0,512));
  function resize(width){
    mobile=width<660;
    scene.w=mobile?420:1280;scene.h=mobile?800:720;
    const size=mobile?388:532;
    board={x:mobile?16:266,y:mobile?71:105,size,z:size/512};
  }
  function notify(message){s.message=message;age=2.2;}
  function tick(dt){
    if(age<=0)return false;
    age-=dt;
    if(age<=0){s.message='';return true;}
    return false;
  }
  function bounds(layers=selected()){
    let x=Infinity,y=Infinity,r=-Infinity,b=-Infinity;
    for(const l of layers)for(const ring of l.rings)for(const [u,v] of ring){
      x=Math.min(x,u);y=Math.min(y,v);r=Math.max(r,u);b=Math.max(b,v);
    }
    return {x,y,r,b,w:r-x,h:b-y,cx:(x+r)/2,cy:(y+b)/2};
  }
  function change(layers,ids=s.selected){
    past.push([s.layers,s.selected]);if(past.length>60)past.shift();
    future.length=0;
    s.layers=layers;s.selected=ids;s.dots=[];s.tool='select';
  }
  function history(from,to){
    if(s.dots.length){s.dots.pop();return;}
    if(!from.length)return;
    to.push([s.layers,s.selected]);
    [s.layers,s.selected]=from.pop();
    s.tool='select';s.message='';
  }
  function add(ring,name,color){
    const layer={id:++uid,name,color,rings:[ring]};
    change([...s.layers,layer],[uid]);s.color=color;
  }
  function transform(layers,fn){
    return layers.map(l=>s.selected.includes(l.id)?{...l,rings:l.rings.map(r=>r.map(fn))}:l);
  }
  function offset(layers,rect,dx,dy){
    dx=clamp(dx,-rect.x,512-rect.r);dy=clamp(dy,-rect.y,512-rect.b);
    return transform(layers,([x,y])=>[x+dx,y+dy]);
  }
  function shape(mode,cx,cy,r){
    const star=mode==='star',n=star?10:144;
    return Array.from({length:n},(_,i)=>{
      const a=tau*i/n-Math.PI/2,d=star&&i%2?r*.445:r;
      return [cx+Math.cos(a)*d,cy+Math.sin(a)*d];
    });
  }
  function choose(id,multi){
    s.selected=multi?(s.selected.includes(id)?s.selected.filter(v=>v!==id):[...s.selected,id]):[id];
    s.tool='select';s.dots=[];s.color=current()?.color||s.color;
  }
  function closePen(){
    if(s.dots.length<3){notify('至少放置三个锚点');return;}
    const r=bounds([{rings:[s.dots]}]);
    if(r.w<3||r.h<3){notify('轮廓过小');return;}
    add(s.dots,'钢笔路径',s.color);
  }
  function combine(subtract){
    const stack=selected(),rings=combineContours(stack,subtract);
    if(!rings?.length){notify(rings?'结果为空，已保留原图层':'交点过近，请稍微移动后重试');return;}
    const layer={id:++uid,name:subtract?'镂空图形':'联合路径',color:(subtract?stack[0]:stack.at(-1)).color,rings};
    if(!subtract&&stack.length===2&&stack[0].name==='钢笔路径'&&stack[1].name==='圆形'){
      // Keep the star guide centred on the actual circle after moving or resizing the union.
      const disk=bounds([stack[1]]),group=bounds(stack);
      layer.guide=[(disk.cx-group.x)/group.w,(disk.cy-group.y)/group.h,disk.w/group.w*.3];
    }
    change(s.layers.flatMap(l=>l===stack.at(-1)?[layer]:stack.includes(l)?[]:[l]),[uid]);
    s.color=layer.color;notify(subtract?'已减去顶层，镂空处透明':'已联合，保留顶层填色');
  }
  function svg(){
    const d=rings=>rings.map(ring=>'M'+ring.map(p=>p.map(n=>+n.toFixed(4)).join(' ')).join('L')+'Z').join('');
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">'+
      s.layers.map(l=>'<path fill="'+l.color+'" fill-rule="evenodd" d="'+d(l.rings)+'"/>').join('')+'</svg>';
  }
  function paintLayers(c){
    for(const l of s.layers){
      c.beginPath();
      for(const ring of l.rings){ring.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
      c.fillStyle=l.color;c.fill('evenodd');
    }
  }
  function download(){
    const save=(blob,ext)=>{
      if(!blob){notify('未能导出，请重试');return;}
      const link=document.createElement('a');link.download='meteor.'+ext;link.href=URL.createObjectURL(blob);
      link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
      s.saved++;notify(ext.toUpperCase()+' 已生成');
    };
    if(s.format==='SVG')save(new Blob([svg()],{type:'image/svg+xml'}),'svg');
    else{
      const output=document.createElement('canvas');output.width=output.height=1024;
      const c=output.getContext('2d');c.scale(2,2);paintLayers(c);
      output.toBlob(blob=>save(blob,'png'));
    }
    s.modal=false;
  }

  // The same regions drive drawing, keyboard commands and tap hit tests.
  function buttons(){
    const list=[];
    const btn=(id,text,x,y,w,h,active=false,disabled=false)=>{
      list.push({id,text,x,y,w,h,active,disabled});
    };
    const n=s.selected.length,ready=s.layers.length>0,one=current(),index=s.layers.indexOf(one);
    if(s.modal){
      const x=scene.w/2,y=scene.h/2;
      btn('close','×',x+123,y-173,38,36);
      btn('SVG','SVG',x-140,y+14,135,40,s.format==='SVG');
      btn('PNG','PNG',x+5,y+14,135,40,s.format==='PNG');
      btn('save','下载 '+s.format,x-140,y+99,280,52,true);
      return list;
    }
    btn('undo','撤销',mobile?203:838,12,40,38,false,!past.length&&!s.dots.length);
    btn('redo','重做',mobile?247:885,12,40,38,false,!future.length||!!s.dots.length);
    btn('export','导出',mobile?307:1150,11,mobile?97:106,40,true,!ready);
    ['select','pen','circle','star'].forEach((id,i)=>{
      btn(id,['选择','钢笔','圆形','星形'][i],mobile?14+i*66:13,mobile?477:88+i*72,mobile?58:56,mobile?51:60,s.tool===id);
    });
    btn('all','全选',mobile?280:13,mobile?477:410,56,mobile?51:60,false,!ready);
    btn('delete','删除',mobile?348:13,mobile?477:493,56,mobile?51:60,false,!n&&!s.dots.length);
    palette.forEach((color,i)=>btn(color,'',mobile?104+i*51:1003+i*43,mobile?550:251,mobile?43:39,39,(one?.color||s.color)===color));
    btn('union','联合',mobile?14:1004,mobile?605:351,mobile?88:119,45,false,n<2);
    btn('cut','减去顶层',mobile?109:1132,mobile?605:351,mobile?109:122,45,false,n<2);
    btn('center','居中',mobile?225:1004,mobile?605:404,mobile?83:119,45,false,!n);
    btn('raise','置顶',mobile?315:1132,mobile?605:404,mobile?89:122,45,false,n!==1||index===s.layers.length-1);
    if(!mobile){
      let row=0;
      for(const l of s.layers.slice(-4).reverse()){
        btn('layer-'+l.id,l.name,1003,515+row++*44,253,39,s.selected.includes(l.id));
      }
    }else{
      s.layers.slice(-4).reverse().forEach((l,i)=>btn('layer-'+l.id,l.name,14+i*99,666,94,42,s.selected.includes(l.id)));
    }
    if(s.dots.length>=3)btn('closePath','闭合路径',mobile?294:676,mobile?409:588,112,38,true);
    return list;
  }
  function command(id,multi=false){
    s.message='';
    switch(id){
      case 'select': case 'pen': case 'circle': case 'star':
        s.tool=id;s.selected=[];s.dots=[];s.color=green;break;
      case 'undo': history(past,future);break;
      case 'redo': history(future,past);break;
      case 'closePath':closePen();break;
      case 'all':s.selected=s.layers.map(l=>l.id);s.tool='select';s.dots=[];break;
      case 'delete':
        if(s.dots.length)s.dots.pop();
        else if(s.selected.length)change(s.layers.filter(l=>!s.selected.includes(l.id)),[]);
        break;
      case 'center':{
        const r=bounds();change(offset(s.layers,r,256-r.cx,256-r.cy));break;
      }
      case 'raise':change([...s.layers.filter(l=>!s.selected.includes(l.id)),current()]);break;
      case 'union':case 'cut':combine(id==='cut');break;
      case 'export':s.modal=true;break;
      case 'close':s.modal=false;break;
      case 'save':if(canvas)download();break;
      case 'SVG':case 'PNG':s.format=id;break;
      default:
        if(id.startsWith('layer-'))choose(Number(id.slice(6)),multi);
        else{
          s.color=id;
          if(s.selected.length)change(s.layers.map(l=>s.selected.includes(l.id)?{...l,color:id}:l));
        }
    }
  }
  function hit(p){
    return p&&buttons().find(b=>p.x>=b.x&&p.y>=b.y&&p.x<b.x+b.w&&p.y<b.y+b.h);
  }
  function corners(rect){return [[rect.x,rect.y],[rect.r,rect.y],[rect.r,rect.b],[rect.x,rect.b]];}
  function down(p){
    if(drag)return;
    pointer=p;
    const btn=hit(p);
    if(btn){drag={id:p.id,btn};return;}
    if(s.modal){if(Math.abs(p.x-scene.w/2)>172||Math.abs(p.y-scene.h/2)>181)s.modal=false;return;}
    const [x,y]=toBoard(p);
    s.message='';
    if(s.tool==='select'&&s.selected.length){
      const rect=bounds(),corn=corners(rect),idx=corn.findIndex(([a,b])=>Math.hypot(a-x,b-y)*board.z<15);
      if(idx>=0){
        drag={id:p.id,x,y,rect,before:s.layers,op:'size',fix:corn[(idx+2)%4],corner:corn[idx]};return;
      }
    }
    if(x<0||y<0||x>512||y>512)return;
    if(s.tool==='pen'){
      drag={id:p.id,op:'dot',x,y};return;
    }
    if(s.tool!=='select'){
      drag={id:p.id,op:'draw',x,y,r:0};return;
    }
    const layer=s.layers.findLast(l=>inContours(l.rings,x,y));
    if(!layer){s.selected=[];return;}
    if(p.shift||!s.selected.includes(layer.id))choose(layer.id,p.shift);
    if(s.selected.length&&!p.shift)drag={id:p.id,x,y,rect:bounds(),before:s.layers,op:'move'};
  }
  function move(p){
    pointer=p;
    if(!drag||drag.id!==p.id||drag.btn)return;
    const [x,y]=bounded(toBoard(p)),d=drag;
    let dx=x-d.x,dy=y-d.y;
    if(d.op==='draw')d.r=Math.min(Math.hypot(dx,dy),d.x,d.y,512-d.x,512-d.y);
    if(d.op==='dot')d.xy=[x,y];
    if(d.op==='move'){
      d.snapX=Math.abs(d.rect.cx+dx-256)<5;
      d.snapY=Math.abs(d.rect.cy+dy-256)<5;
      if(d.snapX)dx=256-d.rect.cx;
      if(d.snapY)dy=256-d.rect.cy;
      s.layers=offset(d.before,d.rect,dx,dy);
    }
    if(d.op==='size'){
      const [fx,fy]=d.fix,sx=d.corner[0]-fx,sy=d.corner[1]-fy;
      const ratio=((x-fx)*sx+(y-fy)*sy)/(sx*sx+sy*sy);
      const cap=Math.min((sx<0?-fx:512-fx)/sx,(sy<0?-fy:512-fy)/sy);
      const scale=clamp(ratio,Math.min(1,10/Math.max(d.rect.w,d.rect.h)),cap);
      s.layers=transform(d.before,([a,b])=>[fx+(a-fx)*scale,fy+(b-fy)*scale]);
    }
  }
  function up(p,cancel=false){
    if(!drag||p.id!==drag.id)return;
    const d=drag;drag=null;
    if(cancel||p.x==null){if(d.before)s.layers=d.before;return;}
    if(d.btn){
      if(!d.btn.disabled&&hit(p)?.id===d.btn.id)command(d.btn.id,p.shift);
    }else if(d.op==='dot'){
      const xy=d.xy||[d.x,d.y],first=s.dots[0];
      if(first&&Math.hypot(first[0]-xy[0],first[1]-xy[1])*board.z<15)closePen();
      else s.dots.push(xy);
    }else if(d.op==='draw'){
      const radius=d.r>5?d.r:Math.min(65,d.x,d.y,512-d.x,512-d.y);
      if(radius<5)notify('请在画板内侧起笔');
      else add(shape(s.tool,d.x,d.y,radius),s.tool==='star'?'五角星':'圆形',s.color);
    }else if(s.layers!==d.before){
      const after=s.layers;s.layers=d.before;change(after);
    }
  }
  function key(k,repeat,e={}){
    if(drag)return false;
    if(k==='Escape'){s.modal=false;s.selected=[];s.dots=[];s.tool='select';return true;}
    if(s.modal)return false;
    if(k.startsWith('Arrow')&&s.selected.length){
      const [dx,dy]=({ArrowUp:[0,-1],ArrowRight:[1,0],ArrowDown:[0,1],ArrowLeft:[-1,0]})[k],n=e.shiftKey?10:1;
      change(offset(s.layers,bounds(),dx*n,dy*n));return true;
    }
    if(repeat)return false;
    const id=(e.metaKey||e.ctrlKey?{a:'all',z:e.shiftKey?'redo':'undo',y:'redo'}:
      {p:'pen',v:'select',o:'circle',s:'star',a:'all',u:'union',x:'cut',backspace:'delete',delete:'delete',enter:'closePath'})[k.toLowerCase()];
    if(!id)return false;
    if(buttons().some(b=>b.id===id&&!b.disabled))command(id);
    return true;
  }
  function hover(p){
    pointer=p;
    if(canvas)canvas.style.cursor=hit(p)?'pointer':s.tool==='select'?'default':'crosshair';
  }
  function blur(){if(drag?.before)s.layers=drag.before;pointer=drag=null;}

  function draw(c){
    const {w,h}=scene,main=current(),r=main?bounds():null;
    const txt=(t,x,y,sz=14,col=ink,weight=550,align='left')=>label(c,t,x,y,sz,col,weight,align);
    const mid=(t,x,y,sz,col,bold)=>txt(t,x,y,sz,col,bold,'center');
    function icon(id,x,y,color){
      c.save();c.translate(x,y);c.lineWidth=1.6;
      const line=(points,fill)=>path(c,points,color,1.7,fill);
      if(id==='select')line([-8,-10,10,-1,2,1,-2,10,-8,-10],color);
      if(id==='pen'){
        line([-10,-10,4,-6,7,1,1,7,-6,4,-10,-10,0,0]);oval(c,0,0,2,2,null,color,1.4);line([3,10,10,3]);
      }
      if(id==='circle')oval(c,0,0,9,9,null,color,1.7);
      if(id==='star')line([...shape('star',0,0,11).flat(),0,-11]);
      if(id==='all'){
        c.setLineDash([3,3]);box(c,-10,-10,20,20,3,null,color,1.6);c.setLineDash([]);box(c,-5,-5,10,10,2,color);
      }
      if(id==='delete'){line([-7,-4,-6,9,6,9,7,-4]);line([-9,-7,9,-7]);line([-3,-10,3,-10]);line([-2,-2,-2,5]);line([2,-2,2,5]);}
      if(id==='undo'||id==='redo'){
        if(id==='redo')c.scale(-1,1);
        line([-4,-9,-10,-3,-4,3]);c.beginPath();c.moveTo(-9,-3);c.bezierCurveTo(1,-3,8,-5,9,7);c.stroke();
      }
      if(id==='export'){line([0,4,0,-9,-5,-4]);line([5,-4,0,-9]);line([-8,3,-8,9,8,9,8,3]);}
      c.restore();
    }
    box(c,0,0,w,h,0,'#090d17');
    if(!mobile){
      for(let y=76;y<h;y+=18)for(let x=103;x<984;x+=18)oval(c,x,y,.8,.8,'#222536');
      box(c,0,60,82,h,0,'#111725');box(c,980,60,300,h,0,'#111725');
      path(c,[82,60,82,h],edge);path(c,[980,60,980,h],edge);
      txt('画板 01',266,85,13,muted);txt('512  ×  512',798,85,13,muted,500,'right');
    }
    box(c,0,0,w,62,0,'#121827');path(c,[0,62,w,62],edge);
    c.save();c.translate(mobile?29:40,31);c.rotate(-.24);
    path(c,[0,-17,5,-5,16,0,5,5,0,17,-5,5,-16,0,-5,-5],null,0,hot);
    oval(c,0,0,3.7,3.7,'#131625');c.restore();
    txt('星印工坊',mobile?54:73,31,mobile?17:19,ink,730);
    if(!mobile){
      txt('/',180,31,17,'#4b5268');
      txt('流星徽记',208,31,16);txt('SVG',295,32,12,muted,650);
      txt('透明画布',1106,31,14,muted,500,'right');
    }
    const {x:bx,y:by,size,z}=board;
    c.save();c.shadowColor='#0007';c.shadowBlur=32;box(c,bx,by,size,size,4,'#440629');c.restore();
    box(c,bx,by,size,size,4,ramp(c,by,size,['#510832','#3e052b','#4b092e']),'#732046');
    c.save();c.translate(bx,by);c.scale(z,z);
    const penGuide=!s.layers.length&&s.tool==='pen'&&s.dots.length<=3;
    const triangle=s.layers[0]?.name==='钢笔路径'&&s.layers[0].rings[0].length===3;
    const tipReady=s.layers.length===1&&triangle;
    const bubble=s.layers.length===1&&s.layers[0].guide;
    const pair=s.layers.length===2&&triangle&&s.layers[1].name==='圆形';
    const resizeCircle=pair&&s.selected.length===1&&main===s.layers[1]&&(Math.abs(r.w-304)>42||Math.hypot(r.cx-287,r.cy-219)>35);
    const cutter=s.layers.length===2&&s.layers[0].guide&&s.layers[1].name==='五角星';
    if(penGuide||resizeCircle||tipReady&&['select','circle'].includes(s.tool)){
      const anchors=[[106,411],[151,244],[274,347]];
      c.setLineDash([5,8]);
      if(penGuide)path(c,[...anchors.flat(),...anchors[0]],'#ff9ec07a',1.5);
      oval(c,287,219,152,152,null,penGuide?'#ff9ec05a':'#ffb1d7b0',1.5);
      c.setLineDash([]);
      if(penGuide){
        for(let i=s.dots.length;i<3;i++){
          const [x,y]=anchors[i],next=i===s.dots.length;
          oval(c,x,y,14,14,next?'#bb2469':'#641239','#ff9fc5',1.3);
          mid(i+1,x,y,15,next?ink:'#ffb5d8');
        }
        if(!s.dots.length)mid('按 1、2、3 点出尖角，再点起点闭合',256,469,17,'#ffc5e3');
      }else if(s.tool==='circle'){
        path(c,[275,219,299,219],'#ffc5e3',1.5);path(c,[287,207,287,231],'#ffc5e3',1.5);
      }
    }
    paintLayers(c);
    if(bubble&&s.tool==='star'){
      const [u,v,k]=bubble,b=bounds(s.layers),cx=b.x+b.w*u,cy=b.y+b.h*v,radius=b.w*k;
      c.setLineDash([5,6]);
      path(c,[...shape('star',cx,cy,radius).flat(),cx,cy-radius],'#fff9',1.5);
      c.setLineDash([]);
      path(c,[cx-12,cy,cx+12,cy],ink,1.5);path(c,[cx,cy-12,cx,cy+12],ink,1.5);
    }
    if(drag?.op==='draw'){
      c.globalAlpha=.8;path(c,shape(s.tool,drag.x,drag.y,drag.r).flat(),ink,1.3,s.color);c.globalAlpha=1;
    }
    if(drag?.snapX)path(c,[256,0,256,512],'#8cecf5',1);
    if(drag?.snapY)path(c,[0,256,512,256],'#8cecf5',1);
    if(s.dots.length){
      const last=pointer&&bounded(toBoard(pointer)),ghost=last?[...s.dots,last]:s.dots;
      if(last)path(c,[...s.dots.at(-1),...last],'#ffedf695',1.3);
      path(c,s.dots.flat(),'#bbf6ff',1.6,s.dots.length>2?s.color+'30':null);
      if(ghost.length>2){c.setLineDash([4,4]);path(c,[...ghost.at(-1),...s.dots[0]],'#fff7',1);c.setLineDash([]);}
      s.dots.forEach(([x,y],i)=>{if(!i)oval(c,x,y,10/z,10/z,'#ff4bab44',ink,1/z);box(c,x-3/z,y-3/z,6/z,6/z,1,ink);});
    }
    if(r){
      const color='#ff98d3';
      box(c,r.x,r.y,r.w,r.h,0,null,color,1/z);
      const side=mobile?10/z:8/z;
      for(const [x,y] of corners(r))box(c,x-side/2,y-side/2,side,side,1.4,ink,'#b01761',1/z);
      const yy=r.y>30/z?r.y-17/z:r.b<485?r.b+17/z:r.y+18/z;
      const cx=clamp(r.cx,46/z,512-46/z);
      box(c,cx-43/z,yy-10/z,86/z,20/z,5/z,'#241326e8');
      mid(Math.round(r.w)+' × '+Math.round(r.h),cx,yy,12/z,'#ffd2e7');
    }
    c.restore();
    if(!mobile){
      txt('属性',1006,94,17,ink,680);txt(main?(s.selected.length>1?s.selected.length+' 个图层':main.name):'未选择对象',1256,94,14,muted,500,'right');
      for(const [i,k] of ['x','y','w','h'].entries()){
        const x=1004+i%2*132,y=121+44*Math.floor(i/2);
        box(c,x,y,120,36,7,'#1b2334',edge);
        txt(k.toUpperCase(),x+13,y+18,13,muted);
        txt(r?Math.round(r[k]):'—',x+53,y+18,14);
      }
      txt('填色',1006,231,15);txt((main?.color||s.color).toUpperCase(),1256,231,14,muted,550,'right');
      path(c,[1005,305,1256,305],edge);txt('路径操作',1006,328,15);
      path(c,[1005,471,1256,471],edge);txt('图层',1006,494,16);
      txt(s.layers.length>4?'顶部 4 / '+s.layers.length:String(s.layers.length),1256,494,14,muted,550,'right');
      if(!s.layers.length)mid('从钢笔或形状开始',1131,586,14,muted,450);
    }else txt('填色',28,570,15,muted);
    const over=hit(pointer);
    if(s.modal){
      const x=w/2,y=h/2;
      box(c,0,0,w,h,0,'#03050bcc');
      box(c,x-172,y-181,344,362,18,'#171c2c','#343c51');
      txt('导出图形',x-140,y-149,20,ink,700);
      for(let i=0;i<20;i++)for(let j=0;j<8;j++)box(c,x-140+i*14,y-113+j*14,14,14,0,(i+j)%2?'#33384c':'#272d3e');
      c.save();c.translate(x-56,y-113);c.scale(112/512,112/512);paintLayers(c);c.restore();
      mid(s.format==='SVG'?'512 × 512   ·   矢量路径   ·   透明':'1024 × 1024   ·   位图   ·   透明',x,y+76,13,muted);
    }
    for(const b of buttons()){
      const {id,text,x,y,w,h,active,disabled}=b,cx=x+w/2,cy=y+h/2;
      c.save();
      const hi=over?.id===id&&!disabled,fg=active||hi?'#fff':'#c1c9dd';
      if(disabled)c.globalAlpha=.42;
      if(id.startsWith('#')){
        if(active||hi)oval(c,cx,cy,17,17,null,active?'#fff':muted,1.5);
        oval(c,cx,cy,13,13,id);
        if(active)path(c,[cx-5,cy,cx-1,cy+4,cx+6,cy-4],'#13162e',2);
      }else if(id.startsWith('layer-')){
        const l=s.layers.find(l=>l.id===Number(id.slice(6)));
        box(c,x,y,w,h,8,active?'#471736':hi?'#283146':'#192132',active?'#92245a':null);
        const rect=bounds([l]),z=22/Math.max(rect.w,rect.h);
        c.save();c.translate(x+21,cy);c.scale(z,z);c.translate(-rect.cx,-rect.cy);
        c.beginPath();for(const ring of l.rings){ring.forEach(([x,y],i)=>i?c.lineTo(x,y):c.moveTo(x,y));c.closePath();}
        c.fillStyle=l.color;c.fill('evenodd');c.restore();
        txt(text,x+(mobile?36:46),cy,mobile?12:14,fg);
        if(!mobile&&active)mid('✓',x+w-22,cy,15,hot);
      }else if(['select','pen','circle','star','all','delete'].includes(id)){
        if(active||hi)box(c,x,y,w,h,13,active?hot:'#283146');
        icon(id,cx,cy-8,fg);mid(text,cx,cy+14,12,fg);
      }else if(id==='undo'||id==='redo'){
        if(hi)box(c,x,y,w,h,7,'#283146');icon(id,cx,cy,fg);
      }else{
        box(c,x,y,w,h,9,active?hot:hi?'#303a52':'#1e2639',active?null:'#343b51');
        if(id==='export')icon(id,cx-23,cy,fg);
        mid(text,cx+(id==='export'?13:0),cy,id==='close'?23:15,fg,620);
      }
      c.restore();
    }
    if(!s.modal){
      let tip=s.tool==='pen'?'钢笔   ·   逐点绘制，再点起点闭合':
        s.tool!=='select'?'从圆心向外拖动，松手放置':s.selected.length>1?'选中 '+s.selected.length+' 层   ·   可联合或减去顶层':
        main?'拖动图形，或拖白色角点等比缩放':'选中图形或切换工具';
      if(penGuide)tip=s.dots.length===3?'点起点或「闭合路径」，完成尖角':'钢笔   ·   点第 '+(s.dots.length+1)+' 个锚点';
      if(s.tool==='select'){
        if(tipReady)tip='选择「圆形」，从圆心向外拖到虚线';
        if(pair)tip=s.selected.length===2?'点「联合」，用圆的颜色合成气泡':
          main===s.layers[1]&&main.color===green?'将圆填成粉色，再点「全选」':'点「全选」，再点「联合」';
        if(resizeCircle)tip=main.color===green?'给圆填上粉色，拖白色角点调整大小':'拖动圆和白色角点，对齐虚线';
        if(bubble)tip='选择「星形」，从气泡中心向外拖';
        if(cutter)tip=s.selected.length===2?'点「减去顶层」，镂空星形':'调整星形位置，再点「全选」';
        if(s.layers.length===1&&main?.name==='镂空图形')tip='点「导出」查看透明效果';
      }else if((tipReady&&s.tool==='circle')||(bubble&&s.tool==='star'))tip='从十字中心拖到虚线，松手放置';
      mid(s.message||tip,mobile?210:532,h-(mobile?52:41),mobile?15:16,s.message?'#ffb0d9':'#c3c9dc');
      if(mobile)mid('画板 512 × 512   ·   背景不会导出',210,h-23,12,muted);
    }
  }
  const scene={w:0,h:0,state:s,resize,draw,tick,down,move,up,hover,blur,key,svg,toStage,buttons,
    attach(el){canvas=el;return ()=>{canvas.style.cursor='';canvas=null;};},
    describe(){return (s.modal?'导出 '+s.format:'图层 '+s.layers.length+'，选中 '+s.selected.length)+'，'+
      (current()?.name||s.tool)+'，锚点 '+s.dots.length+(s.message?'，'+s.message:'');}};
  resize(1280);
  return scene;
}
