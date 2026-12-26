// A miniature with its own depth buffer. Coordinates are metres, +y toward the road, +z up.
// No network, time service, saved credentials or connected devices.
function hearth(store, reduced=false) {
  const {sin,cos,abs,min,max,floor,round,ceil,sqrt,hypot,PI}=Math;
  const names=['庭院','一楼','二楼'];
  const rooms=[
    // name, floor, bounds, ceiling fixture, wall lamp, task lamp, label anchor
    ['客厅',1,[-2.4,-6,2.5,-.5],[.2,-3.45],[2.16,-5.18],[-1.95,-1.2],[.05,-1.85]],
    ['厨房',1,[-8,-6,-2.4,-.5],[-5,-3.45],[-7.45,-5.45],[-3.35,-2.3],[-5.6,-4.22]],
    ['主卧',1,[4.5,-6.65,8,-1],[6.25,-3.8],[7.55,-5.5],[7.6,-2.28],[6.35,-2.5]],
    ['餐厅',1,[-2.2,-.5,1.4,3.1],[-.4,1.16],[-1.8,2.65],[1,2.55],[-.4,1.9]],
    ['书房',1,[4.5,2.5,8,5.85],[6.25,4],[5.16,2.82],[7.32,4.6],[6.45,5.08]],
    ['车库',1,[-8,-.5,-2.2,8.8],[-5.2,4.35],[-2.63,8.24],[-3.3,.13],[-5.25,4.1]],
    ['起居室',2,[-2.4,-6,2.5,-.5],[.12,-3.3],[2.13,-5.6],[-1.93,-1.06],[.05,-1.79]],
    ['客卧',2,[2.5,-6,8,-.5],[5,-3.52],[7.5,-4.96],[7.48,-1.9],[5.4,-2.12]],
    ['画室',2,[-2.4,-.5,1.4,3.1],[-.4,1.3],[-1.82,.09],[.97,2.54],[-.45,2]],
    ['儿童房',2,[4.5,1,8,5.85],[6.25,3.5],[7.4,1.4],[7.45,4.22],[6.38,4.73]]
  ].map(([name,level,bounds,hub,wall,lamp,tag],id)=>({
    id,name,level,bounds,hub,wall,lamp,tag,
    lights:[false,false,id===1], speed:0, last:2, angle:id*.8+.25, rpm:0,
    glow:[0,0,id===1?.34:0], brightness:id===1?1:3, accent:0
  }));
  const s={level:0, selected:-1, yaw:.31, pitch:.5, zoom:1, focus:0, inspect:0, cut:0, rooms,
    labels:true, undo:0, message:'', second:0};
  let small=false,w=1000,h=700,frame,moving=false,dirty=true;
  const models=[], shadowSize=1536, shadowScale=shadowSize/64, sunX=1.27,sunY=.19;
  let aim=rooms[0];
  const selected=()=>rooms[s.selected];
  const base=level=>level===2?3.42:.42;
  const tint=(color,factor)=>(min(255,(color>>16&255)*factor)<<16)|
    (min(255,(color>>8&255)*factor)<<8)|min(255,(color&255)*factor);
  function randomSequence(seed) {
    return ()=>((seed=(1664525*seed+1013904223)>>>0)/4294967296);
  }
  function camera() {
    const a=cos(s.yaw),b=sin(s.yaw),t=cos(s.pitch),u=sin(s.pitch);
    const f=s.focus,v=s.cut,upper=s.level===2?1:0,detail=small?0:s.inspect;
    const k=mix(mix(small?12.5:17.5,small?18.9:19.5,v),small?19.1:29.4,f)*
      s.zoom*(1+detail*.107)/(1+(abs(a)+abs(b)-1)*(small?mix(.43,.62,f):.18)*v);
    const cx=w/2-(small?0:59)*f,cy=small?mix(355,240,f):mix(338,351,f);
    const x=mix(small?mix(-3.25,-1.06,v):-3.25,-.86,f)+upper*.9;
    const y=mix(small?mix(2.58,1.08,v):2.58,.17,f)-upper*1.32,z=.5+upper*2.85;
    const D=max(64,cy/(k*Math.tan(s.pitch)) * 1.1);
    const cam={a,b,t,u,k,x,y,z,cx,cy,D};
    if(detail){
      const height=base(aim.level)+.96;
      const [X,Y]=project(cam,...aim.tag,height);
      cam.cx+=detail*clamp(353-X,-105,64);
      cam.cy+=detail*clamp(339-Y,-55,58);
      // Keep every room within reach while the selected room slides toward centre.
      if(s.zoom<=1.01){
        const points=rooms.filter(r=>r.level===aim.level).map(r=>project(cam,...r.tag,height));
        const xs=points.map(p=>p[0]),ys=points.map(p=>p[1]);
        cam.cx+=max(0,33-min(...xs))-max(0,max(...xs)-727);
        cam.cy+=max(0,48-min(...ys))-max(0,max(...ys)-593);
      }
    }
    if(!small&&f){
      // Keep the garage and porch clear of the two control rows as the plan turns.
      // Fit before applying the user's zoom so a deliberate close-up remains possible.
      cam.k/=s.zoom;
      let left=0,right=0,below=0;
      for(const [X,Y] of [[-8.1,-6.1],[-8.1,8.9],[-2.1,8.9],[1.4,7.6],[4.5,7.6],[8.1,6],[8.1,-6.7]]){
        const [x,y]=project(cam,X,Y,.04);
        left=max(left,41-x);right=max(right,x-761);
        below=max(below,y-565-clamp((x-275)*.73,0,54));
      }
      cam.k*=s.zoom*(1-f*min(.125,below*.00154));
      cam.cx+=(left-right)*f;
      cam.cy-=below*f*.636;
    }
    return cam;
  }
  function project(cam,x,y,z) {
    const {a,b,t,u,k,cx,cy,D}=cam;
    x-=cam.x;y-=cam.y;z-=cam.z;
    const d=b*x+a*y,q=k*D/(D-d*t-z*u);
    return [cx+(a*x-b*y)*q,cy+(d*u-z*t)*q];
  }
  function ground(cam,p,height) {
    const {a,b,t,u,k,cx,cy,D}=cam,dy=(p.y-cy)/k;
    const q=(D*u-(height-cam.z))/(u+dy*t/D),r=(p.x-cx)*q/(k*D),d=(D-q)*t+dy*q*u/D;
    return [cam.x+a*r+b*d,cam.y-b*r+a*d];
  }

  // Project both the sun and the camera through the same scan converter. Camera depth
  // is reciprocal distance, so long roof edges and intersecting walls stay in order.
  function raster(model,cam,width,height,depth,colors) {
    const {vertices,faces,screen}=model,half=shadowSize/2;
    if(cam){
      const {a,b,t,u,k,x,y,z,D,cx,cy}=cam,fx=width/w,fy=height/h;
      for(let i=0;i<vertices.length;i+=3){
        const X=vertices[i]-x,Y=vertices[i+1]-y,Z=vertices[i+2]-z;
        const d=b*X+a*Y,r=D/(D-d*t-Z*u);
        screen[i]=(cx+k*r*(a*X-b*Y))*fx;
        screen[i+1]=(cy+k*r*(d*u-Z*t))*fy;
        screen[i+2]=r;
      }
    }else{
      for(let i=0;i<vertices.length;i+=3){
        const z=vertices[i+2];
        screen[i]=half+shadowScale*(vertices[i]-sunX*z);
        screen[i+1]=half+shadowScale*(vertices[i+1]-sunY*z);
        screen[i+2]=z;
      }
    }
    depth.fill(0);
    for(let i=0;i<faces.length;i+=4){
      let i0=faces[i],i1=faces[i+1],i2=faces[i+2],swap;
      if(cam&&(screen[i0+2]<=0||screen[i1+2]<=0||screen[i2+2]<=0))continue;
      if(cam&&(screen[i1]-screen[i0])*(screen[i2+1]-screen[i0+1])<
        (screen[i2]-screen[i0])*(screen[i1+1]-screen[i0+1]))continue;
      if(screen[i0+1]>screen[i1+1]){swap=i0;i0=i1;i1=swap;}
      if(screen[i1+1]>screen[i2+1]){swap=i1;i1=i2;i2=swap;}
      if(screen[i0+1]>screen[i1+1]){swap=i0;i0=i1;i1=swap;}
      const ya=screen[i0+1],yb=screen[i1+1],yc=screen[i2+1];
      const start=max(0,ceil(ya-.5)),end=min(height,ceil(yc-.5));
      if(end<=start)continue;
      const xa=screen[i0],xb=screen[i1],xc=screen[i2];
      if(max(xa,xb,xc)<0||min(xa,xb,xc)>=width)continue;
      const za=screen[i0+2],zb=screen[i1+2],zc=screen[i2+2];
      const slope=(xc-xa)/(yc-ya),dx=xb-xa-(yb-ya)*slope;
      if(abs(dx)<.00002)continue;
      const dz=(zc-za)/(yc-ya),step=(zb-za-dz*(yb-ya))/dx;
      const top=(xb-xa)/(yb-ya),bottom=(xc-xb)/(yc-yb),color=faces[i+3];
      for(let y=start;y<end;y++){
        const Y=y+.5,edge=xa+(Y-ya)*slope,side=Y<yb?xa+(Y-ya)*top:xb+(Y-yb)*bottom;
        const left=max(0,ceil(min(edge,side)-.5)),right=min(width,ceil(max(edge,side)-.5));
        let v=za+(Y-ya)*dz+(left+.5-edge)*step;
        for(let p=y*width+left,last=y*width+right;p<last;p++,v+=step){
          if(v>depth[p]){depth[p]=v;if(colors)colors[p]=color;}
        }
      }
    }
  }

  // Seamless multiscale grass, speckle and water caustics, generated once.
  let textures;
  function materials() {
    const random=randomSequence(29231), n=256*256;
    const turf=new Int8Array(n),grain=new Int8Array(n),water=new Int8Array(n);
    for(let i=0;i<n;i++)grain[i]=floor(random()*61)-30;
    for(let span=128;span>=2;span/=2){
      const weight=span>16?.23:.13;
      for(let y=0;y<256;y++){
        const a=(y-y%span)*256,b=(a+span*256)&65535,v=y%span/span;
        for(let x=0;x<256;x++){
          const p=x-x%span,q=(p+span)&255,u=x%span/span;
          turf[y*256+x]+=weight*mix(mix(grain[a+p],grain[a+q],u),mix(grain[b+p],grain[b+q],u),v);
        }
      }
    }
    for(let i=0;i<n;i++){
      const x=(i&255)*tau/256,y=(i>>8)*tau/256;
      const wave=sin(5*x+1.8*cos(6*y))+cos(7*y+.9*cos(4*x-2*y))+sin(4*x+5*y);
      water[i]=wave*6+max(0,1-abs(wave)*3)**2*36;
    }
    const lawn=new Uint32Array(512*512),shade=new Uint32Array(512*512);
    for(let i=0;i<lawn.length;i++){
      const x=i&511,y=i>>9;
      const m=turf[((y>>1)<<8)+(x>>1)],n=turf[((y&255)<<8)+(x&255)];
      const s=grain[((y*3&255)<<8)+(x*3&255)]*.065;
      const r=119+m*.83+n*.4+s,g=156+m*.91+n*.52+s,b=56+m*.44+n*.28+s;
      lawn[i]=0xff000000|(b<<16)|(g<<8)|r;
      shade[i]=0xff000000|((b*.58+7)<<16)|((g*.58)<<8)|(r*.51);
    }
    return {turf,grain,water,lawn,shade};
  }
  const GRASS=1,SLATE=2,WOOD=3,STONE=4,GRIT=5,WATER=6,GLASS=7,ENAMEL=8,FOLIAGE=9,
    PLANK=10,FABRIC=11,BULB=12,TERRACOTTA=13,CARPET=14,DIRT=15;

  function renderWorld(c,cam) {
    const model=models[s.level]??=buildModel(s.level);
    const width=round(moving?(small?405:s.level?732:656):clamp(c.canvas.width,small?570:1130,small?840:1520));
    const height=round(width*h/w);
    if(!frame||width!==frame.width){
      const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(width,height):
        typeof document!=='undefined'?document.createElement('canvas'):new c.canvas.constructor(width,height);
      canvas.width=width;canvas.height=height;
      const context=canvas.getContext('2d'), image=context.createImageData(width,height);
      const size=width*height;
      frame={width,height,canvas,context,image,pixels:new Uint32Array(image.data.buffer),
        colors:new Uint32Array(size),depth:new Float32Array(size),indices:new Uint32Array(size),
        weights:new Uint32Array(size),unlit:new Uint32Array(size)};
    }
    const {pixels,depth,colors,weights,indices,unlit}=frame;
    const {a,b,t,u,k,x,y,z,D,cx,cy}=cam, shadow=model.shadow,H=shadowSize/2;
    const {turf,grain,water,lawn,shade}=textures??=materials();
    raster(model,cam,width,height,depth,colors);
    const dx=w/(width*k),dy=h/(height*k),rx=(.5*w/width-cx)/k,ry=(.5*h/height-cy)/k;
    let count=0;
    for(let j=0,p=0;j<height;j++){
      const V=(ry+dy*j)/D,front=D*t,along=t-V*u;
      const distance=(D*u+z)/(u+V*t),dir=front-distance*along;
      const x0=x+b*dir+a*rx*distance/D,y0=y+a*dir-b*rx*distance/D;
      const ddx=a*dx*distance/D,ddy=-b*dx*distance/D;
      for(let i=0;i<width;i++,p++){
        const dep=depth[p];
        if(!dep){
          const X=x0+ddx*i,Y=y0+ddy*i;
          const ix=((floor(Y*33)&511)<<9)+(floor(X*33)&511),sx=H+shadowScale*X,sy=H+shadowScale*Y;
          const dark=sx>0&&sy>0&&sx<shadowSize&&sy<shadowSize&&shadow[(sy|0)*shadowSize+(sx|0)]>.074;
          // Evaluate the arc and treeline at the ray/ground intersection. Neither
          // surface can cross the eye plane and invert its projected triangles.
          const radius2=(X-3)*(X-3)+(Y+77)*(Y+77);
          const grass=dark?shade[ix]:lawn[ix];
          if(Y>-23&&radius2>93.7*93.7&&radius2<99*99){
            const value=(dark?61:89)+grain[ix&65535]*.078;
            pixels[p]=0xff000000|((value+9)<<16)|((value-1)<<8)|value;
          }else if(Y<-16&&Y>-47&&abs(X)<65){
            const patch=turf[((floor(Y*8)&255)<<8)+(floor(X*8)&255)];
            const amount=clamp(min(-Y-17.85,Y+41,57-abs(X))*.38+patch*.09,0,1);
            const n=grain[ix&65535]*.29+patch;
            const r=mix(grass&255,(dark?75:132)+n,amount);
            const g=mix(grass>>8&255,(dark?50:90)+n,amount);
            const b=mix(grass>>16&255,(dark?31:53)+n*.71,amount);
            pixels[p]=0xff000000|(b<<16)|(g<<8)|r;
          }else pixels[p]=grass;
          continue;
        }
        const q=D/dep,R=(rx+dx*i)*q/D,d=front-q*along;
        const X=x+a*R+b*d,Y=y-b*R+a*d,Z=z+D*u-q*(u+V*t);
        const data=colors[p],kind=(data>>>24)&15;
        let r=data>>16&255,g=data>>8&255,blue=data&255,light=1,noise=0;
        const ix=floor((X+Z*.6)*48)&255,iy=floor((Y-Z*.8)*48)&255;
        const speck=grain[(iy<<8)+ix];
        if(kind===GRASS){
          const m=turf[((floor(Y*17)&255)<<8)+(floor(X*17)&255)];
          const n=turf[((floor(Y*44)&255)<<8)+(floor(X*44)&255)];
          r+=m*.68+n*.37;g+=m*.72+n*.37;blue+=m*.44+n*.25;
          noise=speck*.072;
        }else if(kind===WOOD||kind===PLANK){
          const plank=floor(Y*4.8);
          const seam=Y*4.8-plank<.048||abs((X*.59+plank*.347)%1)<.018;
          noise=grain[plank&255]*.28+grain[((floor(Y*94)&255)<<8)+(floor(X*4)&255)]*.17;
          if(seam)noise-=kind===WOOD?15:7;
        }else if(kind===SLATE){
          const row=floor(Z*7.4);
          noise=speck*.26+grain[row&255]*.07;
          if(Z*7.4-row<.1)noise-=10;
          if(abs(((X+Y)*2.9+row*.3)%1)<.032)noise-=6;
        }else if(kind===WATER){
          noise=water[((floor(Y*65)&255)<<8)+(floor(X*65)&255)]+speck*.1;
          g+=7*turf[((floor(Y*16)&255)<<8)+(floor(X*16)&255)]*.23;
        }else if(kind===STONE||kind===TERRACOTTA){
          const tile=kind===STONE?1.34:3;
          const jx=X*tile,jy=Y*tile;
          noise=grain[((floor(jy)&255)<<8)+(floor(jx)&255)]*.15+speck*.13;
          if(jx-floor(jx)<.03||jy-floor(jy)<.03)noise-=24;
        }else if(kind===ENAMEL){
          // Painted panels pick up a broad, moving sky reflection and a dark kick plate.
          const sheen=max(0,1-abs(Y-3.6+Z*.91-a*4)*.31);
          noise=-16+9*Z+sheen*sheen*27*abs(b)*t+speck*.08;
          blue+=4*Z;
        }else if(kind===GRIT||kind===DIRT){noise=speck*.43;}
        else if(kind===FABRIC||kind===CARPET)noise=speck*.2;
        else if(kind===GLASS){noise=(Z%3)*8+speck*.06;}
        else if(kind===FOLIAGE)noise=speck*.13;
        const sx=H+shadowScale*(X-sunX*Z), sy=H+shadowScale*(Y-sunY*Z);
        if(sx>0&&sy>0&&sx<shadowSize-1&&sy<shadowSize-1){
          const pos=(sy|0)*shadowSize+(sx|0);
          const diff=shadow[pos]-Z;
          if(diff>.137){
            light=kind===GRASS?.56:kind===FOLIAGE?.73:kind===WATER?.7:
              kind===0&&r>160&&g>146&&blue>125?.82:.724;
            if(diff>.4)blue+=7;
          }
        }
        const id=(data>>>28)-1;
        if(id>=0&&kind!==GLASS&&Z-base(s.level)<.086){
          const bounds=rooms[id].bounds;
          const wallDistance=min(X-bounds[0],Y-bounds[1],bounds[2]-X,bounds[3]-Y);
          const contact=model.contacts[floor((Y+10)*24)*480+floor((X+10)*24)];
          light*=1-max(.21*max(0,1-wallDistance*2.37)**2,contact/255);
        }
        if(kind===WATER&&light>.9)blue+=9;
        r=min(255,max(0,(r+noise)*light));
        g=min(255,max(0,(g+noise)*light));
        blue=min(255,max(0,(blue+noise)*light));
        const color=0xff000000|(blue<<16)|(g<<8)|r;
        pixels[p]=color;
        if(id>=0){
          const room=rooms[id];
          const {hub,wall,lamp}=room;
          const z0=base(room.level),dz=Z-z0;
          const A=(X-hub[0])**2+(Y-hub[1])**2;
          const B=(X-wall[0])**2+(Y-wall[1])**2;
          const C=(X-lamp[0])**2+(Y-lamp[1])**2;
          const m=min(255,126/(1+.26*A+.18*(dz-2)**2));
          const n=min(255,194/(1+.8*B+.55*(dz-1.84)**2));
          const o=min(255,224/(1+1.03*C+.84*(dz-1.24)**2));
          indices[count]=p;
          unlit[count]=color;
          weights[count++]=((id<<28)|((dz<.05?1:0)<<27)|((kind===BULB?1:0)<<26)|(m<<16)|(n<<8)|o);
        }
      }
    }
    frame.count=count;
  }
  function lightRooms() {
    const {count,indices,unlit,pixels,weights,image,context}=frame;
    for(let p=0;p<count;p++){
      const color=unlit[p],q=weights[p],room=rooms[q>>>28],a=room.glow;
      const m=(q>>16&255)*a[0],n=(q>>8&255)*a[1],l=(q&255)*a[2];
      const value=min(1,(m+n+l)*.0058);
      const sel=room.accent*((q&0x08000000)?.87:(q&0x04000000)?0:.68);
      const bulb=(q&0x04000000)?max(m,n,l)*.004:0;
      let r=color&255,g=color>>8&255,b=color>>16&255;
      if(sel){
        // Share the floor's hue with the upholstery, retaining the shading on each face.
        const tone=(r+2*g+b)*.25;
        r=mix(r,tone*.4+20,sel);g=mix(g,tone*.6+53,sel);b=mix(b,tone*.41+47,sel);
      }
      const red=min(255,r+(317-24*sel-r)*value+bulb*140);
      const green=min(255,g+(253-g)*value+bulb*108);
      const blue=min(255,b+(141+11*sel-b)*value+bulb*71);
      pixels[indices[p]]=0xff000000|(blue<<16)|(green<<8)|red;
    }
    context.putImageData(image,0,0);
  }

  // Build one immutable mesh per building section. The high nibble of a material
  // is the lamp circuit. No colour or light can bleed through a partition.
  function buildModel(level) {
    const vertices=[],faces=[],random=randomSequence(514);
    // A low furniture footprint darkens the floor near its edges. Bake it once,
    // in the same metre coordinates as the furniture, so shadows do not slide.
    const contacts=level?new Uint8Array(480*480):null;
    function contact(x,y,z,w,h) {
      const lift=z-base(level);
      if(lift>.8)return;
      const radius=.27+lift*.37,weight=116-lift*94;
      for(let j=floor((y-radius+10)*24);j<(y+h+radius+10)*24;j++){
        const Y=(j+.5)/24-10,dy=max(0,y-Y,Y-y-h);
        for(let i=floor((x-radius+10)*24);i<(x+w+radius+10)*24;i++){
          const X=(i+.5)/24-10,dx=max(0,x-X,X-x-w);
          const q=max(0,1-(dx*dx+dy*dy)/(radius*radius));
          contacts[j*480+i]=max(contacts[j*480+i],q*q*weight);
        }
      }
    }
    let circuit=-1;
    const ivory=0xf6f1e6,cream=0xe8e2d4,trim=0xfffbef,navy=0x25394b,iron=0x292c28,
      walnut=0x956040,oak=0xc69061,teak=0xad744c,linen=0xf3e8d6;
    function vertex(x,y,z){return vertices.push(x,y,z)-3;}
    function face(A,B,C,D,color,material=0) {
      const x=vertices[B]-vertices[A],y=vertices[B+1]-vertices[A+1],z=vertices[B+2]-vertices[A+2];
      const i=vertices[C]-vertices[A],j=vertices[C+1]-vertices[A+1],k=vertices[C+2]-vertices[A+2];
      const X=y*k-z*j,Y=z*i-x*k,Z=x*j-y*i;
      const length=sqrt(X*X+Y*Y+Z*Z)||1;
      const sun=(X*sunX+Y*sunY+Z)/length;
      let light=.8+.08*Z/length+.147*max(0,sun);
      if(material===FOLIAGE)light=.59+.16*Z/length+.27*max(0,sun);
      if(material===SLATE)light=.51+.45*max(0,sun);
      if(material===GLASS)light=.84+.1*sun;
      const packed=((circuit+1)<<28)|(material<<24)|tint(color,light);
      faces.push(A,B,C,packed);
      if(D!==null)faces.push(A,C,D,packed);
    }
    function flat(x,y,z,dx,dy,color,mat=0) {
      const a=vertex(x,y,z),b=vertex(x+dx,y,z),c=vertex(x+dx,y+dy,z),d=vertex(x,y+dy,z);
      face(a,b,c,d,color,mat);
    }
    function block(x,y,z,dx,dy,dz,color,mat=0,top=color) {
      if(circuit>=0)contact(x,y,z,dx,dy);
      const a=vertex(x,y,z),b=vertex(x+dx,y,z),c=vertex(x+dx,y+dy,z),d=vertex(x,y+dy,z);
      const e=vertex(x,y,z+dz),f=vertex(x+dx,y,z+dz),g=vertex(x+dx,y+dy,z+dz),h=vertex(x,y+dy,z+dz);
      face(a,b,f,e,color,mat);face(b,c,g,f,color,mat);face(c,d,h,g,color,mat);face(d,a,e,h,color,mat);
      face(e,f,g,h,top,mat);
    }
    function ring(x,y,z,dx,dy,n=12,angle=0) {
      const row=[];
      for(let i=0;i<n;i++){
        const a=angle+tau*i/n;
        row.push(vertex(x+dx*cos(a),y+dy*sin(a),z));
      }
      return row;
    }
    function connect(a,b,color,mat) {
      for(let i=0;i<a.length;i++){
        const j=(i+1)%a.length;
        face(a[i],a[j],b[j],b[i],color,mat);
      }
    }
    function cap(row,center,color,mat,reverse=false) {
      for(let i=0;i<row.length;i++){
        const a=row[i],b=row[(i+1)%row.length];
        face(center,reverse?b:a,reverse?a:b,null,color,mat);
      }
    }
    function roundel(x,y,z,dx,dy,color,mat=0,n=18) {
      cap(ring(x,y,z,dx,dy,n),vertex(x,y,z),color,mat);
    }
    function column(x,y,z,r,dz,color,r1=r,n=8,mat=0) {
      if(circuit>=0)contact(x-r,y-r,z,r*2,r*2);
      const a=ring(x,y,z,r,r,n),b=ring(x,y,z+dz,r1,r1,n);
      connect(a,b,color,mat);cap(b,vertex(x,y,z+dz),color,mat);
    }
    function beam(x,y,z,X,Y,Z,r,color,end=r,mat=0){
      const angle=Math.atan2(Y-y,X-x),a=cos(angle),b=sin(angle);
      const tilt=Math.atan2(Z-z,hypot(Y-y,X-x)),s=sin(tilt),t=cos(tilt);
      const A=[],B=[];
      for(let i=0;i<4;i++){
        const v=PI/4+i*PI/2,dx=-b*cos(v)-a*s*sin(v),dy=a*cos(v)-b*s*sin(v),dz=t*sin(v);
        A.push(vertex(x+dx*r,y+dy*r,z+dz*r));B.push(vertex(X+dx*end,Y+dy*end,Z+dz*end));
      }
      connect(A,B,color,mat);face(...B,color,mat);
    }
    function clump(x,y,z,dx,dy,dz,color,n=5,mat=FOLIAGE) {
      const turn=random()*tau,r1=ring(x,y,z-dz*.37,dx*.87,dy*.87,n,turn);
      const r2=ring(x,y,z+dz*.39,dx*.94,dy*.94,n,turn+.69*PI/n);
      connect(r1,r2,color,mat);
      if(mat===FOLIAGE&&dz>.39){
        const crown=ring(x+dx*.04,y,z+dz*.76,dx*.61,dy*.6,n,turn+PI/n);
        connect(r2,crown,color,mat);
        cap(crown,vertex(x+dx*.11,y+dy*.05,z+dz*.949),color,mat);
      }else cap(r2,vertex(x+dx*.11,y+dy*.05,z+dz*.854),color,mat);
      cap(r1,vertex(x,y,z-dz),color,mat,true);
    }
    function pillow(x,y,z,dx,dy,dz,color,mat=FABRIC) {
      if(circuit>=0)contact(x,y,z,dx,dy);
      const r=min(dx,dy,dz)*.24;
      const edge=(k,h)=>[[r,k],[dx-r,k],[dx-k,r],[dx-k,dy-r],[dx-r,dy-k],[r,dy-k],[k,dy-r],[k,r]]
        .map(([a,b])=>vertex(x+a,y+b,z+h));
      const a=edge(0,0),b=edge(0,dz-r),c=edge(r*.6,dz);
      connect(a,b,color,mat);connect(b,c,color,mat);
      cap(c,vertex(x+dx/2,y+dy/2,z+dz+r*.24),color,mat);
    }

    function garden() {
      // The offset driveway reaches the arc on the ground plane.
      flat(-12.42,-2,.022,4.58,16.7,0xdfdad1,STONE);
      face(vertex(-12.42,14.65,.022),vertex(-7.84,14.65,.022),vertex(-7.84,16.12,.022),
        vertex(-12.42,15.46,.022),0xdfdad1,STONE);
      flat(-8.07,11,.028,11.51,1.12,0xe5d5bd,STONE);
      flat(2.32,6.4,.03,1.12,5.65,0xe5d5bd,STONE);
      flat(-8.25,-1,.025,16.76,7.04,0x492b22,DIRT);
      flat(-8.12,5.82,.028,6.71,4.05,0x492b22,DIRT);
      flat(-2.14,2.98,.029,3.43,1.18,0x492b22,DIRT);
      flat(4.4,5.83,.029,4.2,1.12,0x492b22,DIRT);
      flat(7.81,-5.93,.029,1.05,12.77,0x492b22,DIRT);
      for(const [x,y,n,X,Y] of [[-7.64,9.24,8,.73,0],[-1.84,8.4,7,0,-.74],
        [-1.13,3.58,4,.66,0],[4.82,6.32,5,.75,0],[8.4,5.91,16,0,-.73]]){
        for(let j=0;j<n;j++){
          const a=x+j*X,b=y+j*Y;
          clump(a,b,.36,.46,.47,.54,tint(0x376823,.87+random()*.27),7);
          clump(a+.17,b-.12,.59,.35,.31,.33,0x528025);
          if(j%3===0)clump(a-.21,b+.18,.7,.16,.19,.21,0x9ca73f);
        }
      }
      for(const [x,y] of [[-8.72,-1.23],[-9.26,-.94],[-8.73,-.64],[1.1,4.9],[4.61,6.16]]){
        clump(x,y,.66,.49,.48,.85,0x386122,7);
      }
      // Pool paving and the putting lawn, with a curved path between them.
      flat(-12.45,-14.6,.045,5.9,12.75,0x5b3925,DIRT);
      flat(-12.16,-14.26,.05,4.31,12.45,0xd5c6b0,STONE);
      roundel(-11.45,-7.7,.064,1.9,5.75,0x447226,0,35);
      roundel(-11.48,-7.23,.082,1.5,4.74,0x78ae3b,GRASS,32);
      for(const y of [-9,-6.4,-4.2]){
        const x=-11.45+sin(y*1.5)*.5;
        roundel(x,y,.096,.089,.089,iron);
        column(x,y,.09,.019,.83,ivory,.016,5);
        face(vertex(x,y,.92),vertex(x+.31,y,.84),vertex(x,y,.74),null,0xda6244);
      }
      flat(-8.4,-15.55,.075,10.59,9.7,0xd6c8b7,STONE);
      const contours=[];
      for(let n=0;n<3;n++){
        const row=[];
        for(let i=0;i<68;i++){
          const t=tau*i/68;
          row.push(vertex(-3.61+(4.12-n*.094)*cos(t),
            -11.92+(2.07+.39*cos(t*2)-n*.092)*sin(t)+.19*sin(t*4),[.11,.118,.122][n]));
        }
        contours.push(row);
      }
      for(let i=0;i<3;i++){
        cap(contours[i],vertex(-3.6,-11.91,[.11,.118,.122][i]),
          [0xbd9574,0x216669,0x418e8c][i],i===2?WATER:0);
      }
      column(.6,-11.19,.08,1.2,.25,0xc8a57e,1.13,24);
      roundel(.6,-11.19,.34,1,1,0x468582,WATER,30);
      // Metal screened lanai, the open lattice casts its own shadow on the water.
      const steel=0x333a37;
      for(let i=0;i<8;i++){
        const x=-8.4+i*1.51;
        for(const y of [-15.55,-6.12])column(x,y,.075,.037,3.52,steel,.036,4);
        beam(x,-15.55,3.59,x,-13.34,4.24,.039,steel);
        beam(x,-13.34,4.24,x,-8.12,4.24,.039,steel);
        beam(x,-8.12,4.24,x,-6.12,3.59,.039,steel);
      }
      for(const [y,z] of [[-15.55,3.59],[-15.55,1.25],[-13.34,4.24],[-8.12,4.24],[-6.12,3.59]]){
        beam(-8.4,y,z,2.17,y,z,.046,steel);
      }
      for(const x of [-8.4,2.17]){
        for(let i=1;i<5;i++)column(x,-15.55+i*1.89,.08,.036,3.5,steel,.037,4);
        for(const z of [1.25,3.59])beam(x,-15.55,z,x,-6.14,z,.044,steel);
      }
      // Pool loungers and round terrace table.
      for(const x of [-6.9,-5.6]){
        block(x,-9,.12,.83,1.85,.21,walnut);
        pillow(x,-8.97,.33,.83,1.69,.14,linen);
        pillow(x+.04,-7.71,.48,.75,.35,.13,0x88a49b);
      }
      column(-10.18,-15.25,.02,1.97,.14,0xe1c9a3,1.97,24,STONE);
      column(-10.18,-15.25,.16,.14,.75,iron);
      column(-10.18,-15.25,.91,.7,.07,walnut,.7,16);
      for(let i=0;i<5;i++){
        const x=-10.18+1.22*sin(i*tau/5),y=-15.25+1.22*cos(i*tau/5);
        column(x,y,.15,.3,.42,iron,.33,7);column(x,y,.57,.34,.08,linen);
      }
      // A few cooling units stand against the service side of the villa.
      for(let i=0;i<2;i++){
        block(8.13,-3.7+i*1.13,.18,1,1,1,0xacaeac);
        roundel(8.64,-3.19+i*1.13,1.19,.41,.41,0x525958);
      }
      roundel(7.65,10.53,.04,.89,.9,0x583326,DIRT);
      roundel(-2.37,14.37,.04,.4,.4,0x583326,DIRT);
    }
    function trees() {
      const greens=[0x255327,0x285527,0x416227,0x305f26,0x4a782b,0x365b24];
      for(let i=0;i<153;i++){
        const x=(random()-.5)*103,y=-19.5-random()*17+1.07*sin(x*.31),z=5.4+random()*4.2;
        column(x,y,.02,.19,z,0x694326,.104,5);
        const tone=tint(greens[floor(random()*greens.length)],.85+random()*.29);
        clump(x,y,z,1.64,1.72,1.84,tone,6);
        for(let j=0;j<3;j++){
          const a=tau*j/3+random();
          clump(x+1.26*cos(a),y+1.27*sin(a),z-.54+random(),1.19,1.23,1.24,tone,5);
        }
      }
      for(let i=0;i<43;i++){
        const x=-40+i*1.86,y=-19.21+sin(i*2.8)*.91+sin(i*.38)*.82;
        const r=.4+.37*(1+cos(i*1.7));
        clump(x,y,r*.55,r*1.26,r,r*.78,greens[i%6]);
      }
      if(level){
        for(const [x,y] of [[7.65,10.53],[-2.37,14.37],[4.31,-15.91],[-11.6,-13.3]]){
          column(x,y,.035,.29,.51,0x67422a,.17);
          for(let i=0;i<7;i++)clump(x+cos(i)*.33,y+sin(i)*.31,.38,.33,.34,.37,0x42732c);
        }
        return;
      }
      for(const [x,y,height,spread,dense] of [[-2.37,14.37,8.1,4.3,0],[7.65,10.53,7.38,2.24,1],[4.31,-15.91,7.55,3.45,0]]){
        column(x,y,.025,.25,height*.74,0x5c3d28,.114);
        for(let i=0;i<10;i++){
          const a=i*2.4,r=spread*(.48+.32*random());
          const z=height*(dense?.27+i*.07:.62+i*.037);
          const X=x+r*cos(a),Y=y+r*sin(a);
          beam(x,y,z*.48,X,Y,z,.155,0x503723,.05);
          for(let j=0;j<3;j++){
            const b=a+j*2.12,xx=X+.82*cos(b),yy=Y+.72*sin(b);
            beam(mix(x,X,.56),mix(y,Y,.56),z*.79,xx,yy,z+.52,.082,0x584331,.028);
            for(let k=0;k<7;k++){
              const R=(dense?.57:.4)+random()*.32;
              const p=xx+(random()-.5)*1.5,q=yy+(random()-.5)*1.4;
              clump(p,q,z+random()*.95,R,R*.93,R*(dense?1.38:.82),
                tint(greens[floor(random()*greens.length)],dense?.78:1.1),5);
            }
          }
        }
        if(dense)clump(x,y,height,1.42,1.48,1.86,0x224d22,7);
      }
      const x=-11.6,y=-13.3;
      column(x,y,.12,.22,4.97,0x744f32,.147,9);
      for(let i=0;i<26;i++){
        const a=i*2.4,r=1.35+random()*1.08;
        const point=(t,l)=>vertex(x+cos(a)*r*t-sin(a)*l,y+sin(a)*r*t+cos(a)*l,
          5.1+sin(t*3.2)*.55-t*t*(.71+random()*.27));
        let left=point(0,0),right=left;
        for(let j=1;j<=5;j++){
          const t=j*.2,m=.22*sin(t*PI),A=point(t,m),B=point(t,-m);
          face(left,right,B,A,i%2?0x79a53d:0x659731,FOLIAGE);
          left=A;right=B;
        }
      }
    }

    // Window widths, door openings and shutters are part of the wall section.
    function wall(x,y,X,Y,z,openings=[],color=cream,width=.18) {
      const length=hypot(X-x,Y-y),a=(X-x)/length,b=(Y-y)/length;
      function section(start,end,bottom,top,col,depth=width,offset=0,mat=0,capColor=col){
        if(end-start<.006)return;
        const edge=(t,l,h)=>vertex(x+t*a-l*b,y+t*b+l*a,z+h);
        const l=offset-depth/2,r=offset+depth/2;
        const A=edge(start,l,bottom),B=edge(end,l,bottom),C=edge(end,r,bottom),D=edge(start,r,bottom);
        const E=edge(start,l,top),F=edge(end,l,top),G=edge(end,r,top),H=edge(start,r,top);
        face(A,B,F,E,col,mat);face(B,C,G,F,col,mat);face(C,D,H,G,col,mat);face(D,A,E,H,col,mat);
        face(E,F,G,H,top===3?0xe3dfd4:capColor,mat);
      }
      const full=(a,b)=>section(a,b,0,3,color,width,0,0,trim);
      let anchor=0;
      for(const [left,size,kind,id=-1] of openings){
        const right=left+size;
        full(anchor,left);anchor=right;
        if(kind==='gap'){
          section(left-.055,left+.015,0,2.37,trim,width+.05);
          section(right-.015,right+.055,0,2.37,trim,width+.05);
          continue;
        }
        const door=kind==='entry',garage=kind==='garage';
        const sill=door||garage||kind==='slide'?0:kind==='bay'?.32:.72;
        const head=garage?2.45:2.58;
        if(sill)section(left,right,0,sill,color);
        section(left,right,head,3,color,width,0,0,trim);
        if(garage){
          section(left,right,-.29,head,0xadaeaa,.13,0,ENAMEL);
          for(let i=0;i<5;i++){
            const h=-.26+i*.53;
            for(let j=0;j<5;j++)section(left+.06+j*size/5,left+(j+1)*size/5-.05,h+.04,h+.49,
              i===4?0x667479:0xe8e3d8,.16,0,i===4?GLASS:ENAMEL);
          }
          continue;
        }
        if(door){
          section(left,right,0,2.4,navy,.16);
          for(let j=0;j<2;j++){
            const u=left+.12+j*size*.47;
            section(u,u+size*.31,.18,.96,0x1b2c36,.2);
            section(u,u+size*.31,1.12,2.13,0x637479,.18);
          }
          section(right-.14,right-.04,.88,1.08,0xedbf78,.26);
          section(left,right,2.4,head,0x48626f,.08);
        }else{
          if(!level||level===2&&z<2){
            circuit=id;
            section(left,right,sill,head,0x5a7784,.075,0,GLASS);
            circuit=-1;
          }
          section(left,right,sill+.81, sill+.855,ivory,.105);
          const bars=max(1,round(size/.71));
          for(let j=1;j<bars;j++){
            const u=left+j*size/bars;
            section(u-.025,u+.025,sill,head,trim,.13);
          }
          if(kind==='shutter'){
            for(const start of [left-.37,right+.08]){
              section(start,start+.29,sill,head,navy,.068,.115);
              for(let h=sill+.13;h<head;h+=.25)section(start,start+.29,h,h+.025,0x405061,.068,.13);
            }
          }
        }
        section(left-.07,left+.046,sill,head,trim,width+.056);
        section(right-.046,right+.07,sill,head,trim,width+.056);
        section(left-.086,right+.086,head-.06,head+.08,trim,width+.08);
        section(left-.075,right+.075,sill-.066,sill+.051,trim,width+.11);
      }
      full(anchor,length);
    }

    function facade() {
      const z=.42;
      block(-8.08,-6.08,.032,16.16,9.25,.38,0xc9bfac);
      block(-8.08,3.06,.033,5.95,5.82,.38,0xc9bfac);
      block(1.32,3.07,.033,6.76,2.85,.38,0xc9bfac);
      block(5.22,-6.68,.037,2.05,.77,.38,0xc9bfac);
      wall(-8,-6,-8,8.8,z,[[.92,1.78,'window',1],[6.12,3.7,'garage'],[10.12,3.69,'garage']]);
      wall(-8,8.8,-2.2,8.8,z,[[.7,1.27,'shutter',5],[3.69,1.32,'shutter',5]]);
      wall(-2.2,3.1,-2.2,8.8,z);
      wall(-2.2,3.1,1.4,3.1,z,[[.72,2.17,'shutter',3]]);
      wall(1.4,3.1,1.4,5.85,z,[[.8,1.13,'window']]);
      wall(1.4,5.85,8,5.85,z,[[.82,1.26,'entry'],[3.95,1.59,'shutter',4]]);
      wall(8,-6,8,5.85,z,[[.68,1.57,'window',2],[6.2,1.22,'window'],[9.43,1.53,'window',4]]);
      wall(-8,-6,4.5,-6,z,[[.53,2.5,'window',1],[3.62,1.38,'slide',1],[5.58,4.1,'slide',0]]);
      wall(4.5,-6,5.21,-6.65,z,[[.12,.74,'bay',2]]);
      wall(5.21,-6.65,7.29,-6.65,z,[[.13,1.82,'bay',2]]);
      wall(7.29,-6.65,8,-6,z,[[.12,.74,'bay',2]]);
      // Low entry stoop with brick pavers, balustrade and two capped pillars.
      block(1.34,5.85,.04,3.12,1.36,.38,0xb57e5d,TERRACOTTA);
      for(let i=0;i<3;i++)block(1.76,7.17+.26*i,.034,2.23,.28,.28-i*.093,0xdbccba);
      for(const x of [1.47,4.12]){
        block(x,6.79,.42,.34,.33,.26,ivory);
        block(x+.06,6.85,.68,.22,.21,2.63,trim);
        block(x-.015,6.78,3.11,.38,.35,.22,ivory);
        column(x+.17,6.33,1.79,.092,.24,0xfbd494);
      }
      block(1.21,6.84,3.26,3.36,.35,.17,trim);
      if(level===1)return;
      // A visible belt course under the upper windows.
      block(-2.5,-6.1,3.31,10.6,6.65,.102,ivory);
      block(-2.5,.55,3.31,5.65,2.67,.102,ivory);
      block(1.27,3.2,3.31,1.88,2.75,.102,ivory);
      block(4.41,.55,3.31,3.7,5.4,.102,ivory);
      block(3.15,4.92,3.31,1.26,1.03,.102,ivory);
      // The stairwell is open to the same steps visible from below.
      block(3.09,.55,.42,.074,4.37,2.97,cream);
      block(4.41,.55,.42,.09,4.37,2.97,cream);
      const upper=3.42;
      wall(-2.4,-6,8,-6,upper,[[1.1,2.33,'window',6],[6.34,2.39,'window',7]]);
      wall(-2.4,-6,-2.4,3.1,upper,[[1.72,1.44,'window',6],[6.58,1.51,'window',8]]);
      wall(-2.4,3.1,1.4,3.1,upper,[[.91,1.98,'shutter',8]]);
      wall(1.4,3.1,1.4,5.85,upper);
      wall(1.4,5.85,8,5.85,upper,[[.83,1.15,'shutter'],[3.91,1.77,'shutter',9]]);
      wall(8,-6,8,5.85,upper,[[1.16,1.68,'window',7],[5.25,1.15,'window'],[8.68,1.52,'window',9]]);
    }
    function hip(x,y,X,Y,z,height,color=0x787a82) {
      const dx=X-x,dy=Y-y,r=min(dx,dy)*.48;
      block(x,y,z-.16,dx,dy,.158,0xfaf7ed);
      const eaves=[[x,y],[X,y],[X,Y],[x,Y]];
      const top=[[x+r,y+r],[X-r,y+r],[X-r,Y-r],[x+r,Y-r]];
      const corners=eaves.map(([a,b])=>vertex(a,b,z));
      const ridge=top.map(([a,b])=>vertex(a,b,z+height));
      for(let i=0;i<4;i++){
        const j=(i+1)%4;
        face(corners[i],corners[j],ridge[j],ridge[i],color,SLATE);
        beam(...eaves[i],z+.015,...top[i],z+height+.015,.046,tint(color,1.09));
        beam(...eaves[i],z,...eaves[j],z,.048,ivory);
      }
      face(...ridge,color,SLATE);
    }
    function roofs() {
      if(level===1)return;
      hip(-8.4,-6.35,-2.34,9.17,3.53,1.72);
      hip(1.06,5.59,4.69,7.47,3.52,.83,0x797c80);
      hip(4.2,-6.97,8.29,-5.87,3.52,.6);
      if(level===2)return;
      hip(-2.83,-6.44,8.4,3.57,6.51,2.39);
      hip(1.11,-2.7,8.42,6.23,6.52,1.96,0x767881);
      hip(-1.42,-4.59,4.34,4.32,6.51,1.62,0x70727c);
      hip(1.08,1.54,5.37,6.41,6.53,1.18,0x81838a);
    }

    function stairs(z) {
      block(3.15,.17,.421,1.25,4.72,.056,walnut);
      for(let j=0;j<16;j++){
        const y=4.57-.276*j,h=.1875*(j+1);
        block(3.16,y,.42,1.23,.284,h,0x916645,0,oak);
        block(3.16,y+.237,h+.419,1.23,.054,.032,0xd6ac7a);
        flat(3.17,y+.009,h+.421,1.2,.04,0x986442);
        if(j%2===0)column(3.16,y+.26,h+.43,.028,.74,ivory,.028,5);
      }
      beam(3.16,4.84,1.32,3.16,.35,4.28,.055,walnut);
      if(z>1){
        for(let j=0;j<9;j++)column(3.09,.75+.49*j,z,.026,.96,ivory);
        beam(3.09,.75,z+1,3.09,4.72,z+1,.06,walnut);
      }
    }
    function interior() {
      const z=base(level),above=level===2;
      if(!above){
        flat(-7.98,-5.98,z,15.96,9,oak,WOOD);
        flat(1.43,3,z,6.54,2.81,oak,WOOD);
        wall(-8,-.5,-2.2,-.5,z,[[3.43,1.01,'gap']]);
        wall(-2.2,-.5,-2.2,3.1,z);
        wall(-2.21,-.5,2.52,-.5,z,[[.55,2.72,'gap'],[3.83,.78,'gap']],ivory,.136);
        wall(1.4,1.78,1.4,3.1,z);
        wall(2.5,-6,2.5,-.5,z,[[3.99,1.14,'gap']]);
        wall(4.5,-6,4.5,5.85,z,[[3.23,1.16,'gap'],[6.4,1.05,'gap'],[8.91,1.12,'gap']]);
        wall(4.5,-1,8,-1,z);
        wall(4.5,2.5,8,2.5,z,[],0xc6b197);
        flat(4.51,-.93,z+.015,3.4,3.35,0xb29071,TERRACOTTA);
        flat(5.18,-6.68,z+.003,2.14,1,0xd3bea1,CARPET);
        block(5.84,-.81,z,1.87,.69,.84,ivory);
        roundel(6.74,-.5,z+.85,.43,.25,0xb1caca);
        pillow(7.14,.44,z,.61,1.78,.47,linen);
        pillow(7.19,.51,z+.47,.51,1.6,.05,0x90b7ba);
        for(let i=0;i<6;i++)block(2.89,-5.87+i*.67,z,1.46,.57,1.84,0xd5c7ad);
      }else{
        flat(-2.37,-5.95,z,10.32,6.5,oak,WOOD);
        flat(1.35,.47,z,1.76,5.37,oak,WOOD);
        flat(4.41,.47,z,3.55,5.37,oak,WOOD);
        flat(2.79,4.92,z,2,1,oak,WOOD);
        wall(-2.4,-.5,2.5,-.5,z,[[1.12,2.9,'gap']]);
        wall(2.5,-6,2.5,-.5,z,[[3.82,1.2,'gap']]);
        wall(2.5,-.5,8,-.5,z,[[.38,1.2,'gap']]);
        wall(1.4,-.5,1.4,3.1,z,[[.61,1.27,'gap']]);
        wall(4.5,1,8,1,z,[[.37,1.02,'gap']]);
        wall(4.5,1,4.5,5.85,z,[[3.69,1.02,'gap']]);
      }
      stairs(z);
      for(const room of rooms){
        if(room.level!==level)continue;
        circuit=room.id;
        const [x,y,X,Y]=room.bounds;
        const [color,material]=[[0xc3946c,WOOD],[0xddac78,WOOD],[0xd6c4ad,CARPET],[0xc58d5d,WOOD],
          [0xb07c50,WOOD],[0xaaa7a5,GRIT],[0xc9986c,WOOD],[0xdfc8ac,CARPET],
          [0xcb9768,WOOD],[0xd0a473,WOOD]][circuit];
        flat(x,y===-6.65?-6:y,z+.011,X-x,Y-max(-6,y),color,material);
        furniture(room,z+.015);
        const [bx,by]=room.wall,[lx,ly]=room.lamp;
        column(bx,by,z+1.76,.118,.27,0xffdf9e,.142,8,BULB);
        column(lx,ly,z,.13,.082,0x63482e);
        column(lx,ly,z+.065,.027,1.12,0x534531);
        column(lx,ly,z+1.15,.22,.29,0xf7e6bc,.146,11,BULB);
      }
      circuit=-1;
    }

    function furniture(room,z) {
      function plant(x,y,height) {
        column(x,y,height,.113,.22,0xbd8057,.162);
        for(let i=0;i<6;i++){
          const a=i*2.4;
          clump(x+cos(a)*.12,y+sin(a)*.12,height+.33+i*.036,.15,.106,.27,
            [0x4e8147,0x316043,0x779749][i%3],4);
        }
      }
      function desk(x,y,height,dx,dy) {
        for(const a of [x+.065,x+dx-.12]){
          for(const b of [y+.074,y+dy-.12])block(a,b,height,.068,.068,.69,walnut);
        }
        block(x,y,height+.68,dx,dy,.089,0xb1855b,PLANK);
      }
      function shelves(x,y,dz,width=1.5) {
        const colors=[0x624e3e,0x947c58,0x6f897b,0x43535e,0xa34f3b,0xd5b98a];
        block(x,y,z,.38,width,dz,0x70462d,0,oak);
        for(let j=1;j<dz/.37;j++){
          const Z=z+j*.37;
          block(x-.054,y,Z,.05,width,.033,oak);
          for(let i=0;i<floor(width/.124)-1;i++){
            block(x-.025,y+.044+i*.123,Z+.034,.036,.107,.18+random()*.11,colors[(j+i)%6]);
          }
        }
      }
      function chair(x,y,color) {
        column(x,y,z,.15,.4,walnut,.096,6);
        pillow(x-.26,y-.25,z+.39,.52,.5,.135,color);
      }
      if(circuit===0||circuit===6){
        // A sectional, bouclé cushions, low table and slatted media console.
        const upper=circuit===6,cloth=upper?0x62918e:0xf4ebdb;
        flat(-1.67,-4.98,z+.013,3.34,2.97,upper?0xd8c9a0:0xb4ae96,CARPET);
        pillow(-1.92,-5.17,z+.02,.93,3.1,.36,cloth);
        pillow(-1.87,-5.17,z+.19,2.21,.9,.24,cloth);
        pillow(-1.98,-5.14,z+.34,.26,3.1,.59,cloth);
        pillow(-1.71,-5.27,z+.41,2.05,.27,.5,cloth);
        for(let i=0;i<3;i++)pillow(-1.68,-4.9+i*.91,z+.37,.74,.88,.18,cloth);
        pillow(-.93,-4.96,z+.41,1.25,.71,.16,cloth);
        for(const [a,b,c] of [[-1.7,-4.61,0x647e6e],[-1.68,-2.76,0xc27b50],[-.34,-5.01,0xd9ac66]]){
          pillow(a,b,z+.56,.36,.47,.34,c);
        }
        column(.18,-3.34,z,.35,.33,walnut);
        column(.18,-3.34,z+.34,.545,.084,0xcda372,.545,17,PLANK);
        flat(.02,-3.59,z+.43,.25,.33,0xf6e8c4);
        column(.39,-3.19,z+.43,.089,.09,0x788977);
        shelves(1.98,-2.29,1.81,1.27);
        plant(-1.94,-5.6,z);
        block(2.04,-4.81,z,.34,2.31,.43,oak);
        block(2.27,-4.59,z+.5,.101,1.83,1.11,iron);
        block(2.25,-4.54,z+.55,.025,1.73,1,0x263646);
        if(upper)chair(1.33,-1.33,0xc68c5e);
      }else if(circuit===1){
        // Fitted kitchen. The sink, burners and a bowl of fruit identify the island.
        block(-7.84,-5.87,z,.74,4.91,.87,0xd9c4ac);
        block(-7.84,-5.86,z+.87,.78,4.96,.09,0xf7efe2);
        block(-7.07,-5.84,z,2.46,.77,.87,0xd9c4ac);
        block(-7.08,-5.86,z+.87,2.47,.81,.09,0xf7efe2);
        block(-6.68,-5.73,z+.964,1.15,.56,.035,0x70807a);
        block(-6.63,-5.7,z+.999,1.05,.49,.02,0xa3b7b4);
        beam(-6.1,-5.8,z+.97,-6.1,-5.8,z+1.3,.038,0xb7bfbd);
        beam(-6.1,-5.8,z+1.3,-6.1,-5.57,z+1.3,.038,0xb7bfbd);
        block(-7.73,-3.52,z+.964,.56,1.1,.025,0x262827);
        for(const a of [-7.61,-7.33])for(const b of [-3.21,-2.73])roundel(a,b,z+.994,.102,.14,0x47504d);
        block(-7.84,-1.56,z,.82,.89,1.93,0xaeb8b6);
        block(-7.87,-1.08,z+.77,.88,.043,.7,0x6e7675);
        block(-5.93,-3.55,z,2.39,.82,.91,0x67837d);
        block(-6.09,-3.62,z+.91,2.7,1.03,.095,0xf4eddd);
        column(-5.44,-3.11,z+1.01,.19,.135,0x928769,.257);
        for(let i=0;i<6;i++)clump(-5.44+.12*sin(i),-3.11+.12*cos(i),z+1.15,.09,.087,.092,
          i%2?0xe08836:0x9faa3c,5,0);
        for(const x of [-5.7,-4.84,-4])column(x,-2.16,z,.176,.66,walnut,.236);
      }else if(circuit===2||circuit===7||circuit===9){
        const child=circuit===9,x=child?5.24:4.99,y=child?1.56:-4.83,width=child?1.21:2.03;
        const cover=child?0x699795:circuit===7?0xbd7d69:0x607985;
        flat(x-.26,y-.37,z+.012,3.08,width+.74,0xd2baa1,CARPET);
        block(x,y,z,2.69,width,.42,walnut);
        pillow(x,y,z+.37,2.68,width,.27,linen);
        pillow(x+.05,y,z+.635,1.86,width,.182,0xf2ecdd);
        pillow(x+.08,y-.021,z+.77,.79,width+.042,.109,cover);
        block(x+2.65,y-.08,z,.13,width+.16,1.12,0x93644d);
        for(let i=0;i<2;i++)pillow(x+1.99,y+.05+i*width/2,z+.64,.53,width/2-.08,.21,0xfff7ea);
        for(let i=0;i<2;i++)block(x+2.17,y+(i?width+.12:-.58),z,.51,.48,.59,walnut,0,oak);
        if(child){
          shelves(7.48,3.31,1.41,1.39);
          roundel(5.79,4.2,z+.021,.77,.73,0x769b8c,CARPET);
          for(let i=0;i<4;i++)block(5.89+cos(i)*.34,4.28+sin(i)*.32,z+.03,
            .24,.25,.22,[0xdb9767,0xb36345,0xe5cc77,0xbed1b4][i]);
        }else plant(circuit===2?5.16:3.14,-5.48,z);
      }else if(circuit===3){
        desk(-1.52,.71,z,2.14,1.07);
        flat(-1.44,1.12,z+.776,1.97,.24,0xede2ca,FABRIC);
        for(const x of [-1.05,.03])for(const y of [.29,2.17]){
          chair(x,y,0x516c5e);
          pillow(x-.26,y+(y<1?-.24:.16),z+.47,.52,.103,.48,0x516c5e);
        }
        for(const x of [-1.05,.03])for(const y of [.93,1.55])roundel(x,y,z+.779,.176,.18,ivory);
        plant(-.44,1.22,z+.79);
      }else if(circuit===4||circuit===8){
        const x=circuit===4?5.17:-1.58,y=circuit===4?2.8:-.17;
        desk(x,y,z,2.32,.82);
        block(x+.72,y+.19,z+.77,.73,.31,.05,0x788384);
        block(x+.48,y+.18,z+.81,1.22,.084,.76,0x253136);
        block(x+.515,y+.27,z+.84,1.15,.019,.68,circuit===4?0x779798:0xf0d0ac);
        block(x+.82,y+.54,z+.773,.63,.17,.039,ivory);
        chair(x+1.09,y+1.2,0x384443);
        pillow(x+.79,y+1.37,z+.47,.6,.107,.56,0x3a484b);
        plant(x+.19,y+.12,z+.78);
        shelves(x+2.27,y+1.19,1.63,1.33);
        if(circuit===8){
          roundel(x+.18,y+2.42,z+.024,.48,.47,0xc6845e,CARPET);
          column(x+.18,y+2.42,z,.183,.54,oak,.217);
        }
      }else{
        // Workshop, wheeled tool chest, racks and bicycle leave the parking bay free.
        block(-7.61,-.34,z,1.97,.61,.84,0x7b8981);
        block(-7.67,-.39,z+.84,2.14,.77,.096,oak);
        block(-7.39,-.31,z+.96,1.47,.076,.66,0x705a3f);
        for(let j=0;j<4;j++)block(-7.27+j*.37,-.23,z+1.09,.08,.07,.42,0xd1d4c9);
        block(-3.9,-.24,z,1.11,.68,.96,0x9f5540,0,iron);
        for(let j=0;j<4;j++)block(-3.84,.441,z+.18*j+.26,.97,.044,.031,ivory);
        shelves(-2.78,1.94,1.65,2.18);
        for(const y of [4.98,6.25]){
          for(let i=0;i<16;i++){
            const a=i*tau/16,b=(i+1)*tau/16;
            beam(-2.92,y+.36*cos(a),z+.39+.36*sin(a),
              -2.92,y+.36*cos(b),z+.39+.36*sin(b),.042,iron);
          }
          beam(-2.92,y,z+.39,-2.92,y===4.98?5.27:5.76,z+.98,.044,0x536f68);
          beam(-2.92,y,z+.39,-2.92,5.63,z+.36,.043,0x536f68);
        }
        beam(-2.92,5.26,z+.94,-2.92,5.83,z+.9,.041,0x536f68);
        beam(-3.17,5.28,z+.99,-2.69,5.28,z+.99,.033,iron);
        block(-3.04,5.64,z+.96,.22,.32,.08,iron);
      }
    }

    garden();trees();facade();roofs();
    if(level)interior();
    const model={contacts,vertices:new Float32Array(vertices),faces:new Uint32Array(faces),
      screen:new Float32Array(vertices.length),shadow:new Float32Array(shadowSize*shadowSize)};
    raster(model,null,shadowSize,shadowSize,model.shadow);
    return model;
  }

  const presets=['会客','阅读','夜灯','全屋关闭'];
  const lightNames=['主灯','壁灯','落地灯'];
  const fanRoom=r=>[0,2,4,6,7,9].includes(r.id);
  const active=r=>r.lights.filter(Boolean).length;
  const totalLights=()=>rooms.reduce((n,r)=>n+active(r),0);
  const totalFans=()=>rooms.filter(r=>r.speed).length;
  const brightness=r=>[0,.34,.64,1][r.brightness];

  let motion,press,pinch,lastRoom,lit=true,toast=0;
  const undo=[];
  function notify(text) {
    s.message=text;
    toast=1.65;
  }
  function shiftCamera(to,duration=.68) {
    if(reduced){
      Object.assign(s,to);motion=null;moving=false;
    }else{
      motion={from:Object.fromEntries(Object.keys(to).map(k=>[k,s[k]])),to,time:0,duration};
      moving=true;
    }
    dirty=true;
  }
  function resize(width) {
    const narrow=width<660;
    if(narrow!==small){
      small=narrow;w=small?430:1000;h=small?800:700;
      dirty=true;blur();frame=null;
    }
  }
  function levelTo(level) {
    s.level=level;s.selected=-1;
    s.message='';lit=true;
    shiftCamera({cut:level?1:0,focus:0,inspect:0,zoom:1,pitch:level?max(small?1.04:.83,s.pitch):.5});
  }
  function select(id) {
    if(s.selected===id)return;
    s.message='';
    const first=s.selected<0;
    s.selected=id;
    if(id>=0)lastRoom=rooms[id];
    lit=true;
    if(id<0)shiftCamera({...motion?.to,focus:0,inspect:0,zoom:1},.51);
    else if(first||s.zoom>1.12||s.zoom<.85){
      aim=rooms[id];
      shiftCamera({...motion?.to,focus:1,inspect:1,zoom:1,pitch:clamp(s.pitch,.81,small?.97:.87)},.85);
    }
    if(reduced)for(const r of rooms)r.accent=+(r.id===id);
  }

  function changeDevice(action) {
    const r=selected();
    if(action==='undo'){
      const item=undo.pop();
      if(!item){notify('暂无可撤销的操作');return;}
      for(const [i,prev] of item.entries())Object.assign(rooms[i],prev);
      notify('已撤销上次设备操作');
    }else{
      if(!r)return;
      s.message='';toast=0;
      const previous=rooms.map(({lights,speed,last,brightness})=>({lights:lights.slice(),speed,last,brightness}));
      if(action.startsWith('light')){
        const n=+action.at(-1);
        r.lights[n]=!r.lights[n];
      }else if(action==='fan'){
        r.speed=r.speed?0:r.last;
      }else if(action.startsWith('speed')){
        r.speed=+action.at(-1);
        if(r.speed)r.last=r.speed;
      }else if(action.startsWith('dim')){
        r.brightness=+action.at(-1);
        if(!active(r))r.lights[0]=true;
      }else{
        const mode=+action.at(-1);
        if(mode===3){
          for(const room of rooms){room.lights.fill(false);room.speed=0;}
          notify('全屋灯光和风扇已关闭');
        }else{
          r.lights=[[true,true,true],[true,false,true],[false,true,false]][mode];
          r.brightness=[3,2,1][mode];
          r.speed=fanRoom(r)?[2,1,0][mode]:0;
          if(r.speed)r.last=r.speed;
          notify(r.name+' · '+presets[mode]);
        }
      }
      if(previous.some((p,i)=>p.speed!==rooms[i].speed||p.brightness!==rooms[i].brightness||
        p.lights.some((l,j)=>l!==rooms[i].lights[j]))){
        undo.push(previous);
        if(undo.length>60)undo.shift();
      }
    }
    s.undo=undo.length;lit=true;
    if(reduced){
      for(const room of rooms){
        room.glow=room.lights.map(on=>on?brightness(room):0);
        room.rpm=room.speed*28;
      }
    }
  }
  function nextRoom() {
    if(!s.level)levelTo(1);
    const available=rooms.filter(r=>r.level===s.level);
    select(available[(available.indexOf(selected())+1)%available.length].id);
  }
  function command(action) {
    if(action.startsWith('level'))levelTo(+action.at(-1));
    else if(action.startsWith('room'))select(+action.at(-1));
    else if(action==='close')select(-1);
    else if(action==='labels'){
      if(!s.level)levelTo(1);
      s.labels=!s.labels;
      notify(s.labels?'显示房名':'房名已隐藏，仍可点地面选房');
    }else if(action==='home'){
      shiftCamera({yaw:round(s.yaw/tau)*tau+(s.level?.03:.31),pitch:s.level?1.04:.5,zoom:1,
        cut:+!!s.level,focus:+!!selected(),inspect:0});
    }else if(action==='plus'||action==='minus'){
      const zoom=clamp((motion?.to.zoom??s.zoom)*(action==='plus'?1.21:1/1.21),.7,1.92);
      if(abs(zoom-s.zoom)<.001)notify(action==='plus'?'已放到最大':'已缩到最小');
      else shiftCamera({...motion?.to,zoom},.27);
    }else if(action==='prev'||action==='next'){
      const yaw=(motion?.to.yaw??s.yaw)+(action==='next'?-.42:.42);
      shiftCamera({...motion?.to,yaw},.34);
    }else if(action==='top'){
      shiftCamera({...motion?.to,pitch:s.pitch>1.28?(s.level?.9:.53):1.44},.45);
    }else if(action==='cycle')nextRoom();
    else if(action!=='panel')changeDevice(action);
  }

  // Tags live at world coordinates. Resolve close neighbours in screen space only.
  function tags(cam=camera()) {
    if(!s.level||!s.labels)return [];
    const result=[];
    for(const room of rooms){
      if(room.level!==s.level)continue;
      const dy=small&&(room.id===2||room.id===3)?mix(.85,.48,s.focus):0;
      const [x,y]=project(cam,room.tag[0],room.tag[1]+dy,base(room.level)+.96);
      const width=(small?15:13)*room.name.length+(small?26:23);
      let Y=y;
      for(const other of result){
        if(abs(other.x-x)<(width+other.width)/2+4&&abs(other.y-Y)<(small?32:26)){
          Y=other.y+(y>other.y?1:-1)*(small?32:26);
        }
      }
      result.push({id:'room'+room.id,x,y:Y,width,room});
    }
    return result;
  }
  // Keep the outgoing sheet in sight until it slides below the viewport.
  const panelRoom=()=>selected()||(small&&s.focus>0&&lastRoom);
  const panelOffset=()=>(1-s.focus)*(small?344:68);
  function controls(animated=true) {
    const list=[];
    const put=(id,x,y,width,height)=>list.push({id,x,y,w:width,h:height});
    const panel=panelRoom();
    const left=small?(panel?193:13):18,top=small?(panel?15:662):(panel?583:548);
    const width=small?(panel?73:93):59;
    for(const [i,n] of [1,2,0].entries())put('level'+n,left+width*i,top,width,small?47:34);
    if(s.level&&(!small||!panel))put('labels',left+width*3+8,top,small?114:81,small?47:34);
    const x0=small?15:350,y0=small?mix(726,398,s.focus):642;
    let x=x0;
    for(const id of ['home','prev','next','minus','plus','top']){
      const width=small?(id==='home'?89:50):(id==='home'?77:43);
      put(id,x,y0,width,small?50:42);x+=width;
    }
    put('undo',small?365:940,y0,small?50:44,small?50:42);
    if(!panel)return list;
    const start=list.length;
    if(small){
      put('close',370,461,44,45);
      put('cycle',10,461,174,45);
      for(let i=0;i<4;i++)put('scene'+i,16+i*100,510,96,47);
      for(let i=0;i<3;i++)put('light'+i,16+i*133,566,129,47);
      for(let i=0;i<3;i++)put('dim'+(1+i),116+i*99,624,99,45);
      if(fanRoom(panel)){
        put('fan',14,678,99,45);
        for(let i=0;i<4;i++)put('speed'+i,116+i*74.2,678,74.2,45);
      }else put('cycle2',17,678,397,45);
      put('undo2',301,736,108,45);
      put('panel',4,456,422,339);
    }else{
      put('close',937,19,42,44);
      put('cycle',809,20,125,46);
      for(let i=0;i<4;i++)put('scene'+i,809+i%2*84,104+floor(i/2)*57,79,52);
      for(let i=0;i<3;i++)put('light'+i,809,246+i*40,163,40);
      for(let i=0;i<3;i++)put('dim'+(1+i),809+i*54.3,397,54.3,36);
      if(fanRoom(panel)){
        put('fan',809,446,163,45);
        for(let i=0;i<4;i++)put('speed'+i,809+i*40.75,496,40.75,36);
      }else put('cycle2',809,468,163,49);
      put('undo2',809,573,163,44);
      put('panel',797,14,189,612);
    }
    if(animated){
      // The departing controls are inert. The sheet still intercepts touches.
      if(!selected())list.splice(start,list.length-start-1);
      for(let i=start;i<list.length;i++)list[i][small?'y':'x']+=panelOffset();
    }
    return list;
  }
  function hit(p) {
    const control=controls().find(b=>p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h);
    if(control)return control.id;
    if(!s.level)return '';
    const cam=camera();
    let closeTag='',distance=Infinity;
    for(const tag of tags(cam)){
      const dx=abs(p.x-tag.x),dy=abs(p.y-tag.y);
      if(dx<tag.width/2+4&&dy<(small?23:17)&&dx*dx+dy*dy<distance){
        closeTag=tag.id;distance=dx*dx+dy*dy;
      }
    }
    if(closeTag)return closeTag;
    const [x,y]=ground(cam,p,base(s.level)+.34);
    for(const room of rooms){
      const [a,b,c,d]=room.bounds;
      if(room.level===s.level&&x>a&&x<c&&y>b&&y<d)return 'room'+room.id;
    }
    return '';
  }
  function down(p) {
    if(press){
      if(pinch||p.id===press.id||press.blocked)return false;
      pinch={...p,distance:max(12,hypot(p.x-press.x,p.y-press.y)),zoom:s.zoom};
      press.drag=true;
      if(motion){delete motion.to.zoom;delete motion.to.yaw;delete motion.to.pitch;}
      return true;
    }
    const id=hit(p);
    press={...p,startX:p.x,startY:p.y,action:id,drag:false,blocked:!!id&&!id.startsWith('room'),focus:s.focus};
    return true;
  }
  function move(p) {
    if(!press||press.blocked)return false;
    if(pinch){
      if(p.id===pinch.id)Object.assign(pinch,p);
      else if(p.id===press.id)Object.assign(press,p);
      else return false;
      s.zoom=clamp(pinch.zoom*hypot(press.x-pinch.x,press.y-pinch.y)/pinch.distance,.7,1.92);
    }else{
      if(p.id!==press.id)return false;
      if(!press.drag&&hypot(p.x-press.startX,p.y-press.startY)<5)return false;
      press.drag=true;
      if(motion){
        if('focus' in motion.to||'cut' in motion.to){
          delete motion.to.yaw;delete motion.to.pitch;delete motion.to.zoom;
        }else motion=null;
      }
      s.yaw-=(p.x-press.x)*(small?.009:.0056);
      s.pitch=clamp(s.pitch-(p.y-press.y)*.0039,s.level?.64:.34,1.46);
      press.x=p.x;press.y=p.y;
    }
    dirty=moving=true;
    return true;
  }
  function up(p,cancelled=false) {
    if(!press)return false;
    if(pinch){
      if(p.id===press.id)press={id:pinch.id,x:pinch.x,y:pinch.y,drag:true};
      else if(p.id!==pinch.id)return false;
      pinch=null;
      return true;
    }
    if(press.id!==p.id)return false;
    const old=press;press=null;
    if(old.drag){if(!motion){moving=false;dirty=true;}return true;}
    if(cancelled||p.x===undefined||p.y===undefined)return true;
    // A stationary finger keeps the moving control it actually pressed.
    const followed=small&&old.blocked&&old.focus!==s.focus;
    if((followed||old.action===hit(p))&&hypot(p.x-old.startX,p.y-old.startY)<12){
      if(old.action)command(old.action==='cycle2'?'cycle':old.action==='undo2'?'undo':old.action);
      else if(!s.level)levelTo(1);
      else if(selected())select(-1);
      else notify('点房名或房间地面查看设备');
    }
    return true;
  }
  function blur() {
    press=pinch=null;
    if(moving&&!motion){moving=false;dirty=true;}
    return true;
  }
  function key(k,repeat=false) {
    const actions={'0':'level0','1':'level1','2':'level2',ArrowLeft:'prev',ArrowRight:'next',
      '-':'minus','+':'plus','=':'plus',Home:'home',r:'cycle',R:'cycle',z:'undo',Z:'undo'};
    if(k==='ArrowUp'||k==='ArrowDown'){
      shiftCamera({...motion?.to,pitch:clamp((motion?.to.pitch??s.pitch)+(k==='ArrowUp'?.16:-.16),
        s.level?.64:.34,1.46)},.24);
    }else if(k==='Escape'){
      if(selected())select(-1);
      else levelTo(0);
    }else if(k===' '||k==='Enter'||k.toLowerCase()==='l'||k.toLowerCase()==='f'){
      if(!repeat){
        if(!selected())nextRoom();
        else if(k.toLowerCase()==='f'&&fanRoom(selected()))command('fan');
        else if(k.toLowerCase()==='f')notify('这间房没有吊扇');
        else command('light0');
      }
    }else if(k.toLowerCase()==='n'&&s.level){
      if(!repeat)command('labels');
    }else if(Object.hasOwn(actions,k)){
      if(!repeat||['prev','next','plus','minus'].includes(actions[k]))command(actions[k]);
    }else return false;
    return true;
  }

  function tick(dt) {
    const minute=floor((s.second+28)/60);
    s.second+=dt;
    let refresh=minute!==floor((s.second+28)/60);
    if(motion){
      const {from,to,duration}=motion;
      motion.time+=dt;
      const t=min(1,motion.time/duration),smooth=t*t*(3-2*t);
      for(const k in to)s[k]=mix(from[k],to[k],smooth);
      if(t===1){motion=null;moving=!!press?.drag;}
      refresh=dirty=true;
    }
    for(const room of rooms){
      const target=room.speed*28;
      if(room.rpm!==target){
        // Symmetric slew, so reversing the switch mid-start does not jump the rotor.
        const step=(target?118:72)*dt;
        room.rpm=reduced?target:room.rpm+clamp(target-room.rpm,-step,step);
        refresh=true;
      }
      if(room.rpm&&!reduced){
        room.angle=(room.angle+tau*room.rpm/60*dt)%tau;
        if(room.level===s.level)refresh=true;
      }
      const accent=+(s.selected===room.id);
      if(room.accent!==accent){
        room.accent=reduced?accent:room.accent+clamp(accent-room.accent,-dt*6,dt*6);
        lit=refresh=true;
      }
      for(let j=0;j<3;j++){
        const target=room.lights[j]?brightness(room):0;
        if(room.glow[j]!==target){
          room.glow[j]=reduced?target:room.glow[j]+clamp(target-room.glow[j],-dt*4,dt*4);
          refresh=lit=true;
        }
      }
    }
    if(toast>0){
      toast-=dt;
      if(toast<=0){s.message='';refresh=true;}
    }
    return refresh;
  }

  const ink='#1c2c26',muted='#4f5c4f',glass='rgba(245,249,222,.76)',rim='rgba(255,255,255,.48)';
  function glyph(c,id,x,y,size,color) {
    c.save();c.translate(x,y);c.scale(size/24,size/24);
    const line=points=>path(c,points,color,1.9);
    const circle=(x,y,r)=>oval(c,x,y,r,r,null,color,1.85);
    if(id==='home'){
      line([-10,0,0,-8,10,0]);line([-7,-1,-7,8,7,8,7,-1]);line([-2,8,-2,2,2,2,2,8]);
    }else if(id==='minus'||id==='plus'){
      line([-6,0,6,0]);if(id==='plus')line([0,-6,0,6]);
    }else if(id==='close'){
      line([-5,-5,5,5]);line([5,-5,-5,5]);
    }else if(id==='cycle')line([-2,-5,3,0,-2,5]);
    else if(id==='undo'){
      line([-9,-6,-9,0,-3,0]);c.beginPath();c.strokeStyle=color;c.lineWidth=2;
      c.arc(-.3,.25,8.1,-3,2.29);c.stroke();
    }else if(id==='prev'||id==='next'){
      if(id==='next')c.scale(-1,1);
      c.beginPath();c.ellipse(0,1,9,5,0,-1.72,2.54);c.strokeStyle=color;c.lineWidth=2;c.stroke();
      line([2,-8,-3,-4,2,0]);
    }else if(id==='top'){
      line([-8,-1,-8,-8,-2,-8]);line([8,1,8,8,2,8]);line([-8,3,-8,8,-2,8]);line([8,-3,8,-8,2,-8]);
      circle(0,0,2.6);
    }else if(id==='labels'){
      line([-10,0,-5,-4,0,-5.5,5,-4,10,0,5,4,0,5.5,-5,4,-10,0]);
      circle(0,0,2.1);if(!s.labels)line([-8,8,8,-8]);
    }else if(id==='scene0'||id==='sun'){
      circle(0,0,4.2);for(let i=0;i<8;i++){line([0,-7,0,-9]);c.rotate(PI/4);}
    }else if(id==='scene1'){
      line([-9,-6,-4,-6,0,-4,4,-6,9,-6,9,6,4,6,0,8,-4,6,-9,6,-9,-6]);
      line([0,-4,0,8]);
    }else if(id==='scene2'){
      c.beginPath();c.arc(0,0,8.15,-.16*PI,1.25*PI);c.quadraticCurveTo(-4,3,7,-3);
      c.strokeStyle=color;c.lineWidth=1.9;c.stroke();
    }else if(id==='scene3'){
      line([0,-9,0,0]);c.beginPath();c.arc(0,0,8,-1.04,PI+1.04);
      c.strokeStyle=color;c.lineWidth=1.95;c.stroke();
    }else if(id==='fan'){
      for(let i=0;i<3;i++){
        c.rotate(tau/3);c.beginPath();c.moveTo(0,-1);
        c.bezierCurveTo(-1,-12,-7,-10,-8,-6);c.quadraticCurveTo(-8,-2,0,-1);
        c.fillStyle=color;c.fill();
      }
      circle(0,0,1.3);
    }else if(id==='bulb'){
      c.beginPath();c.arc(0,-2,6,.26*PI,-1.26*PI,true);c.strokeStyle=color;c.lineWidth=1.8;c.stroke();
      line([-4.1,2,-3,5,3,5,4.1,2]);line([-2,8,2,8]);
    }else if(id==='cloud'){
      c.beginPath();c.moveTo(-6,5);c.bezierCurveTo(-13,5,-11,-4,-6,-3);
      c.bezierCurveTo(-5,-11,5,-10,6,-3);c.bezierCurveTo(12,-3,12,5,7,5);c.closePath();
      c.strokeStyle=color;c.lineWidth=1.65;c.stroke();
    }
    c.restore();
  }
  function devices(c,cam,room) {
    const [x,y]=room.hub,z=base(room.level)+2.67;
    const [a,b]=project(cam,x,y,z);
    const k=cam.k;
    const level=room.glow[0];
    if(level){
      const R=k*.95,halo=c.createRadialGradient(a,b,0,a,b,R);
      halo.addColorStop(0,'rgba(255,240,158,'+(.73*level)+')');halo.addColorStop(1,'rgba(255,221,124,0)');
      oval(c,a,b,R,R,halo);
    }
    if(fanRoom(room)){
      const speed=room.rpm;
      const radius=room.id===4||room.id===9?.71:.82;
      const point=(t,r,offset)=>project(cam,x+cos(t)*r-sin(t)*offset,y+sin(t)*r+cos(t)*offset,z);
      const shade=project(cam,x-.4,y-.072,z-1.55);
      c.save();c.shadowColor='rgba(41,28,17,.26)';
      c.shadowOffsetX=shade[0]-a;c.shadowOffsetY=shade[1]-b;c.shadowBlur=k*.139;
      for(let j=0;j<5;j++){
        const t=room.angle+j*tau/5;
        const blade=[...point(t,.09,-.033),...point(t,radius-.052,-.079),...point(t,radius,.056),
          ...point(t,radius-.051,.079),...point(t,.09,.046)];
        path(c,blade,null,0,'#3c2c22');
        path(c,[...point(t,.16,.026),...point(t,radius-.11,.054)],'#795337',.63);
      }
      c.restore();
      oval(c,a,b,k*.134,k*.134*cam.u,'#33251d','#a18258',.74);
      oval(c,a,b,k*.078,k*.078*cam.u,level?'#fff3b0':speed?'#a2ecbf':'#6a5442');
    }else{
      oval(c,a,b,k*.187,k*.187*cam.u,level?'#fffed4':'#f5ead4','#a8895f',.84);
      oval(c,a,b,k*.085,k*.085*cam.u,level?'#ffffeb':'#c5ac86');
    }
  }
  function markers(c,cam) {
    for(const {x,y,room} of tags(cam)){
      const on=room.id===s.selected,accent=active(room),height=small?22:18;
      const width=(small?12.7:11.1)*room.name.length+(small?18:16);
      c.save();
      c.shadowColor='rgba(30,29,20,.22)';c.shadowBlur=4;c.shadowOffsetY=1.2;
      box(c,x-width/2,y-height/2,width,height,height/2,on?'#e1fbef':'#fffcf1e6',
        on?'#4ca686':'rgba(255,255,255,.46)',on?1.35:.6);
      c.restore();
      oval(c,x-width/2+(small?7.3:6.8),y,small?2.8:2.35,small?2.8:2.35,
        accent?'#ecad36':room.speed?'#277861':on?'#69ad92':'#929585');
      label(c,room.name,x+3,y+.56,small?12.7:11.1,ink,590,'center');
      if(room.speed){
        const dx=x+width*.5-(small?3:1),dy=y-height*.43;
        oval(c,dx,dy,6.8,6.8,'#276d5b',rim);
        glyph(c,'fan',dx,dy,12,'#fcffea');
      }
    }
  }

  function panel(c,buttons,r) {
    const get=id=>buttons.find(b=>b.id===id);
    const bounds=get('panel');
    c.save();c.shadowColor='#17271938';c.shadowBlur=19;c.shadowOffsetY=7;
    box(c,bounds.x,bounds.y,bounds.w,bounds.h,small?24:19,
      ramp(c,bounds.y,bounds.h,small?['#f7f3e0ed','#e5efc4eb','#dfeebfea']:['#faf2ced2','#d5ecabc0','#d1eba3ba']),rim,.78);
    c.restore();
    const x=small?20:809,y=small?484:43;
    label(c,r.name,x,y,small?21:20,ink,650);
    glyph(c,'cycle',x+r.name.length*(small?21:20)+10,y,17,muted);
    const [a,b,A,B]=r.bounds;
    label(c,names[r.level]+'  ·  '+round((B-b)*(A-a))+' m²',small?114:x,small?485:67,small?14:12.6,muted,500);
    const close=get('close');
    oval(c,close.x+close.w/2,close.y+close.h/2,small?14:12,small?14:12,'#3444331c');
    glyph(c,'close',close.x+close.w/2,close.y+close.h/2,18,ink);
    const title=(text,y)=>label(c,text,x,y,12,muted,540);
    if(!small){
      title('场景',89);title('灯光',231);title('亮度',381);
      box(c,x,442,163,.85,0,'#37493322');
    }
    const lampPower=active(r);
    const local=[7,5,2].findIndex((mask,i)=>r.lights.every((enabled,j)=>enabled===!!(mask>>j&1))&&
      r.brightness===3-i&&r.speed===(fanRoom(r)?2-i:0));
    for(let i=0;i<4;i++){
      const b=get('scene'+i),active=i===local;
      const pressed=press?.action===b.id;
      box(c,b.x,b.y,b.w,b.h,10,active?'#315844':pressed?'#41684c36':'#66834f13');
      const color=active?'#fffde9':ink;
      if(small){
        glyph(c,b.id,b.x+18,b.y+23,19,color);
        label(c,presets[i],b.x+59,b.y+24,14,color,620,'center');
      }else{
        glyph(c,b.id,b.x+17,b.y+15,16,color);
        label(c,presets[i],b.x+10,b.y+36,13.4,color,560);
      }
    }
    function toggle(id,name,on) {
      const b=get(id),y=b.y+b.h/2;
      if(small){
        box(c,b.x,b.y,b.w,b.h,12,on?'#fef6d7e8':'#66834f1d');
        label(c,name,b.x+12,y+1,15,ink,570);
      }else label(c,name,b.x,y+1,13.5,ink,510);
      const x=b.x+b.w-(small?49:37),k=small?1:.87;
      box(c,x,y-11*k,41*k,22*k,11*k,on?'#46876a':'#636d62a7');
      oval(c,x+(on?30:11)*k,y,9.15*k,9.15*k,'#fffdf7');
    }
    for(let j=0;j<3;j++)toggle('light'+j,lightNames[j],r.lights[j]);
    function segmented(id,labels,offset,value) {
      const first=get(id+offset);
      box(c,first.x,first.y,first.w*labels.length,first.h,12,'#49613617');
      for(const [i,title] of labels.entries()){
        const b=get(id+(i+offset)),on=i+offset===value;
        if(on)box(c,b.x+3,b.y+3,b.w-6,b.h-6,9,'#fffef3',rim);
        label(c,title,b.x+b.w/2,b.y+b.h/2+1,small?15:13,on?ink:muted,on?610:490,'center');
      }
    }
    if(small){
      glyph(c,'bulb',35,646,22,ink);
      label(c,'亮度',55,647,15.5,ink,600);
    }
    segmented('dim',['柔和','适中','明亮'],1,lampPower?r.brightness:-1);
    if(fanRoom(r)){
      if(small){
        glyph(c,'fan',35,700,23,r.speed?'#257153':ink);
        label(c,'吊扇',55,701,15.5,ink,600);
      }else toggle('fan','吊扇',r.speed>0);
      segmented('speed',['关','低','中','高'],0,r.speed);
    }else{
      const b=get('cycle2');
      box(c,b.x,b.y,b.w,b.h,12,'#66834f19');
      label(c,'查看下个房间',b.x+b.w/2-8,b.y+b.h/2,15,ink,570,'center');
      glyph(c,'cycle',b.x+b.w/2+58,b.y+b.h/2,17,ink);
    }
    label(c,'全屋亮灯 '+totalLights()+'  ·  风扇 '+totalFans(),x,small?749:554,small?14:13,muted,550);
    if(small)label(c,'本地模拟',x,772,13,muted,520);
    else label(c,'本地模拟',969,67,12,muted,500,'right');
    const undo=get('undo2'),enabled=s.undo>0;
    const undoInk=enabled?'#204b39':muted;
    box(c,undo.x,undo.y,undo.w,undo.h,12,enabled?'#ffffff74':'#66834f11');
    glyph(c,'undo',undo.x+undo.w/2-(small?23:35),undo.y+undo.h/2,17,undoInk);
    label(c,small?'撤销':'撤销操作',undo.x+undo.w/2+11,undo.y+undo.h/2+.5,small?14.4:13.4,undoInk,550,'center');
  }

  // Sample the rendered background so the clock remains legible as the forest
  // crosses the top corner. A small halo softens transitions over bright paving.
  function cornerInk(c,x,y) {
    let sum=0,low=255,high=0;
    const {width,height,pixels}=frame;
    for(let i=-3;i<=3;i++)for(let j=-2;j<=2;j++){
      const pixel=pixels[floor((x+17*i)*width/w)+floor((y+13*j)*height/h)*width];
      const luminance=(pixel&255)*.26+(pixel>>8&255)*.67+(pixel>>16&255)*.07;
      sum+=luminance;
      low=min(low,luminance);high=max(high,luminance);
    }
    const dark=sum<4350;
    if(high-low>64){
      const halo=c.createRadialGradient(x,y,20,x,y,126);
      halo.addColorStop(0,dark?'#14211958':'#fffff55f');halo.addColorStop(1,'#ffffff00');
      oval(c,x,y,128,128,halo);
    }
    c.shadowColor=dark?'#1425189a':'#ffffff9c';c.shadowBlur=5;c.shadowOffsetY=1;
    return dark?'#fffff6':'#132218';
  }
  function dashboard(c) {
    const buttons=controls(false),r=panelRoom(),get=id=>buttons.find(b=>b.id===id);
    const stamp=(11*60+53+floor((s.second+28)/60))%1440;
    const time=floor(stamp/60)+':'+String(stamp%60).padStart(2,'0');
    if(small&&r){
      box(c,14,15,168,47,19,'#f4f7dfeb',rim);
      label(c,'12 月 15 日',25,39,13.5,muted,500);
      label(c,time,170,39,22,ink,520,'right');
    }else if(!small&&r){
      box(c,10,9,143,79,16,'#f4f6e0e3',rim,.8);
      label(c,'12 月 15 日   星期二',22,24,12,muted,530);
      label(c,time,18,59,45,ink,350,'left','"Helvetica Neue", sans-serif');
    }else{
      c.save();
      const textColor=cornerInk(c,74,44);
      label(c,'12 月 15 日   星期二',18,20,small?14:13,textColor,540);
      label(c,time,14,small?56:57,small?43:49,textColor,350,'left','"Helvetica Neue", sans-serif');
      c.restore();
    }
    if(!r){
      const x=small?408:18,y=small?36:612;
      c.save();
      const weather=cornerInk(c,small?364:63,y+8);
      label(c,'8°',x,y,small?35:32,weather,400,small?'right':'left');
      glyph(c,'cloud',x+(small?-59:52),y+3,small?29:23,weather);
      label(c,'多云  ·  体感 6°',x,y+29,small?14:12,weather,510,small?'right':'left');
      c.restore();
    }
    const row=get('level1');
    box(c,row.x,row.y,row.w*3,row.h,small?19:12,glass,rim);
    for(const [i,name] of ['外景','一楼','二楼'].entries()){
      const b=get('level'+i);
      if(s.level===i)box(c,b.x+3,b.y+3,b.w-6,b.h-6,small?16:9,'#fffef6');
      label(c,name,b.x+b.w/2,b.y+b.h/2+1,small?16:14,ink,s.level===i?690:510,'center');
    }
    const labels=get('labels');
    if(labels){
      box(c,labels.x,labels.y,labels.w,labels.h,small?18:12,glass,rim);
      glyph(c,'labels',labels.x+(small?26:20),labels.y+labels.h/2,small?24:19,ink);
      label(c,'房名',labels.x+(small?69:52),labels.y+labels.h/2+.5,small?16:14,ink,560,'center');
    }
    const start=get('home'),end=get('top');
    box(c,start.x,start.y,end.x+end.w-start.x,start.h,start.h/2,glass,rim);
    for(const id of ['home','prev','next','minus','plus','top','undo']){
      const b=get(id),y=b.y+b.h/2,x=b.x+b.w/2;
      if(id==='home'){
        box(c,b.x+4,b.y+4,b.w-8,b.h-8,b.h/2-4,'#263526');
        glyph(c,id,b.x+(small?23:21),y,small?21:18,'#ffffed');
        label(c,'归位',b.x+(small?56:49),y+1,small?15:14,'#fffef5',580,'center');
      }else{
        if(id==='undo')oval(c,x,y,b.h/2,b.h/2,glass,rim);
        if(press?.action===id)oval(c,x,y,b.h*.39,b.h*.39,'#64744038');
        glyph(c,id,x,y,small?26:21,id==='undo'&&!undo.length?'#748367':ink);
      }
    }
    if(r){
      c.save();
      c.translate(small?0:panelOffset(),small?panelOffset():0);
      c.globalAlpha*=small?(selected()?1:s.focus):min(1,s.focus*1.35);
      panel(c,buttons,r);
      c.restore();
    }
    if(s.message){
      const width=s.message.length*(small?15:14)+34,x=small?w/2:490,y=small?(r?368:626):611;
      box(c,x-width/2,y-17,width,34,17,'#20342eeb');
      label(c,s.message,x,y+1,small?15:14,'#fcffe9',570,'center');
    }
  }
  function draw(c) {
    const cam=camera();
    if(dirty||!frame){renderWorld(c,cam);lit=true;dirty=false;}
    if(lit){lightRooms();lit=false;}
    c.save();c.lineJoin=c.lineCap='round';c.imageSmoothingEnabled=true;
    c.drawImage(frame.canvas,0,0,w,h);
    for(const room of rooms)if(room.level===s.level)devices(c,cam,room);
    markers(c,cam);
    dashboard(c);
    c.restore();
  }

  function describe(){
    const r=selected();
    return names[s.level]+(r?'，'+r.name+'，'+active(r)+' 盏灯已开'+
      (fanRoom(r)?'，吊扇'+['关闭','低速','中速','高速'][r.speed]:''):'')+
      '。本地模拟，全屋亮灯 '+totalLights()+'，运行风扇 '+totalFans()+'。'+s.message;
  }

  // The tour is a sequence of ordinary drags and taps. It never sets a pose or a device.
  function replay(frame) {
    function orbit(start,end,yaw,pitch) {
      if(frame<start||frame>end)return;
      const t=(frame-start)/(end-start),phase=t*t*(3-2*t)-.5;
      const p={id:1,x:w/2-phase*yaw/(small?.009:.0056),y:(small?291:322)-phase*pitch/.0039};
      if(frame===start)down(p);
      else{move(p);if(frame===end)up(p);}
    }
    orbit(170,293,-1.18,-.036);orbit(300,425,-1.43,.012);
    orbit(432,538,-1.47,.01);orbit(542,634,-1.71,.36);orbit(639,685,-.84,-.12);
    orbit(690,769,-.78,.015);
    orbit(976,1212,1.11,.34);orbit(1840,1960,-.24,.04);
    const id=({858:'level1',1407:'room0',1970:'home',2308:'light0',2440:'fan',2578:'speed3',
      2725:'light2',2820:'room2',2934:'scene1',3080:'room0',3172:'scene3',3300:'undo2'})[frame];
    if(id){
      const b=(id.startsWith('room')?tags():controls()).find(b=>b.id===id);
      if(b){
        const p={id:1,x:b.x+(b.w||0)/2,y:b.y+(b.h||0)/2};
        down(p);up(p);
      }
    }
    return frame>=3410;
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,
    blur,key,tick,replay,controls,tags};
}
