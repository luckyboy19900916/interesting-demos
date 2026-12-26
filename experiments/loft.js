// Five seats in one room. Coordinates in metres: y is up, the fireplace is on the left wall.
// The software renderer also works on an offline Canvas 2D with no DOM, GL or imported assets.
function loft(store,reduced=false){
  const {sin,cos,sqrt,hypot,abs,min,max,ceil,floor,round,PI,pow,exp}=Math;
  const titles=['客厅','炉边','音柜','书桌','阁楼'], switchNames=['吊灯','炉火','柜灯','台灯','书灯','纸灯','窗景'];
  const s={view:0,turn:0,approach:0,lights:[1,2,2,2,2,2,0],sound:false,timer:0,paused:false,
    asleep:false,panel:false,hidden:false,message:''};
  const brightness=[.38,1,1,1,1,1,0];
  let w=1280,h=720,small=false,clock=0,press,tip=0,scene,frame,materials,dirty=true,settle=0;
  let seed=34147;
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
  // Pivot, radius, elevation above the floor, angle from +z, focal length, dollied distance.
  const shots=[
    [-.195,1.682,1.76,6.986,2.012,.351,820,1.278],
    [-3.31,.961,1.546,2.375,1.097,.967,553,.723],
    [4.25,1.059,.48,3.829,1.25,-.261,916,1.053],
    [5.66,1.126,7.881,3.122,1.619,-.917,922,.963],
    [3.853,3.633,1.915,5.593,4.078,-.548,858,1.432]
  ];
  function camera(){
    let [tx,ty,tz,d,y,angle,f,travel]=shots[s.view];
    angle+=s.turn;
    d-=travel*s.approach;
    y+=[-.19,-.21,-.21,.071,-.21][s.view]*s.approach;
    if(small){
      f*=[.486,.43,.42,.49,.5][s.view];
      if(!s.view){ty+=.163;tx-=.049;}
      if(s.view===1)tx+=.056;
      if(s.view===4){tx-=.175;ty-=.079;}
    }
    const a=cos(angle),b=sin(angle),dy=y-ty,dist=hypot(d,dy);
    return {x:tx+b*d,y,z:tz+a*d,a,b,t:d/dist,u:dy/dist,f,cx:w/2,cy:small?325:335};
  }
  function project(cam,x,y,z){
    x-=cam.x;y-=cam.y;z-=cam.z;
    const d=-cam.b*x-cam.a*z,k=1/(d*cam.t-y*cam.u);
    return [cam.cx+(cam.a*x-cam.b*z)*k*cam.f,cam.cy-(cam.t*y+cam.u*d)*k*cam.f,k];
  }

  const WOOD=1,FLOOR=2,CLOTH=3,RUG=4,BRASS=5,PAPER=6,FIRE=7,BULB=8,
    ART=9,WINDOW=10,MONITOR=11,RECORD=12,VU=13,BOOK=14,TABLE=15,SLAT=16,
    STONE=17,LINEN=18,SCREEN=19,SOFA=20,CRATE=21,DESK=22;
  const ink=0x211c23,walnut=0x613326,oak=0x995338,ebony=0x291e1a,cream=0xe8e3dc,
    orange=0xc45332,bronze=0xb57c40,white=0xf1e8dd,umber=0x391c16;
  function build(){
    const verts=[],faces=[],normals=[],colors=[],types=[],actions=[];
    let ox=0,oy=0,oz=0,ca=1,sa=0,action=-1;
    // Keep local coordinates for the desk, speaker units and chairs.
    function at(x=0,y=0,z=0,angle=0){ox=x;oy=y;oz=z;ca=cos(angle);sa=sin(angle);}
    function V(x,y,z){
      const id=verts.length;
      verts.push(ox+x*ca+z*sa,oy+y,oz+z*ca-x*sa);
      return id;
    }
    function tri(a,b,c,color,mat=0){
      const x=verts[b]-verts[a],y=verts[b+1]-verts[a+1],z=verts[b+2]-verts[a+2];
      const i=verts[c]-verts[a],j=verts[c+1]-verts[a+1],k=verts[c+2]-verts[a+2];
      const X=y*k-z*j,Y=z*i-x*k,Z=x*j-y*i,len=hypot(X,Y,Z);
      if(len<.0000001)return;
      normals.push(X/len,Y/len,Z/len);
      faces.push(a,b,c);colors.push(color);types.push(mat);actions.push(action);
    }
    function quad(a,b,c,d,color,m){tri(a,b,c,color,m);tri(a,c,d,color,m);}
    // All blocks are centre based.
    function block(x,y,z,X,Y,Z,color,m){
      X/=2;Y/=2;Z/=2;
      const a=V(x-X,y-Y,z+Z),b=V(x+X,y-Y,z+Z),c=V(x+X,y+Y,z+Z),d=V(x-X,y+Y,z+Z);
      const e=V(x-X,y-Y,z-Z),f=V(x+X,y-Y,z-Z),g=V(x+X,y+Y,z-Z),j=V(x-X,y+Y,z-Z);
      quad(a,b,c,d,color,m);quad(f,e,j,g,color,m);
      quad(b,f,g,c,color,m);quad(e,a,d,j,color,m);
      quad(d,c,g,j,color,m);quad(a,e,f,b,color,m);
    }
    function rod(x,y,z,X,Y,Z,r,color,m,n=8,r2=r){
      const L=hypot(X-x,Y-y,Z-z),a=(X-x)/L,b=(Y-y)/L,c=(Z-z)/L,H=hypot(a,c);
      const i=H?c/H:1,k=H?-a/H:0,ax=V(x,y,z),bx=V(X,Y,Z);
      let p,q;
      for(let j=0;j<=n;j++){
        const C=cos(tau*j/n),S=sin(tau*j/n),u=i*C+b*k*S,v=(c*i-a*k)*S,w=k*C-b*i*S;
        const A=V(x+u*r,y+v*r,z+w*r),B=V(X+u*r2,Y+v*r2,Z+w*r2);
        if(j){quad(p,A,B,q,color,m);tri(ax,A,p,color,m);tri(bx,q,B,color,m);}
        p=A;q=B;
      }
    }
    function lathe(x,y,z,rx,ry,rz,profile,color,m,n=24){
      let prev;
      for(const [dy,r] of profile){
        const row=[];
        for(let i=0;i<n;i++)row.push(V(x+rx*cos(tau*i/n)*r,y+ry*dy,z+rz*sin(tau*i/n)*r));
        if(prev)for(let i=0;i<n;i++){
          const j=(i+1)%n;quad(prev[i],row[i],row[j],prev[j],color,m);
        }
        prev=row;
      }
    }
    function ovalBody(x,y,z,X,Y,Z,color,m,n=20){
      const p=[];
      const segments=m===PAPER?26:m===BULB?18:12;
      if(m===BULB)n=32;
      for(let i=0;i<=segments;i++)p.push([-cos(PI*i/segments),sin(PI*i/segments)]);
      lathe(x,y,z,X,Y,Z,p,color,m,n);
    }
    function disk(x,y,z,rx,rz,height,color,m,n=30){
      lathe(x,y,z,rx,height/2,rz,[[-1,0],[-1,.97],[-.7,1],[.75,1],[1,.98],[1,0]],color,m,n);
    }
    // Rounded upholstered boxes, including slightly tilted backs and throw pillows.
    function soft(x,y,z,X,Y,Z,r,color,m=CLOTH,lean=0,roll=0){
      const C=cos(lean),S=sin(lean),A=cos(roll),B=sin(roll);
      const axes=[[0,1,2],[1,2,0],[2,0,1]],half=[X/2,Y/2,Z/2];
      r=min(r,...half);
      for(const [a,b,c] of axes)for(const side of [-1,1]){
        let prev;
        for(const v of [-1,-.999,-.6,.6,.999,1]){
          const row=[];
          for(const u of [-1,-.999,-.6,.6,.999,1]){
            const p=[];p[a]=side;p[b]=u;p[c]=v;
            const q=p.map(n=>abs(n)<.7?0:abs(n)===1?n:n*.44);
            const L=hypot(...q);
            const [dx,dy,dz]=q.map((n,i)=>(p[i]<0?-1:1)*(half[i]-r)+n*r/L);
            const h=C*dy-S*dz;
            row.push(V(x+dx*A-h*B,y+h*A+dx*B,z+S*dy+C*dz));
          }
          if(prev)for(let j=1;j<row.length;j++){
            if(side>0)quad(prev[j-1],prev[j],row[j],row[j-1],color,m);
            else quad(prev[j],prev[j-1],row[j-1],row[j],color,m);
          }
          prev=row;
        }
      }
    }
    function ring(x,y,z,rx,rz,r,color,m,n=48){
      for(let i=0;i<n;i++){
        const a=tau*i/n,b=tau*(i+1)/n;
        rod(x+cos(a)*rx,y,z+sin(a)*rz,x+cos(b)*rx,y,z+sin(b)*rz,r,color,m,5);
      }
    }
    function mug(x,y,z){
      rod(x,y,z,x,y+.095,z,.042,white,LINEN,16,.049);
      disk(x,y+.096,z,.044,.044,.002,umber,0,16);
      rod(x+.043,y+.021,z,x+.066,y+.033,z,.007,cream);
      rod(x+.066,y+.033,z,x+.066,y+.07,z,.007,cream);
      rod(x+.066,y+.07,z,x+.04,y+.08,z,.007,cream);
    }
    // Envelope, divided wood wall, gallery windows and folded curtains.
    block(1.3,-.08,5.25,10.5,.16,10.6,0xb1734f,FLOOR);
    block(1.3,5.68,5.25,10.5,.16,10.6,walnut,WOOD);
    block(1.3,2.8,-.07,10.5,5.6,.14,0x76504a,STONE);
    block(.23,2.7,.015,4.76,5.4,.036,0x3c2326,WOOD);
    for(let i=0;i<60;i++)block(-2.08+i*.078,2.68,.057,.032,5.34,.067,0x99543e,SLAT);
    block(.21,5.25,.126,4.57,.024,.026,cream,BULB);
    block(1.32,.055,.048,10.26,.11,.09,ebony);
    block(-3.85,2.8,1.65,.14,5.6,3.3,0x452a1e,STONE);
    block(6.43,2.8,3.12,.14,5.6,6.24,0x514041,STONE);
    block(6.36,.341,8.35,.105,.682,4.35,0x281e21,WOOD);
    block(6.31,.692,8.35,.133,.037,4.35,ink);
    for(let i=0;i<24;i++)block(6.32,2.67,4.35+i*.078,.095,5.34,.039,0xb55a35,SLAT);
    action=6;
    for(const side of [-1,1]){
      const x=side<0?-3.8:6.4,z=side<0?3.3:6.21;
      block(x,2.8,(z+10.5)/2,.05,5.6,10.5-z,0,WINDOW);
      for(let j=z;j<10.5;j+=2.08)block(x-side*.03,2.8,j,.09,5.6,.044,ink);
      for(const y of [.05,2.44,4.89])block(x-side*.03,y,(z+10.5)/2,.09,.07,10.5-z,ink);
      for(let i=0;i<14;i++){
        const zz=z+.056*i-.04;
        block(x-side*(.17+.034*cos(i*PI)),2.78,zz,.078,5.46,.058,0xdac6b1,LINEN);
      }
    }
    block(1.3,2.8,10.51,10.5,5.6,.05,0,WINDOW);
    action=-1;
    // Fireplace: a recessed aperture, iron surround, ash bed and hand laid split logs.
    at(-3.35,0,1.59,PI/2); action=1;
    block(0,2.8,-.375,2.85,5.6,.13,0x2b1916,STONE);
    block(0,.224,-.15,2.85,.448,.3,0x2d1b14,STONE);
    block(0,3.384,-.15,2.85,4.432,.3,0x281913,STONE);
    for(const side of [-1,1]){
      block(side*1.214,.808,-.15,.423,.72,.3,0x362830,STONE);
      block(side*.992,.808,.01,.063,.745,.062,ink);
      block(side*.931,.808,-.11,.087,.7,.25,0x5c4235,STONE);
    }
    for(const y of [.437,1.167])block(0,y,.009,2.05,.062,.066,ink);
    block(0,1.302,.049,2.34,.037,.118,walnut,WOOD);
    block(0,.435,.047,2.28,.045,.169,ebony,WOOD);
    block(0,.792,-.241,1.9,.699,.012,0x331412,FIRE);
    block(0,.484,-.12,1.845,.054,.253,0x943018,FIRE);
    for(let i=0;i<17;i++){
      const x=-.805+i*.094;
      rod(x,.478,-.145,x+.064,.486+rand()*.019,-.034,.022+rand()*.034,0x391418,WOOD,7);
    }
    for(const [x,z,r,X,h] of [[-.637,-.069,.046,-.309,.551],[-.459,-.102,.06,-.284,.588],
      [-.151,-.131,.054,.139,.536],[.73,-.085,.059,.578,.562]]){
      rod(x,.502,z,X,h,z-.04,r,0x351b14,WOOD,9,r*.855);
      rod(X,h,z-.04,X,h+.004,-.027,r*.72,0x55281c,WOOD,7,r*.67);
    }
    rod(.846,1.32,.052,.846,1.551,.052,.058,0xb39576,LINEN,14,.029);
    at(); action=5;
    for(let i=0;i<3;i++){
      const a=i*tau/3+.21;
      rod(-2.55+.24*cos(a),.008,.558+.24*sin(a),-2.55+.052*cos(a),.629,.558+.052*sin(a),.012,ink);
    }
    ovalBody(-2.55,.8,.558,.263,.425,.263,white,PAPER,48);
    // Framed ink wash, picture rail and ceiling pendants.
    action=0;
    block(.05,2.36,.129,2.24,1.49,.067,0x875930,BRASS);
    block(.05,2.36,.167,2.19,1.44,.014,white,ART);
    block(.05,3.25,.212,.85,.025,.053,bronze,BRASS);
    block(.05,3.233,.212,.8,.009,.053,white,BULB);
    for(const dx of [-.235,.235])block(.05+dx,3.25,.144,.012,.014,.134,bronze,BRASS);
    for(let i=0;i<3;i++){
      const t=i*tau/3;
      rod(-.67+.78*cos(t),3.588,2.9+.78*sin(t),-.67+.78*cos(t),5.58,2.9+.78*sin(t),.004,ebony);
    }
    ring(-.67,3.584,2.9,.795,.795,.029,bronze,BRASS);
    ring(-.67,3.561,2.9,.794,.794,.032,white,BULB,64);
    for(const [x,y,z,r] of [[1.66,3.193,3.23,.118],[2.23,3.512,2.775,.147],[1.69,3.95,3.61,.139]]){
      rod(x,y,z,x,5.58,z,.005,ebony);
      ovalBody(x,y,z,r,r,r,white,BULB);
    }
    // Modular seating, handwoven rug, ceramic tea set and reading table.
    action=-1;
    block(-.13,.016,2.646,4.85,.032,2.718,0xd5b59f,RUG);
    block(-.09,.12,1.278,3.24,.17,1.18,ebony,WOOD);
    block(.978,.12,2.145,1.1,.17,1.022,ebony,WOOD);
    soft(-.09,.654,.801,3.26,.58,.235,.065,0xe0dcd9,SOFA,-.09);
    for(const x of [-1.72,1.54])soft(x,.478,1.25,.225,.408,1.068,.068,cream,SOFA);
    for(let i=0;i<3;i++){
      const x=-1.118+i*1.019;
      soft(x,.333,i===2?1.77:1.393,1.013,.27,i===2?1.776:1.023,.071,cream,SOFA);
    }
    for(const [x,h,z,c,angle] of [[-1.32,.683,1.069,0xad4835,.068],[-.997,.667,1.144,0x5e756b,-.173],[-.122,.673,1.06,0x272b35,-.061],[.997,.682,1.12,orange,.11]]){
      soft(x,h,z,.424,.419,.173,.082,c,CLOTH,-.213,angle);
    }
    soft(.903,.478,2.344,.702,.061,.662,.025,0xbc4d31);
    soft(.903,.324,2.647,.7,.314,.067,.028,0xa53b29);
    for(const x of [-1.165,-.329])rod(x,.022,2.977,x,.293,2.977,.143,ebony,WOOD,18);
    disk(-.75,.315,2.98,.874,.46,.076,0x4b2417,TABLE,50);
    disk(-1.053,.363,2.949,.206,.158,.016,0x482b1b,WOOD);
    mug(-1.04,.371,2.944);
    action=7;
    block(-.445,.379,3.013,.332,.05,.22,cream,BOOK);
    for(const y of [.354,.406])block(-.445,y,3.013,.343,.009,.229,0x2d2925,WOOD);
    block(-.44,.413,3.01,.066,.002,.049,bronze,BRASS);
    action=-1;
    rod(-.72,.35,2.76,-.72,.493,2.76,.04,cream,LINEN,12);
    rod(-.72,.492,2.76,-.72,.522,2.76,.006,0xffdb94,BULB);
    at(-2.726,0,3.651,.927);
    rod(0,.04,0,0,.443,0,.044,ink);
    for(let i=0;i<4;i++)rod(0,.091,0,.362*cos(i*PI/2),.043,.362*sin(i*PI/2),.017,ink);
    soft(0,.463,0,.779,.16,.625,.065,0x713421,CLOTH,-.08);
    soft(0,.711,-.285,.748,.485,.122,.056,0x83402c,CLOTH,-.24);
    block(0,.724,-.358,.702,.29,.037,walnut,WOOD);
    soft(0,.319,.689,.665,.149,.408,.062,0x733522,CLOTH,-.09);
    rod(0,.036,.689,0,.306,.689,.037,ink);at();
    // Music cabinet. The amber meter follows the fireplace, never a song.
    const bookColors=[0xd4bbb1,0x544e55,0xb85b45,0x655440,0xe3d5bf,0xc0ad99,0x49584e,0x4c3435,0xe0d5c9];
    function books(x,y,z,count){
      for(let i=0;i<count;i++){
        const w=.026+.039*rand(),h=.144+.149*rand(),d=.128+.046*rand();
        const c=bookColors[floor(rand()*bookColors.length)];
        block(x+w/2,y+h/2,z,w,h,d,c,LINEN);
        if(i%3===0)block(x+w/2,y+h*.856,z+d/2,.83*w,.005,.002,bronze);
        x+=w+.003;
      }
    }
    function vase(x,y,z,h,c){
      rod(x,y,z,x,y+h,z,.058,c,LINEN,14,.034);
    }
    action=2;
    block(4.255,1.306,.118,3.54,2.59,.18,0x2a1817,CRATE);
    for(const x of [2.508,6.002])block(x,1.327,.317,.082,2.64,.558,0x321c19,WOOD);
    block(4.255,.314,.365,3.475,.628,.592,0x211416,WOOD);
    for(let i=0;i<42;i++)block(2.594+.081*i,.304,.668,.032,.548,.06,0x8e452c,SLAT);
    block(4.255,.621,.398,3.467,.047,.652,0x6e4323,TABLE);
    for(const y of [1.393,1.989,2.54]){
      block(4.255,y,.394,3.469,.043,.436,walnut,WOOD);
      if(y!==1.989)block(4.255,y-.023,.589,3.405,.018,.032,white,BULB);
      else for(const x of [2.997,4.2,5.501])disk(x,y-.027,.45,.053,.053,.012,white,BULB);
    }
    for(const x of [3.662,4.826])block(x,1.957,.39,.057,1.1,.42,umber,WOOD);
    books(2.762,1.416,.418,4);books(2.672,2.011,.417,6);books(3.802,2.011,.45,8);
    books(4.334,2.011,.42,6);books(5.004,2.011,.43,11);books(5.061,1.416,.412,5);
    for(let i=0;i<3;i++)block(4.049,1.431+i*.033,.408,.32-i*.034,.03,.19,bookColors[1+i*3]);
    ovalBody(3.328,2.115,.455,.101,.101,.101,bronze,BRASS);
    for(const x of [2.676,3.222,3.409,4.497,5.428,5.815])vase(x,1.418,.397,.131+rand()*.162,x===2.676||x===4.497?white:0x493935);
    action=8;
    for(const x of [3.018,5.531]){
      block(x,.862,.459,.299,.449,.307,0x2e1818,WOOD);
      block(x,.86,.615,.274,.418,.012,0x171316,CLOTH);
      for(const [h,r] of [[.779,.096],[.973,.038]]){
        rod(x,h,.617,x,h,.629,r,0xf5c383,BRASS,32);
        rod(x,h,.628,x,h,.632,r-.009,0x101017,0,32);
        rod(x,h,.63,x,h,.648,r*.44,0x2b2023,0,17,r*.19);
      }
    }
    block(3.798,.681,.483,.474,.075,.339,0x481d17,WOOD);
    disk(3.764,.723,.488,.156,.156,.016,0x0b0b10,0);
    disk(3.764,.733,.488,.038,.038,.003,orange);
    rod(3.983,.72,.345,3.983,.773,.345,.015,bronze,BRASS);
    rod(3.983,.773,.345,3.857,.737,.51,.006,bronze,BRASS);
    block(4.379,.726,.49,.463,.159,.334,0x221618,WOOD);
    block(4.338,.71,.661,.265,.074,.009,0x1e1717,VU);
    for(const x of [4.526,4.582])rod(x,.717,.651,x,.717,.677,.022,bronze,BRASS);
    block(4.923,.805,.384,.333,.33,.041,ink,RECORD);
    // Upper floor, glass railing, brass orrery and reading chair.
    action=-1;
    block(4.429,2.683,1.71,3.858,.2,3.42,0x351e1c,WOOD);
    block(4.429,2.788,1.71,3.858,.04,3.42,0x9f6849,FLOOR);
    block(2.557,1.31,3.354,.09,2.62,.092,0x181417);
    block(3.957,3.772,3.397,2.884,.036,.034,0x462e1e,WOOD);
    for(const x of [2.589,3.886,5.247])block(x,2.857,3.4,.025,.146,.039,bronze,BRASS);
    for(let i=0;i<13;i++){
      const y=2.736-i*.21,z=3.54+i*.216;
      block(5.785,y,z,.865,.083,.232,0x92391b,WOOD);
      if(i%4===0)rod(5.395,y,z,5.395,y+.939,z,.01,bronze,BRASS);
    }
    rod(5.395,3.777,3.39,5.395,1.006,6.237,.019,bronze,BRASS);
    action=4;
    block(4.066,4.197,.141,3.044,2.805,.188,0x2b1d1b,WOOD);
    for(let j=0;j<4;j++)block(2.55+j*1.014,4.174,.356,.072,2.808,.425,umber,WOOD);
    for(let j=0;j<5;j++){
      const y=2.942+j*.526;
      block(4.071,y,.37,3.078,.047,.454,umber,WOOD);
      for(let k=0;k<3;k++){
        if((j+2*k)%5===0)continue;
        const x=2.662+k*1.014;
        books(x,y+.024,.416,7+floor(rand()*5));books(x+.622,y+.024,.407,4);
        disk(x+.38,y-.03,.46,.046,.046,.014,white,BULB);
      }
    }
    disk(4.638,2.823,1.764,1.014,.856,.027,0xe3c9ac,CLOTH,42);
    at(4.738,2.835,1.698,-.454);
    for(const x of [-.26,.26])for(const z of [-.217,.217])rod(x,.006,z,x*.86,.305,z,.02,ebony,WOOD);
    soft(0,.325,0,.681,.148,.629,.053,0xd86035);
    soft(0,.62,-.251,.684,.559,.144,.069,0xd3653d,CLOTH,-.129);
    for(const x of [-.319,.319])soft(x,.469,.089,.073,.247,.342,.032,0x75392a);
    at();
    rod(4.037,2.834,1.679,4.037,4.176,1.679,.016,bronze,BRASS);
    disk(4.037,2.861,1.679,.137,.137,.044,bronze,BRASS);
    ovalBody(4.037,4.17,1.679,.129,.129,.129,white,BULB);
    block(6.277,3.962,1.419,.046,1.285,.824,bronze,BRASS);
    block(6.248,3.962,1.419,.02,1.238,.782,cream,ART);
    rod(3.149,2.81,2.624,3.149,3.667,2.624,.194,0x291716,WOOD,28,.163);
    rod(3.149,3.667,2.624,3.149,4.038,2.624,.022,bronze,BRASS);
    ovalBody(3.149,4.046,2.624,.094,.094,.094,white,BULB);
    for(const a of [-.4,.99,1.743]){
      for(let i=0;i<32;i++){
        const point=t=>[3.149+.36*cos(a)*sin(t),4.046+.333*cos(t),2.624+.369*sin(a)*sin(t)+cos(t)*.153];
        rod(...point(i*tau/32),...point((i+1)*tau/32),.007,bronze,BRASS,5);
      }
    }
    // Desk faces the east window. The monitor, book, radiant shade and switch are distinct targets.
    at(5.701,0,7.88,-PI/2); action=-1;
    block(0,.758,0,2.284,.073,.954,0x542a20,DESK);
    for(const x of [-1.02,1.02]){
      for(const z of [-.358,.358])block(x,.359,z,.048,.722,.047,ink);
      block(x,.041,0,.048,.051,.747,ink);
    }
    block(0,.492,.879,.536,.098,.488,0xb34124,CLOTH);
    block(0,.695,1.112,.532,.43,.048,0x5c261a,WOOD);
    rod(0,.015,.879,0,.459,.879,.043,ink);
    for(let i=0;i<4;i++)rod(0,.085,.879,.34*cos(i*PI/2),.016,.879+.34*sin(i*PI/2),.016,ink);
    action=6;
    block(-.194,.826,-.239,.361,.051,.182,ebony);
    block(-.194,.955,-.267,.067,.201,.06,ebony);
    block(-.194,1.167,-.237,1.016,.485,.052,0x191115);
    block(-.194,1.167,-.207,.979,.446,.01,0x384766,MONITOR);
    block(-.137,.811,.106,.461,.032,.17,0x282623,SCREEN);
    mug(-.835,.798,.094);
    for(let i=0;i<3;i++){
      const x=.146+i*.143;
      rod(x,.365,-.548,x-.06,2.86,-.548,.008,0x796c2e);
      for(let j=0;j<13;j++){
        const y=1.28+rand()*1.47;
        rod(x-.04,y,-.55,x+(rand()-.5)*.303,y+.095,-.51+rand()*.04,.018,0x676136,CLOTH,5,.001);
      }
    }
    action=3;
    disk(.822,.823,-.134,.115,.115,.061,bronze,BRASS);
    rod(.822,.828,-.134,.767,1.239,-.143,.017,bronze,BRASS,16);
    rod(.767,1.239,-.143,.468,1.392,.083,.016,bronze,BRASS,16);
    rod(.767,1.239,-.163,.767,1.239,-.123,.028,bronze,BRASS,16);
    rod(.768,1.239,-.122,.768,1.239,-.115,.013,umber,BRASS,12);
    rod(.468,1.392,.083,.488,1.305,.084,.013,bronze,BRASS);
    rod(.49,1.268,.085,.468,1.388,.083,.127,bronze,BRASS,36,.016);
    rod(.491,1.263,.085,.49,1.268,.085,.127,bronze,BRASS,36,.127);
    rod(.496,1.258,.085,.49,1.271,.085,.104,white,BULB,20);
    action=7;
    block(.572,.805,.151,.48,.019,.273,0x643427,WOOD);
    for(const x of [.455,.689])block(x,.823,.151,.23,.023,.264,cream,BOOK);
    return {verts:new Float32Array(verts),screen:new Float32Array(verts.length),flags:new Uint8Array(verts.length),
      faces:new Uint32Array(faces),normals:new Float32Array(normals),colors:new Uint32Array(colors),
      types:new Uint8Array(types),actions:new Int8Array(actions)};
  }

  // Linear reciprocal depth across each projected triangle. A near-plane clip lets
  // the view pass along an unbroken wall or across the mezzanine floor.
  function raster(cam){
    const {W,H,depth,ids}=frame,{verts,screen,faces,flags}=scene;
    const fx=cam.f*W/w,fy=cam.f*H/h,cx=cam.cx*W/w,cy=cam.cy*H/h;
    for(let i=0;i<verts.length;i+=3){
      const x=verts[i]-cam.x,y=verts[i+1]-cam.y,z=verts[i+2]-cam.z;
      const d=-cam.b*x-cam.a*z,Z=d*cam.t-y*cam.u;
      screen[i]=(cam.a*x-cam.b*z)*fx;
      screen[i+1]=-(cam.t*y+cam.u*d)*fy;
      screen[i+2]=Z;
      flags[i]=(screen[i]<-cx*Z?1:0)|(screen[i]>(W-cx)*Z?2:0)|
        (screen[i+1]<-cy*Z?4:0)|(screen[i+1]>(H-cy)*Z?8:0)|(Z<.065?16:0);
    }
    function scan(x0,y0,z0,x1,y1,z1,x2,y2,z2,id){
      if((x1-x0)*(y2-y0)>=(x2-x0)*(y1-y0))return;
      if(max(x0,x1,x2)<0||min(x0,x1,x2)>=W)return;
      let tmp;
      if(y0>y1){tmp=y0;y0=y1;y1=tmp;tmp=x0;x0=x1;x1=tmp;tmp=z0;z0=z1;z1=tmp;}
      if(y1>y2){tmp=y2;y2=y1;y1=tmp;tmp=x2;x2=x1;x1=tmp;tmp=z2;z2=z1;z1=tmp;}
      if(y0>y1){tmp=y0;y0=y1;y1=tmp;tmp=x0;x0=x1;x1=tmp;tmp=z0;z0=z1;z1=tmp;}
      const start=max(0,ceil(y0-.5)),end=min(H,ceil(y2-.5));
      if(end<=start)return;
      const k=(x2-x0)/(y2-y0),dx=x1-x0-(y1-y0)*k;
      if(abs(dx)<1e-6)return;
      const dz=(z2-z0)/(y2-y0),step=(z1-z0-dz*(y1-y0))/dx;
      const top=(x1-x0)/(y1-y0),bot=(x2-x1)/(y2-y1);
      for(let y=start;y<end;y++){
        const d=y+.5-y0,a=x0+d*k,b=y+.5<y1?x0+d*top:x1+(y+.5-y1)*bot;
        const lo=max(0,ceil(min(a,b)-.5)),hi=min(W,ceil(max(a,b)-.5));
        let Z=z0+d*dz+(lo+.5-a)*step;
        for(let p=y*W+lo,to=y*W+hi;p<to;p++,Z+=step){
          if(Z>depth[p]){depth[p]=Z;ids[p]=id;}
        }
      }
    }
    depth.fill(0);
    const near=.065;
    for(let i=0;i<faces.length;i+=3){
      const A=faces[i],B=faces[i+1],C=faces[i+2];
      if(flags[A]&flags[B]&flags[C])continue;
      const za=screen[A+2],zb=screen[B+2],zc=screen[C+2];
      if(min(za,zb,zc)>=near){
        const a=1/za,b=1/zb,c=1/zc;
        scan(cx+screen[A]*a,cy+screen[A+1]*a,a,cx+screen[B]*b,cy+screen[B+1]*b,b,
          cx+screen[C]*c,cy+screen[C+1]*c,c,i/3);
      }else if(max(za,zb,zc)>near){
        let j=C;
        const poly=[];
        for(const k of [A,B,C]){
          const a=screen[j+2],b=screen[k+2];
          if((a>=near)!==(b>=near)){
            const t=(near-a)/(b-a);
            poly.push([cx+mix(screen[j],screen[k],t)/near,cy+mix(screen[j+1],screen[k+1],t)/near,1/near]);
          }
          if(b>=near)poly.push([cx+screen[k]/b,cy+screen[k+1]/b,1/b]);
          j=k;
        }
        for(let k=2;k<poly.length;k++)scan(...poly[0],...poly[k-1],...poly[k],i/3);
      }
    }
  }

  // Tileable value noise for timber, fibres, plaster and flame eddies.
  function surfaces(){
    const raw=new Int8Array(65536),noise=new Float32Array(65536),grain=new Float32Array(65536);
    for(let i=0;i<raw.length;i++)raw[i]=floor(rand()*129)-64;
    for(let step=64;step>=2;step>>=1){
      for(let y=0;y<256;y++){
        const a=y-y%step,b=(a+step)&255,t=(y-a)/step;
        for(let x=0;x<256;x++){
          const i=x-x%step,j=(i+step)&255,u=(x-i)/step;
          noise[(y<<8)+x]+=mix(mix(raw[(a<<8)+i],raw[(a<<8)+j],u),
            mix(raw[(b<<8)+i],raw[(b<<8)+j],u),t)*.18;
        }
      }
    }
    for(let i=0;i<65536;i++){
      const n=noise[i],u=(i>>8)*tau/256;
      grain[i]=sin(21*u+n*.27)*2.9+cos(55*u+n*.5)*1.1+n*.33+raw[i]*.032;
    }
    // Local contact shadows placed on both storeys, with soft edges and occlusion at wall junctions.
    const shade=new Uint8Array(1024*1024),up=new Uint8Array(512*512);
    function shadow(x,z,X,Z,spread,weight,top=false,oval=false){
      const data=top?up:shade,N=top?512:1024,k=94;
      const ox=top?2.36:-4,oy=0;
      for(let j=max(0,floor((z-Z-spread-oy)*k));j<min(N,ceil((z+Z+spread-oy)*k));j++){
        const v=abs(j/k+oy-z);
        for(let i=max(0,floor((x-X-spread-ox)*k));i<min(N,ceil((x+X+spread-ox)*k));i++){
          const u=abs(i/k+ox-x);
          const d=oval?max(0,(hypot(u/X,v/Z)-1)*min(X,Z)):hypot(max(0,u-X),max(0,v-Z));
          const value=weight*max(0,1-d/spread)**2;
          const p=j*N+i;
          data[p]=min(226,data[p]+(255-data[p])*value);
        }
      }
    }
    shadow(-.08,1.26,1.638,.604,.426,.68);shadow(.978,2.104,.549,.56,.331,.65);
    shadow(-.727,2.97,.871,.45,.38,.48,false,true);
    for(const x of [-1.165,-.329])shadow(x,2.977,.156,.156,.161,.51,false,true);
    shadow(-2.445,3.796,.534,.28,.293,.48,false,true);
    shadow(4.3,.25,1.8,.416,.424,.62);shadow(-3.44,1.53,.1,1.482,.278,.46);
    shadow(-2.53,.558,.165,.167,.244,.28,false,true);
    for(let i=0;i<3;i++){
      const a=i*tau/3+.21;
      shadow(-2.55+.24*cos(a),.558+.24*sin(a),.014,.016,.081,.71,false,true);
    }
    shadow(2.553,3.35,.052,.054,.21,.53);shadow(5.58,7.877,.5,1.147,.432,.47);
    shadow(4.799,7.911,.29,.26,.243,.38,false,true);
    shadow(3.144,2.622,.237,.235,.164,.48,true,true);
    shadow(4.79,1.654,.361,.303,.261,.47,true,true);
    shadow(4.07,.35,1.525,.235,.398,.58,true);
    return {raw,noise,grain,shade,up};
  }

  // Original wash on a paper ground. The small print on the landing is a mountain study.
  function paintings(noise,raw){
    const panels=[];
    for(const vertical of [false,true]){
      const pic=new Uint32Array(512*512);
      for(let j=0;j<512;j++)for(let i=0;i<512;i++){
        const x=i/512,y=j/512,u=(j&255)*256+(i&255),v=(j>>1)*256+(i>>1);
        const n=noise[u],m=noise[v],r=raw[u],edge=m*.002+n*.001;
        let R=235+r*.115+n*.31,G=215+r*.088+n*.27,B=195+r*.134+n*.31;
        if(!vertical){
          const X=(x-.587)*1.5,Y=y-.46,d=hypot(X,Y);
          const wash=exp(-(((Y+.044*sin(x*11)+edge*2)*4)**2)-.74*X*X);
          const g=wash*clamp(.65+n*.022+m*.016,0,1.24);
          R-=g*83;G-=g*113;B-=g*116;
          const smudge=abs(Y+.146*(x-.5)+.055*cos(8*x)+edge);
          const stroke=clamp(1.25-(smudge-edge)*12+r*.0024,0,1);
          const stroke2=clamp(1.08-(abs(Y+X*.69+.024+edge*1.41)-edge)*14,0,1)*clamp(1.8-abs(X)*3.65,0,1);
          const dark=max(stroke,stroke2,d<.159+edge*.21?.94:0);
          R=mix(R,33+n*.84,dark);G=mix(G,31+n*.76,dark);B=mix(B,45+n*.85,dark);
          if(d>.158+edge*.24&&d<.229+.018*sin(13*x)+edge*.45){
            const gold=n*.82+r*.44+28*sin(x*27);
            R=206+gold;G=161+gold;B=94+gold;
          }
        }else{
          if(hypot((x-.664)*.631,y-.415)<.051){R=198;G=83;B=39;}
          for(let k=0;k<4;k++){
            const hill=.512+.109*k+.05*sin(6*x+k*3)+.022*cos(x*9+k)+edge*.68;
            if(y>hill){
              const value=159-35*k+n*.74+(y-hill)*97;
              R=value+3;G=value+9;B=value+1;
            }
          }
        }
        pic[j*512+i]=(min(255,max(0,R))<<16)|(min(255,max(0,G))<<8)|min(255,max(0,B))|0;
      }
      panels.push(pic);
    }
    return panels;
  }

  function buffer(c,W,H){
    const canvas=typeof OffscreenCanvas!=='undefined'?new OffscreenCanvas(W,H):
      typeof document!=='undefined'?document.createElement('canvas'):new c.canvas.constructor(W,H);
    canvas.width=W;canvas.height=H;
    return canvas;
  }
  function buildFrame(c,moving){
    const W=moving?(small?361:688):round(clamp(c.canvas.width,small?510:1024,small?720:1376));
    const H=round(h*W/w);
    if(frame&&frame.W===W&&frame.H===H)return;
    const canvas=buffer(c,W,H);
    const ctx=canvas.getContext('2d'),image=ctx.createImageData(W,H);
    frame={W,H,canvas,ctx,image,pixels:new Uint32Array(image.data.buffer),
      depth:new Float32Array(W*H),ids:new Uint32Array(W*H)};
  }
  // Light from the far bank is sampled at a second plane beyond the window.
  // Bake both skies once; camera translation still changes the ray intersection.
  function skyline(raw){
    const dusk=new Uint32Array(1024*512),dawn=new Uint32Array(1024*512);
    for(let i=0;i<1024;i++){
      const n=floor(i/47),k=floor(i/61);
      const roof=249+raw[n&255]*.207;
      const ridge=222+3.46*sin(i*tau*2/1024)+1.331*sin(i*tau*5/1024)+.94*cos(i*tau*7/1024);
      const column=floor(i/10),dx=abs(i%10-4.5);
      for(let j=0;j<512;j++){
        const d=clamp((j-34)/197,0,1),h=d*d*d;
        let r=15+83*h,g=19+39*h,b=34+29*h;
        let R=181+74*d,G=99+128*d,B=86+89*d;
        if(j>=ridge){
          const a=clamp((j-ridge)/3,0,1);
          r=75-43*a;g=45-18*a;b=52-17*a;R=158-27*a;G=116-26*a;B=111-14*a;
        }
        if(j>=roof){
          const c=raw[(column&255)*256+floor(j/8)],light=c>39&&j>roof+8;
          const dy=abs(j%8-4),spot=light?1/(1+.24*dx*dx+.72*dy*dy):0;
          const block=raw[(k*7)&255]*.04+raw[(n*9+22)&255]*.021;
          const w=(j>376?.22:j>317?.527:1)*(spot*.5+(light?.022:0));
          r=27+block+w*(140+c);g=24+block+w*(78+c);b=34+block+w*(37+c);
          R=r*.729+31;G=g*.754+21;B=b*.72+22;
        }
        if(j<ridge-12&&raw[((i&255)<<8)+(j&255)]===62&&raw[(i*119+j*23)&65535]>60){
          r=201;g=187;b=161;
        }
        dusk[j*1024+i]=(r<<16)|(g<<8)|b;dawn[j*1024+i]=(R<<16)|(G<<8)|B;
      }
    }
    for(const [x,y,radius] of [[11,198,12],[451,210,9],[588,193,15],[237,225,12],[335,220,4],
      [652,229,4],[174,267,6],[676,253,5],[225,182,6],[825,213,11],[930,242,5]]){
      for(let i=-radius;i<=radius;i++)for(let j=-radius;j<=radius;j++){
        const p=(y+j)*1024+((x+i)&1023),c=dusk[p],r=(i*i+j*j)/(radius*radius);
        const t=max(0,1-r)**3*.225+max(0,1-26*r);
        dusk[p]=(min(255,(c>>16)+260*t)<<16)|(min(255,(c>>8&255)+229*t)<<8)|min(255,(c&255)+166*t);
      }
    }
    return {dusk,dawn};
  }

  // Determine shading frequency by material. Geometry and depth are always
  // resolved at full buffer resolution, even for flat interior wall regions.
  const reuseX=new Uint8Array(DESK+1).fill(3),reuseY=new Uint8Array(DESK+1).fill(3);
  for(const kind of [PAPER,FIRE,BOOK,BRASS,RECORD,BULB,MONITOR])reuseX[kind]=reuseY[kind]=0;
  for(const kind of [ART,RUG,TABLE,SOFA,DESK])reuseX[kind]=reuseY[kind]=1;
  reuseX[FLOOR]=reuseX[WINDOW]=1;reuseY[FLOOR]=reuseY[WINDOW]=0;
  function illuminate(cam){
    const {W,H,pixels,ids,depth}=frame;
    const {colors,normals,types,actions}=scene;
    const {raw,noise,grain,shade,up,paint,skyline:{dusk,dawn}}=materials;
    const [main,heat,shelf,desk,loft,paper,sky]=brightness;
    const slope=w/(W*cam.f),slant=h/(H*cam.f),start=(.5*w/W-cam.cx)/cam.f;
    const glow=max(0,(main-.38)/.62),cool=1-glow,fibre=settle>0 ? .234 : 1;
    const tx=cam.x+(-3.24-cam.x)*cam.y/(cam.y+.81);
    const tz=cam.z+(1.59-cam.z)*cam.y/(cam.y+.81);
    const linX=cam.x+(5.616-cam.x)*(cam.y-.799)/(cam.y-.336);
    const linZ=cam.z+(8.365-cam.z)*(cam.y-.799)/(cam.y-.336);
    const twilight=(1-sky)*(.56+.44*cool);
    const overheadX=cam.x+(-.67-cam.x)*cam.y/(cam.y+3.56);
    const overheadZ=cam.z+(2.9-cam.z)*cam.y/(cam.y+3.56);
    let fireCount=0;
    for(let j=0,p=0;j<H;j++){
      const v=(cam.cy-.5*h/H)/cam.f-j*slant,front=cam.t+v*cam.u,dy=v*cam.t-cam.u;
      for(let i=0;i<W;i++,p++){
        const inv=depth[p];
        if(!inv){pixels[p]=0xff251a19;continue;}
        const id=ids[p],kind=types[id],act=actions[id];
        if(settle>0){
          if((j&reuseY[kind])&&ids[p-W]===id){pixels[p]=pixels[p-W];continue;}
          if((i&reuseX[kind])&&ids[p-1]===id){pixels[p]=pixels[p-1];continue;}
        }
        const d=1/inv,u=start+i*slope;
        const x=cam.x+d*(cam.a*u-cam.b*front),y=cam.y+d*dy,z=cam.z-d*(cam.b*u+cam.a*front);
        const nx=normals[id*3],ny=normals[id*3+1],nz=normals[id*3+2];
        const ix=floor((x+z*.55)*363)&255,iy=floor((y-z*.73)*363)&255;
        const grainIndex=iy*256+ix;
        const grainValue=raw[grainIndex];
        let col=colors[id],light=1,bias=0,shine=0,r,g,b;
        if(kind===WINDOW){
          const east=x>6.36,south=z>10.423;
          if(!east&&!south){
            // The western pane sees sky above the river, clear of the town.
            const haze=clamp((4.11-y)*.343,0,1);
            r=mix(21+107*haze,135+119*haze,sky);
            g=mix(29+79*haze,72+142*haze,sky);
            b=mix(64+95*haze,61+105*haze,sky);
            pixels[p]=0xff000000|(b<<16)|(g<<8)|r|0;continue;
          }
          const k=south?(24-cam.z)/(z-cam.z):(16.225-cam.x)/(x-cam.x);
          const U=south?cam.x+k*(x-cam.x):cam.z+k*(z-cam.z);
          const V=cam.y+k*(y-cam.y),n=(clamp(floor(231-(V-1.24)*32),0,511)<<10)+(floor(U*56)&1023);
          let land=sky>.995?dawn[n]:dusk[n];
          if(sky>.001&&sky<.995){
            const a=dawn[n];
            land=(mix(land>>16,a>>16,sky)<<16)|(mix(land>>8&255,a>>8&255,sky)<<8)|mix(land&255,a&255,sky);
          }
          pixels[p]=0xff000000|((land&255)<<16)|(land&0xff00)|(land>>16);continue;
        }
        if(kind===BULB||kind===PAPER){
          const level=act<0?s.asleep?0:1:act===0&&brightness[0]>0?.813+.187*brightness[0]:brightness[act];
          const edge=abs((nx*(cam.x-x)+ny*(cam.y-y)+nz*(cam.z-z))*inv);
          const volume=kind===PAPER?-.741*(x+2.55)+.196*(y-.8)+.68*(z-.558)+.008*grainValue/64:.08*edge;
          r=51+level*(216+volume*63);g=48+level*(175+volume*97);b=56+level*(119+volume*149);
          if(kind===BULB){r+=level*29;g+=level*13;b+=level*26;}
          else{
            const rib=min(abs(y-.527),abs(y-.696),abs(y-.882),abs(y-1.054));
            const width=max(.0058,d*1.604/(cam.f*W/w));
            const f=.17+.83*min(1,rib/width);
            r*=f;g*=f;b*=f;
          }
          pixels[p]=0xff000000|(min(b,255)<<16)|(min(g,255)<<8)|min(r,255)|0;continue;
        }
        if(kind===FIRE){
          if(!fireCount){frame.x0=i;frame.x1=i;frame.y0=j;}
          frame.x0=min(i,frame.x0);frame.x1=max(i,frame.x1);frame.y1=j;
          fireCount++;
          continue;
        }
        if(kind===MONITOR&&s.asleep){pixels[p]=0xff151016;continue;}
        if(kind===MONITOR||kind===RECORD){
          const U=kind===MONITOR?(z-7.686)/.98:(x-4.923)/.333,V=kind===MONITOR?(1.167-y)/.446:(.805-y)/.33;
          const radius=sqrt((U*(kind===MONITOR?2.19:1))**2+(V+.046)**2);
          const moon=radius<.191||radius>.205&&radius<.212;
          const wave=max(0,1-abs(V-.174-sin(U*14)*.047)*15);
          const grid=kind===MONITOR&&abs((U*21)%1)<.021||kind===MONITOR&&abs((V*10)%1)<.021;
          const n=wave*wave*56+(grid?12:0);
          r=moon?237:57+54*V+n;g=moon?213:70+23*V+n;b=moon?184:100+7*V+n;
          if(kind===RECORD&&V>.143+.061*cos(9*U)){
            const q=55*max(0,1-abs(U)*8+grainValue*.004);
            r=29+q;g=27+q*.7;b=46+q*.51;
          }
          pixels[p]=0xff000000|(b<<16)|(g<<8)|r|0;continue;
        }
        if(kind===ART){
          const upper=y>3.314;
          const I=upper?(z-1.028)*654.7:(x+1.045)*233.79,J=upper?(4.581-y)*413.54:(3.08-y)*355.54;
          col=paint[upper?1:0][(clamp(J|0,0,511)<<9)+clamp(I|0,0,511)];
          light=upper?1.312:1.393-.225*glow;
        }
        if(kind===WOOD||kind===FLOOR||kind===TABLE||kind===SLAT||kind===DESK){
          const L=kind===SLAT||abs(nx)>.7&&kind!==DESK?y:kind===DESK?z:x;
          const G=kind===SLAT?x+z:abs(ny)>.6?kind===DESK?x:z:y;
          bias=fibre*(grain[((floor(G*411)&255)<<8)+(floor(L*105)&255)]*.81+grainValue*.024);
          if(kind===FLOOR){
            const row=floor(z*3.27),a=z*3.27-row,o=x*.533+row*.379,q=o-floor(o);
            // Project the footprint of a pixel onto the planks to keep the fine
            // seams continuous at a grazing angle and at both render resolutions.
            const along=d*slant/max(.066,abs(dy)),across=d*slope;
            const width=max(.004,1.96*(along*abs(cam.a)+across*abs(cam.b)));
            const end=max(.001,.32*(along*abs(cam.b)+across*abs(cam.a)));
            const groove=max(max(0,1-min(a,1-a)/width)*min(1,.008/width),
              max(0,1-min(q,1-q)/end)*min(1,.0014/end));
            light=(1-.519*groove)*(1+raw[row&255]*.00137+raw[((floor(o)&255)<<8)+(row&255)]*.0009);
          }
          if(kind===SLAT)light*=nz>.7||nx<-.7?.973:.457;
        }
        if(kind===LINEN||kind===CLOTH||kind===SOFA)bias=fibre*(grainValue*.095+noise[grainIndex]*.05);
        if(kind===STONE||kind===CRATE){
          bias=fibre*(grainValue*.029+noise[((floor((z+x)*33)&255)<<8)+(floor(y*36)&255)]*.135);
          if(kind===CRATE)light*=.68+.46*min(1,abs((y-1.434)% .59)*2.65);
        }
        if(kind===RUG){
          col=x<-1.13?hypot(x+1.71,z-3.618)<.893?0xcfa88f:0x9d6353:
            x<.007?hypot(x+1.067,z-2.565)<1.001?0xcbb7ad:0x515565:
            hypot(x-2.232,z-2.882)<1.19?0xd4c8ba:0xa04932;
          const weave=raw[((floor(z*206)&255)<<8)+(floor(x*181)&255)];
          bias=fibre*(weave*.325+grainValue*.183+((floor(x*188)+floor(z*232))%2===0?5:-5));
        }
        if(y<.052&&ny>.74){
          light*=1-shade[(clamp(floor(z*94),0,1023)<<10)+clamp(floor((x+4)*94),0,1023)]/255;
          light*=.62+.38*min(1,max(.02,min(z,x+3.77,6.35-x)*2.48));
          const D=(x-tx)**2*2.7+(z-tz)**2*4.2;
          shine=64*heat/((1+D)*(1+D))+
            22*paper/(1+((x+2.234)**2+(z-.892)**2)*7);
          if(kind===FLOOR){
            // Rough timber stretches the light along a grazing view of the boards.
            const lamp=(x-overheadX)**2*2.7+(z-overheadZ)**2*.52;
            shine+=glow*74/(1+lamp)**2+
              shelf*54/(1+7*(x-3.024)**2+2*(z-3.89)**2)+
              heat*83/(1+6*(x+1.874+cam.b)**2+1.9*(z-4.028)**2);
            light*=.857;
          }
        }else if(y>2.793&&y<2.857&&ny>.74){
          light*=1-up[(clamp(floor(z*94),0,511)<<9)+clamp(floor((x-2.36)*94),0,511)]/255;
        }
        if(kind===SOFA&&ny>.61){
          const edge=min(abs(x+1.612),abs(x+.609),abs(x-.407),abs(x-1.417),max(0,z-.938));
          light*=.764+.236*min(1,edge*8.46);
          for(let k=0;k<4;k++){
            const px=k===0?-1.35:k===1?-.986:k===2?-.12:.993;
            light*=1-.31*max(0,1-abs(x-px)*3.49-abs(z-1.141)*5.29);
          }
        }
        if(kind===TABLE&&ny>.7){
          if(y<.42){
            const D=(x+1.49-.196*cam.b)**2*5.14+(z-2.939+.117*(x+1.31))**2*9.541;
            shine=heat*197/((1+D)*(1+D))+glow*53/(1+14*(x+.932)**2+58*(z-2.884)**2);
            light*=1-.613*max(0,1-abs(x+1.049)*3.21-abs(z-2.991)*4.51);
            light*=1-.672*max(0,1-abs(x+.454)*4.31-abs(z-3.023)*5.91);
          }
        }
        if(kind===DESK&&ny>.71){
          shine=168*desk/(1+28*(x-linX)**2+23*(z-linZ)**2);
          shine+=72*desk/(1+17*(x-5.265)**2+81*(z-8.388+.344*(x-5.462))**2);
          light*=.691;
          light*=1-.672*max(0,1-abs(z-7.041)*8.022-abs(x-5.601)*9.337);
          light*=1-.63*max(0,1-abs(z-8.701)*7.072-abs(x-5.817)*6.778);
          light*=1-.779*max(0,1-abs(z-7.693)*1.58-abs(x-5.844)*3.39);
        }
        if(kind===BOOK&&x>4.5){
          const U=(z-8.22)*4.27,V=(5.681-x)*3.81;
          bias=V>.063&&V<.812&&U>.097&&U<1.88&&abs(U-.998)>.102&&abs((V*15)%1)<.114?-79:0;
          if(U>1.591&&U<1.73&&V>.743&&V<.87)col=orange;
          light=.764;shine=desk*18;
        }
        if(kind===SCREEN&&ny>.67){
          bias=abs(((x-5.599)*39)%1)<.15||abs(((z-7.742)*33)%1)<.14?-11:13;
        }
        if(kind===BRASS){
          const facing=(nx*(cam.x-x)+ny*(cam.y-y)+nz*(cam.z-z))*inv;
          const spot=max(0,.63*nx+.69*ny+.331*nz);
          shine=2+252*spot**9+213*max(0,1-abs(facing-.844)*6.2)**4;
          light*=x>4.5?.24+.26*facing:.441+.365*facing;
        }
        const side=.842+.155*ny+.056*nx+.039*nz;
        const under=y<2.58?clamp(min(x-2.26,3.71-z)*1.71,0,1):0;
        const ambient=.152-.046*under+.045*ny+.034*sky;
        let warm=main*1.207/(1+.115*((x+.485)**2+(y-2.686)**2+(z-2.536)**2));
        warm*=1-.77*under;
        if(y>2.28&&z<3.48){
          warm+=loft*.213*min(1,(y-2.28)*1.71)/(1+.21*(x-3.284)**2+.192*(z-2.6)**2);
        }
        if(x>2.4){
          if(z>4){
            const dx=x-5.613,dz=z-8.371;
            const penumbra=min(1,(x-2.4)*.54,(z-4)*.49);
            warm+=penumbra*(.092+desk*1.469/(1+9.3*(dx*dx+(y-1.026)**2+dz*dz)));
            if(y<.08||x>6.233)warm+=penumbra*.244;
          }else if(y>2.59){
            warm+=loft*(.101+.936/(1+.829*((x-4.047)**2+(z-1.689)**2+(y-4.102)**2))+
              .463/(1+1.567*((x-3.143)**2+(z-2.619)**2+(y-4.041)**2)));
            if(z<.61&&x<5.64){
              const slot=clamp(floor((x-2.55)/1.014),0,2);
              const row=clamp(ceil((y-2.942)/.526),0,4);
              const dy=2.942+row*.526-y,dx=x-3.042-slot*1.014;
              warm*=.7+.3*clamp((.56-abs(dx))*8,0,1);
              if((row+slot*2)%5!==0)warm+=loft*.98/(1+27*dx*dx+21*dy*dy);
            }
            if(x>6.16){
              const spill=1.2/(1+.38*(z-1.672)**2+1.44*(y-3.671)**2);
              warm+=loft*.181*spill;
            }
          }else if(z<1.8){
            const dx=abs(x-4.245),dz=abs(z-.497),dy=min(abs(y-1.352),abs(y-2.465));
            warm+=shelf*(.792/(1+3.2*dx*dx+5*dz*dz+6*dy*dy)+.257/(1+4*dz*dz));
          }
        }
        let fire=0;
        if(x<.871&&y<3.36&&z<4.64){
          const dx=x+3.223,dy=y-.739,dz=z-1.59;
          fire=heat*(2.658/(1+2.823*(dx*dx+dy*dy+dz*dz*.676)))*max(.107,min(1,.926-nx*.45-ny*.228));
          warm+=paper*1.12/(1+3.58*((x+2.552)**2+(y-.782)**2+(z-.558)**2));
          if(kind===STONE&&x<-3.336)fire*=1.412;
          if(kind===WOOD&&x<-3.331&&y<.625)shine+=heat*13;
        }
        const wash=twilight*max(0,.965-.158*(x+1.717))*min(1,max(0,5.708-z))*
          (x< -3.08&&(kind===STONE||kind===WOOD) ? .04 : 1);
        const blue=(cool*.103+.01)*(z>5.2||y>2.733&&x>2.17?.208:1-.619*under);
        const sheen=wash*(kind===SOFA?.916:kind===LINEN?.619:
          kind===STONE||kind===SLAT||kind===WOOD?.314:kind===RUG?.613:.242);
        const f=light*side;
        r=((col>>16)+bias)*f*(ambient+warm+fire)+shine+4+sheen*7;
        g=((col>>8&255)+bias)*f*(ambient+.812*warm+.528*fire+.3*blue)+shine*.621+3+sheen*28;
        b=((col&255)+bias)*f*(ambient+.572*warm+.274*fire+blue)+shine*.255+4+sheen*66;
        // The rail is translucent only if this sightline reaches it before the opaque object.
        if(cam.z>3.402&&z<3.401&&cam.y>2.31){
          const k=(cam.z-3.401)/(cam.z-z),X=cam.x+k*(x-cam.x),Y=cam.y+k*(y-cam.y);
          if(X>2.516&&X<5.396&&Y>2.808&&Y<3.766){
            const edge=abs(((X-2.522)*1.043)%1)<.004;
            const a=edge?.357:.191+.104*max(0,1-abs(X-3.116+(.12*(cam.x-1)))*2.831);
            r=mix(r,199,a);g=mix(g,161,a);b=mix(b,136,a);
          }
        }
        pixels[p]=0xff000000|(min(max(b,0),255)<<16)|(min(max(g,0),255)<<8)|min(max(r,0),255)|0;
      }
    }
    frame.fireCount=fireCount;
    frame.ctx.putImageData(frame.image,0,0);
  }

  function flames(cam){
    if(!frame.fireCount)return;
    const {W,H,pixels,ids,depth,x0,x1,y0,y1}=frame;
    const {noise,raw}=materials;
    const energy=step(1,s.lights[1]),t=clock*54,v=.276+.724*energy;
    // Clusters flare at different rates; the radiant spill follows more slowly.
    const tongues=frame.tongues??=new Float32Array(256);
    for(let x=-124;x<=124;x++){
      const u=x+.048*x*sin(clock*1.67)+6*sin(clock*2.35);
      tongues[x+124]=.319/(1+((u+53)/16)**2)*(.89+.227*sin(clock*5.1))+
        .36/(1+((u+13)/19)**2)*(.83+.241*sin(clock*4.74))+
        .269/(1+((u-24)/14)**2)*(.83+.292*cos(clock*3.47))+
        .27/(1+((u-67)/14)**2)*(.85+.275*cos(clock*5.77));
    }
    for(let j=y0;j<=y1;j++){
      const front=cam.t+(cam.cy-(j+.5)*h/H)/cam.f*cam.u,dy=(cam.cy-(j+.5)*h/H)/cam.f*cam.t-cam.u;
      for(let i=x0,p=j*W+i;i<=x1;i++,p++){
        if(scene.types[ids[p]]!==FIRE)continue;
        const u=((i+.5)*w/W-cam.cx)/cam.f,d=1/depth[p];
        const z=cam.z-d*(cam.b*u+cam.a*front),y=cam.y+d*dy;
        const X=(z-1.583)*123,Y=(y-.478)*144;
        const drift=noise[((floor(Y+t*1.6)&255)<<8)+(floor(X*.893)&255)];
        const a=noise[((floor(.93*Y+t*.968)&255)<<8)+(floor(X+drift*.635)&255)];
        const n=noise[((floor(Y*2.177+t*2.08)&255)<<8)+(floor(X*2.586+drift*.94)&255)];
        const plume=max(0,1.029+min(1,Y*.041+.11)*tongues[clamp((X+drift*.477+124)|0,0,248)]-
          Y/(77*v)-.169*(X/98)**2+a*.0031+n*.00052+drift*.00294);
        const edge=abs(X)/119,fire=plume*min(1,energy*1.74)*max(.31,1-edge*edge*edge*edge*edge);
        const spark=raw[((floor(Y+t*2.231)&255)<<8)+(floor(X*1.6+drift*.39)&255)];
        const r=39+min(1,fire*1.644)*215,g=19+min(1,fire*.895)*229,b=12+min(1,fire*fire*.745)*216;
        pixels[p]=0xff000000|(b<<16)|(g<<8)|min(255,r+(spark>62?11:0))|0;
      }
    }
    frame.ctx.putImageData(frame.image,0,0,x0,y0,x1-x0+1,y1-y0+1);
  }
  let refinement;
  function world(c){
    const cam=camera();
    scene??=build();
    if(!materials){
      materials=surfaces();
      materials.paint=paintings(materials.noise,materials.raw);
      materials.skyline=skyline(materials.raw);
    }
    if(!frame||dirty){
      // Only blend resolutions of the very same pose. A new gaze, a switch of
      // seat or a changed light immediately discards the previous image.
      refinement=connected&&!reduced&&!settle&&frame?.moving&&frame.view===s.view&&
        frame.turn===s.turn&&frame.approach===s.approach?{canvas:frame.canvas,t:.128}:null;
      buildFrame(c,settle>0);
      frame.view=s.view;frame.turn=s.turn;frame.approach=s.approach;frame.moving=settle>0;
      raster(cam);
      illuminate(cam);dirty=false;
    }
    flames(cam);
    c.drawImage(frame.canvas,0,0,w,h);
    if(refinement){
      c.globalAlpha=refinement.t/.166;
      c.drawImage(refinement.canvas,0,0,w,h);
      c.globalAlpha=1;
    }
  }

  function visible(cam,x,y,z,tolerance=.07){
    const p=project(cam,x,y,z),{W,H,depth}=frame;
    if(p[2]<=0||p[0]<0||p[0]>=w||p[1]<0||p[1]>=h)return;
    const d=depth[floor(p[1]*H/h)*W+floor(p[0]*W/w)];
    if(!d||1/d>=1/p[2]-tolerance)return p;
  }
  const motes=Array.from({length:780},()=>[rand()*9.86-3.63,rand()*5.28,rand()*9.96,rand(),rand()*tau]);
  const halos=new Map();
  function ambient(c,cam){
    const [main,heat,shelf,desk,loft,paper,sky]=brightness;
    const warm=max(0,(main-.38)/.62),flicker=.955+.032*sin(9*clock)+.018*sin(19*clock)+.024*sin(6.7*clock);
    c.save();
    const vignette=c.createRadialGradient(w/2,h*.404,w*.057,w/2,h*.47,max(w,h)*.607);
    vignette.addColorStop(0,'rgba(9,3,7,0)');vignette.addColorStop(.713,'rgba(12,4,10,.067)');
    vignette.addColorStop(1,'rgba(10,4,11,.452)');
    c.fillStyle=vignette;c.fillRect(0,0,w,h);
    c.globalCompositeOperation='lighter';
    function halo(x,y,rx,ry,power,rgb='255,135,44'){
      if(rx<.4||ry<.4||power<.001)return;
      let glow=halos.get(rgb);
      if(!glow){
        glow=buffer(c,96,96);
        const brush=glow.getContext('2d');
        const gradient=brush.createRadialGradient(48,48,0,48,48,48);
        gradient.addColorStop(0,'rgba('+rgb+',1)');
        gradient.addColorStop(.374,'rgba('+rgb+',.529)');
        gradient.addColorStop(.702,'rgba('+rgb+',.139)');
        gradient.addColorStop(1,'rgba('+rgb+',0)');
        brush.fillStyle=gradient;brush.fillRect(0,0,96,96);
        halos.set(rgb,glow);
      }
      c.globalAlpha=power;
      c.drawImage(glow,x-rx,y-ry,rx*2,ry*2);
      c.globalAlpha=1;
    }
    function lamp(x,y,z,rx,ry,power,t=.12,color){
      if(!power)return;
      const p=project(cam,x,y,z),k=p[2]*cam.f;
      if(k<=0)return;
      // Evaluate a disk of rays through the emitter. A railing or a lamp arm
      // passing across the centre can hide a sliver of light, never the full halo.
      const {W,H,depth}=frame,r=max(1.33,min(.061,rx*.136,ry*.136)*k);
      if(p[0]<-r||p[0]>=w+r||p[1]<-r||p[1]>=h+r)return;
      let lit=0;
      for(let j=-2;j<=2;j++)for(let i=-2;i<=2;i++){
        if(i*i+j*j>5)continue;
        const u=floor((p[0]+r*.48*i)*W/w),v=floor((p[1]+r*.48*j)*H/h);
        if(u>=0&&u<W&&v>=0&&v<H&&depth[v*W+u]*(1/p[2]-t)<=1)lit++;
      }
      if(!lit)return;
      halo(p[0],p[1],rx*k,ry*k,power*lit/21,color);
      return p;
    }
    // Local spill, not a screen-wide tint. Blooms follow the visible source.
    if(heat){
      const p=lamp(-3.283,.764,1.56,1.729,1.284,.398*heat*flicker,.144);
      if(p){
        const r=p[2]*cam.f;
        halo(p[0],p[1]+r*.088,r*1.024,r*.538,.415*heat*flicker,'255,192,87');
        lamp(-2.992,.025,1.626,1.054,.313,.232*heat*flicker,.086);
        lamp(-1.307,.358,2.964,.337,.124,.227*heat*flicker,.041,'255,146,52');
        halo(p[0],p[1]-r*.095,r*1.22,r*.695,.113*heat*flicker,'255,171,67');
      }
    }
    lamp(-2.55,.79,.558,.641,.731,paper*.279,.308,'255,151,66');
    lamp(-2.55,.79,.558,.329,.522,paper*.175,.304,'255,200,119');
    if(main){
      lamp(-.67,3.541,2.9,1.659,.981,.206+.159*warm,.126,'255,188,119');
      lamp(-.63,2.199,2.723,2.179,3.205,.139*warm,.147,'255,168,61');
      lamp(-.67,3.554,2.9,3.051,4.608,.175*warm,.117,'255,166,68');
      lamp(.05,3.24,.249,.984,.511,.085*main);
      for(const [x,y,z] of [[1.66,3.193,3.23],[2.23,3.512,2.775],[1.69,3.95,3.61]]){
        lamp(x,y,z,.489,.489,.244+.073*warm,.164,'255,182,89');
      }
    }
    if(shelf)for(const y of [1.37,2.514]){
      lamp(4.255,y,.618,1.836,.367,.183*shelf,.086,'255,174,79');
      lamp(4.255,y,.618,1.54,.063,.361*shelf,.086,'255,167,84');
    }
    if(desk){
      lamp(5.616,1.256,8.371,.409,.409,.226*desk,.132,'255,176,68');
      lamp(5.582,.841,8.453,.674,.311,.212*desk,.12,'255,161,53');
      lamp(5.279,.799,8.309,.309,.205,.29*desk,.076,'255,173,72');
    }
    if(loft){
      lamp(3.149,4.046,2.624,1.863,1.248,.092*loft,.154,'255,145,54');
      lamp(1.66,3.193,3.23,.827,.921,.066*loft,.163,'255,137,44');
    }
    if(loft)for(const [x,y,z] of [[4.037,4.17,1.679],[3.149,4.046,2.624]]){
      lamp(x,y,z,.512,.512,.293*loft,.154,'255,187,86');
    }
    // The amp is a fireplace monitor. Lit segments and the source respond to the same fire.
    const amp=visible(cam,4.338,.711,.674,.034);
    if(amp){
      const scale=cam.f*amp[2];
      for(let j=0;j<8;j++){
        const a=project(cam,4.227+j*.0311,.701,.676);
        const signal=heat*(.54+.257*sin(clock*5+j*.615)+.196*sin(clock*9.41+j*.589));
        const hi=scale*(.007+.045*signal);
        c.fillStyle=heat?s.sound?'#ffffac':'#f9b760':'#574034';
        c.fillRect(a[0],a[1]-hi,.018*scale,hi);
      }
      halo(amp[0],amp[1],scale*.245,scale*.103,.173*heat);
    }
    for(let i=0;i<motes.length;i++){
      const [x,y,z,size,phase]=motes[i];
      if(size<.317-.166*warm)continue;
      const p=visible(cam,x+.112*sin(phase+clock*.329),y+.138*sin(phase*3+clock*.256),z+.146*cos(clock*.423+phase));
      if(!p||p[2]>1.539)continue;
      const r=min(11.9,(.0041+.0137*size*size)*cam.f*p[2]);
      const alpha=(.239+.434*size+.171*warm)*(.7+.293*sin(clock*1.72+phase));
      if(r>.88)halo(p[0],p[1],r*2.39,r*2.39,alpha*.815,'255,146,56');
      if(r>5.87)continue;
      c.globalAlpha=alpha;
      oval(c,p[0],p[1],max(.396,r*.58),max(.396,r*.58),r>4.2?'#ee9738':'#ffc984');
      c.globalAlpha=1;
    }
    for(const [x,y,z] of [[-1.04,.486,2.944],[5.607,.884,7.045]]){
      const p=visible(cam,x,y,z,.108);
      if(!p)continue;
      for(let i=0;i<15;i++){
        const a=(i/15+clock*.483)%1,k=p[2]*cam.f;
        halo(p[0]+sin(7*a-clock*2.56)*a*k*.022,p[1]-a*k*.18,k*.025*(1+a),k*.045,.064*(1-a),'255,219,188');
      }
    }
    c.restore();
  }

  // STAGE
  let audio,undo=[],connected=false,lastTime;
  let hint='拖动环视 · 点灯调光',hintTime=3.64,shownReset=false;
  function explainReset(){
    if(!connected||shownReset||s.hidden||s.panel||s.asleep)return;
    const pose=follow||s;
    if(abs(pose.turn)+abs(pose.approach)<.047)return;
    shownReset=true;hint='再点「'+titles[s.view]+'」归位';hintTime=2.8;
  }
  const poses=titles.map(()=>[0,0]);
  const durations=[10,300,900,1500,2700];
  const secondary=[6,5,8,6,0];
  const step=(i,value)=>i===0?([0,.38,1][value]):[0,.361,1][value];
  const indicator=i=>i===6?(s.lights[i]?'朝霞':'夜色'):i===1?['熄','微','旺'][s.lights[i]]:['关','柔','亮'][s.lights[i]];
  function say(text){s.message=text;tip=1.69;}
  function stopAudio(){
    s.sound=false;
    if(!audio)return;
    const {ctx,source,gain}=audio;
    audio=null;
    gain.disconnect();source.stop();source.disconnect();ctx.close();
  }
  function volume(){
    if(!audio)return;
    const {ctx,gain}=audio;
    const target=[0,.24,.52][s.lights[1]]*(s.view===1?1:.741);
    gain.gain.setTargetAtTime(target,ctx.currentTime,.116);
  }
  function sound(){
    if(s.sound){stopAudio();say('已静音');return;}
    if(!s.lights[1]){say('炉火已熄，先点亮炉火');return;}
    const Audio=globalThis.AudioContext||globalThis.webkitAudioContext;
    if(!Audio){say('此环境无法播放炉声');return;}
    try{
      const ctx=new Audio(),gain=ctx.createGain(),source=ctx.createBufferSource();
      audio={ctx,gain,source};s.sound=true;
      const hz=24000,n=hz*13,buffer=ctx.createBuffer(1,n,hz),data=buffer.getChannelData(0);
      // Filtered air, a slowly moving low rumble and isolated, decaying twig snaps.
      let air=0,base=0,burst=0;
      for(let j=0;j<n;j++){
        const white=rand()*2-1;
        air=.861*air+.139*white;
        base=.974*base+.026*white;
        if(rand()<.00031)burst=.028+.235*rand()**3;
        burst*=.991;
        data[j]=(.357*base+.061*air+burst*white)*min(1,j/640,(n-j)/640);
      }
      source.buffer=buffer;source.loop=true;source.connect(gain);gain.connect(ctx.destination);
      gain.gain.value=0;volume();source.start();say('炉声已开');
      ctx.resume().catch(()=>{if(audio?.ctx===ctx){stopAudio();say('未能播放，点炉声重试');}});
    }catch{
      stopAudio();say('未能播放，点炉声重试');
    }
  }
  function timerLabel(){
    const t=ceil(s.timer);
    return String(floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
  }
  function adjust(i){
    undo.push(s.lights.slice());if(undo.length>24)undo.shift();
    s.lights[i]=i===6?2-s.lights[i]:i===0?(s.lights[i]+1)%3:(s.lights[i]+2)%3;
    if(i===1){if(!s.lights[1])stopAudio();else volume();}
    say(switchNames[i]+' · '+indicator(i));
    updateLight();
  }
  function updateLight(){
    if(reduced)for(let i=0;i<brightness.length;i++)brightness[i]=step(i,s.lights[i]);
    dirty=true;settle=reduced?0:.46;
  }
  function go(id){
    hintTime=0;
    if(s.asleep){
      s.asleep=false;
      s.lights=beforeSleep;updateLight();say('灯光已恢复');
      return;
    }
    if(id.startsWith('view')){
      const next=Number(id.slice(4));
      press=null;follow=null;
      poses[s.view]=next===s.view?[0,0]:[s.turn,s.approach];
      s.view=next;[s.turn,s.approach]=poses[next];
      s.panel=false;dirty=true;settle=reduced?0:.215;tip=0;s.message='';volume();
    }else if(id==='hide'){s.hidden=!s.hidden;s.panel=false;tip=0;}
    else if(id==='timer'||id==='page'){s.panel=!s.panel;s.hidden=false;tip=0;}
    else if(id==='sound')sound();
    else if(id==='undo'){
      if(!undo.length){say('没有可撤销的灯光调整');return;}
      s.lights=undo.pop();
      if(!s.lights[1])stopAudio();else volume();
      updateLight();say('已撤销灯光调整');
    }else if(id==='pause'){
      if(!s.timer)return;
      s.paused=!s.paused;s.panel=false;lastTime=connected?performance.now()/1000:undefined;
      say(s.paused?'计时已暂停':'继续计时');
    }else if(id==='cancel'){
      s.timer=0;s.paused=false;s.panel=false;say('已取消定时');
    }else if(id.startsWith('time')){
      s.timer=durations[Number(id.slice(4))];s.paused=false;s.panel=false;lastTime=connected?performance.now()/1000:undefined;
      say(s.timer===10?'10 秒后熄灯静音':s.timer/60+' 分钟后熄灯静音');
    }else if(id.startsWith('light'))adjust(Number(id.slice(5)));
  }
  // With no drawing surface (e.g. tests), intersect the pointer ray with the same mesh.
  function target(p){
    scene??=build();
    const cam=camera();
    const {verts,faces,actions,normals}=scene;
    if(frame&&!dirty){
      const {W,H,ids,depth}=frame;
      const index=floor(p.y*H/h)*W+floor(p.x*W/w);
      return depth[index]?actions[ids[index]]:-1;
    }
    const u=(p.x-cam.cx)/cam.f,v=(cam.cy-p.y)/cam.f,front=cam.t+v*cam.u;
    const X=cam.a*u-cam.b*front,Y=v*cam.t-cam.u,Z=-cam.b*u-cam.a*front;
    let near=Infinity,act=-1;
    for(let i=0;i<faces.length;i+=3){
      const A=faces[i],B=faces[i+1],C=faces[i+2];
      const nx=normals[i],ny=normals[i+1],nz=normals[i+2],den=X*nx+Y*ny+Z*nz;
      if(den>=0)continue;
      const dx=verts[A]-cam.x,dy=verts[A+1]-cam.y,dz=verts[A+2]-cam.z;
      const d=(dx*nx+dy*ny+dz*nz)/den;
      if(d<.065||d>=near)continue;
      const x=d*X-dx,y=d*Y-dy,z=d*Z-dz;
      const a=verts[B]-verts[A],b=verts[B+1]-verts[A+1],c=verts[B+2]-verts[A+2];
      const k=verts[C]-verts[A],l=verts[C+1]-verts[A+1],m=verts[C+2]-verts[A+2];
      const h1=(y*m-z*l)*nx+(z*k-x*m)*ny+(x*l-y*k)*nz,h2=(b*z-c*y)*nx+(c*x-a*z)*ny+(a*y-b*x)*nz;
      if(h1<0||h2<0||h1+h2>(b*m-c*l)*nx+(c*k-a*m)*ny+(a*l-b*k)*nz)continue;
      near=d;act=actions[i/3];
    }
    return act;
  }
  function controls(){
    const buttons=[];
    const button=(id,x,y,w,text,active=false)=>buttons.push({id,x,y,w,h:50,text,active});
    if(s.asleep){button('wake',w/2-81,h/2+13,162,'重新点灯',true);return buttons;}
    if(s.hidden){button('hide',w-62,h-61,49,'');return buttons;}
    const y=small?h-122:h-68;
    for(let i=0;i<5;i++)button('view'+i,small?20+78*i:188+i*83,y,small?78:83,titles[i],s.view===i);
    const y2=small?h-68:y;
    button('light'+s.view,small?16:621,y2,small?92:125,switchNames[s.view]+' '+indicator(s.view),!!s.lights[s.view]);
    const aux=secondary[s.view];
    button(aux===8?'light1':'light'+aux,small?110:747,y2,small?79:99,aux===8?'炉火 '+indicator(1):aux===6?indicator(6):switchNames[aux]+' '+indicator(aux));
    button('sound',small?190:847,y2,small?76:99,s.sound?'炉声':'静音',s.sound);
    button('timer',small?267:949,y2,small?98:105,s.timer?timerLabel():'定时',!!s.timer);
    button('hide',small?366:1056,y2,small?48:51,'');
    if(!s.panel&&!s.timer&&s.view===3){
      const [x,y]=project(camera(),5.426,.844,8.572);
      const bx=clamp(x-2,8,w-92);
      button('page',bx,y-3,84,'点书定时');
    }
    if(s.panel){
      const x=small?20:706,y3=y-77;
      if(s.timer){
        button('pause',x,y3,193,s.paused?'继续计时':'暂停计时',true);
        button('cancel',x+195,y3,193,'取消定时');
      }else for(let i=0;i<5;i++)button('time'+i,x+i*78,y3,78,i===0?'试 10 秒':durations[i]/60+' 分');
    }
    return buttons;
  }

  const hit=p=>controls().find(b=>p.x>=b.x&&p.x<b.x+b.w&&p.y>=b.y&&p.y<b.y+b.h)?.id;
  const within=p=>p.x>=0&&p.x<w&&p.y>=0&&p.y<h;
  // Keep the desk eye inside the front window, even at the farthest dolly stop.
  const range=[[-.596,.436],[-.317,.372],[-.158,.607],[-.372,.148],[-.421,.513]];
  function down(p){
    if(press||!within(p))return false;
    follow=null;hintTime=0;
    press={...p,button:hit(p),turn:s.turn,approach:s.approach,drag:false,at:clock,pace:.046};
    return true;
  }
  function move(p){
    if(!press||press.id!==p.id)return false;
    const dx=p.x-press.x,dy=p.y-press.y;
    if(abs(dx)+abs(dy)>(small?7:10))press.drag=true;
    if(!press.drag||press.button||s.asleep||s.panel)return false;
    const [lo,hi]=range[s.view];
    const turn=clamp(press.turn-dx*(small?.0029:.00122),lo,hi);
    const approach=clamp(press.approach-dy/(small?281:298),-.31,1.121);
    if(connected&&!reduced){
      const current=follow||s;
      if(current.turn!==turn||current.approach!==approach){
        // Keep the response short on touchscreens and distribute a sparse
        // stream of mouse samples evenly across the intervening display frames.
        const gap=clamp(clock-press.at,.016,.18);
        press.at=clock;press.pace=mix(press.pace,gap,.53);
        follow={turn,approach,left:clamp(press.pace*1.12,.038,.187)};
      }
    }else{
      s.turn=turn;s.approach=approach;dirty=true;
    }
    settle=.116;tip=0;s.message='';
    return true;
  }
  function up(p,cancelled=false){
    if(!press||press.id!==p.id)return false;
    if(Number.isFinite(p.x)&&Number.isFinite(p.y)&&!cancelled)move(p);
    const old=press;press=null;
    if(follow)follow.left=min(follow.left,.089);
    if(cancelled){
      follow=null;
      if(old.drag&&!old.button){s.turn=old.turn;s.approach=old.approach;dirty=true;settle=0;}
      return true;
    }
    if(old.drag&&!old.button&&!s.asleep&&!s.panel){
      explainReset();
      if(connected&&!reduced)settle=.116;
      else{settle=0;dirty=true;}
    }
    if(old.drag||!within(p))return true;
    if(old.button){if(old.button===hit(p))go(old.button);return true;}
    if(hit(p))return true;
    if(s.asleep){go('wake');return true;}
    if(s.panel){s.panel=false;return true;}
    if(s.hidden){s.hidden=false;return true;}
    const action=target(p);
    if(action>=0)go(action===7?'timer':action===8?'sound':'light'+action);
    else go('hide');
    return true;
  }
  function blur(){
    if(press)up(press,true);
    follow=null;
    if(s.timer)s.paused=true;
    if(s.sound||s.timer)say(s.timer?'已暂停计时并静音':'已静音');
    stopAudio();lastTime=undefined;return true;
  }
  function attach(){
    // A replay advances in fixed steps, then the host can freeze a bookmark
    // indefinitely. Start wall-clock accounting on the first live tick.
    connected=true;lastTime=undefined;
    return ()=>{connected=false;stopAudio();};
  }
  function key(k,repeat=false,e){
    if(e?.metaKey||e?.ctrlKey||e?.altKey)return false;
    if(/^Arrow(Left|Right|Up|Down)$/.test(k)){
      if(s.asleep||s.panel)return false;
      press=null;follow=null;
      const [a,b]=range[s.view];
      s.turn=clamp(s.turn+(k==='ArrowLeft'?-.053:k==='ArrowRight'?.053:0),a,b);
      s.approach=clamp(s.approach+(k==='ArrowUp'?.091:k==='ArrowDown'?-.091:0),-.31,1.121);
      explainReset();
      dirty=true;settle=reduced?0:.092;return true;
    }
    const ch=k.toLowerCase();
    const id=/^[1-5]$/.test(ch)?'view'+(Number(ch)-1):({
      m:'sound',t:'timer',l:'light'+s.view,f:'light1',n:'light6',p:'light5',
      z:'undo',h:'hide',' ':s.timer?'pause':'hide',
      escape:s.panel?'timer':s.hidden?'hide':'view'+s.view,
      enter:s.panel?s.timer?'pause':'time3':'timer'
    })[ch];
    if(!id)return false;
    if(!repeat)go(id);
    return true;
  }
  function resize(width){
    const portrait=width<660;
    if(portrait===small)return;
    if(press)up(press,true);
    follow=null;
    small=portrait;w=small?430:1280;h=small?774:720;
    dirty=true;frame=null;
  }
  let beforeSleep,age=0,follow;
  function tick(dt){
    if(!reduced&&!s.asleep)clock+=dt;
    let update=dirty;
    if(refinement){
      refinement.t-=dt;
      if(refinement.t<=0)refinement=null;
      update=true;
    }
    if(hintTime>0){
      hintTime-=dt;
      if(hintTime<=0||!reduced&&hintTime<.36)update=true;
    }
    if(tip>0){
      tip-=dt;if(tip<=0)s.message='';
      update=true;
    }
    if(s.timer&&!s.paused){
      const now=connected?performance.now()/1000:0;
      const elapsed=connected&&lastTime!==undefined?max(0,now-lastTime):dt;
      lastTime=now;
      const sec=ceil(s.timer);
      s.timer=max(0,s.timer-elapsed);
      if(ceil(s.timer)!==sec)update=true;
      if(s.timer<1e-6){
        beforeSleep=s.lights.slice();s.lights.fill(0);s.timer=0;s.asleep=true;
        s.hidden=false;s.panel=false;press=null;follow=null;stopAudio();updateLight();update=true;
      }
    }
    if(follow){
      if(follow.left<=dt){
        s.turn=follow.turn;s.approach=follow.approach;follow=null;
      }else{
        const t=dt/follow.left;
        s.turn=mix(s.turn,follow.turn,t);s.approach=mix(s.approach,follow.approach,t);
        follow.left-=dt;
      }
      dirty=true;settle=.133;
    }
    if(settle>0&&!press?.drag&&!follow){
      settle=max(0,settle-dt);
      if(!settle)dirty=true;
    }
    if(!reduced)for(let i=0;i<brightness.length;i++){
      const target=step(i,s.lights[i]),diff=target-brightness[i];
      if(!diff)continue;
      brightness[i]=abs(diff)<.009?target:target-diff*exp(-dt*12.3);
      dirty=true;
    }
    age+=dt;
    if(!reduced&&!s.asleep&&age>=1/32){age%=1/32;update=true;}
    return update||dirty;
  }
  function describe(){
    if(s.asleep)return '夜读结束，已熄灯静音。点重新点灯可恢复。';
    return titles[s.view]+'，'+switchNames[s.view]+indicator(s.view)+(s.view===1?'':'，炉火'+indicator(1))+
      (s.sound?'，炉声已开':'，静音')+(s.timer?'，'+(s.paused?'暂停 ':'剩余 ')+timerLabel():'')+
      (s.panel?'，'+(s.timer?'可暂停、继续或取消定时':'选择时长，回车默认 25 分钟'):'')+'。'+
      (hintTime>0&&tip<=0?hint:s.message);
  }

  function interfaceLayer(c){
    const fg='#f7e9d8',sub='#d6c6b6',gold='#ffd59b',base='rgba(23,16,21,.883)',rim='#ffdeb638';
    const y=small?h-122:h-68;
    if(s.asleep){
      c.fillStyle='rgba(10,9,19,.6)';c.fillRect(0,0,w,h);
      label(c,'夜读结束',w/2,h/2-61,small?29:36,fg,500,'center',printFont);
      label(c,'已熄灯，炉声已停',w/2,h/2-21,17,sub,500,'center');
    }else if(!s.hidden){
      box(c,small?12:179,y-5,small?406:937,small?114:60,small?24:31,base,rim,1);
      if(!small)path(c,[611,y+13,611,y+37],rim,1);
      else path(c,[26,y+52,404,y+52],rim,1);
      if(s.panel){
        const x=small?12:697;
        box(c,x,y-134,406,116,22,'rgba(28,21,24,.965)',rim);
        label(c,s.timer?'夜读倒计时':'到时熄灯并静音',x+21,y-103,19,fg,600);
        label(c,s.timer?timerLabel():'试用或选时长',x+383,y-103,16,sub,500,'right');
      }else if(tip>0){
        c.globalAlpha=reduced?1:min(1,tip*4);
        const width=max(159,s.message.length*18+44);
        box(c,w/2-width/2,y-61,width,41,20,'rgba(30,18,18,.887)',rim);
        label(c,s.message,w/2,y-40,17,gold,500,'center');c.globalAlpha=1;
      }else if(hintTime>0){
        const width=shownReset?159:192;
        const center=shownReset?clamp(small?59+s.view*78:229+s.view*83,
          width/2+17,w-width/2-17):w/2;
        c.globalAlpha=reduced?1:min(1,hintTime/.36);
        box(c,center-width/2,y-50,width,33,17,'rgba(22,15,21,.716)',rim);
        label(c,hint,center,y-33,15,sub,500,'center');c.globalAlpha=1;
      }
    }
    for(const b of controls()){
      const {x,y,w,h,id,text,active}=b,X=x+w/2,Y=y+h/2;
      if(press?.button===id&&!press.drag)box(c,x+2,y+3,w-4,h-6,21,'#ffd7a52c');
      const view=id.startsWith('view');
      const selected=(view||s.asleep)&&active;
      if(selected)box(c,x+2,y+4,w-4,h-8,21,'#f3d9b1');
      if(id==='page'){
        path(c,[x+3,y,x+14,y+11],gold,1.32);
        oval(c,x+3,y,2.8,2.8,gold);
        box(c,x,y+10,w,30,15,'rgba(33,22,18,.8)',rim);
        label(c,text,X,Y+1,15,gold,500,'center');
      }else if(id==='hide'){
        if(s.hidden)oval(c,X,Y,22,22,'rgba(24,16,22,.667)',rim);
        for(let i=0;i<3;i++)oval(c,X+7*(i-1),Y,1.9,1.9,fg);
      }else if(id==='sound'){
        const a=X-(small?22:26);
        path(c,[a-8,Y-3,a-4,Y-3,a+1,Y-8,a+1,Y+8,a-4,Y+3,a-8,Y+3,a-8,Y-3],active?gold:sub,1.55);
        if(s.sound){
          c.strokeStyle=gold;c.lineWidth=1.5;
          for(const r of [6,9]){c.beginPath();c.arc(a,Y,r,-.72,.72);c.stroke();}
        }else{
          path(c,[a+5,Y-3,a+11,Y+3],sub,1.5);path(c,[a+5,Y+3,a+11,Y-3],sub,1.5);
        }
        label(c,text,X+12,Y+1,small?15:18,active?gold:sub,500,'center');
      }else if(id==='timer'){
        if(s.paused){
          for(const k of [-1,1])box(c,X-31+k*2.7,Y-6,2.4,12,1,gold);
        }else{
          oval(c,X-29,Y,8,8,null,active?gold:sub,1.5);
          path(c,[X-29,Y-5,X-29,Y,X-25,Y+1],active?gold:sub,1.55);
        }
        label(c,text,X+9,Y+1,small?16:18,active?gold:sub,500,'center');
      }else{
        const size=view?small?17:20:small?16:18;
        label(c,text,X,Y+1,size,selected?'#38261f':active?gold:fg,selected?650:500,'center');
      }
    }
  }
  function draw(c){
    c.save();c.lineJoin=c.lineCap='round';c.imageSmoothingEnabled=true;
    world(c);ambient(c,camera());interfaceLayer(c);c.restore();
  }

  // The cut between seats, slow pushes and timer use only the public pointer path.
  function replay(frame){
    function tap(id){
      const b=controls().find(b=>b.id===id);
      if(!b)return;
      const p={id:1,x:b.x+b.w/2,y:b.y+b.h/2};
      down(p);up(p);
    }
    function glide(from,to,yaw,amount){
      if(frame<from||frame>to)return;
      const t=(frame-from)/(to-from),q=t*t*(3-2*t);
      const p={id:1,x:w*.5+(.5-q)*yaw/(small?.0029:.00122),y:(small?354:335)+(.5-q)*amount*(small?281:298)};
      if(frame===from)down(p);
      else {move(p);if(frame===to)up(p);}
    }
    if(frame===240)tap('view1');
    if(frame===480)tap('view2');
    if(frame===720)tap('view3');
    if(frame===960)tap('view4');
    if(frame===1200){tap('view0');tap('light0');tap('light6');}
    glide(16,235,-.053,.917);
    glide(243,471,.297,.949);
    glide(484,712,.219,.835);
    glide(725,839,-.119,.64);
    if(frame===841)tap('timer');
    if(frame===884)tap('time0');
    glide(889,955,-.077,.416);
    glide(966,1190,.247,.945);
    glide(1214,1435,.062,-1.082);
    return frame>=1524;
  }
  return {get w(){return w;},get h(){return h;},state:s,resize,draw,describe,down,move,up,
    key,blur,attach,tick,replay,controls};
}
