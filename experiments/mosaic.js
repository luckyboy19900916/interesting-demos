// Four independent instruments. All positions, including pointer hits during a
// transition, use the same local planes. No images, network or browser storage.
function mosaic(store,reduced=false){
  const birds=[
    ['歌鸫','Turdus philomelos'],['鸸鹋','Dromaius novaehollandiae'],
    ['海鸦','Uria aalge'],['鹌鹑','Coturnix japonica'],
    ['大䳍','Tinamus major'],['红隼','Falco tinnunculus'],['鸵鸟','Struthio camelus']
  ];
  const folders=['山野采集','校样','夜间片段'];
  const names=['盐湖','手记 04','沙丘','堇花','细叶','蓝晒','色样','印前清单','叶脉','海港','雨声 02','霓虹'];
  const s={
    focus:-1,dark:false,large:false,message:'',
    loaves:131,proof:1002,running:true,speed:45,door:false,temp:234,vent:false,steam:64,
    starter:[7,5,3,2],glasses:3,level:3,flow:0,egg:0,page:0,
    open:-1,locked:false,files:[[0,1,2],[5,6,7,8],[9,10,11]]
  };
  let small=false,w=1210,h=720,views,tiles,pockets,hot,time=0,motion=0,
      warn=0,warningPanel=-1,phase=10,volume=3,wave=0,splash=0,splashX=0,
      pageV=0,caption=1,coverLift=0,liftId=-1,painted,previousStyle;
  const paintedPanels=[],holds=[],history=[],pixelArt=new Map(),sheet=Array.from({length:12},()=>({})),
    opening=[0,0,0],steps=[.76,.66,.54,.42];
  const unit=t=>clamp(t,0,1);
  const ease=t=>unit(t)**2*(3-2*unit(t));
  const pad=n=>String(n).padStart(2,'0');
  const clock=()=>pad(Math.floor(Math.ceil(s.proof)/60))+':'+pad(Math.ceil(s.proof)%60);
  const ink=()=>s.dark?'#fff5dc':'#272019';
  const dim=()=>s.dark?'#c5bbaa':'#796e62';
  const accent=()=>s.dark?'#ffad72':'#c95d18';
  const font=(size)=>size*(s.large?1.27:1)*(small&&s.focus===-1?1.22:1);
  const str=(c,v,x,y,px,col=ink(),weight=500,side='left',family=uiFont)=>label(c,v,x,y,font(px),col,weight,side,family);
  const field=(c,x,y,r,a,b)=>{
    const g=c.createRadialGradient(x,y,0,x,y,r);
    g.addColorStop(0,a);g.addColorStop(1,b);return g;
  };
  function source(c,name,W,H,paint){
    const previous=pixelArt.get(name);
    if(!previous||previous.width!==W||previous.height!==H){
      const b=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):new c.canvas.constructor(W,H);
      const q=b.getContext('2d');q.lineCap=q.lineJoin='round';
      paint?.(q);pixelArt.set(name,b);
    }
    return pixelArt.get(name);
  }
  function shadow(c,color,blur,y){
    const scale=c.getTransform().a;
    c.shadowColor=color;c.shadowBlur=blur*scale;c.shadowOffsetY=y*scale;
  }
  function layout(){
    painted=null;
    const a=small&&s.focus===0,b=small&&s.focus===2;
    tiles=a?[[161,-33],[305,-33],[161,111],[161,255],[305,111]]:
      [[89,39],[233,39],[377,39],[89,183],[377,183]];
    pockets=b?[[300,99],[300,269],[300,439]]:[[120,262],[301,262],[482,262]];
    // Each tuple describes a screen clip and the scale of its content.
    const areas=small?[[0,0,430,278,.94],[0,284,183,282,.685],[0,572,430,228,.8],[189,284,241,282,.798]]:
      [[0,0,599.5,354.5,1],[610.5,0,599.5,354.5,1],[0,365.5,599.5,354.5,1],[610.5,365.5,599.5,354.5,1]];
    views=areas.map(([x,y,W,H,z],i)=>{
      if(s.focus===i){
        x=y=0;W=w;H=h;
        z=(small?[1.38,1.53,1.18,1.72]:[1.87,1.74,2,1.78])[i];
      }
      const center=small||s.focus===i;
      const ox=x+W*.5-(center&&i===3?304:300)*z,
        cy=small&&s.focus===2?197:center&&i===2?190:center&&i===3?177:177.5,
        oy=y+H*.5-cy*z;
      return {x,y,W,H,z,ox,oy,i};
    });
  }
  function resize(width){
    const narrow=width<660;
    if(narrow!==small)blur();
    small=narrow;w=small?430:1210;h=small?800:720;layout();
    return true;
  }
  function focus(i){
    s.focus=i;hot=null;layout();
  }
  function notice(i,text){
    warningPanel=i;warn=1.5;s.message=text;
  }
  function remember(i,reverse){
    if(history.length===60)history.shift();
    history.push({i,reverse});
  }
  function undo(){
    const last=history.pop();
    if(!last){notice(s.focus<0?0:s.focus,'没有可撤销的操作');return;}
    last.reverse();notice(s.focus<0?last.i:s.focus,'已撤销 · '+['烘焙','饮水','归档','图鉴'][last.i]);
  }

  // A 5 x 7 LED font. The inert matrix behind all five plots is painted once.
  const glyphs=[[14,17,19,21,25,17,14],[4,12,4,4,4,4,14],[14,17,1,2,4,8,31],
    [31,2,4,2,1,17,14],[2,6,10,18,31,2,2],[31,16,30,1,1,17,14],[7,8,16,30,17,17,14],
    [31,1,2,4,8,8,8],[14,17,17,14,17,17,14],[14,17,17,15,1,2,28]];
  glyphs[':']=[0,0,1,0,1,0,0];glyphs['%']=[25,25,2,4,8,19,19];
  const readings=[];
  function bake(stage){
    let c;
    const m=stage.getTransform(),hold=holds[0];
    let lens;
    const dark=s.dark,fg=ink(),soft=dim(),hi=accent(),scale=4.01;
    // Batch the LEDs of equal intensity and tint into one fill.
    let color,alpha;
    function finish(){
      if(color){
        const current=c.globalAlpha;
        c.globalAlpha=alpha;c.fillStyle=color;c.fill();c.globalAlpha=current;color=null;
      }
    }
    function dot(x,y,tint,r=1.35){
      if(color!==tint||alpha!==c.globalAlpha){
        finish();c.beginPath();color=tint;alpha=c.globalAlpha;
      }
      let a=12.5+x*scale,b=37+y*scale;
      if(lens){
        const dx=a-lens.x,dy=b-lens.y,d=dx*dx+dy*dy;
        if(d<900){
          const push=.77*(1-d/900)**2;
          a+=dx*push;b+=dy*push;r+=push*.6;
        }
      }
      c.moveTo(a+r,b);c.arc(a,b,r,0,tau);
    }
    function number(value){
      let x=0;
      for(const ch of String(value)){
        const width=ch===':'?1:5;
        glyphs[ch].forEach((bits,y)=>{
          for(let j=0;j<width;j++)if(bits>>j&1)dot(x+width-1-j,y,fg);
        });
        x+=width+1;
      }
    }
    const values=[s.loaves,s.starter.map(t=>Math.round(t*6)),[s.door,Math.round(s.temp*4),Math.floor(motion*9)],
      [clock(),s.running,s.speed],[s.vent,Math.round(s.steam),Math.floor(motion*18)]];
    for(const [i,[tx,ty]] of tiles.entries()){
      const wide=i===3,W=wide?277:133,pressed=hold?.type==='tile'&&hold.j===i,
        active=hot?.type==='tile'&&hot.j===i;
      // Only rasterise changed instruments; e.g. a steam plume should not
      // repaint the counter, a stopped timer or the four starter columns.
      const reading=values[i];
      // Keep fractional baselines, but composite at integer device pixels.
      const x=m.e+tx*m.a,y=m.f+(ty+(pressed&&!reduced?1.8:0))*m.d;
      const left=Math.floor(x-26*m.a),top=Math.floor(y-26*m.d);
      const key=[dark,font(1),m.a,m.d,x,y,reading,pressed,active,
        pressed?hold.dx:active?hot.x:0,pressed?hold.dy:active?hot.y:0].join('/');
      const face=source(stage,'dial'+i,Math.ceil((W+52)*m.a),Math.ceil(186*m.d));
      stage.save();stage.resetTransform();
      if(readings[i]===key){stage.drawImage(face,left,top);stage.restore();continue;}
      readings[i]=key;
      c=face.getContext('2d');c.save();c.clearRect(0,0,face.width,face.height);
      c.setTransform(m.a,0,0,m.d,x-left,y-top);
      const grid=source(c,'matrix'+dark+wide,(W+52)*2,372,q=>{
        q.scale(2,2);q.translate(26,26);q.save();
        shadow(q,dark?'#05020155':'#6349271c',14,5);
        box(q,0,0,W,134,11,ramp(q,0,134,dark?['#453c35','#322c28']:['#fffaf2','#fff9ef','#fbf3e5']),
          dark?'#ffffff10':'#ffffff77',.75);q.restore();
        q.beginPath();
        for(let x=0;x<(wide?64:28);x++)for(let y=0;y<18;y++){
          const a=12.5+scale*x,b=37+scale*y;
          q.moveTo(a+.85,b);q.arc(a,b,.85,0,tau);
        }
        q.fillStyle=dark?'#685c50':'#e5dbc9';q.fill();
      });
      c.drawImage(grid,-26,-26,W+52,186);
      const pointer=pressed?hold:active?hot:null;
      lens=pointer&&!reduced?{x:pointer.x+(pointer.dx||0)-tx,y:pointer.y+(pointer.dy||0)-ty}:null;
      if(lens&&(lens.y<35||lens.y>108||lens.x<10||lens.x>W-10))lens=null;
      str(c,['今日出炉','酵种','层炉','最后醒发','蒸汽'][i],11,15,10.4,fg,700);
      const sub=['周六 · 早班','喂养  06:10','二层 · 烘烤中','第 3 / 5 批 · 黑麦乡村','二层 · 实时'][i];
      str(c,sub,11,28,8.35,soft);
      if(i===0){
        number(s.loaves);
        [2,4,6,8,7,5,4,4,5,7,Math.max(1,s.loaves-128)].forEach((n,j)=>{
          for(let k=0;k<Math.min(n,9);k++)dot(j*1.98,17-k,j===10?fg:hi);
        });
        str(c,'目标 180 个',11,120,8.5,soft);
        str(c,Math.round(s.loaves/1.8)+'%',122,120,9.3,fg,700,'right');
      }else if(i===1){
        s.starter.forEach((value,j)=>{
          const color=[hi,fg,dark?'#ac9f8c':'#857767',dark?'#796d61':'#c9bdae'][j];
          for(let k=0;k<Math.ceil(value);k++)for(let x=0;x<5;x++){
            c.globalAlpha=unit(value-k);dot(1+j*7+x,17-k,color);
          }
          c.globalAlpha=1;
          const wideType=small&&s.focus===-1&&s.large;
          str(c,['原种','黑麦','小麦','全麦'][j],66.5+(j-1.5)*(wideType?31:28),120,wideType?7.95:8.3,soft,500,'center');
        });
      }else if(i===2){
        number(Math.round(s.temp));
        str(c,'°C',87,61,9,soft);
        str(c,s.door?'开门':'↑234  ↓'+Math.floor(s.temp-1),122,15,8.1,s.door?hi:soft,500,'right');
        const loss=(234-s.temp)*.5;
        for(let x=0;x<28;x++){
          const archive=1.3*Math.sin((x+1)*1.61+motion*.75);
          const y=Math.round(10.3+archive*.53+loss*ease((x-17)/8));
          dot(x,y,hi,1.25);
          for(let k=y+1;k<=17;k++)dot(x,k,dark?'#897660':'#d9cdb8',1.04);
        }
        str(c,'近 4 秒',11,120,8.3,soft);
        str(c,s.door?'炉门开':'恒温',122,120,9,s.door?hi:fg,700,'right');
      }else if(i===3){
        number(clock());
        str(c,(s.running?'Ⅱ  ':'▷  ')+s.speed+'×',266,15,9,s.running?soft:hi,650,'right');
        const left=s.proof/60;
        for(let j=0;j<20;j++)for(let a=0;a<2;a++)for(let b=0;b<2;b++){
          if(j<left){
            c.globalAlpha=.35+.65*unit(left-j);
            dot((j%10)*3+a,11+Math.floor(j/10)*3+b,j>=Math.floor(left)?hi:fg,1.41);
          }
        }
        c.globalAlpha=1;
        const growth=unit((1050-s.proof)/275),height=4+growth*4,width=5.5+growth*5;
        for(let x=33;x<64;x++){
          const d=(x-49)/width,loaf=Math.sqrt(Math.max(0,1-d*d))*height;
          for(let y=0;y<=Math.floor(loaf);y++){
            const slash=y>1&&Math.abs(y+d*3-height*.68)<.53&&Math.abs(d)<.62;
            dot(x,17-y,slash?hi:fg,y?1.34:1.04);
          }
        }
        str(c,'冷藏 4 °C',11,120,8.5,soft);
        str(c,s.proof===0?'已完成':s.running?'18 分钟':'暂停中',266,120,9,s.running?fg:hi,700,'right');
      }else{
        number(Math.round(s.steam)+'%');
        str(c,s.vent?'排气':'关闭',122,15,8.25,s.vent?hi:soft,500,'right');
        for(let k=0;k<3;k++){
          for(let j=0;j<3;j++)dot(4+8*k+j,17,fg);
          for(let j=0;j<9;j++){
            const t=(motion*3.4+j+k*2.7)%9;
            c.globalAlpha=(1-t/10)*.82;
            dot(5+8*k+1.3*Math.sin(1.7*k+t*.86+motion*3),16-t*(s.vent?1:.8),s.vent?hi:soft,1.19);
          }
        }
        c.globalAlpha=1;
        str(c,'12 秒',11,120,8.45,soft);
        str(c,s.vent?'排气中':'结壳',122,120,9,s.vent?hi:fg,700,'right');
      }
      finish();
      if(lens){
        const {x,y}=lens;
        path(c,[x-6,y,x+6,y],fg,1);path(c,[x,y-6,x,y+6],fg,1);
      }
      c.restore();
      stage.drawImage(face,left,top);stage.restore();
    }
  }

  // The surface, immersed type, duck and particles sample the same height field.
  const hash=n=>{const x=Math.sin(n*78.233+41)*43758.5453;return x-Math.floor(x);};
  const height=g=>309-32*unit(g)-22*g;
  let waterPixels,waterStamp=-1,beforePour;
  function draggingWater(){
    const drag=holds[1];
    return drag?.moved&&(drag.type==='water'||drag.type==='mark');
  }
  function cupReading(){
    if(draggingWater())return Math.round(s.level);
    // A tap changes the reading when the stream meets the surface. The
    // controls, status and immersed number always share that same reading.
    return s.flow>0&&phase<.36?beforePour:s.glasses;
  }
  function drink(c){
    const hold=holds[1],cups=cupReading();
    const W=242,H=309,top=height(s.level),dark=s.dark,fg=dark?'#ffe9de':'#3e0c10',white='#ffefe5';
    const t=motion,flow=draggingWater()?0:s.flow,upward=flow>0,jet=upward?ease((phase-.22)/.24)*(1-ease((phase-.94)/.33)):0,
      drain=flow<0?ease(phase/.37)*(1-ease((phase-.55)/.43)):0;
    const surface=[];
    for(let i=0;i<97;i++){
      const x=i*2.52,fall=Math.abs(191-x),well=Math.abs(66-x);
      const dip=jet*Math.max(0,51-fall*1.35)+drain*123*Math.exp(-well/10.2);
      const ripple=wave*(7*Math.sin(x*.042-t*5)+4*Math.cos(x*.094+t*6)+2*Math.sin(x*.184-t*11)
        +1.4*Math.cos(x*.345+t*9));
      const bore=splash*Math.sin(Math.abs(x-splashX)*.118+splash*14)*13;
      surface.push(clamp(Math.round((top+dip+ripple+bore+1.6*Math.sin(x*.054+t*2))/2.5)*2.5,72,H));
    }
    const at=x=>surface[clamp(Math.round(x/2.52),0,96)];
    const rim=()=>{
      c.beginPath();c.moveTo(0,H);
      for(let j=0;j<97;j++){
        c.lineTo(j*2.52,surface[j]);c.lineTo((j+1)*2.52,surface[j]);
      }
      c.lineTo(W,H);c.closePath();
    };
    c.save();c.translate(179,24);
    const shell=source(c,'cup'+dark,644,778,q=>{
      q.scale(2,2);q.translate(40,40);
      shadow(q,dark?'#02000069':'#983a2d32',19,11);
      box(q,0,0,W,H,22,field(q,47,3,155,dark?'#cc5441':'#ff9b7d',dark?'#9b342e':'#ff8466'));
    });
    c.drawImage(shell,-40,-40,322,389);
    box(c,0,0,W,H,22);c.clip();
    // Use fixed ink bounds so high-contrast figures line up across local fonts.
    function count(color,below){
      c.save();
      const n=String(cups);
      c.fillStyle=color;c.font='bold 106px Didot, "Bodoni 72", Georgia, serif';
      c.textBaseline='alphabetic';c.textAlign='left';
      const m=c.measureText(n),sx=(n==='1'?32:49)/(m.actualBoundingBoxLeft+m.actualBoundingBoxRight),
        sy=72/(m.actualBoundingBoxAscent+m.actualBoundingBoxDescent);
      c.save();c.translate(n==='1'?40:34,142);c.scale(sx,sy);
      c.fillText(n,m.actualBoundingBoxLeft,m.actualBoundingBoxAscent);c.restore();
      c.font='italic 25px Didot, Georgia, serif';c.globalAlpha=.72;c.fillText('/ 8',90,214);c.globalAlpha=1;
      for(let j=0;j<8;j++){
        const y=85+22.5*j;
        c.fillStyle=below?'#eeffff':dark?'#ffbaa0':'#b7442e';
        c.fillRect(8,y,2.7,13);c.fillRect(19,y,2.7,13);c.fillRect(8,y+10.3,14,2.7);
        if(8-j<=cups&&!below)c.fillRect(10,y+3,10,9);
      }
      c.restore();
    }
    count(fg,false);
    if(s.level>.001){
      c.save();rim();c.clip();
      const sea=source(c,'sea',97,124,q=>{waterPixels=q.createImageData(97,124);});
      const next=Math.floor(t*40)+s.level*.01;
      if(next!==waterStamp){
        waterStamp=next;
        const pixels=waterPixels.data,bayer=[0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
        for(let x=0;x<97;x++){
          const horizontal=7*Math.sin(x*.13+t*2)-3*Math.sin(x*.21-t),
            current=jet*45*Math.exp(-Math.abs(x-76)*.18)+drain*50*Math.exp(-Math.abs(x-26)*.23);
          for(let y=Math.max(0,Math.floor(surface[x]/2.5)-1);y<124;y++){
            const light=horizontal+Math.sin(y*.16-x*.21+t*2.7)*6+Math.cos(y*.25+x*.31-t*1.27)*3;
            const haze=(bayer[(x&3)+4*(y&3)]-7.5)/16;
            const depth=unit(((y-top/2.5)-light)/78);
            const dither=Math.floor(depth*5+haze+.5)*.2;
            const glow=current*unit(1.3-(y-surface[x]/2.5)*.045);
            const j=(x+97*y)*4;
            pixels[j]=40-39*dither+glow*.53;
            pixels[j+1]=198-161*dither+glow;
            pixels[j+2]=181-125*dither+glow*.98;
            pixels[j+3]=255;
          }
        }
        sea.getContext('2d').putImageData(waterPixels,0,0);
      }
      c.imageSmoothingEnabled=false;c.drawImage(sea,0,0,244.4,310);
      for(let j=0;j<88;j++){
        const x=hash(j)*W,y=308-((hash(j+152)*253+t*(7+hash(j+87)*18))%242);
        c.fillStyle=j%4?'#b9fff983':'#f1ffff';c.fillRect(x,y,1.9,1.9);
      }
      count(white,true);c.restore();
      rim();c.strokeStyle='#e3fff4';c.lineJoin='miter';c.lineWidth=2.25;c.stroke();
    }
    // A pixel faucet. A stream takes time to reach the pool, then leaves a tail.
    c.fillStyle=dark?'#410f11':'#401512';c.fillRect(183,48,62,15);c.fillRect(183,54,15,18);
    c.fillRect(213,34,2,15);c.fillRect(204,33,11,4);
    c.fillStyle='#be4c32';c.fillRect(205,31,9,3);
    c.fillStyle='#cebcaf';c.fillRect(185.5,51,59,9.5);c.fillRect(185.5,55,10,14);
    c.fillStyle='#fff5e8';c.fillRect(185.5,51,59,6);c.fillRect(185.5,56,10,5);c.fillRect(186,65,9,3);
    if(upward){
      const start=mix(70,at(191),ease((phase-.83)/.26)),end=mix(70,at(191)+4,unit((phase-.04)/.28)**1.72);
      for(let y=start;y<end;y+=2.5){
        const r=hash(Math.floor((y-t*442)/3)),x=190+Math.round(r*1.9);
        c.fillStyle='#41cbbb';c.fillRect(x-2,y,4.7,2.6);
        c.fillStyle=r>.17?'#fff9e7':'#afffe9';c.fillRect(x-(r>.55?3:1.75),y,2.4,2.5);
        if(r>.76)c.fillRect(x+4,y,2,2);
      }
      if(phase>.92){c.fillStyle='#ecfff6';c.fillRect(189,70,4,4);}
      for(let j=0;j<124;j++){
        const life=(phase-.24-hash(j+40)*.77)/.51;
        if(life<0||life>1)continue;
        const x=191+(hash(j+6)-.5)*96*life,
          y=at(191)-life*(170+hash(j)*244)+life*life*386;
        c.fillStyle=j%3?'#fffcec':'#9afef4';c.fillRect(x,y,2.1,2.1);
      }
    }
    if(!reduced&&(jet||drain)){
      for(let j=0;j<63;j++){
        const x=(jet?191:66)+(hash(j)-.5)*38,y=at(jet?191:66)+(hash(j+90)*83+t*64)%78;
        c.fillStyle=j%2?'#eefff8bf':'#7efdeec5';c.fillRect(x,y,2,2);
      }
    }
    if(s.level>7.72&&(!drain||phase<.33)){
      const x=83+13*Math.sin(t*1.47),y=at(x)-2-(upward?Math.sin(unit((phase-.73)/.6)*Math.PI)*43:drain*77);
      const tilt=reduced?0:clamp((at(x+9)-at(x-9))*.025,-.18,.18);
      c.save();c.translate(x,y);c.rotate(tilt);
      c.fillStyle='#ffcb31';c.fillRect(-13,-12,24,10);c.fillRect(-10,-3,19,3);
      c.fillRect(-16,-16,5,10);c.fillRect(3,-23,10,17);c.fillRect(1,-21,14,9);
      c.fillStyle='#ff852e';c.fillRect(14,-17,5,3);
      c.fillStyle='#361a13';c.fillRect(10,-20,2.5,3);
      c.fillStyle='#ffea70';c.fillRect(-10,-10,11,5);c.fillRect(4,-22,5,1.6);c.restore();
    }
    str(c,'今日饮水',16,23,16.3,fg,750);
    str(c,!cups?'先喝一杯水':cups===8?'八杯达成！':'还差 '+(8-cups)+' 杯',16,43,10.6,fg,530);
    for(const dir of [-1,1]){
      const x=dir===1?197:141,disabled=dir===1?cups===8:!cups;
      const active=hot?.type==='cup'&&hot.j===dir;
      c.save();c.translate(x,281);
      const z=hold?.type==='cup'&&hold.j===dir?.92:active&&!disabled?1.05:1;
      c.scale(z,z);shadow(c,'#30141635',5,2);
      if(dir===1){
        box(c,-32.5,-16,65,32,16,disabled?'#462a29':'#3f1010');
        c.shadowColor='transparent';
        str(c,disabled?'已满':'+ 一杯',0,.2,11,disabled?'#dbb9a9':white,650,'center');
      }else{
        oval(c,0,0,16,16,white);c.shadowColor='transparent';
        const col=disabled?'#c5a99f':'#411716';
        c.beginPath();c.moveTo(-4,-2);c.lineTo(1,-2);c.arc(1,1,3,-Math.PI/2,Math.PI/2);c.lineTo(-1,4);
        c.lineWidth=1.6;c.strokeStyle=col;c.stroke();path(c,[-1,-5,-4,-2,-1,1],col,1.6);
      }
      c.restore();
    }
    c.restore();
  }

  // Parametric egg shells. Evaluate the lighting, flecks and mineral pigments
  // once at print resolution. Each card retains its own transform and depth.
  function specimen(c,i){
    return source(c,'egg'+i,354,300,q=>{
      const img=q.createImageData(354,300),data=img.data;
      const [rx,ry,pinch,tilt,base]=[
        [51,40,.115,.118,[119,209,215]],[53,37,.055,.133,[57,72,61]],
        [48,35,.23,.14,[190,212,198]],[51,41,.077,.156,[236,216,179]],
        [54,44,.056,.12,[65,189,190]],[50,44,.068,.13,[165,60,45]],
        [54,46,.04,.14,[238,222,198]]
      ][i];
      const seed=Array.from({length:4096},(_,n)=>hash(n+i*800));
      function noise(x,y){
        const a=Math.floor(x),b=Math.floor(y),u=ease(x-a),v=ease(y-b),k=a+61*b;
        return mix(mix(seed[k&4095],seed[k+1&4095],u),mix(seed[k+61&4095],seed[k+62&4095],u),v);
      }
      const freckles=Array.from({length:33},(_,n)=>[hash(n+84)*99-49,hash(n+9)*76-38,hash(n+128)**4*2.7+.3]);
      for(let y=0;y<300;y++)for(let x=0;x<354;x++){
        const X=(x-177)/3,Y=(y-150)/3,u=X/rx,v=(Y+tilt*X)/(ry*(1-pinch*u)),d=1-u*u-v*v;
        if(d<=0)continue;
        const z=Math.sqrt(d),ny=v*rx/(ry*(1-pinch*u)),nx=u+pinch*v*v/(1-pinch*u)+tilt*ny,
          norm=Math.hypot(nx,ny,z),a=nx/norm,b=ny/norm,h=z/norm;
        const key=(-a*.46-b*.62+h*.64),silk=unit(1.05-Math.hypot(a+.43,b+.42)*1.32),
          grain=(seed[(x*101+y*197)&4095]-.5)*(i===1?26:i===6?4:9),
          diffuse=.52+.47*unit(key*.82+.45)+.106*(1-h)+.09*unit(a);
        let spec=22*silk**2+13*unit(-b)+grain,stain=0,paint=[42,30,31];
        if(i===0){
          spec+=14*unit(-a)+17*silk+12*silk**8;
          for(const [px,py,r] of freckles){
            const f=(X-px)**2+(Y-py)**2;
            if(f<(r+1)**2)stain=Math.max(stain,unit((r+.5-Math.sqrt(f))*1.6));
          }
          paint=[41,20,36];
        }else if(i===1){
          stain=.24*noise(X*1.6,Y*1.6);spec+=5*(1-h);
        }else if(i===2||i===3||i===5){
          const xx=X+.15*z*X,yy=Y+.1*z*Y;
          const crust=noise(xx*.08,yy*.08)*.55+noise(xx*.21,yy*.21)*.21+noise(xx*.53,yy*.53)*.16+noise(xx*1.15,yy*1.15)*.08;
          if(i===3){
            stain=unit((crust-.557)*22)*.95+unit((crust-.48)*11)*.05;
            paint=[57,35,26];
          }else if(i===2){
            const patch=unit(1-Math.hypot((X+22)/20,(Y-4)/15));
            stain=unit((crust+.32*patch+.105*unit(-u)-.71)*16);paint=[33,34,32];
          }else{
            stain=unit((crust-.344)*3.25)**2;
            paint=[255,225,182];spec+=38*(silk**44);
          }
        }else if(i===4){
          spec+=27*silk**4+116*silk**34+53*unit(1-Math.hypot(a+.34,b+.32)*10)**4;
        }else spec+=13*silk;
        const k=(y*354+x)*4,reflected=unit(a*.96-b*.24)**2;
        for(let l=0;l<3;l++)data[k+l]=mix(base[l],paint[l],stain)*diffuse+spec+
          [24,17,11][l]*unit(b)**4+[5,10,16][l]*reflected;
        data[k+3]=255*unit(d*55);
      }
      q.putImageData(img,0,0);
    });
  }
  function leaves(){
    const out=[];
    for(let i=0;i<7;i++){
      const delta=i-s.page,d=Math.abs(delta);
      if(d>=3.9)continue;
      // Spread the crossing pair near its change of depth so their printed
      // faces clear each other before exchanging places.
      const reach=d<1?82.6*(1-(1-d)**2.45):103*d-22*d*d+1.6*d**3;
      const x=304+Math.sign(delta)*(reach+11*Math.sin(Math.PI*s.page)**2*unit(d*1.35));
      out.push({i,d,x,y:151+23.4*d,angle:.086*delta,scale:1-.027*d});
    }
    return out.sort((a,b)=>b.d-a.d);
  }
  let printScale;
  function guide(c){
    const hold=holds[3];
    // Cache the small type only at overview size. Set large or magnified
    // captions straight onto the display so they retain native pixel detail.
    const live=s.large||s.focus===3||c.getTransform().a>2,scaleKey=live?0:font(1);
    function printTitle(q,i){
      str(q,'No.  '+pad(i+1),67,-103,6.6,'#675d50',500,'right','Menlo, monospace');
      str(q,birds[i][0],-67,88,11,'#211d19',650);
      const size=Math.min(font(8.7),131/(birds[i][1].length*.52));
      q.font='italic '+size+'px Georgia, serif';q.textAlign='left';q.fillStyle='#6b6154';
      q.fillText(birds[i][1],-67,103);
    }
    if(printScale!==scaleKey){
      printScale=scaleKey;
      birds.forEach((_,i)=>pixelArt.delete('paper'+i));
    }
    for(const {i,d,x,y,angle,scale} of leaves()){
      c.save();c.translate(x,y);c.rotate(angle);
      const zoom=scale*(hold?.type==='leaf'&&hold.j===i&&!reduced?1.021:1);
      c.scale(zoom,zoom);c.globalAlpha=unit(3.92-d)*(1-.66*ease((d-1.6)/1.8));
      const paper=source(c,'paper'+i,392,544,q=>{
        q.scale(2,2);q.translate(98,128);
        q.save();shadow(q,'#49392836',13,8);
        box(q,-78,-116,156,232,8,ramp(q,-116,232,['#cbc1b6','#d9d1c5','#e7e1d7','#ebe6dc']));
        q.restore();q.clip();
        q.save();q.translate(21,46);q.scale(1,.217);
        const penumbra=q.createRadialGradient(0,0,1,7,0,96);
        penumbra.addColorStop(0,'#57413686');penumbra.addColorStop(.7,'#705a494a');penumbra.addColorStop(1,'#69584c00');
        oval(q,0,0,108,105,penumbra);q.restore();
        q.save();q.translate(-8,48);q.scale(1,.21);oval(q,0,0,50,45,field(q,0,0,45,'#46332791','#61473500'));q.restore();
        q.drawImage(specimen(q,i),-64,[11,13,16,10,7,7,4][i]-50,118,100);
        if(!live)printTitle(q,i);
      });
      c.drawImage(paper,-98,-128,196,272);
      if(live)printTitle(c,i);
      c.restore();
    }
    const current=hold?.moved?clamp(Math.round(s.page),0,6):s.egg,compact=small&&s.focus===-1;
    c.save();c.globalAlpha=caption;
    str(c,birds[current][0],304,compact?305:310,12.4,ink(),620,'center');
    str(c,pad(current+1)+' / 07',304,compact?329:327,compact?11.8:8.5,dim(),500,'center','Menlo, monospace');
    c.restore();
    for(const dir of [-1,1]){
      const x=304+dir*81,y=318,r=compact?20:small?17:12,disabled=dir===1?s.egg===6:s.egg===0,
        hovering=hot?.type==='arrow'&&hot.j===dir;
      c.save();c.globalAlpha=disabled?.31:1;
      oval(c,x,y,r,r,s.dark?'#ffffff20':hovering?'#67523b2b':'#6d564410');
      const a=compact?1.64:1;
      path(c,[x-dir*a,y-3.3*a,x+dir*2*a,y,x-dir*a,y+3.3*a],ink(),1.33*a);c.restore();
    }
  }

  // Miniatures are drawn from geometry, including the night lights and salt pan.
  function print(c,i){
    return source(c,'print'+i,354,228,q=>{
      q.scale(3,3);
      const note=i===1||i===6||i===7,leaf=i===3||i===4||i===8;
      const palettes=[['#787aa8','#ebb9cf','#aeb1d1','#7973a1'],['#fff','#f8f6f1'],
        ['#603425','#f19e60','#512019','#24131c'],['#594378','#cdbce6','#e4d7ed'],
        ['#9185a2','#dfd9e8'],['#0c1536','#283fb5','#142f69'],['#fff','#eee'],
        ['#fffefa','#f5f4ed'],['#202517','#a3ac82','#414833'],['#181218','#1e2238','#713822','#15141d'],
        ['#17131f','#281b27'],['#130b17','#2c1334','#121220']];
      box(q,0,0,118,76,6,ramp(q,0,76,palettes[i]));q.clip();
      if(note){
        for(let j=0;j<7;j++)path(q,[7,16+6*j,108-32*hash(i*23+j),16+6*j],'#a096887b',.7);
        if(i===6)for(let j=0;j<5;j++)box(q,7+21*j,42,19,18,3,['#3b51ac','#e0c737','#f56728','#be3195','#2a8e7c'][j]);
      }else if(i===0){
        for(let k=0;k<31;k++){
          const x=hash(k+17)*118,y=34+hash(k+73)*44;
          path(q,[x-9,y+2,x,y,x+12,y+4,x+9,y+6],'#e1d7f358',.7);
        }
        path(q,[0,30,31,29,60,31,93,26,118,27,118,32,0,34],null,0,'#4e4b7f54');
      }else if(i===2){
        for(let k=0;k<4;k++){
          const y=25+12*k;
          const dune=q.createLinearGradient(22,0,104,22);
          dune.addColorStop(0,'#8e452a');dune.addColorStop(.42,'#e1844a');dune.addColorStop(.65,'#653123');dune.addColorStop(1,'#291729');
          q.beginPath();q.moveTo(0,y);
          q.bezierCurveTo(51,y+6,63-k*4,y-22,118,y-5);
          q.lineTo(118,76);q.lineTo(0,76);q.closePath();q.fillStyle=dune;q.fill();
          path(q,[31+k*5,y,70,y-10,118,y-5,118,76,26,y+17],null,0,'#2d161bb2');
        }
        oval(q,8,7,28,28,field(q,9,7,28,'#fff075be','#f79c4f00'));
      }else if(i===4){
        path(q,[54,76,71,51,78,35,78,20,73,4],'#3e4531',1.45);
        for(let j=0;j<7;j++){
          q.save();q.translate(74+j*.78,12+6.6*j);q.rotate((j%2?1:-1)*.65);
          oval(q,0,-10,3.8,13,ramp(q,-27,21,['#829062','#414133']));
          path(q,[0,-22,0,-2],'#bfc17e',.42);q.restore();
        }
      }else if(leaf){
        const herb=i!==3;
        for(let n=0;n<(herb?6:1);n++){
          q.save();q.translate(herb?16+n*17:51,herb?27+23*hash(n):25);q.rotate((n-3)*.25);
          if(herb){
            const r=11+hash(n)*7;
            oval(q,0,0,r,34,ramp(q,-34,68,['#c8d6a5','#54613c','#263627']));
            for(let j=-5;j<=5;j++)path(q,[-r*.87,j*4-7,0,j*4,r*.87,j*4-7],'#c1c69685',.6);
            path(q,[0,-31,0,35],'#d3d9b3ba',.87);
          }else{
            for(let j=0;j<5;j++){q.rotate(tau/5);oval(q,0,-12,8.5,12,field(q,0,-15,14,'#9166b9','#331848'));}
            oval(q,0,0,3.8,3.8,'#edd067');
          }
          q.restore();
        }
      }else if(i===10){
        oval(q,13,44,6,6,'#dd8266');path(q,[11,41,16,44,11,47],null,0,'#38252a');
        for(let j=0;j<66;j++){const h=2+hash(j+50)*7;path(q,[23+j*1.3,44-h,23+j*1.3,44+h],'#cd927aac',.72);}
      }else{
        for(let k=0;k<44;k++){
          const x=hash(k+25)*118,y=i===11?hash(k+81)*33:29+hash(k+80)*23;
          const color=(i===11?['#ff6ab7','#f33182','#49b1da']:['#ffc13a','#df6337','#97b1e2'])[k%3];
          q.fillStyle='#16141aac';q.fillRect(x,y,5,50);
          q.fillStyle=color;q.fillRect(x,y,.9,i===11?18:2);q.fillRect(x,80-y,.45,10);
          oval(q,x,y,10,12,field(q,x,y,12,color+'93',color+'00'));
        }
      }
      label(q,names[i],6,8,6.6,note?'#2a2430':'#fff',700);
      label(q,'0'+(i+1)+'   /   '+(note?'A4':'35 mm'),112,8,4.6,note?'#716363':'#fff',500,'right');
    });
  }
  function filePose(j,id){
    const hold=holds[2];
    const files=s.files[j],i=files.indexOf(id),rank=files.length-1-i,n=files.length-1;
    const spread=opening[j],u=2*i/n-1,lock=s.locked&&j===1;
    const action=hold?.type==='paper'&&hold.j===j&&hold.id===id;
    const lift=(action||hot?.id===id&&hot.type==='paper')&&!lock&&!reduced;
    const show=liftId===id?coverLift:0,dx=action&&hold.moved?clamp(hold.dx,-48,48):0;
    const rise=action&&!reduced?ease((time-hold.start)/.24):0;
    const edge=small&&s.focus===-1?(1-j)*7:0;
    return {
      x:u*spread*(n*6.8+9)+dx+edge*spread,
      y:mix(lock?-39:-51-Math.min(2,rank)*5.5,-100+rank*5-6*(1-u*u),spread)
        -(lift?8:0)-show*18-rise*17+(action&&hold.moved?clamp(hold.dy,-36,12):0),
      a:u*spread*(.135+.022*n)*(1-.84*rise)+dx*.003
    };
  }
  function album(c){
    const hold=holds[2];
    for(const [j,[cx,cy]] of pockets.entries()){
      const night=j===2,pale=j===1,lock=pale&&s.locked,spread=opening[j],files=s.files[j];
      c.save();c.translate(cx,cy);
      const back=ramp(c,-110,110,night?['#764323','#211223','#120c16']:
        pale?['#f5f6fd','#d8dfee','#e8e8f5']:['#d39b77','#5e2a36','#e6c6d0']);
      c.save();shadow(c,'#472d4538',14,8);
      c.beginPath();c.moveTo(-69,-103);c.quadraticCurveTo(-69,-111,-61,-111);
      c.lineTo(-22,-111);c.bezierCurveTo(-14,-111,-14,-102,-6,-102);
      c.lineTo(62,-102);c.quadraticCurveTo(69,-102,69,-94);
      c.lineTo(69,-9);c.quadraticCurveTo(69,0,61,0);c.lineTo(-61,0);c.quadraticCurveTo(-69,0,-69,-9);
      c.closePath();c.fillStyle=back;c.fill();c.restore();
      c.save();c.clip();
      for(let i=0;i<4;i++)path(c,[-89+i*15,-86,-54+i*15,-121],pale?'#e7ebfa':'#ffedd780',4);
      c.restore();
      // Locking removes the prints from the visible stack immediately. The
      // decorative spine is independent of the selected cover.
      if(lock){
        box(c,-51,-74,100,10,3,'#211d42');
      }
      function paper(id,reveal){
        const pose=sheet[id];
        c.save();c.translate(pose.x,pose.y);c.rotate(pose.a);
        if(pose.drop<1)c.globalAlpha=ease(pose.drop/.34);
        if(reveal<1){c.beginPath();c.rect(-60,-39,120,78*reveal);c.clip();}
        shadow(c,'#1007214d',6,2);
        const pic=print(c,id);
        c.drawImage(pic,-59,-38,118,76);c.shadowColor='transparent';
        box(c,-59,-38,118,76,6,null,'#ffffff8e',.86);
        c.restore();
      }
      if(!lock){
        for(const id of files)paper(id,1);
        // A picked sheet clears the next edge progressively while it rises.
        if(hold?.type==='paper'&&hold.j===j&&hold.id!==files.at(-1)&&!reduced)
          paper(hold.id,ease((time-hold.start-.05)/.21));
      }
      // The clear lip occludes the lower portion of every print, including the
      // raised one. Frost tint comes from the current cover and the pocket depth.
      const front=files.at(sheet[files.at(-1)].drop<.4?-2:-1),tint=['#958fc1','#f6e5d7','#bc7964','#b897eb','#9f99b2','#6e7eee','#ebe7d8',
        '#f3eddd','#8eaa6c','#b05c32','#a45f3a','#9f376c'][front];
      c.save();c.translate(0,-spread*2);c.scale(1+spread*.035,1);
      c.beginPath();c.moveTo(-69,-61);c.quadraticCurveTo(-69,-69,-61,-69);
      c.lineTo(-9,-69);c.bezierCurveTo(-1,-69,-2,-78,9,-78);
      c.lineTo(61,-78);c.quadraticCurveTo(69,-78,69,-70);c.lineTo(69,-8);
      c.quadraticCurveTo(69,0,61,0);c.lineTo(-61,0);c.quadraticCurveTo(-69,0,-69,-8);c.closePath();
      c.save();shadow(c,'#35162f3f',7,3);c.fillStyle=ramp(c,-78,81,night?['#37162af0','#25101b','#120c18']:
        pale?['#e1e2e8fa','#fbfafc','#efeff5']:['#cfb9c9f8','#f4e3e3','#e9d8df']);c.fill();c.restore();
      c.save();c.clip();
      if(!lock){
        c.fillStyle=field(c,-12,-67,67,tint+(night?'a8':'bd'),tint+'00');c.fillRect(-75,-79,150,84);
        c.fillStyle=field(c,52,-59,52,night?'#5c315187':'#fffefdc9','#ffffff00');c.fillRect(-75,-80,150,86);
      }
      c.fillStyle=ramp(c,-81,33,['#ffffff43','#ffffff00']);c.fillRect(-70,-81,140,34);
      c.restore();c.lineWidth=.85;c.strokeStyle='#ffffffb3';c.stroke();c.restore();
      const col=night?'#fff5fb':'#261d25';
      str(c,folders[j],night?59:-58,night?-52:-24,10.3,col,680,night?'right':'left');
      str(c,lock?'已锁定':files.length+' 项',night?59:-58,night?-39:-12,7.8,night?'#ddc6dd':'#645563',500,night?'right':'left');
      if(!night){
        const disabled=!pale&&files.length===5,dark=!pale||lock;
        c.save();c.translate(50,-20);
        const zoom=hold?.type==='badge'&&hold.j===j?.91:hot?.type==='badge'&&hot.j===j?1.12:1;
        c.scale(zoom,zoom);shadow(c,'#2f1e3e3d',5,3);
        box(c,-12,-12,24,24,7,disabled?'#686171':dark?ramp(c,-12,24,['#403442','#0a0710']):'#fff','#ffffff8c',.75);
        c.shadowColor='transparent';
        const k=dark?'#fffceb':'#3e3346';
        if(pale){
          box(c,-3.8,0,7.6,6,1.3,null,k,1.15);
          c.beginPath();c.arc(lock?0:1,-1.7,2.85,Math.PI,0);c.lineTo(lock?2.85:5,lock?0:-2);c.strokeStyle=k;c.stroke();
          path(c,[0,2,0,3.4],k,1.2);
        }else if(disabled)path(c,[-4,0,-1,3,4,-3],k,1.35);
        else{path(c,[-4,0,4,0],k,1.15);path(c,[0,-4,0,4],k,1.15);}
        c.restore();
      }
      c.restore();
    }
  }

  const titles=['烘焙日记','八杯水','磨砂档案','鸟蛋图鉴'];
  function draw(c){
    // mount() keeps the backing store. Repaint only a panel whose visible
    // pose changed, including hover events on a paused sample.
    const style=[s.focus,s.large,s.dark,!!history.length,c.canvas.width,c.canvas.height].join('/');
    const fresh=painted!==c||style!==previousStyle;
    painted=c;previousStyle=style;c.save();
    if(fresh){c.fillStyle='#0c090b';c.fillRect(0,0,w,h);}
    let changed=false;
    const stamps=[
      [Math.floor(motion*18),s.door,s.vent,s.loaves,s.running,s.speed,Math.floor(s.proof/3),Math.round(s.temp),
        Math.round(s.steam),...s.starter.map(a=>Math.round(a*6)),holds[0]?.dx,holds[0]?.dy,
        hot?.type==='tile'?hot.x:0,hot?.type==='tile'?hot.y:0],
      [Math.floor(motion*(s.flow||wave>.12||splash?60:24)),cupReading(),s.flow,Math.round(s.level*50),splashX],
      [s.locked,s.open,holds[2]?.type==='paper'?unit((time-holds[2].start)/.3):0,...s.files,...sheet.map(p=>p.x===undefined?'':Math.round(p.x*8)+'/'+Math.round(p.y*8)+'/'+Math.round(p.a*480))],
      [s.egg,Math.round(s.page*1250),Math.round(caption*45)]
    ];
    const colors=s.dark?
      [['#302a25','#211e1a'],['#492f30','#2c1e22'],['#35343c','#252329'],['#373532','#282622']]:
      [['#f1e9dd','#e9dcc6'],['#feefe5','#f9e3d6'],['#fff','#eae7e5'],['#f5f2ee','#ebe8e2']];
    for(const {i,x,y,W,H,z,ox,oy} of views){
      if(s.focus!==-1&&s.focus!==i)continue;
      const over=hot?.panel===i?hot:null;
      const stamp=stamps[i].concat(over?.type,over?.j,over?.id,holds[i]?.type,holds[i]?.j,
        warningPanel===i&&warn>0?s.message+Math.ceil(unit(warn*6)*8):'').join(',');
      if(!fresh&&stamp===paintedPanels[i])continue;
      paintedPanels[i]=stamp;changed=true;
      c.save();c.beginPath();c.rect(x,y,W,H);c.clip();
      const [a,b]=colors[i];
      c.fillStyle=field(c,x+W*.5,y+H*.36,W*.53+H*.38,a,b);c.fillRect(x,y,W,H);
      c.save();c.translate(ox,oy);c.scale(z,z);[bake,drink,album,guide][i](c);c.restore();
      if(s.focus===-1&&(small||hot?.panel===i)){
        const M=x+W-(small?16:23),N=y+(small?16:23);
        c.save();c.globalAlpha=hot?.type==='focus'?.94:.54;
        oval(c,M,N,small?13:14,small?13:14,s.dark?'#0008':'#fff9');
        for(const dir of [-1,1]){
          c.save();c.translate(M,N);c.scale(dir,dir);
          path(c,[.8,-5,5,-5,5,-.8],ink(),1.25);
          path(c,[5,-5,1.3,-1.3],ink(),1.26);c.restore();
        }
        c.restore();
      }
      if(warn>0&&i===warningPanel){
        c.save();c.globalAlpha=reduced?1:unit(warn*6);
        const size=small?12:14,width=Math.min(W-8,size*s.message.length+28);
        const Y=s.focus!==-1?80:y+(small?22:20);
        box(c,x+(W-width)/2,Y-14,width,28,14,'#291e20ee');
        label(c,s.message,x+W/2,Y,size,'#fff6ea',600,'center');c.restore();
      }
      c.restore();
    }
    if(s.focus!==-1&&changed){
      label(c,'‹  总览',26,37,small?16:18,ink(),620);
      label(c,titles[s.focus],small?114:135,37,small?16:19,ink(),720);
      for(const [j,l] of ['撤销',s.large?'标准字':'大字',s.dark?'浅色':'深色'].entries()){
        const x=w-172+60*j;
        c.save();
        if(!j&&!history.length)c.globalAlpha=.41;
        box(c,x-27,19,54,36,18,s.dark?'#ffffff1d':'#fff9');
        label(c,l,x,37,14,ink(),600,'center');c.restore();
      }
      const tip=[
        '点按仪表操作，横拖调整出炉量或醒发时间',
        '点 + 记一杯，点回退键撤回，也可以上下拖水位',
        '点袋口展开，轻点露出的图卡换封面',
        '拖动或点两侧翻页，点箭头逐张查看'
      ][s.focus];
      label(c,tip,w/2,h-37,small?14:16,ink(),540,'center');
    }
    c.restore();
  }

  // A corner opens the same controls at reading size, without remounting them.
  function hit(p){
    if(!p)return null;
    const v=s.focus<0?views.find(v=>p.x>=v.x&&p.x<v.x+v.W&&p.y>=v.y&&p.y<v.y+v.H):views[s.focus];
    if(!v)return null;
    const {i,z}=v,x=(p.x-v.ox)/z,y=(p.y-v.oy)/z;
    const on=(type,j,id)=>({panel:i,type,j,id,x,y});
    if(s.focus===-1){
      if(p.x>=v.x+v.W-41&&p.y<v.y+40)return on('focus',i);
    }else if(p.y<62){
      if(p.x<95)return on('focus',-1);
      if(p.x>w-202&&p.x<w-22)return on('style',Math.floor((p.x-w+202)/60));
      return on('idle');
    }
    if(i===0){
      for(const [j,[a,b]] of tiles.entries()){
        if(x>=a&&x<a+(j===3?277:133)&&y>=b&&y<b+134){
          if(j===3&&x>a+223&&y<b+34)return on('speed');
          return on('tile',j,j===1?clamp(Math.floor((x-a-6)/28),0,3):undefined);
        }
      }
    }
    if(i===1){
      const X=x-179,Y=y-24;
      if(Y>281-Math.max(23,22/z)&&Y<308+11/z&&X>112&&X<244)return on('cup',X<162?-1:1);
      if(X>=0&&X<=242&&Y>=0&&Y<309){
        if(X>=170&&Y<87)return on('cup',1);
        if(X<26&&Y>=77&&Y<=260)return on('mark',8-Math.floor((Y-78)/22.6));
        return on('water');
      }
    }
    if(i===2){
      for(const [j,[a,b]] of pockets.entries()){
        const X=x-a,Y=y-b;
        if(j!==2&&Math.abs(X-50)<Math.max(20,22/z)&&Math.abs(Y+20)<Math.max(22,22/z))
          return on('badge',j);
        if(Math.abs(X)<72&&Y>-72&&Y<6)return on('pocket',j);
      }
      for(const [j,[a,b]] of pockets.entries()){
        const X=x-a,Y=y-b;
        if(s.open===j&&!(j===1&&s.locked)){
          for(const id of s.files[j].slice().reverse()){
            const q=sheet[id],u=X-q.x,v=Y-q.y;
            if(Math.abs(u*Math.cos(q.a)+v*Math.sin(q.a))<=60&&Math.abs(v*Math.cos(q.a)-u*Math.sin(q.a))<=39)
              return on('paper',j,id);
          }
        }
        if(Math.abs(X)<71&&Y>=-112&&Y<0)return on('pocket',j);
      }
    }
    if(i===3){
      for(const d of [-1,1])if(Math.abs(x-304-81*d)<Math.max(25,24/z)&&Math.abs(y-318)<Math.max(24,22/z))return on('arrow',d);
      for(const card of leaves().reverse()){
        const a=x-card.x,b=y-card.y;
        if(Math.abs(a*Math.cos(card.angle)+b*Math.sin(card.angle))<=78*card.scale&&
           Math.abs(b*Math.cos(card.angle)-a*Math.sin(card.angle))<=116*card.scale)return on('leaf',card.i);
      }
    }
    if(i===2&&s.open!==-1)return on('close');
    return on('focus',s.focus===-1?i:-1);
  }
  function changeEgg(page,record=true){
    if(page<0||page>6){
      notice(3,page<0?'已经是第一张':'已经是最后一张');
      if(!reduced)pageV=page<0?-5:5;
      return;
    }
    const before=s.egg;
    if(before!==page&&record)remember(3,()=>changeEgg(before,false));
    s.egg=page;
    if(reduced){s.page=page;pageV=0;}
    else if(before!==page)caption=0;
  }
  function setWater(value,record=true,dragged=false){
    const from=s.glasses;
    if(value>8||value<0){
      beforePour=from;notice(1,value<0?'还没有饮水记录':'八杯已满');return;
    }
    if(from===value&&!dragged)return;
    if(record&&value!==from)remember(1,()=>setWater(from,false));
    // Repeated taps still give immediate feedback, including a full cup.
    beforePour=s.flow>0&&phase<.36?value:from;
    s.glasses=value;
    if(reduced||dragged){
      if(reduced)s.level=value;
      s.flow=0;return;
    }
    s.flow=Math.sign(value-from);volume=s.level;phase=0;
  }
  function toggleFolder(j){
    if(j===1&&s.locked){notice(2,'校样已锁定 · 点锁打开');return;}
    s.open=s.open===j?-1:j;
  }
  function selectFile(j,id){
    const files=s.files[j],prior=files.slice();
    if(j===1&&s.locked)return;
    if(files.at(-1)!==id){
      remember(2,()=>{s.files[j]=prior;});
      files.splice(files.indexOf(id),1);files.push(id);
    }
    liftId=id;coverLift=reduced?0:1;
  }
  function badge(j){
    if(j===0){
      const list=s.files[0];
      if(list.length===5){notice(2,'采集夹已满 · 可撤销添加');return;}
      const before=list.slice(),id=list.length;
      remember(2,()=>{s.files[0]=before;});
      list.push(id);s.open=0;sheet[id].drop=reduced?1:0;
    }else{
      const before=s.locked;
      remember(2,()=>{s.locked=before;if(before&&s.open===1)s.open=-1;});
      s.locked=!before;
      if(s.open===1)s.open=-1;
    }
  }
  function change(key,value,i=0){
    const old=s[key];
    if(old!==value){remember(i,()=>{s[key]=old;});s[key]=value;}
  }
  function activate({type,j,id,panel,x}){
    warn=0;s.message='';
    if(type==='tile'){
      if(j===0){
        if(s.loaves>=180)notice(0,'出炉量已达目标，向左拖可调低');
        else change('loaves',s.loaves+1);
      }
      if(j===1){
        const old=s.starter[id];
        remember(0,()=>{s.starter[id]=old;});s.starter[id]=1;
      }
      if(j===2)change('door',!s.door);
      if(j===3){
        if(!s.proof){s.proof=1080;s.running=true;}
        else change('running',!s.running);
      }
      if(j===4)change('vent',!s.vent);
    }
    if(type==='speed')change('speed',s.speed===1?45:1);
    if(type==='cup')setWater(s.glasses+j);
    if(type==='mark')setWater(clamp(j,0,8));
    if(type==='water'){splashX=x-179;splash=reduced?0:1;}
    if(type==='arrow')changeEgg(s.egg+j);
    if(type==='leaf'){
      if(j!==s.egg)changeEgg(j);
      else if(s.focus===-1)focus(3);
      else changeEgg(s.egg===6?5:s.egg+1);
    }
    if(type==='badge')badge(j);
    if(type==='pocket')toggleFolder(j);
    if(type==='paper')selectFile(j,id);
    if(type==='close')s.open=-1;
    if(type==='focus')focus(j);
    if(type==='style'){
      if(j===0)undo();
      if(j===1)s.large=!s.large;
      if(j===2)s.dark=!s.dark;
    }
    syncSheets(0);return true;
  }
  function down(p){
    const h=hit(p);
    if(!h||holds[h.panel]||holds.some(a=>a?.pointer===p.id))return false;
    hot=null;
    holds[h.panel]={...h,pointer:p.id,sx:p.x,sy:p.y,dx:0,dy:0,start:time,elapsed:time,v:0,moved:false,
      initial:h.type==='leaf'?s.page:h.type==='tile'?h.j===0?s.loaves:s.proof:s.level};
    return true;
  }
  function move(p){
    const a=holds.find(t=>t?.pointer===p.id);
    if(!a)return false;
    const z=views[a.panel].z,dx=(p.x-a.sx)/z,dy=(p.y-a.sy)/z;
    if(!a.moved&&Math.hypot(dx,dy)*z<5)return false;
    a.moved=true;
    const dt=time-a.elapsed;
    if(dt>0)a.v=mix(a.v,clamp((dx-a.dx)/dt,-1200,1200),.55);
    a.dx=dx;a.dy=dy;a.elapsed=time;
    if(a.type==='leaf'){
      const target=a.initial-dx/(small&&s.focus===-1?98:136);
      const pose=clamp(target,0,6)+clamp(target-clamp(target,0,6),-.75,.75)*.19;
      // Track the finger immediately on pickup. Between later pointer samples
      // the deck closes the remaining gap on animation frames.
      s.page=a.aim===undefined||reduced?pose:mix(s.page,pose,.35);
      a.aim=pose;pageV=0;
    }
    if(a.type==='tile'&&a.j===0)s.loaves=clamp(a.initial+Math.round(dx/3),0,180);
    if(a.type==='tile'&&a.j===3)s.proof=clamp(a.initial+Math.round(dx*4.15),0,1080);
    if(a.type==='water'||a.type==='mark'){
      // Relative displacement preserves the count at pickup even when the
      // fingertip lands a little below a moving or partially filled waterline.
      const next=clamp(s.glasses-dy/22,0,8);
      if(!reduced&&next!==s.level){
        splashX=clamp(a.x+dx-179,0,242);splash=.58;wave=Math.max(.56,wave);
      }
      s.level=next;
    }
    syncSheets(0);return true;
  }
  function up(p,cancelled=false){
    const a=holds.find(t=>t?.pointer===p.id);
    if(!a)return false;
    if(!cancelled&&p.x!==undefined)move(p);
    holds[a.panel]=null;
    if(!a.moved)return cancelled?true:activate(a);
    if(a.type==='leaf'){
      const projected=a.aim-(time-a.elapsed<.1?a.v*.00074:0);
      if(!cancelled)changeEgg(clamp(Math.round(projected),0,6));
      if(reduced)s.page=s.egg;
    }
    if(a.type==='tile'&&(a.j===0||a.j===3)){
      const key=a.j===0?'loaves':'proof';
      if(cancelled)s[key]=a.initial;
      else if(a.initial!==s[key])remember(0,()=>{s[key]=a.initial;});
    }
    if(a.type==='water'||a.type==='mark'){
      if(cancelled)s.level=a.initial;
      else setWater(Math.round(s.level),true,true);
    }
    if(!cancelled&&a.type==='pocket'){
      if(a.j===1&&s.locked)notice(2,'校样已锁定 · 点锁打开');
      else if(a.dy<-18)s.open=a.j;
      else if(a.dy>18&&s.open===a.j)s.open=-1;
    }
    if(!cancelled&&a.type==='paper'){
      if(a.dy>43)s.open=-1;
      else selectFile(a.j,a.id);
    }
    syncSheets(0);return true;
  }
  function blur(){
    for(const h of holds)if(h)up({id:h.pointer},true);
    hot=null;return true;
  }
  function key(k,repeat,e){
    if(e?.metaKey||e?.ctrlKey||e?.altKey)return false;
    const t=k.toLowerCase();
    if(!['0','1','2','3','4','escape','arrowleft','arrowright','+','=','-','z','i','l','a','t',' ','f','p','n'].includes(t))return false;
    if(repeat&&!t.startsWith('arrow'))return true;
    const cancel=holds.some(Boolean);
    blur();s.message='';warn=0;
    if(t==='escape'){
      if(cancel)return true;
      if(s.focus!==-1)focus(-1);
      else s.open=-1;
    }else if(/^[0-4]$/.test(t))focus(Number(t)-1);
    else if(t==='arrowleft'||t==='arrowright')changeEgg(s.egg+(t==='arrowleft'?-1:1));
    else if(t==='+'||t==='='||t==='-')setWater(s.glasses+(t==='-'?-1:1));
    else if(t==='z')undo();
    else if(t==='a')s.large=!s.large;
    else if(t==='t')s.dark=!s.dark;
    else if(t==='i')badge(0);
    else if(t==='l')badge(1);
    else if(t===' ')activate({type:'tile',j:3});
    else toggleFolder(['f','p','n'].indexOf(t));
    syncSheets(0);return true;
  }

  function syncSheets(dt){
    const hold=holds[2];
    const advance=reduced?1:1-Math.exp(-dt*18);
    for(const [j,files] of s.files.entries()){
      const drag=hold?.type==='pocket'&&hold.j===j&&hold.moved&&!(s.locked&&j===1);
      const target=drag?unit(Number(s.open===j)-hold.dy/58):Number(s.open===j);
      opening[j]=mix(opening[j],target,advance);
      for(const id of files){
        const p=sheet[id],to=filePose(j,id);
        const step=reduced||hold?.type==='paper'&&hold.id===id&&hold.moved?1:
          1-Math.exp(-dt*(18+files.indexOf(id)*2));
        if(p.x===undefined)Object.assign(p,to);
        if(p.drop<1){
          // An added print falls from above the fan, seats behind the lip
          // and rebounds. A picked print can be taken over during the fall.
          if(hold?.type==='paper'&&hold.id===id)p.drop=1;
          else{
            const v=views[2],top=(v.y+(s.focus===2?65:0)-v.oy)/v.z-pockets[j][1]+50;
            const t=p.drop=unit(p.drop+dt/.46);
            p.x=mix(13,to.x,ease(t/.68));p.a=mix(.16,to.a,ease(t/.68));
            p.y=mix(Math.max(-213,top),to.y,1-(1-unit(t/.51))**1.8)
              +17*ease(t/.51)*(1-ease((t-.51)/.49));
            continue;
          }
        }
        p.x=mix(p.x,to.x,step);p.y=mix(p.y,to.y,step);p.a=mix(p.a,to.a,step);
      }
    }
  }
  function tick(dt){
    time+=dt;if(!reduced)motion+=dt;
    if(warn>0){warn-=dt;if(warn<=0)s.message='';}
    if(s.running&&!(holds[0]?.type==='tile'&&holds[0].j===3)){
      s.proof=Math.max(0,s.proof-dt*s.speed);
      if(!s.proof)s.running=false;
    }
    for(let i=0;i<4;i++)s.starter[i]=Math.min(17,s.starter[i]+dt*steps[i]*1.93);
    const target=s.door?223:233+Math.cos(motion*1.6);
    s.temp=mix(s.temp,target,1-Math.exp(-dt*(s.door?2.45:.9)));
    s.steam=mix(s.steam,s.vent?37:s.door?62:64,1-Math.exp(-dt*.85));
    const turn=holds[3];
    if(turn?.type==='leaf'&&turn.moved){
      s.page=mix(s.page,turn.aim,1-Math.exp(-dt*39));
    }else{
      for(let remain=dt;remain>0;remain-=1/120){
        const d=Math.min(remain,1/120);
        pageV+=((s.egg-s.page)*264-pageV*26)*d;s.page+=pageV*d;
      }
    }
    caption=unit(caption+dt*2.7);coverLift=unit(coverLift-dt*2.7);
    syncSheets(dt);
    if(!draggingWater()){
      phase+=dt;
      if(s.flow){
        const fill=s.flow>0?ease((phase-.26)/.72):ease((phase-.23)/.65);
        s.level=mix(volume,s.glasses,fill);
        if(phase>.27)wave=Math.min(1,wave+dt*4);
        if(phase>1.46){s.flow=0;s.level=s.glasses;}
      }else if(s.level!==s.glasses){
        // A dragged level only settles to the nearest stop on release.
        s.level=mix(s.level,s.glasses,1-Math.exp(-dt*24));
        if(Math.abs(s.glasses-s.level)<.005)s.level=s.glasses;
      }
    }
    if(!s.flow||draggingWater())wave*=Math.exp(-dt*.84);
    splash=unit(splash-dt*1.5);
    return true;
  }
  function describe(){
    return '出炉 '+s.loaves+' 个，炉温 '+Math.round(s.temp)+' °C，'+(s.door?'开门':'关门')+
      '，醒发 '+clock()+(s.running?' 计时中':' 已停')+'，蒸汽 '+Math.round(s.steam)+'%。饮水 '+
      cupReading()+' / 8。'+folders.map((name,i)=>name+(i===1&&s.locked?'已锁':(s.open===i?'展开':'')+
        s.files[i].length+' 项，封面'+names[s.files[i].at(-1)])).join('。')+
      '。图鉴 '+(s.egg+1)+' / 7，'+birds[s.egg][0]+'。'+(s.dark?'深色':'浅色')+(s.large?'大字。':'。')+s.message;
  }
  // All demo gestures are expressed in local coordinates and go through the
  // same hit test and pointer capture as manual input on either layout.
  function point(i,x,y){
    const v=views[i];return {x:v.ox+x*v.z,y:v.oy+y*v.z,id:i===3?2:1};
  }
  function replay(f){
    function tap(i,x,y){
      const p=point(i,x,y);down(p);up(p);
    }
    function drag(i,start,frames,x,y,X,Y){
      if(f<start||f>start+frames)return;
      const t=ease((f-start)/frames),p=point(i,mix(x,X,t),mix(y,Y,t));
      if(!t)down(p);else move(p);
      if(t===1)up(p);
    }
    if([45,131,219,308,397,714,801,889,978,1067].includes(f))tap(1,376,305);
    if([546,1216].includes(f))tap(1,320,305);
    drag(1,631,29,279,139,279,235);
    if([108,139,254,750,788,907].includes(f))tap(0,141,111);
    if([226,321,881,984].includes(f))tap(0,438,100);
    drag(0,325,16,130,263,193,263);
    if([59,106,158,210,265,307,679,732,789,835,1011,1047,1084,1126,1165,1208].includes(f))tap(3,385,318);
    const distance=small?98:136;
    drag(3,347,32,271,151,271+distance*2,151);
    drag(3,441,30,270,151,270+distance*2,151);
    drag(3,509,25,270,151,270+distance,151);
    drag(3,563,23,270,151,270+distance,151);
    drag(3,856,35,270,151,270+distance*2,151);
    drag(3,907,35,270,151,270+distance*2,151);
    drag(3,1236,27,270,151,270+distance,151);
    drag(3,1320,34,270,151,270+distance*2,151);
    drag(3,1398,29,270,151,270+distance*2,151);
    if([230,586].includes(f))tap(2,118,232);
    drag(2,344,43,47,158,85,129);
    if([456,502].includes(f))tap(2,170,242);
    if(f===694)tap(2,299,230);
    drag(2,755,31,261,135,291,113);
    if(f===866)tap(2,351,242);
    if(f===1000||f===1323)tap(2,485,227);
    drag(2,1118,46,433,143,462,125);
    return f>=1454;
  }
  layout();syncSheets(0);
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,down,move,up,
    hover(p){hot=hit(p);return true;},blur,key,tick,describe,replay};
}
