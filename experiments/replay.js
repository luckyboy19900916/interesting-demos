// Each replay sends the same input as a user. No booking store or direct writes to scene state.
function replay(kind, view, frame) {
  const tap=(x,y)=>{view.down({x,y,id:1});view.up({x,y,id:1});};
  if(kind==='trip'){
    if(frame===79)tap(161,694);
    if(frame===139)view.key('海');
    if(frame===207)tap(181,244);
    if(frame===277)tap(154,527);
    if(frame===332)tap(154,665);
    if(frame===391)tap(154,458);
    if(frame===448)tap(190,790);
    if(frame===801)tap(199,798);
    if(frame===854)tap(169,602);
    if(frame===1622)tap(191,790);
    if(frame===2330)tap(187,790);
    return frame>=3090;
  }
  if(kind==='vector'){
    const dot=(x,y)=>tap(...view.toStage([x,y]));
    const click=id=>{
      const b=view.buttons().find(b=>b.id===id);
      if(b)tap(b.x+b.w/2,b.y+b.h/2);
    };
    const drag=(first,a,b,d,e)=>{
      const u=(frame-first)/46;
      if(u<0||u>1)return;
      const t=u*u*(3-2*u),[x,y]=view.toStage([mix(a,d,t),mix(b,e,t)]);
      if(!u)view.down({id:1,x,y});
      else {view.move({id:1,x,y});if(u===1)view.up({id:1,x,y});}
    };
    if(frame===60||frame===164)dot(106,411);
    if(frame===96)dot(151,244);
    if(frame===130)dot(274,347);
    if(frame===218)click('circle');
    drag(240,235,266,326,266);
    if(frame===333)click('#ff1689');
    drag(371,326,175,448,53);
    drag(450,296,205,287,219);
    if(frame===526||frame===819)click('all');
    if(frame===572)click('union');
    if(frame===650)click('star');
    drag(695,287,219,377,219);
    if(frame===871)click('cut');
    if(frame===962)click('export');
    return frame>=1080;
  }
  if(kind==='beacon'){
    const g=view.state;
    if(frame%52===8&&g.mode==='play')view.key('h');
    if(frame%52===30){
      if(g.mode==='won'&&view.phaseSeconds>1){
        if(g.level===7)return true;
        view.key('Enter');
      }else if(g.mode==='play')tap(...view.mirrorPoint(g.selected));
    }
    return false;
  }
  if(kind==='pulse')return view.replay(frame);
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
    if(frame===84)view.key('s');
    if(frame===150)tap(210,120);
    if(frame===331)view.down({x:142,y:view.state.y,id:1});
    if(frame===387)view.down({x:278,y:view.state.y,id:2});
    if(frame>387 && frame<=458){
      const t=(frame-387)/71;
      const turn=clamp((frame-427)/31,0,1);
      const angle=turn*turn*(3-2*turn)*1.45;
      for(const j of [-1,1])view.move({id:j<0?1:2,x:210+j*68*Math.cos(angle),y:478-258*t+j*68*Math.sin(angle)});
    }
    if(frame===459)view.up({id:1});
    if(frame===464)view.up({id:2});
    return frame>=630;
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
  const end=kind==='game'?[666,966,1410,1560][index]:kind==='ticket'?[90,186,306,435,456,510][index]:prototypes[kind].marks[index][3];
  for(let f=0;f<=end;f++){
    replay(kind,view,f);
    view.tick(1/60);
  }
  // Release the demonstration pointers before handing the current pose to real input.
  view.up({id:1});view.up({id:2});
}
