// The camera and hit testing use the same plan coordinates.
// Room suffix, left, top, width, depth, seats, table orientation.
const offices={
  26:{name:'Client Suite',rooms:[[1,367,155,123,85,10,'long'],[2,490,155,65,85,4],[3,555,155,72,85,6],[4,346,244,105,94,8,'long'],[5,808,155,96,90,8]]},
  27:{name:'Open Office',rooms:[[1,519,155,62,84,4],[2,581,155,118,84,12,'long'],[3,699,155,74,84,6],[6,707,391,85,99,8],[7,487,391,85,99,8]]},
  28:{name:'Executive Floor',rooms:[[1,615,155,64,85,4],[2,679,155,74,85,6],[3,753,155,157,98,16,'long'],[4,772,380,160,104,10,'long']]}
};
const inkBlack='#0c0c0d', inkWhite='#fff', penFont='"Chalkboard SE","Comic Sans MS","Trebuchet MS","PingFang SC",sans-serif';
const bookFont='"Times New Roman",Georgia,serif';
function inkTools(c){
  const K=inkBlack,W=inkWhite,A='#dededc',B='#888889';
  const circle=(x,y,r,f=W,l=.68)=>oval(c,x,y,r,r,f,l?K:null,l);
  const rect=(x,y,w,h,r=0,f=W,l=.66)=>box(c,x,y,w,h,r,f,l?K:null,l);
  const line=(points,l=.72,clr=K)=>path(c,points,clr,l);
  const poly=(points,f=W,l=.69)=>path(c,[...points,points[0],points[1]],l?K:null,l,f);
  const curve=(a,b,d,e,f,g,l=.73,color=K)=>{
    c.beginPath();c.moveTo(a,b);c.quadraticCurveTo(d,e,f,g);
    c.strokeStyle=color;c.lineWidth=l;c.stroke();
  };
  const print=(s,x,y,z,clr=K,weight=500,align='center',family=penFont)=>label(c,s,x,y,z,clr,weight,align,family);
  function start(x,y,s=1,t=s,angle=0){
    c.save();c.translate(x,y);if(angle)c.rotate(angle);c.scale(s,t);
  }
  const end=()=>c.restore();
  function contour(points,fill=W,stroke=.71,color=K){
    c.beginPath();c.moveTo(points[0],points[1]);
    for(let j=2;j<points.length;j+=4)c.quadraticCurveTo(points[j],points[j+1],points[j+2],points[j+3]);
    if(fill){c.closePath();c.fillStyle=fill;c.fill();}
    if(stroke){c.strokeStyle=color;c.lineWidth=stroke;c.stroke();}
  }
  function cloud(x,y,b,f=W,k=K){
    start(x,y,b/176);
    contour([18,0,-3,0,1,-12,2,-24,17,-23,20,-45,44,-40,57,-72,92,-55,110,-46,111,-33,140,-56,154,-24,179,-21,175,-8,173,1,155,0,69,.5,18,0],f,1.9,k);
    end();
  }
  function plant(x,y,s=1){
    start(x,y,s);
    for(const [theta,b] of [[-.96,10.8],[.68,12.3],[-.11,14.7],[-.55,10.2],[.95,8.9]]){
      start(0,-4,1,1,theta);
      contour([0,0,-.25,-4,-2.16,-b*.63,-4.46,-b-1,0,-b,3.3,-b-.3,2.18,-b*.63,.13,-3,0,0],W,.68);
      end();
    }
    contour([-3.6,-5.1,0,-3.8,3.7,-5.1,4.42,1.6,0,1.4,-3.9,1.5,-3.6,-5.1]);end();
  }
  function mug(x,y,dir=1){
    start(x,y,dir,1);
    circle(1.9,-1.9,1.05,W,.47);rect(-1.4,-3.7,3.1,3.9,.8,W,.57);
    oval(c,.1,-3.55,1.4,.52,null,K,.48);end();
  }
  function laptop(x,y,s=1){
    start(x,y,s,1);
    poly([0,0,6.6,0,7.6,-1,5.2,-1,0,-1],W,.49);poly([5.4,0,7.6,-2.5,7.4,-8,5.1,-5.8],W,.62);end();
  }
  function head(x,y,i,t,back=false,tilt=0){
    const hair=[K,K,'#9f9f9c',K,W,K][i%6],phase=t*2.2+i*1.7;
    start(x,y,1,1,tilt+.045*Math.sin(phase));
    if(i%6===1||i%6===5)circle(-4,-2.65,2.48,hair);
    if(i%6===1)circle(-4.8,.65,1.88,hair);
    if(i%6===3)oval(c,-2.7,2.25,3.5,4.2,K,K,.64);
    if(back){
      circle(-4.1,.8,.72,W,.48);circle(4.1,.8,.72,W,.48);
      circle(0,0,4.25,hair);
      if(hair===W)curve(-1.5,1.9,-.1,3.1,1.4,1.8,.49);
      if(i%6===0)for(let j=0;j<5;j++)circle(-3.5+j*1.8,-1.1-2*Math.sin(j*.79),1.3,K);
    } else {
      contour([-3.45,1.4,-4.3,-3.6,.2,-4.2,3.85,-4.2,3.94,-.65,5.75,.48,4.04,.98,3.5,4.27,.22,4.26,-2.65,4.03,-3.45,1.4]);
      if(i%6!==4){
        contour([-3.25,1.85,-6,-1,-3.8,-3.4,-2.2,-5.5,1.52,-4.8,4.19,-5.3,4.05,-3.2,2.3,-1.5,.65,-2.72,-.1,-.67,-2,-.59,-1.76,.8,-3.25,1.85],hair,.64);
        if(!i||i%6===5)circle(.9,-4.1,1.68,hair,.55);
      }
      circle(-2.82,1,1.05,W,.41);
      for(const ex of [.15,2.9]){
        if(i%6===2)circle(ex,-.35,1.25,null,.37);
        if((phase%9)<.27)line([ex-.34,0,ex+.42,0],.53);
        else oval(c,ex,-.12,.36,.5,K);
      }
      if(i%3!==1)curve(.35,1.77,1.52,3.28,2.45,1.6,.52);
      else line([1.4,2.25,2.3,2.07],.52);
    }
    end();
  }
  function hand(x,y,point=false){
    circle(x,y,1.05,W,.42);
    if(point){
      start(x,y);contour([-.37,-.85,.78,-2.21,1.45,-2.19,1.96,-2.14,.96,-.73,3.1,-1.55,2.31,-.25,2,.1,1.41,.18,.73,1.2,-.25,.73],W,.36);end();
    }
  }
  function colleague(x,y,side,i,time,back=false,scale=1){
    start(x,y,scale*side,scale);
    const shirt=back?[W,W,'#aaa',K,'#aaa',W][i%6]:[W,W,'#ddd',K,'#aaa',K][i%6], bob=Math.sin(time*2.4+i)*.38;
    if(!back){
      contour([-6.98,-5.67,-6.56,-8.14,-3.35,-7.65,-1.47,-6,-2,0,1,.15,3.69,.41,4.9,2.18,1.12,1.96,-4.85,2.32,-5.3,.3,-6.83,-1.94,-6.98,-5.67],'#dadad9',.66);
    }
    contour([-5,0,-4.5,-7.8,-1.3,-8,3.5,-9.5,4.6,-1,4.7,-.2,4.52,0,.55,.44,-5,0],shirt);
    head((back?-.25:.15)+.36*Math.sin(time*1.68+i),-10+bob,i,time,back,.066*Math.sin(time*2.31+i*2));
    if(back) {
      contour([-5.1,.75,-5.13,-3.56,-3.62,-3.37,1.32,-3.72,4.22,-3.04,5.33,-2.98,5.13,.52,1.01,1.52,-5.1,.75],'#999');
      for(const z of [-1,1])curve(3*z,-6,4.2*z,-5,4.4*z,-3,.54);
    } else {
      const up=(1+Math.sin(time*2.5+i*2))*.5;
      const ty=i%4===3?-2-up*6:-2+Math.sin(time*9+i)*.62;
      if(i%4!==3){
        const tap=Math.sin(time*9+i+2.2);
        curve(2.1,-5.3,4,-3.53,6.5,-4.45+tap*.38,1.77);
        curve(2.1,-5.3,4,-3.53,6.5,-4.45+tap*.38,.87,shirt);
        hand(6.5,-4.45+tap*.38);
      }
      curve(-1.6,-4,1,-.4,6.1,ty,2.5);
      curve(-1.6,-4,1,-.4,6.1,ty,1.27,shirt);
      hand(6.1,ty);if(i%4===3)mug(7,ty+1,-1);
    }
    end();
  }
  function meeting(w,h,time,cap){
    const cx=w*.51,f=h*.792;
    if(w>94){
      const sw=w*.36;
      rect(cx-sw*.5,9.8,sw,23,1.4,K,.6);line([cx-2,34,cx+3,34],.65);
      const swing=Math.sin(time*2.05)*2.8;
      let points=[];
      for(let j=0;j<6;j++)points.push(cx+(j-2.5)*sw*.16,29-[0,4,3,8,7,13][j]);
      line(points,.94,W);
      for(let i=0;i<12;i+=2)circle(points[i],points[i+1],1.23,W,0);
      start(cx-sw*.5-9,35.2,1.078,1.075);
      line([-2,-2,-2.7,14,-1,14],2.65);line([1.9,-2,2.1,14,3.55,14],2.65);
      contour([-4.26,3.32,-4.72,-4.63,-2.86,-9.18,.16,-11.72,3.01,-9.27,4.52,-6.75,4.24,3.02,.25,4.06,-4.26,3.32],'#ededed');
      line([-1.89,-9.5,-.83,-7.8,0,-9.2,1.36,-7.82,2.18,-9.4],.44);
      curve(-3.6,-8,-8.2,-3,-4.8,2.5,3);curve(-3.6,-8,-8.2,-3,-4.8,2.5,1.8,'#ededed');
      hand(-4.8,2.6);
      curve(3.3,-7.4,6.9,-5,12.25,-10.6+swing,3.05);curve(3.3,-7.4,6.9,-5,12.25,-10.6+swing,1.75,'#ededed');
      hand(12.25,-10.6+swing,true);head(-.1,-13.4,0,time,false,-.05);end();
      const half=w*.3;
      contour([cx-half,f-2,cx-half+.34,f-18.7,cx-half+2.78,f-18.93,cx,f-19.54,cx+half-2.7,f-18.9,cx+half+.27,f-19.25,cx+half,f-1.85,cx+half-.1,f+.58,cx+half-2,f+.9,cx,f+1.43,cx-half,f+.84,cx-half-.27,f-.2,cx-half,f-2],'#f6f6f6');
      rect(cx-w*.298,f-3.3,w*.596,4.42,.75,'#d7d7d7');
      const px=cx-w*.239;
      poly([px-1,f-20,px+11.92,f-20.16,px+10,f-14.4,px-1.5,f-14.87],W,.61);
      curve(px+3,f-17,px+5,f-16.15,px+7,f-17.11,.48);
      line([px+.4,f-10,px+2.35,f-12.14,px+7.63,f-12.27,px+8.23,f-10.6],.63);
      mug(cx-w*.21,f-6.8);mug(cx+w*.108,f-12.25);
      colleague(cx-w*.336,f-6,1,2,time,false,1.26);
      colleague(cx+w*.336,f-6,-1,3,time,false,1.27);
      for(let j=-1;j<=1;j++)colleague(cx+j*16.1,f-2.15,1,[0,4,1][j+1],time,true,1.24);
      mug(cx+w*.192,f-1.45);
    }else{
      const n=cap>6?3:2;
      rect(cx-10.8,17.8,21.6,13.3,1,K);
      for(let j=0;j<4;j++)rect(cx-7.5+4.23*j,26.6-j*1.98,2.43,2.4+j*1.98,.25,W,0);
      line([cx-1,32.65,cx+2,32.65],.56);rect(cx-w*.168,39.3,w*.336,f-36,2,'#ebebeb');
      for(let j=0;j<n;j++)for(const side of [-1,1]){
        const y=48+j*(f-52)/(n-1),px=cx+side*(w*.168+5)+j*side*.84;
        colleague(px,y,-side,[1,0,2,3,5,4][j*2+(side===1?1:0)],time,false,n===2?1.16:1.01);
        laptop(px-side*5,y-.86,-side*1.057);
      }
      line([cx,51,cx,55],.62);
    }
  }
  function empty(w,h,cap,horiz){
    const x=w/2,y=h*.536,n=cap/2-1;
    const a=horiz?w*.612:17.5,b=horiz?16:h*.38;
    rect(x-a/2+1,y-b/2+1,a,b,1.7,'#eee',0);
    for(const side of [-1,1]){
      for(let j=0;j<n;j++){
        const u=(j+.5)/n-.5;
        const px=x+(horiz?u*a:side*(a/2+3.45)),py=y+(horiz?side*(b/2+3.4):u*b);
        rect(px-3.5,py-3.5,7,7,1.65,W,.68);
        if(horiz&&side===1)for(const k of [-1,1])line([px+2.43*k,py+3.5,px+2.65*k,py+4.8],.74);
        else if(horiz)line([px-2.6,py+side*2.2,px+2.6,py+side*2.2],.47);
        else line([px+side*2.15,py-2.4,px+side*2.15,py+2.5],.49);
      }
      const ax=x+(horiz?side*(a/2+3.1):0),ay=y+(horiz?0:side*(b/2+3.15));
      rect(ax-3.4,ay-3.4,6.8,6.8,1.5);
      if(horiz){
        rect(ax+side*3.9-1.05,ay-5.23,2.1,9.44,1.04);
        line([ax+side*3.86,ay+4.16,ax+side*3.3,ay+5.76],.77);
      }else line([ax-2.3,ay+side*2.45,ax+2.3,ay+side*2.45],.62);
    }
    contour([x-a/2,y-b/2+2,x-a/2,y-b/2,x-a/2+2,y-b/2,x,y-b/2-.6,x+a/2-2,y-b/2,x+a/2,y-b/2,x+a/2,y-b/2+2,x+a/2+.47,y,x+a/2,y+b/2-2,x+a/2,y+b/2,x+a/2-2,y+b/2,x,y+b/2+.45,x-a/2+2,y+b/2,x-a/2,y+b/2,x-a/2-.38,y,x-a/2,y-b/2+2]);
    rect(x-6,10,12,3,.55,K);
  }
  function sticker(x,y,rot,personal){
    start(x,y,1,1,rot);rect(-22,-10,44,20,3,'#0002',0);
    contour([-22,-8,-22,-10.7,-19.5,-10.7,0,-10.95,19.5,-10.7,22,-10.7,22,-7.8,22.2,-2,22,3,18,7,15,9.5,-1,10.2,-19,9.5,-22,9.5,-22,6.7,-22.3,1,-22,-8],W,.57);
    rect(-20.25,-9.1,40.4,17.1,1.9,K,.17);
    print(personal?'BOOKED':'IN USE',0,-.7,personal?8.2:9.2,W,700);
    poly([14.3,9.56,15,3.64,22,3.2],A,.52);end();
  }
  function suite(room,id,active,t,hover,zoom,enter=1,night=0,rays=true){
    const [,x,y,w,h,cap,dir]=room;start(x,y);
    const a=(640-x-w/2)*.021,f=h-15,busy=!!active;
    const thin=zoom>2?.83:1.08,wall=busy?'#e7e7e7':W;
    poly([a,0,w+a,0,w,f,w+a*.34,h,a*.34,h,0,f],wall,thin);
    line([a,0,a-1,15,0,f,a*.34,h],thin);line([w+a,0,w+a+1,15,w,f,w+a*.34,h],thin);
    const door=(w-12)/2;
    curve(a,15,w*.45+a,14.34,w+a,15,thin);curve(0,f,w*.55,f+.53,w,f,thin);
    curve(a,0,w*.4,-.52,w+a,0,thin);
    for(const px of [door,door+12])line([px,f,px+a*.34,h],thin);
    line([door+.56,h,door+11.4,h],thin+1.2,wall);
    if(zoom>1.15){
      for(const dx of [0,w]){
        const k=dx?1:-1;
        contour([dx,f,dx+a*.4,f*.61,dx+a+k*.84,7.31,dx+a+k*.07,2.82,dx+a-k*.84,7.31,dx+a*.42,f*.61,dx-k,f],W,.59);
      }
    }
    if(busy){
      c.save();c.translate(0,(1-enter)*3);c.globalAlpha*=enter;
      meeting(w,h,t+id%7,cap);c.restore();
    }else empty(w,h,cap,dir==='long');
    plant(w-(busy&&w<94?9:11),busy&&w<94?30:34,busy&&w<94?.865:1.04);
    if(hover){c.setLineDash([3.5,1.9]);rect(2,1,w-4,h-2,2,null,1.36);c.setLineDash([]);}
    const mid=w/2+a,w2=zoom>2?16.45:21.2;
    if(zoom>2){
      const tx=c.getTransform(),u=tx.a*mid+tx.e;
      if(u<zoom*5||u>c.canvas.width-zoom*5){end();return;}
    }
    start(mid,.2);
    if(!busy&&rays){
      for(let j=-2;j<=2;j++){
        const u=j*.5,d=2+Math.sin(t*3+id)*.6;
        const ray=[Math.sin(u)*21,-1-Math.cos(u)*12,Math.sin(u)*(25+d),-1-Math.cos(u)*(15+d)];
        line(ray,zoom>2?3.2:4.1,night>.52?'#ffffbc':'#cef190');line(ray,zoom>2?.77:1.2,K);
      }
    }
    rect(-w2,-7.04,w2*2,14.08,5.8,busy?K:W,zoom>2?.83:1.25);
    print(String(id),0,-.25,zoom>2?9.45:12.9,busy?W:K,700);
    end();
    if(busy){
      const dip=enter<1?Math.sin(enter*Math.PI)*6:0;
      start(w*(w>95&&id%2===0?.736:.5),h-5-dip,Math.max(.01,enter));sticker(0,0,(id%2?.12:-.134)-.11*dip,active.owner);end();
    }
    end();
  }
  function nina(x,y,t,facing,walk,point,surprised,scale=1,travel=0,distance=0){
    // Advance the gait by distance. During the planted half of a stride the foot stays in world space.
    const steps=Math.max(4,Math.round(distance/7)),length=distance/steps,beat=travel*steps;
    const step=Math.PI*beat,bob=-(Math.sin(step)**2)*.74*walk+Math.sin(t*3)*.18;
    start(x,y,scale*facing,scale,surprised?-.074*facing:0);
    for(const z of [-1,1]){
      const at=(beat+(z<0?1:0))%2;
      const offset=at<1?.5-at:.5-at+2*(at-1)**2*(3-2*(at-1));
      const lift=at<1?0:Math.sin(Math.PI*(at-1))*walk;
      const ankle=z*(2.63+point*(surprised?0:1.28))+offset*length*walk;
      const top=-15.6+bob,foot=-1.25-lift*2.35;
      const kx=z*1.9+offset*length*.49*walk+lift*1.9;
      poly([z*2.1-2,top,kx-1.9,-8.8,ankle-1.9,foot,ankle+1.9,foot,kx+1.95,-8.8,z*2.1+2,top],W,.78);
      start(ankle,foot,1,1,lift*.21);rect(-2,-.2,5.6,1.65,.72,K,.72);end();
    }
    start(0,bob,1,1,-.045+walk*Math.sin(step)*.028);
    const reach=point*10+(1-point)*(1-Math.sin(step)*3.2*walk);
    const ax=5+reach,ay=-13.8-point*(surprised?7.4:10.4)+point*Math.sin(4.7*t)*.86;
    curve(3,-24.5,5+point*3,-17.35-point*1.6,ax,ay,3.72);
    start(ax,ay,1,1,-point*1.3);
    contour([-1,-1.2,0,-1.6,1,-1,1.1,.4,1.1,1,.8,3.5,-1,2.5,-1.7,1,-1,-1.2],W,.57);
    if(point>.6)line([.58,.1,1.9,1.25],.62);
    end();
    contour([-4,-14.9,-4.2,-20.3,-4,-23.1,-4,-26,-.55,-26.4,3.84,-26.7,4.16,-22.4,4.39,-16.3,4.5,-14.7,0,-13.8,-4,-14.9],K);
    curve(-3.2,-24,-7.56,-21,-5+Math.sin(step)*walk*4,-15.5,3.57);
    curve(-3.45,-21,-3.8,-18,-3.17,-15.3,.43,W);
    oval(c,-5+Math.sin(step)*walk*4,-14.1,1.31,1.75,W,K,.74);
    rect(-.9,-27.7,2.5,1.95,.45,W,.6);
    start(-.75,-32.4,1,1,(surprised?-.22:.055)+.055*Math.sin(t*2.3));
    circle(-5.35,-4.05,3.41,K);circle(-6.1,.46,3.85,K);
    circle(-.2,-.4,5.94,K);
    contour([-3.5,1.6,-2.43,-3.5,2.2,-4.2,6.6,-3,5.7,1.05,4.55,5.89,.53,5.05,-3,4.76,-3.5,1.6],W,.76);
    circle(-3.4,1.3,1.13,W,.47);
    const blink=t%3.25<.11;
    for(const e of [.11,3.55])if(blink)curve(e-.52,0,e,-.45,e+.47,0,.6);
    else oval(c,e,-.12,.46,.76,K);
    if(surprised)oval(c,2.36,2.49,.54,.77,null,K,.45);
    else curve(.53,2.15,1.66,4.19,3.36,2.03,.56);
    end();end();end();
  }
  function bank(x,y,n,rows,skew=0,d=20.4){
    const w=n*d;
    for(let j=0;j<rows;j++){
      start(x+skew*j,y+35*j,1,1,.004*Math.sin(j*2+x));
      rect(-6,-5,w+12,33,2.6,'#fbfbfb',0);
      for(let i=0;i<n;i++){
        const px=(i+.5)*d;
        for(const py of [1,23]){
          start(px,py,1,1,.1*Math.cos(i+py+j*5));
          rect(-4.25,-3.9,8.5,7.65,2.06,'#dcdcdc',.9);
          rect(-4.74,py>12?1.84:-4.53,9.46,2.55,1.4,'#999',.6);end();
          line([px-2.9,py+(py>12?1.85:-1.85),px+2.9,py+(py>12?1.85:-1.85)],.62);
        }
      }
      poly([1,5,w-1,5,w+.7,18,-.7,18],W,1.28);
      line([0,11.5,w,11.5],.51);
      for(let i=0;i<n;i++){
        const px=(i+.5)*d;
        rect(px-5.16,6.3,10.32,4.22,1.08,K,.41);
        rect(px-3.63,6.97,7.2,1.31,.19,W,0);
        rect(px-4.67,12.9,9.34,3.7,.82,K,.67);
        if((i+j)%3===0)circle(px+7.14,15.12,1.36,W,.69);
      }
      end();
    }
  }
  function couches(x,y,s=1){
    start(x,y,s);rect(-61,-29,122,62,4,'#f2f2f2',0);
    for(const i of [-1,1]){
      rect(i*33-19,-19,38,15,5);line([i*33-19,-10,i*33+19,-10],.54);
      oval(c,i*33,6,8,4.6,W,K,.76);
      for(const z of [-1,1])rect(i*33+z*9-5.7,16,11.4,7.4,2.7);
    }
    plant(-52,28,.92);plant(52,28,.92);end();
  }
  function coffee(x,y){
    start(x,y);
    rect(-63,-33,126,66,1.2,'#f8f8f8',0);
    rect(5,-20,43,10,1);line([5,-15,48,-15],.73);
    rect(23,-32,12,13,1,K);rect(25,-30,8,3,1,W,0);rect(27,-24,4,4,.87,W,0);
    mug(17,-19);mug(38,-19);
    for(let j=0;j<4;j++)rect(-34+Math.sin(j*1.57)*12-3,-18+Math.cos(j*1.57)*9-3,6,6,1.87);
    oval(c,-34,-18,10.5,6.6,W,K,.97);
    rect(-16,3,34,10,1.1);for(const a of [-10,0,10])circle(a,0,2.85);
    oval(c,1,25,10,5.5,W,K,.91);
    for(const i of [-1,1]){
      start(i*28,24,i*1.06,1);
      rect(-11,-6,22,13,5);rect(1,-10,11,13,4);rect(-10,1,22,8,3);end();
      plant(i*53,31,1.18);
    }
    end();
  }
  function elevator(){
    for(let j=0;j<2;j++){
      const y=256+j*61,w=225+10*j;
      start(640,y);
      contour([-w/2,0,.12,-.81,w/2,.21,w/2+1.83,14.41,w/2+3,31,.07,30.13,-w/2-3,31,-w/2-2,14.25,-w/2,0],W,1.1);
      poly([-w/2-3,31,w/2+3,31,w/2+1,50,-w/2-1,50],B,.87);
      if(j===0)for(const n of [-42,-14,14,42])rect(n-7.6,34,15.2,16,.8,W,.77);
      end();
    }
  }
  function shell(floor){
    poly([359,163,921,163,978,498,302,498],'#e8e8e8',0);
    poly([357,155,923,155,976,474,972,490,308,490,304,474],W,1.22);
    poly([357,155,923,155,919,172,361,172],W,.95);
    for(let x=392;x<910;x+=35.25)line([x,155,x+(640-x)*.015,172],.79);
    for(const i of [-1,1]){
      start(640,0,i,1);
      poly([283,155,279,172,325,474,336,474],W,.87);
      for(let j=0;j<8;j++){
        const y=189+j*37.8;
        line([279+(y-172)*.15,y+5,283+(y-155)*.166,y],.76);
      }
      end();
    }
    poly([304,474,976,474,972,490,308,490],W,1.03);
    for(let x=346;x<962;x+=42)line([x,474,x+(640-x)*.014,490],.83);
    elevator();
    if(floor===27){
      for(const sign of [-1,1]){
        start(640,0,sign,1);
        bank(154,180,6,3,2.3,19.4);
        bank(161,354,6,3,3.2,21.7);
        for(const x of [234,267]){
          poly([x,289,x+32.5,289,x+36,312,x+3.5,312],W);
          poly([x+3.5,312,x+36,312,x+36,331,x+30,331,x+30,318,x+10,318,x+10,331,x+3.5,331]);
          rect(x+13,306,10,5,1.7,A);
        }
        end();
      }
      coffee(640,438);
    } else if(floor===26){
      bank(736,181,3,2);bank(359,361,5,1);
      couches(414,438,.96);couches(709,201,.92);coffee(844,437);
      for(const x of [550,678]){rect(x-27,404,54,17,4);oval(c,x,438,20,8,W,K,.83);plant(x+37,424,1.35);}
      rect(550,452,112,16,2);rect(588,460,36,4,1,K);
      for(let j=0;j<3;j++){
        const x=792+j*51;
        oval(c,x,316,11.4,8,W,K,.89);
        for(const z of [-1,1])rect(x+z*15-4,313,8,6,2);
      }
    }else{
      bank(458,184,6,2,0,20.5);bank(790,280,6,2);
      for(let k=0;k<3;k++){
        start(387-12*k,175+k*66);
        rect(-29,0,72,66,0);rect(-17,24,48,9,1.5);rect(1,12,12,11,2,A);
        for(let i=0;i<2;i++)rect(-8+i*22,37,11,10,2);plant(33,18,.92);end();
      }
      couches(646,426,1.28);couches(448,423,1.17);
      plant(767,465,1.43);
    }
  }
  function sunIcon(x,y,t,night,pulling,r=30){
    start(x,y,r/30);
    if(night>.5){
      circle(0,0,58,'#ffffff0c',0);circle(0,0,44,'#ffffff10',0);
      contour([-1,-28,-15,-5,2,8,15,16,26,10,16,31,-5,27,-30,21,-27,-4,-24,-26,-1,-28],W,2);
      curve(-19,-1,-14,4,-10,0,2.3);curve(-10,13,-4,20,6,16,2.2);
    }else{
      for(let j=0;j<14;j++){
        start(0,0,1,1,j*tau/14+t*.034);
        const n=2.2*Math.sin(t*2.5+j*.7);
        if(j%2)line([0,-35,0,-42-n],1.82);
        else poly([-3.8,-34,-.6,-49-n,4.3,-34],W,1.92);
        if(pulling)line([.5,-56,-.4,-68-n*2],1.04);
        end();
      }
      circle(0,0,29,W,2.1);
      for(const z of [-1,1]){
        curve(z*9-4.3,-4,z*9,-11,z*9+4.3,-4,2.07);
        line([z*18,4,z*21.6,3.4],1.77);
      }
      curve(-10,8,0,18+Math.sin(t*2),11,7,2.2);
    }
    end();
  }
  return {start,end,rect,poly,line,print,circle,cloud,nina,suite,shell,sunIcon};
}
