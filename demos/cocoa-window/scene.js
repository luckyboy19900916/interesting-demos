'use strict';

function createWindowScene(canvas, smooth) {
  const screen = canvas.getContext('2d',{alpha:false});
  const layer = (w,h) => {
    const c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    return c.getContext('2d');
  };
  // 每张插画独立标定。雪和灯光沿窗框内缘裁切，绕开熊和杯子。
  const portrait = {
    home:[552,877], lamp:[300,550], pool:[368,1128], heartScale:.76,
    cup:[422,1319], rim:1294, bear:[306,1270], size:[60,81],
    sky:new Path2D(`
      M100 282H883V1318H465L460 1302L447 1298V1289H397V1318H358
      L350 1281L325 1254Q343 1243 339 1221
      C359 1211 342 1178 322 1199Q304 1187 284 1198
      C269 1176 244 1209 268 1221Q262 1240 281 1254L251 1302V1318H100Z
      M942 282H998V1318H942Z`)
  };
  const landscape = {
    home:[908,379], lamp:[369,191], pool:[522,551], heartScale:1,
    cup:[541,662], rim:628, bear:[381,597], size:[88,110],
    sky:new Path2D(`
      M124 71H1372V674H598L593 638L574 635V623H508V674H474V636H445
      L410 581Q436 565 428 531
      C455 514 426 470 400 500Q377 490 356 499
      C335 471 300 513 328 531Q320 562 343 578L312 636H293V674H124Z
      M1425 70H1507V674H1425Z`)
  };
  let layout, targets;
  const pi = Math.PI;
  const clamp = v => Math.min(1,Math.max(0,v));
  function ease(v) { v = clamp(v); return v*v*(3-2*v); }
  let seed = 817;
  const random = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  let ctx, room, lit, scale, left, top, dots;
  const project = (x,y) => [left+x*scale,top+y*scale];

  function ellipse(g,x,y,w,h,color) {
    g.beginPath();
    g.ellipse(x,y,w,h,0,0,2*pi);
    g.fillStyle = color;
    g.fill();
  }
  function glow(g,x,y,w,h,color) {
    g.save();
    g.translate(x,y);
    g.scale(w,h);
    const k = g.createRadialGradient(0,0,0,0,0,1);
    k.addColorStop(0,color);
    k.addColorStop(1,color.slice(0,7)+'00');
    g.fillStyle = k;
    g.fillRect(-1,-1,2,2);
    g.restore();
  }

  function lamp(g) {
    const [x,y] = layout.lamp;
    const dx = layout.pool[0]-x, dy = layout.pool[1]-y;
    g.save();
    g.clip(layout.sky);
    g.translate(x,y);
    // 灯下的雪雾逐渐散开，避开窗台上的熊和杯子。
    for (let i=0; i<14; i++) {
      const p = i/14;
      const alpha = Math.round(63*(1-p)**1.5).toString(16).padStart(2,'0');
      glow(g,dx*p,dy*p,36+p*dy*.38,dy*.2,'#ffc870'+alpha);
    }
    glow(g,0,5,119,130,'#ffb85388');
    glow(g,0,1,56,54,'#ffd17bee');
    g.rotate(-.1);
    ellipse(g,0,0,18,4,'#fff6c0');
    g.rotate(.1);
    g.globalCompositeOperation = 'screen';
    glow(g,dx,dy,316,90,'#ffb453a1');
    glow(g,dx,dy,188,48,'#ffe09cd2');
    g.restore();
  }

  // 灯头和窗台间距限制了整幅画能放大的倍数。只在窗框附近放大原画的亮窗，
  // 四周做渐隐过渡，亮窗中心与心形的坐标不变。
  function enlargeWindow(g,art,x,y) {
    const pane = layer(80,112);
    pane.drawImage(art,x-30,y-42,60,84,0,0,80,112);
    pane.globalCompositeOperation = 'destination-in';
    for (const [w,h,fade] of [[80,0,.19],[0,112,.1]]) {
      const edge = pane.createLinearGradient(0,0,w,h);
      edge.addColorStop(0,'#0000');
      edge.addColorStop(fade,'#000');
      edge.addColorStop(1-fade,'#000');
      edge.addColorStop(1,'#0000');
      pane.fillStyle = edge;
      pane.fillRect(0,0,80,112);
    }
    g.drawImage(pane.canvas,x-45,y-63,90,126);
  }

  function warmCup(g) {
    const [x,y] = layout.cup;
    g.save();
    g.translate(x,layout.rim);
    if (layout===landscape) g.scale(1.29,1.33);
    glow(g,0,25,46,46,'#e73d1650');
    glow(g,0,0,41,13,'#ffac5344');
    const rim = g.createLinearGradient(-25,0,25,0);
    rim.addColorStop(0,'#ffb86aca');
    rim.addColorStop(.6,'#fd85404a');
    rim.addColorStop(1,'#f69850ac');
    g.lineWidth = 2.3;
    g.strokeStyle = rim;
    g.beginPath();
    g.ellipse(0,0,24,5,0,0,pi*2);
    g.stroke();
    const side = g.createLinearGradient(0,0,0,y-layout.rim+20);
    side.addColorStop(0,'#ffb069ab');
    side.addColorStop(1,'#f2772600');
    g.strokeStyle = side;
    g.beginPath();
    g.moveTo(-24,0);
    g.lineTo(-23,45);
    g.moveTo(24,9);
    g.bezierCurveTo(44,4,46,32,26,35);
    g.stroke();
    g.restore();
  }

  function warmBear(g) {
    g.save();
    if (layout===landscape) {
      g.translate(378,597);
      g.scale(1.33,1.33);
      g.translate(-303,-1270);
    }
    const outline = new Path2D(`M251 1302 Q256 1273 271 1263 L281 1254
      Q262 1240 268 1221 C244 1209 269 1176 284 1198
      Q304 1187 322 1199 C342 1178 359 1211 339 1221
      Q343 1243 325 1254 Q350 1270 358 1300`);
    const rim = g.createLinearGradient(0,1190,0,1302);
    rim.addColorStop(0,'#ffb25d');
    rim.addColorStop(.68,'#ffa45097');
    rim.addColorStop(1,'#ff9b4600');
    g.strokeStyle = rim;
    g.lineJoin = 'round';
    for (const [width,opacity] of [[18,.06],[8,.12],[2.5,.55]]) {
      g.lineWidth = width;
      g.globalAlpha = opacity;
      g.stroke(outline);
    }
    g.globalAlpha = 1;
    g.save();
    g.clip(outline);
    glow(g,307,1203,59,62,'#ffab5139');
    g.restore();
    // 衣服和后脚单独受光，留住脚下窗台的暗影。
    const feet = layout===portrait
      ? 'L357 1316 C374 1317 373 1346 350 1346 Q307 1353 263 1346 Q243 1338 254 1317 L251 1304'
      : 'Q373 1284 375 1307 Q375 1337 353 1345 Q294 1358 252 1343 Q237 1335 239 1301 Q242 1290 255 1294';
    g.clip(new Path2D(`M276 1263 Q276 1252 291 1254 H320 Q330 1255 329 1264
      Q347 1270 357 1300 ${feet} Q258 1275 276 1263Z`));
    glow(g,339,1279,77,43,'#ffad5530');
    g.globalCompositeOperation = 'screen';
    glow(g,303,1294,91,82,'#ffd49c38');
    for (const x of [253,359]) glow(g,x,1321,36,34,'#ffae6144');
    g.restore();
  }

  // 只在暗部轻提亮度，白雾和动画在这道工序之后绘制。
  function screenPattern() {
    const rank = [0,8,2,10,12,4,14,6,3,11,1,9,15,7,13,5];
    const tile = layer(4,4);
    rank.forEach((n,i) => {
      if (n>=3) return;
      tile.fillStyle = 'rgba(40,47,54,0.0833)';
      tile.fillRect(i%4,i>>2,1,1);
    });
    return ctx.createPattern(tile.canvas,'repeat');
  }

  // 竖屏用底图两侧的原木框围住缩小后的窗景。只在中间的玻璃内画光、雪和雾。
  let pane;
  function finishBackground(g) {
    g.save();
    g.resetTransform();
    g.globalCompositeOperation = 'lighten';
    g.fillStyle = dots;
    g.fillRect(0,0,g.canvas.width,g.canvas.height);
    g.restore();
  }
  function resize(art,wide) {
    layout = wide ? landscape : portrait;
    const [x,y] = layout.home;
    const inHeart = (u,v) => [x+u*layout.heartScale,y+v*layout.heartScale];
    targets = [layout.cup,inHeart(-101,-24),inHeart(104,-29),layout.lamp,layout.home,inHeart(0,129)];
    const w = canvas.clientWidth, h = canvas.clientHeight;
    const dpr = Math.min(3,Math.max(2,window.devicePixelRatio || 1),2600/Math.max(w,h));
    canvas.width = Math.round(w*dpr);
    canvas.height = Math.round(h*dpr);
    const div = smooth ? 1 : 3;
    const cw = Math.round(canvas.width/div), ch = Math.round(canvas.height/div);
    ctx = layer(cw,ch);
    room = layer(cw,ch);
    lit = layer(cw,ch);
    if (wide) {
      const fit = Math.max(w/art.width,h/art.height);
      scale = Math.min(fit,h/645,w/1010);
      const extraX = w-scale*art.width, extraY = h-scale*art.height;
      left = extraX>=0 ? extraX/2 : extraX*.34;
      top = extraY>=0 ? extraY/2 : extraY*.255;
    } else {
      scale = Math.min(w/572,h/1120);
      left = Math.min(w/2-440*scale,w*.07-100*scale);
      top = h/2-870*scale;
    }
    room.fillStyle = '#19171a';
    room.fillRect(0,0,cw,ch);
    for (const g of [room,ctx,lit]) {
      g.setTransform(scale*cw/w,0,0,scale*ch/h,left*cw/w,top*ch/h);
    }
    room.imageSmoothingQuality = 'high';
    room.drawImage(art,0,0);
    pane = null;
    if (!wide) {
      const border = w*.07/scale, start = -left/scale, end = (w-left)/scale;
      room.drawImage(art,55,0,45,art.height,start,0,border,art.height);
      room.drawImage(art,884,0,45,art.height,end-border,0,border,art.height);
      pane = new Path2D();
      pane.rect(start+border,0,end-start-2*border,art.height);
      enlargeWindow(room,art,x,y);
    }
    room.save();
    if (pane) room.clip(pane);
    room.clip(layout.sky);
    const haze = room.createLinearGradient(0,layout.lamp[1]-140,0,layout.pool[1]);
    haze.addColorStop(0,'#57759344');
    haze.addColorStop(.45,'#7b8ea51e');
    haze.addColorStop(1,'#3c658021');
    room.fillStyle = haze;
    room.fillRect(0,0,art.width,art.height);
    glow(room,x,y,58,63,'#ffa53935');
    room.restore();
    warmCup(room);
    warmBear(room);
    if (!wide) {
      room.save();
      room.resetTransform();
      const shade = room.createLinearGradient(0,0,0,ch*.22);
      shade.addColorStop(0,'#101522ba');
      shade.addColorStop(1,'#10152200');
      room.fillStyle = shade;
      room.fillRect(0,0,cw,ch*.22);
      room.restore();
    }
    lit.save();
    lit.resetTransform();
    lit.drawImage(room.canvas,0,0);
    lit.restore();
    lit.save();
    if (pane) lit.clip(pane);
    lamp(lit);
    lit.restore();
    if (!smooth) {
      dots = screenPattern();
      finishBackground(room);
      finishBackground(lit);
    }
    screen.imageSmoothingEnabled = false;
  }
  function present() {
    screen.drawImage(ctx.canvas,0,0,canvas.width,canvas.height);
  }

  const flakes = [];
  for (const [count,size,opacity] of [[420,2,.2],[260,3,.26],[95,4,.36]]) {
    for (let i=0; i<count; i++) {
      flakes.push([random(),random(),size*(.7+random()*.6),opacity*(.55+.45*random()),random()*6]);
    }
  }
  function snow(t,light) {
    ctx.save();
    ctx.clip(layout.sky);
    const [w,h] = layout===landscape ? [1536,680] : [1024,1320];
    const [lx,ly] = layout.lamp;
    for (const [u,v,s,a,phase] of flakes) {
      const x = (u*w+26+20*Math.sin(t*.6+phase)+t*5)%w;
      const y = (v*h+t*(12+7*s))%h;
      if (Math.abs(x-layout.home[0])<24 && Math.abs(y-layout.home[1])<42) continue;
      const warm = light && y>ly && Math.abs(x-lx)<(y-ly)*.38;
      ctx.fillStyle = warm ? '#fff4ba' : '#ebf7ff';
      ctx.globalAlpha = clamp(a*(warm ? 1.4 : 1)*(.88+.12*Math.sin(t*2+phase)));
      ctx.fillRect(x,y,s,s);
    }
    ctx.restore();
  }

  const puff = layer(64,64);
  glow(puff,32,32,32,32,'#ffefdf');
  function wisp(t) {
    ctx.save();
    ctx.translate(layout.cup[0],layout.rim);
    for (let i=0; i<30; i++) {
      const p = (i/30+t*.29)%1;
      const x = (4+8*p)*Math.sin(p*7-t*1.6);
      const r = 4+9*p;
      ctx.globalAlpha = .14*Math.sin(pi*(.09+.91*p));
      ctx.drawImage(puff.canvas,x-r,-90*p-10,2*r,20);
    }
    ctx.restore();
  }
  function steam(t,age) {
    ctx.save();
    const height = layout.rim-layout.home[1];
    const rise = 142+(height-142)*(1-ease((age-1)/3));
    for (let j=0; j<3; j++) {
      for (let k=0; k<25; k++) {
        const p = (k/25+t*.33+j/3)%1;
        const y = layout.rim-p*rise;
        if (layout.rim-y>age*248) continue;
        const drift = ease((layout.rim-y)/height);
        const x = layout.cup[0]+(j-1)*10+(layout.home[0]-layout.cup[0])*drift+Math.sin(p*10-t*2+j)*p*28;
        ctx.globalAlpha = .067*Math.sin(p*pi);
        const w=7+p*26, h=13+p*48;
        ctx.drawImage(puff.canvas,x-w,y-h,w*2,h*2);
      }
    }
    ctx.restore();
  }

  // 窗玻璃上的雾和水珠，擦过的部分露出后面的楼和雪。
  const frost = layer(424,600), glass = layer(424,600), wipe = layer(424,600);
  glow(frost,217,295,258,286,'#e1f5ffb8');
  for (let i=0; i<110; i++) {
    const a = random()*pi*2, r = Math.sqrt(random());
    glow(frost,215+Math.cos(a)*r*158,298+Math.sin(a)*r*172,55+random()*78,103,'#d6f1ff1a');
  }
  glow(wipe,220,295,116,121,'#fffffffa');
  glow(wipe,220,295,86,92,'#ffffffec');
  frost.globalAlpha = 1;
  frost.globalCompositeOperation = 'destination-out';
  frost.drawImage(wipe.canvas,0,0);
  const edge = frost.createLinearGradient(0,0,424,0);
  for (const [x,c] of [[0,'#0000'],[.11,'#000'],[.89,'#000'],[1,'#0000']]) edge.addColorStop(x,c);
  frost.globalCompositeOperation = 'destination-in';
  frost.fillStyle = edge;
  frost.fillRect(0,0,424,600);

  // 从心窝分两笔擦到心尖。亮点和水痕共用同一条曲线。
  function half(sign) {
    const points = [[0,-70]];
    for (const [a,b,c,d,e,f] of [[33,-78,143,-78,143,11],[143,78,54,139,0,199]]) {
      const [x,y] = points.at(-1);
      for (let k=1; k<=60; k++) {
        const t=k/60, u=1-t;
        const bez=(m,n,p,q) => u**3*m+3*u*u*t*n+3*u*t*t*p+t**3*q;
        points.push([bez(x,sign*a,sign*c,sign*e),bez(y,b-70,d-70,f-70)]);
      }
    }
    return points;
  }
  const paths = [half(-1),half(1)];
  let lastTrace = '';
  function trace(a,b) {
    const key = a+','+b;
    if (lastTrace === key) return;
    lastTrace = key;
    glass.clearRect(0,0,424,600);
    glass.save();
    glass.globalAlpha = .72;
    glass.drawImage(frost.canvas,0,0);
    glass.globalAlpha = 1;
    wipe.clearRect(0,0,424,600);
    const path = new Path2D();
    glass.lineCap = glass.lineJoin = 'round';
    for (const [i,end] of [a,b].entries()) {
      if (!end) continue;
      path.moveTo(220,225);
      for (let j=1; j<=end; j++) {
        const [x,y] = paths[i][j];
        path.lineTo(x+220,y+295);
      }
    }
    for (const [width,color] of [[42,'#f5fdff28'],[32,'#f5fdff6f'],[25,'#ffffffe8']]) {
      glass.lineWidth = width;
      glass.strokeStyle = color;
      glass.stroke(path);
    }
    wipe.lineWidth = 17;
    wipe.lineCap = wipe.lineJoin = 'round';
    wipe.stroke(path);
    glass.globalCompositeOperation = 'destination-out';
    glass.drawImage(wipe.canvas,0,0);
    glass.restore();
  }

  // 第一下收回到窗沿，第二下在玻璃上多停一会儿。
  const contact = [25,-13];
  function rabbit(step,age,t) {
    const open = step===5 ? ease(age/.7) : 1;
    if (!open) return;
    const wave = step===5 ? 1 : 1-ease(age/.45);
    let reach = 0, press = 0;
    if (step===6) {
      for (const [i,at] of sound.knocks.far.entries()) {
        const dt = age-at;
        const hold = i===0 ? .14 : .33;
        reach += ease((dt+.24)/.24)*(1-ease((dt-hold)/.18));
        press += ease((dt+.055)/.055)*(1-ease((dt-hold)/.09));
      }
    }
    ctx.save();
    ctx.globalAlpha = open;
    const light = ctx.createLinearGradient(0,-54,0,44);
    light.addColorStop(0,'#ffbd61');
    light.addColorStop(.6,'#ffe6a0');
    light.addColorStop(1,'#ffad4d');
    ctx.fillStyle = '#704333';
    ctx.fillRect(-43,-56,86,104);
    ctx.fillStyle = light;
    ctx.fillRect(-39,-53,78,96);
    ctx.beginPath();
    ctx.rect(-39,-53,78,100);
    ctx.clip();
    const peek = step===5 ? ease((age-.18)/.95) : 1;
    const bob = 89*(1-peek)+1.5*Math.sin(t*3)-reach*4;
    const lean = -6-7*reach;
    ctx.translate(lean,bob);
    const fur = '#66372a';
    ellipse(ctx,0,38,20,24,'#713831');
    ellipse(ctx,-16,41,8,5,fur);
    ctx.save();
    ctx.rotate(-.09+.07*Math.sin(t*2));
    for (const sign of [-1,1]) {
      ctx.save();
      ctx.translate(sign*9,-10);
      ctx.rotate(sign*.22);
      ellipse(ctx,0,-16,7,21,fur);
      ellipse(ctx,0,-17,3,14,'#c97448');
      ctx.restore();
    }
    ellipse(ctx,0,18,19,6,'#ba4930');
    ellipse(ctx,0,0,21,18,fur);
    ellipse(ctx,0,3,18,14,'#e7b579');
    for (const sign of [-1,1]) {
      ellipse(ctx,sign*8,1,2.2,3,'#40261f');
      ellipse(ctx,sign*12,7,3.6,2.4,'#d58258');
    }
    ellipse(ctx,0,6,2.7,2,'#663328');
    ctx.restore();
    const angle = .52+.37*Math.sin(5*t);
    const handX = 17+wave*(25*Math.sin(angle)-3)+reach*(contact[0]-lean-17);
    const handY = 36-wave*(7+25*Math.cos(angle))+reach*(contact[1]-bob-36);
    ctx.beginPath();
    ctx.moveTo(12,30);
    ctx.quadraticCurveTo(24,27-reach*9,handX,handY);
    ctx.lineWidth = 12+reach*3;
    ctx.lineCap = 'round';
    ctx.strokeStyle = '#713831';
    ctx.stroke();
    // 手掌朝向读者，触窗时铺开，露出肉垫。
    const width = 7+reach*3+press*4, height = 9+reach*2+press*3;
    ellipse(ctx,handX,handY,width,height,fur);
    ellipse(ctx,handX,handY,width-3,height-3,press ? '#ffda9b' : '#f3bf80');
    if (press) {
      ctx.globalAlpha = press;
      ellipse(ctx,handX,handY+3,5.6,4.6,'#bc604d');
      for (const dx of [-6,0,6]) ellipse(ctx,handX+dx,handY-(dx ? 3 : 6),2.3,2.5,'#bc604d');
    }
    ctx.restore();
  }
  function mist(step,age) {
    const a = step>2 ? 120 : step===2 ? Math.round(120*ease((age-.17)/2)) : 0;
    const b = step>3 ? 120 : step===3 ? Math.round(120*ease((age-.17)/2)) : 0;
    trace(a,b);
    ctx.save();
    const formed = step===1 ? ease((age-.65)/2.65) : 1;
    ctx.globalAlpha = formed;
    ctx.drawImage(glass.canvas,-220,-295+210*(1-formed));
    ctx.restore();
    if ((step===2 || step===3) && age<2.65) {
      const [x,y] = paths[step-2][step===2 ? a : b];
      ctx.save();
      ctx.globalAlpha = ease(age/.19)*(1-ease((age-2.16)/.48));
      glow(ctx,x,y,37,37,'#ffd488d8');
      ellipse(ctx,x,y,7,7,'#fff9da');
      ctx.restore();
    }
  }
  const heartShape = new Path2D('M0 -12 C10 -34 38 -25 33 -4 C30 10 10 21 0 32 C-12 20 -32 10 -33 -4 C-38 -25 -10 -34 0 -12 Z');
  function heart(x,y,size,color) {
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(size,size);
    ctx.fillStyle = color;
    ctx.fill(heartShape);
    ctx.restore();
  }
  function ripple(x,y,t,radius) {
    if (t<0 || t>=1) return;
    ctx.save();
    ctx.globalAlpha = (1-t)*.95;
    ctx.strokeStyle = '#fff5c6';
    ctx.lineWidth = 5-3*t;
    ctx.beginPath();
    ctx.arc(x,y,12+t*radius,0,2*pi);
    ctx.stroke();
    ctx.restore();
  }
  function knockRing(x,y,elapsed,radius) {
    if (elapsed<0 || elapsed>=.44) return;
    const p = elapsed/.44;
    ctx.save();
    ctx.globalAlpha = 1-ease((p-.42)/.42);
    ctx.beginPath();
    ctx.arc(x,y,17+p*p*radius,0,2*pi);
    ctx.lineWidth = 9-4*p;
    ctx.strokeStyle = '#25374777';
    ctx.stroke();
    ctx.lineWidth = 6-3*p;
    ctx.strokeStyle = '#fff';
    ctx.stroke();
    ctx.restore();
  }
  function reply(step,age,t) {
    ctx.save();
    const answer = step===6 ? ease((age-3.18)/1.25) : 0;
    const pulse = Math.sin(t*2.8);
    glow(ctx,0,0,110,119,'#ffae4059');
    rabbit(step,age,t);
    if (step===6) {
      for (const at of sound.knocks.near) knockRing(0,129,age-at,82);
      for (const at of sound.knocks.far) knockRing(...contact,age-at,46);
      if (answer>0) {
        // 小金心贴在大心左瓣的雾上，右边留给窗里的小兔。
        ctx.translate(-83,-31);
        const size = answer*(.85+.044*pulse);
        ctx.globalAlpha = answer;
        glow(ctx,0,-1,57,58,'#ffac2ba1');
        heart(0,-1,size*1.09,'#e8832b');
        heart(0,-3,size,'#ffce43');
        heart(0,-5,size*.85,'#fff587');
        ellipse(ctx,-16,-14,4,3,'#fffee4');
        for (let i=0;i<5;i++) {
          const a = i*2*pi/5+.6;
          const x=Math.cos(a)*40, y=Math.sin(a)*37;
          const r = 5+3*Math.sin(3*t+i*7);
          ctx.fillStyle = '#fffdd7';
          ctx.fillRect(x-1.7,y-r,3.4,r*2);
          ctx.fillRect(x-r*.7,y-1.7,r*1.4,3.4);
        }
      }
    }
    ctx.restore();
  }
  let touches = [];
  function onBear(x,y) {
    const [bx,by] = layout.bear, [rx,ry] = layout.size;
    return Math.hypot(((x-left)/scale-bx)/rx,((y-top)/scale-by)/ry)<=1;
  }
  function touch(x,y,t) {
    const bear = onBear(x,y);
    x = (x-left)/scale;
    y = (y-top)/scale;
    if (touches.length>=12) touches.shift();
    touches.push({x,y,bear,t});
    return bear;
  }
  function extras(t,idle) {
    const [bx,by] = layout.bear;
    const above = by-layout.size[1];
    touches = touches.filter(p => t-p.t < 1.5);
    for (const p of touches) {
      const d = t-p.t;
      ripple(p.x,p.y,d,81);
      if (p.bear) {
        ctx.save();
        ctx.globalAlpha = 1-ease(d-.5);
        heart(bx+23*Math.sin(d*4),above-87*d,.69,'#ff926d');
        heart(bx-37,above+24-71*d,.43,'#ffc991');
        ctx.restore();
      }
    }
    if (idle>5) {
      const d = (idle-5)%6;
      if (d<1.8) {
        ctx.save();
        ctx.globalAlpha = Math.sin(pi*d/1.8);
        heart(bx+30,above-d*43,.43,'#ffad85');
        ctx.restore();
      }
    }
  }
  function draw(step,age,t,idle) {
    const light = step<4 ? 0 : step===4 ? ease(age/1.25) : 1;
    ctx.save();
    ctx.resetTransform();
    if (light<1) ctx.drawImage(room.canvas,0,0);
    if (light>0) {
      ctx.globalAlpha = light;
      ctx.drawImage(lit.canvas,0,0);
    }
    ctx.restore();
    ctx.save();
    if (pane) ctx.clip(pane);
    snow(t,light);
    wisp(t);
    if (step>0) {
      steam(t,step===1 ? age : 10);
      // 心形、窗雾和回信的局部原点在对面的亮窗中心。
      ctx.save();
      ctx.clip(layout.sky);
      ctx.translate(...layout.home);
      ctx.scale(layout.heartScale,layout.heartScale);
      mist(step,age);
      if (step>=5) reply(step,age,t);
      ctx.restore();
    }
    ctx.restore();
    extras(t,idle);
    present();
  }
  return { resize,draw,target:step=>project(...targets[step]),onBear,touch,reset() { touches=[]; },get scale() { return scale; } };
}
