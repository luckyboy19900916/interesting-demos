// Each replay sends the same input as a user. No booking store or direct writes to scene state.
function replay(kind, view, frame) {
  const tap=(x,y)=>{view.down({x,y,id:1});view.up({x,y,id:1});};
  if(kind==='day'){
    const small=view.w<660,bar=small?501:545;
    const slot=m=>(small?69:170)+(small?332:1056)*(m-420)/780;
    const confirm=()=>small?tap(210,694):tap(1086,441);
    if(frame===30)view.down({id:1,x:slot(570),y:bar});
    if(frame>30&&frame<=96)view.move({id:1,x:slot(570+(frame-30)*30/66),y:bar});
    if(frame===97)view.up({id:1});
    if(frame===115)tap(small?393:1184,37);
    if(frame===220)tap(31,33);
    if(frame===270)tap(slot(840),bar);
    if(frame===291)tap(...view.project(27,735,190));
    if(frame===362)confirm();
    if(frame===570)tap(...view.project(27,640,189));
    if(frame===631)confirm();
    if(frame===819)tap(slot(900),bar);
    if(frame===839)small?tap(129,90):tap(51,267);
    if(frame===960)view.down({id:1,x:slot(900),y:bar});
    if(frame>960&&frame<=1104)view.move({id:1,x:slot(900+(frame-960)*273/144),y:bar});
    if(frame===1105)view.up({id:1});
    return frame>=1236;
  }
  if(kind==='ticket'){
    if(frame===32 || frame===320)tap(210,160);
    if(frame===42)view.down({x:210,y:view.state.y,id:1});
    if(frame>42 && frame<=94)view.move({id:1,x:210+68*Math.sin((frame-42)/52*Math.PI),y:mix(394,490,(frame-42)/52)});
    if(frame===95)view.up({id:1});
    if(frame===149){
      view.down({x:140,y:489,id:1});view.down({x:280,y:489,id:2});
    }
    if(frame>149 && frame<=255){
      const p=(frame-149)/106;
      for(const j of [-1,1])view.move({id:j<0?1:2,x:210+j*70*Math.cos(p*1.53),y:489-p*290+j*70*Math.sin(p*1.53)});
    }
    if(frame===256){view.up({id:1});view.up({id:2});}
    return frame>=397;
  }
  if(frame<37)return false;
  if(view.state.mode==='serve'){
    view.down({x:220,y:650,id:1});view.up({id:1});view.down({x:220,y:650,id:2});
  }
  if ((frame-37)%6===0) {
    const falling=view.state.balls.filter(b=>b.vy>0).sort((a,b)=>(672-a.y)/a.vy-(672-b.y)/b.vy);
    if(falling.length)view.move({id:2,x:falling[0].x,y:650});
  }
  return view.state.mode==='won' || view.state.mode==='lost' || frame>3600;
}

// Markers are equivalent actions, not synchronized clocks. Stop at the same visual phase.
function jumpToMoment(kind,view,index) {
  if (kind==='day') {
    const steps=[0,2,18,6,22,40][index];
    for(let j=0;j<steps;j++)view.key('ArrowRight');
    if(index===1){view.down({id:1,x:view.w<660?392:1184,y:35});view.up({id:1});}
    if(index===2){view.key('3');view.key('Enter');}
    if(index>=4)view.key('0');
    if(index===5){
      view.key(' ');view.tick(3/42);view.key(' ');
    }
    for(let f=0;f<40;f++)view.tick(1/60);
    return;
  }
  const end=(kind==='game'?[666,966,1410,1560]:[0,40,234,315])[index];
  for(let f=0;f<=end;f++){
    replay(kind,view,f);
    view.tick(1/60);
  }
  // Release the demonstration pointers before handing the current pose to real input.
  view.up({id:1});view.up({id:2});
}
