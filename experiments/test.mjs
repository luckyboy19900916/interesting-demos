// Run with node --test experiments/test.mjs. These tests issue controls, not writes to scene state.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const lib=vm.createContext({Math,Number,Array,Map,Set,Object,JSON,Date});
for (const name of ['surface','ink','daylight','ticket','shards','trip','vector','beacon','pulse','hearth','sprig','glade','grid','cases','replay']) {
  vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),lib,{filename:name+'.js'});
}
const {daylight,ticket,shards,trip,vector,beacon,pulse,replay,jumpToMoment}=lib;
function tap(v,x,y) {v.down({id:1,x,y});v.up({id:1,x,y});}
function run(v,frames) {for(let j=0;j<frames;j++)v.tick(1/60);}

test('预约覆盖整个区间，首尾相接可用，撤销后恢复',()=>{
  const data=new Map();
  const store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  let d=daylight(store);
  assert.deepEqual([0,1,2,3,4].filter(i=>d.booking(i,570)),[0,3,4]);
  assert.deepEqual([0,1,2,3,4].filter(i=>d.booking(i,660)),[1,3]);
  d.key('2');d.key('Enter');
  assert.match(d.state.note,/冲突/);
  assert.equal(data.size,0);
  for(let i=0;i<8;i++)d.key('ArrowRight');
  assert.equal(d.state.minute,690);d.key('Enter');
  assert.match(d.state.note,/成功/);
  d=daylight(store);
  assert.equal(d.booking(1,690).name,'我的预约');
  assert.equal(d.booking(1,750),undefined);
  d.key('2');for(let i=0;i<8;i++)d.key('ArrowRight');
  d.key('Enter');assert.equal(d.booking(1,690),undefined);
  // 12:30 is free but the 60-minute appointment overlaps a meeting at 13:00.
  for(let i=0;i<4;i++)d.key('ArrowRight');
  d.key('Enter');assert.match(d.state.note,/冲突/);
  d.key('d');d.key('Enter');assert.match(d.state.note,/成功/);
  for(let i=0;i<29;i++)d.key('ArrowRight');
  d.key('Enter');assert.match(d.state.note,/20:00/);
});

test('宽窄布局及单层、三层视图的太阳和时间表对应全日 53 个刻度',()=>{
  for(const width of [390,1280])for(const all of [false,true]){
    const d=daylight();d.resize(width);
    if(all)d.key('0');
    const small=width===390;
    for(let n=0;n<=52;n++){
      const [x,y]=d.sun(420+n*15),[sx,sy]=d.sun(d.state.minute);
      d.down({x:sx,y:sy,id:1});d.move({x,y,id:1});d.up({id:1});
      assert.equal(d.state.minute,420+n*15,'太阳 '+width+' '+all+' '+n);
      tap(d,small?69+332*(52-n)/52:170+1056*(52-n)/52,small?501:545);
      assert.equal(d.state.minute,1200-n*15);
      tap(d,small?69+332*10/52:170+1056*10/52,small?501:545);
    }
  }
});

test('从全层放大讲解、预约冲突、改订相邻空房、进入三层和夜景',()=>{
  for(const width of [390,1280]){
    const d=daylight();d.resize(width);
    for(let f=0;f<=1236;f++){
      replay('day',d,f);d.tick(1/60);
      if(f===172)assert.equal(d.state.phase,'detail');
      if(f===375){assert.match(d.state.note,/Grace Shaw/);assert.equal(d.state.jump,1);}
      if(f===602)assert.equal(d.state.selected,1);
      if(f===650){assert.match(d.state.note,/成功/);assert.equal(d.booking(1).by,'Nina');}
      if(f===922){
        assert.equal(d.state.floor,0);assert.equal(d.state.minute,900);
        assert.deepEqual([28,27,26].map(f=>d.count(f)),[3,1,2]);
        assert.equal(d.count(28,930),4);
      }
    }
    assert.equal(d.state.minute,1173);
    assert.deepEqual([28,27,26].map(f=>d.count(f)),[0,1,0]);
  }
});

test('时间表逐行选择三层 14 间房，取消手势不误开，其他日期独立保存',()=>{
  const d=daylight(null,true);
  for(const [n,f] of [28,27,26].entries()){
    d.key('0');tap(d,825,586+n*42.67);
    assert.equal(d.state.floor,f);
    for(let i=0;i<(f===28?4:5);i++){
      const y=577+i*25.6;
      d.down({x:820,y,id:1});d.up({id:1},true);assert.equal(d.state.selected,-1);
      tap(d,820,y);assert.equal(d.state.selected,i);d.key('Escape');
    }
  }
  d.key(']');d.key('1');d.key('Enter');assert.equal(d.booking(0).by,'Nina');
  d.key('Enter');assert.equal(d.booking(0).by,'Nina');
  d.key('[');assert.equal(d.booking(0).by,'Noah Bell');
  d.key(']');assert.equal(d.booking(0).by,'Nina');
  d.key('1');d.key('Enter');assert.equal(d.booking(0),undefined);
  d.key('Escape');d.key(' ');run(d,120);assert.equal(d.state.minute,984);d.blur();
  run(d,60);assert.equal(d.state.minute,984);
});

test('28 楼 15:30 全满，提议 16:30，用户确认前不能写入',()=>{
  for(const width of [390,1280]){
    const d=daylight();d.resize(width);
    d.key('ArrowUp');
    for(let i=0;i<24;i++)d.key('ArrowRight');
    assert.equal(d.count(28),4);
    d.key('1');d.key('Enter');
    assert.equal(d.state.phase,'conflict');
    assert.equal(d.state.jump,-1);
    assert.equal(d.state.later,990);
    assert.equal(d.state.minute,930);
    width<660?tap(d,210,428):tap(d,1120,683);
    assert.equal(d.state.minute,990);assert.equal(d.state.phase,'edit');
    assert.equal(d.booking(0),undefined);
    d.key('Enter');assert.equal(d.booking(0).end,1050);
  }
});

test('非整刻的短会在热力图和单间日程中都能点开，首尾之外不能误选',()=>{
  for(const small of [false,true]){
    const records=new Map(),store={getItem:k=>records.get(k),setItem:(k,v)=>records.set(k,v)};
    let d=daylight(store,true);d.resize(small?390:1280);
    const x=m=>(small?69:170)+(small?332:1056)*(m-420)/780;
    const y=small?501:545,all=small?640:628,room=small?553:577;
    d.key(']');
    d.down({x:x(527),y,id:1});d.move({x:x(574),y,id:1});d.up({id:1});
    d.key('1');
    for(let n=0;n<3;n++)tap(d,small?255:1121,small?478:203);
    d.key('Enter');assert.match(d.state.note,/09:34–09:49/);
    d=daylight(store,true);d.resize(small?390:1280);d.key(']');d.key('0');
    tap(d,x(576.2),all);assert.equal(d.state.floor,27);assert.equal(d.count(27),1);
    tap(d,x(589.2),room);assert.equal(d.booking(0),undefined);d.key('Escape');
    tap(d,x(576.2),room);assert.equal(d.state.selected,0);
    assert.equal(d.booking(0).by,'Nina');d.key('Enter');assert.match(d.state.note,/撤销/);
    assert.equal(d.count(27,576),0);
  }
});

test('运动途中接手不跳动，双指转动后松开一指不跳位',()=>{
  for(const n of [1,4,8,18,40]){
    const t=ticket();tap(t,210,120);run(t,n);
    const before=JSON.stringify(t.state);
    t.down({id:1,x:210,y:t.state.y});run(t,10);
    assert.equal(JSON.stringify(t.state),before);
    t.up({id:1},true);run(t,120);assert.equal(t.state.p,1);
    t.down({id:1,x:145,y:489});t.down({id:2,x:275,y:489});
    t.move({id:1,x:210,y:175});t.move({id:2,x:210,y:305});
    assert(Math.abs(t.state.angle-Math.PI/2)<.001);
    const held=JSON.stringify(t.state);
    t.up({id:1});t.move({id:2,x:210,y:305});
    assert.equal(JSON.stringify(t.state),held);
    t.up({id:2});run(t,120);assert.equal(t.state.p,0);
    assert.equal(t.state.angle,Math.PI/2);
    tap(t,t.state.x,t.state.y);run(t,120);
    assert.equal(t.state.angle,0);assert.equal(t.state.p,1);
  }
});
test('减少动态效果、打断反向和取消操作可收尾',()=>{
  const t=ticket(true);t.key('Enter');assert.equal(t.state.p,1);
  t.key('Escape');assert.equal(t.state.p,0);t.key('m');
  for (let n=0;n<7;n++){t.key('Enter');run(t,4);}
  run(t,120);assert.equal(t.state.p,1);
  t.down({id:2,x:220,y:510});t.move({id:2,x:200,y:175});t.up({id:2},true);
  run(t,120);assert.equal(t.state.p,1);
});

test('倾斜收起后再次接手，取消保留角度，减少动态不遗留慢放状态',()=>{
  const t=ticket();
  for(let f=0;f<=630;f++){
    replay('ticket',t,f);t.tick(1/60);
    if(f===510||f===630)assert.equal(Math.round(t.state.angle*180/Math.PI),83);
  }
  t.key('s');run(t,100);
  const {x,y,angle}=t.state;
  t.down({id:1,x,y});t.move({id:1,x:x+30,y:y+140});
  t.up({id:1},true);run(t,120);
  assert.equal(t.state.angle,angle);assert.equal(t.state.p,0);
  t.key('m');tap(t,x,y);assert.equal(t.state.p,1);
  tap(t,x,t.state.y+125);assert.equal(t.state.p,0);
  assert.doesNotMatch(t.describe(),/慢动作/);
});

test('暂停和切后台冻结，丢球保留当前进度，五次用尽后完整重开',()=>{
  const v=shards(),s=v.state;
  tap(v,220,604);run(v,80);v.blur();
  const paused=JSON.stringify(s);run(v,120);assert.equal(JSON.stringify(s),paused);
  v.key('p');
  let misses=0;
  for(let n=0;n<60*240 && s.mode!=='lost';n++){
    if(s.mode==='serve'){
      const saved=s.broken;assert(saved>0);tap(v,220,604);
      assert.equal(s.broken,saved);misses++;
    }
    v.tick(1/60);
  }
  assert.equal(misses,4);assert.equal(s.mode,'lost');v.key('Enter');
  assert.equal(s.mode,'serve');assert.equal(s.broken,0);assert.equal(s.attempt,1);
});

function game(x,stride,offset) {
  const v=shards(),s=v.state;
  let target=x,id=1,elapsed=0;
  for(let n=0;n<60*180;n++){
    if(s.mode==='won'||s.mode==='lost')break;
    if(s.mode==='serve'){
      // After a miss we still hold the paddle. Move that same pointer before releasing it.
      if(n===0)v.down({x,y:674,id});
      else v.move({x,y:674,id});
      v.up({id});id++;v.down({x,y:674,id});target=x;
      assert.equal(s.x,x);
    }
    if(stride && n%stride===0){
      const b=s.balls.filter(b=>b.vy>0).sort((a,b)=>(672-a.y)/a.vy-(672-b.y)/b.vy)[0];
      if(b)target=b.x+Math.sin(n/60*13)*offset;
      v.move({x:target,y:650,id});
    }
    const before=s.broken;v.tick(1/60);elapsed++;
    assert(s.broken>=before && s.broken<=s.total);
    if (s.time<10)assert(s.balls.length<=1);
    assert(s.balls.length<=48 && s.balls.every(b=>Number.isFinite(b.x+b.y)));
  }
  return [s.mode,Number((elapsed/60).toFixed(1)),s.broken,s.peak,s.attempt];
}
test('15 个发球位置，使用同样的重发规则对照三种输入',()=>{
  const starts=[220,86,158,257,312, 71,104,137,170,203,236,269,302,335,368];
  for(const x of starts){
    const fast=game(x,6,0), slow=game(x,18,22), idle=game(x,0,0);
    console.log(x,'每 100 ms',fast,'每 300 ms 加偏差',slow,'不跟球',idle);
    assert.equal(fast[0],'won');assert(fast[3]>3);
    assert.equal(slow[0],'won');
    assert.equal(idle[0],'lost');assert.equal(idle[4],5);
  }
});
test('从发球到清屏，运行时所有文字均在球场外，密集阶段仍有分裂提示',()=>{
  const v=shards(),s=v.state;
  const noop=()=>{},gradient={addColorStop:noop};
  let seen=false,frames=0,dense=0;
  const pen={
    beginPath:noop,roundRect:noop,ellipse:noop,fill:noop,moveTo:noop,lineTo:noop,closePath:noop,
    fillRect:noop,strokeRect:noop,save:noop,clip:noop,stroke:noop,restore:noop,translate:noop,scale:noop,
    createLinearGradient:()=>gradient,createRadialGradient:()=>gradient,
    fillText(text,x,y){
      const size=parseFloat(this.font.split(' ')[1]);
      assert(y+size/2<89 || y-size/2>712,'球场被提示挡住 '+text+' @ '+x+','+y);
      if(s.balls.length>15 && text.includes('分裂'))seen=true;
    }
  };
  for(let f=0;f<3600;f++){
    if(replay('game',v,f))break;
    v.tick(1/60);
    if(s.mode!=='running')continue;
    v.draw(pen);frames++;
    if(s.balls.length>15)dense++;
  }
  assert.equal(s.mode,'won');assert.equal(s.peak,48);
  assert(seen && dense>500);
  console.log('运行中',frames,'帧，超过 15 球',dense,'帧，文字遮挡 0 帧');
});

test('演示用普通操作从发球走到清屏',()=>{
  const v=shards();
  for(let f=0;f<3600;f++){if(replay('game',v,f))break;v.tick(1/60);}
  assert.equal(v.state.mode,'won');assert.equal(v.state.broken,v.state.total);
  v.key('Enter');assert.equal(v.state.broken,0);
});

test('十六个原片标记映射到可接手的交互状态',()=>{
  for(let i=0;i<6;i++) {
    const d=daylight();
    lib.jumpToMoment('day',d,i);
    assert.equal(d.state.minute,[570,600,840,660,900,1173][i]);
    if(i>=4)assert.equal(d.state.floor,0);
    if(i===1)assert.equal(d.booking(d.state.selected).end,690);
    if(i===2){
      assert.match(d.state.note,/冲突/);
      for(let k=0;k<4;k++)d.key('ArrowRight');
      d.key('Enter');assert.match(d.state.note,/成功/);
    }
    const t=ticket();
    lib.jumpToMoment('ticket',t,i);
    if(i===1)assert(t.state.p>.3 && t.state.p<.95);
    if(i===2)assert(t.state.p>.98);
    if(i===3)assert(t.state.p>.4 && t.state.p<.6);
    if(i===4)assert(t.state.angle>1);
    if(i===5)assert(Math.abs(t.state.angle*180/Math.PI-83)<1);
    const {x,y,angle}=t.state;
    t.down({id:4,x,y});t.move({id:4,x:x+30,y});
    assert(t.state.angle>angle);t.up({id:4,x:x+30,y});
    if(i>=4)continue;
    const g=shards(),s=g.state;
    lib.jumpToMoment('game',g,i);
    assert.deepEqual([s.broken,s.balls.length],[[49,1],[127,13],[1120,48],[1229,37]][i]);
    g.down({id:5,x:212,y:650});g.move({id:5,x:256,y:650});
    assert.equal(s.goal,256);
  }
});

test('叫车 · 四档车型报价、停车、计时、上车与重选行程',()=>{
  const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
  for(const i of [0,1,2,3]){
    const v=trip(store),s=v.state;
    tap(v,110,790);assert.equal(s.phase,'home');
    tap(v,170,692);v.key('海');assert.match(v.describe(),/1 个结果/);
    tap(v,110,245);v.key('Escape');assert.equal(s.query,'海');
    tap(v,110,245);tap(v,130,458+i*69);
    const fare=v.describe().split('¥')[1];
    assert.equal(fare,['15.4','11.4','19.0','16.6'][i]);
    tap(v,210,842);assert.equal(s.phase,'choose');
    tap(v,205,790);run(v,150);assert.equal(s.phase,'pickup');
    tap(v,211,795);tap(v,158,673);assert.equal(s.note,'带有行李');
    let last=400;
    for(let f=0;f<1300&&s.phase==='pickup';f++){
      v.tick(1/60);assert(s.meter<=last);last=s.meter;
    }
    assert.equal(s.phase,'arrived');assert.equal(s.meter,0);
    run(v,724);assert.match(v.describe(),/1:48/);
    tap(v,215,790);assert.equal(s.phase,'waiting');assert.match(v.describe(),/1:48/);
    tap(v,215,790);assert.equal(s.phase,'riding');assert.equal(s.note,'');
    tap(v,211,795);tap(v,158,602);assert.equal(s.note,'请停在目的地入口');run(v,720);
    assert.equal(s.phase,'receipt');assert.equal(s.history[0].fare,Number(fare));
    const again=trip(store);
    tap(again,305,791);assert.equal(again.state.history.length,i+1);
    tap(again,163,196);assert.equal(again.state.car,i);assert.equal(again.state.phase,'choose');
    tap(again,42,51);assert.equal(again.state.phase,'history');
  }
});
test('叫车 · 预约、改期、取消、超时都不能写入已完成行程',()=>{
  const v=trip({setItem(){assert.fail('unexpected storage write');}}),s=v.state;
  const schedule=()=>{tap(v,303,581);tap(v,120,244);tap(v,205,790);assert.equal(s.phase,'scheduled');};
  schedule();tap(v,300,714);assert.equal(s.phase,'home');
  schedule();tap(v,117,714);assert.equal(s.phase,'choose');assert.equal(s.late,false);
  tap(v,205,790);tap(v,175,774);assert.equal(s.phase,'choose');
  tap(v,205,790);run(v,157);tap(v,44,52);assert.equal(s.sheet,'cancel');
  tap(v,170,790);assert.equal(s.phase,'pickup');v.key('Escape');tap(v,176,715);
  assert.equal(s.phase,'home');
  for(const advance of [true,false]){
    schedule();if(advance)tap(v,204,791);else run(v,908);
    assert.equal(s.phase,'finding');run(v,1570);
    assert.equal(s.phase,'arrived');
    if(advance)tap(v,212,790);
    run(v,7200);assert.equal(s.phase,'home');assert.equal(s.history.length,0);
  }
});
test('图标 · 相交、相切、重合、孤岛与嵌套孔的轮廓和原图层逐点一致',()=>{
  const rect=(x,y,w,h)=>({rings:[[[x,y],[x+w,y],[x+w,y+h],[x,y+h]]]});
  const a=rect(10,10,85,85),b=rect(95,10,60,85),c=rect(33,33,28,25);
  for(const layers of [[a,b],[a,c],[a,a],[a,rect(82,82,26,24)],[a,rect(95,95,15,15)],[a,b,c],
    [{rings:[...a.rings,...c.rings]},rect(35,35,18,14)]]){
    for(const cut of [true,false]){
      const result=lib.combineContours(layers,cut);assert(result);
      for(let x=3.45;x<165;x+=3)for(let y=2.25;y<123;y+=3){
        const fills=layers.map(l=>lib.inContours(l.rings,x,y));
        const expected=cut?!fills.pop()&&fills.some(Boolean):fills.some(Boolean);
        assert.equal(lib.inContours(result,x,y),expected);
      }
    }
  }
});
test('图标 · 移动缩放、布尔、撤销、重做及导出路径，无参考线或实底',()=>{
  for(const width of [390,1280]){
    const v=vector(),s=v.state;v.resize(width);
    jumpToMoment('vector',v,5);
    assert.equal(s.layers.length,2);assert.equal(s.selected.length,2);
    v.key('x');assert.equal(s.layers.length,1);
    const [l]=s.layers;assert.equal(l.color,'#ff1689');
    assert.equal(l.rings.length,2);
    assert(!lib.inContours(l.rings,287,219));
    assert(lib.inContours(l.rings,128,376));
    assert(lib.inContours(l.rings,170,224));
    const data=v.svg();assert.equal(data.match(/<path/g).length,1);
    assert.match(data,/fill-rule="evenodd"/);assert(!data.includes('<rect'));
    v.key('z',false,{metaKey:true});assert.equal(s.layers.length,2);
    v.key('z',false,{ctrlKey:true,shiftKey:true});assert.equal(v.svg(),data);
    const [x,y]=v.toStage([170,224]);
    v.down({x,y,id:1});v.move({x:x+27,y:y-15,id:1});assert.notEqual(v.svg(),data);
    v.up({x:x+27,y:y-15,id:1},true);assert.equal(v.svg(),data);
    v.key('Delete');assert.equal(s.layers.length,0);
  }
});
test('灯港 · 航图锁定、撤销纠错、八关全通、读档与重玩',()=>{
  for(const width of [390,1280]){
    const data=new Map(),store={getItem:k=>data.get(k),setItem:(k,v)=>data.set(k,v)};
    const v=beacon(store);v.resize(width);
    const s=v.state;v.key('m');v.key('8');
    assert.equal(s.mode,'map');assert.equal(s.level,0);v.key('m');
    const initial=s.bits;v.key('1');assert.notEqual(s.bits,initial);
    v.key('z');assert.equal(s.bits,initial);assert.equal(s.turns,0);
    for(let level=0;level<8;level++){
      assert.equal(s.level,level);assert.equal(s.par,[2,3,4,3,4,5,4,6][level]);
      for(let n=0;n<s.par;n++){
        v.key('h');tap(v,...v.mirrorPoint(s.hint));run(v,25);
        if(level===3&&n===0){
          assert(s.open);v.key('z');run(v,35);assert(!s.open);
          v.key('2');run(v,32);assert(s.open);
        }
      }
      run(v,60);assert.equal(s.lit,s.total);assert.equal(s.stars,3);assert.equal(s.mode,'won');
      const fresh=beacon(store);
      assert.equal(fresh.state.level,Math.min(level+1,7));assert.equal(fresh.state.best[level],s.par);
      v.key('Enter');
    }
    assert.equal(s.mode,'map');v.key('1');assert.equal(s.level,0);
    v.key('1');v.key('1');v.key('2');v.key('1');run(v,60);
    assert.equal(s.stars,2);assert.equal(s.best[0],2);
  }
});
test('灯港 · 打乱镜面后，提示仍能从每个可达局面按最少步数通关',()=>{
  const v=beacon(undefined,true),s=v.state;
  for(const count of [2,3,4,3,5,5,4,6]){
    // Explore all turns independently of the ray-guided hint search. Stop on a win.
    const positions=new Map([[s.bits,'']]),goals=new Set();
    for(const [bits,keys] of positions){
      for(let i=0;i<count;i++){
        const next=bits^(1<<i);
        if(positions.has(next)||goals.has(next))continue;
        v.key('r');
        for(const k of keys)v.key(k);
        v.key(String(i+1));
        assert.equal(s.bits,next);
        if(s.lit===s.total)goals.add(next);
        else positions.set(next,keys+(i+1));
      }
    }
    assert(goals.size>0);
    assert.equal(positions.size+goals.size,1<<count);
    for(const [bits,keys] of positions){
      v.key('r');
      for(const k of keys)v.key(k);
      // Each turn flips one mirror. The fewest differing mirrors gives the exact distance.
      const steps=Math.min(...Array.from(goals,goal=>(bits^goal).toString(2).replaceAll('0','').length));
      for(let i=0;i<steps;i++){
        v.key('h');
        assert(s.hint>=0&&s.hint<count);
        tap(v,...v.mirrorPoint(s.hint));
      }
      run(v,60);
      assert.equal(s.mode,'won');
      assert.equal(s.turns,keys.length+steps);
    }
    v.key('Enter');
  }
});

test('街区 · 四类命中后分别有中毒、冻结、击退、余燃，移动清场或原地失败',()=>{
  for(const w of [390,1280]){
    const v=pulse(),s=v.state;v.resize(w);
    for(let f=0;f<1300;f++){
      if(replay('pulse',v,f))break;
      v.tick(1/60);
      if(f===76)assert(s.stations[0].delay>0&&s.stations[0].hits===0);
      if(f===113)assert(s.enemies.some(e=>e.poison>0));
      if(f===247)assert(s.enemies.some(e=>e.frost>0));
      if(f===367)assert(s.enemies.some(e=>Math.hypot(e.vx,e.vy)>500));
      if(f===573)assert(s.enemies.some(e=>e.burn>0));
    }
    assert.equal(s.mode,'won');assert.equal(s.kills,20);assert(s.hero.hp>0);
    assert(s.stations.every(a=>a.hits>0));
    v.key('r');assert.equal(s.mode,'ready');
    v.key('1');run(v,52);v.key('1');assert.equal(s.stations[0].uses,1);
    v.key('p');const now=s.time;run(v,61);assert.equal(s.time,now);
    v.key('p');run(v,1100);assert.equal(s.mode,'lost');assert.equal(s.hero.hp,0);
    v.key('r');assert.equal(s.kills,0);assert.equal(s.hero.hp,4);
  }
});

test('叫车、矢量、折光与街区的 28 处原片时间均可通过同一套输入在宽窄屏抵达并接手',()=>{
  const cases=vm.runInContext('prototypes',lib);
  const checks={
    trip:['选择出发','1 个结果','出租车','匹配司机','250 米','130 米','司机已到达','1:48'],
    vector:['锚点 3','圆形','圆形','联合路径','五角星','选中 2','镂空图形','导出 SVG'],
    beacon:['第 3 关','第 5 关','第 1 关','第 4 关','第 7 关','第 8 关'],
    pulse:['准备引爆','毒雾命中','冰封命中','震爆命中','燃池命中','战斗中']
  };
  for(const [kind,make] of Object.entries({trip,vector,beacon,pulse})){
    const marks=cases[kind].marks;
    assert.equal(marks.length,checks[kind].length);
    for(const width of [390,1280]){
      for(const [i,[time,,,frame]] of marks.entries()){
        assert(Number.isInteger(frame)&&frame>0);
        const v=make(undefined,width===390);v.resize?.(width);jumpToMoment(kind,v,i);
        assert(v.describe().includes(checks[kind][i]),kind+' '+time+' '+v.describe());
        if(kind==='beacon'&&i===5){
          v.key('4');v.key('1');run(v,66);
          assert.equal(v.state.mode,'won');assert.equal(v.state.level,7);
        }
      }
      const auto=make();auto.resize?.(width);
      let step=0;
      while(!replay(kind,auto,step++)&&step<3600)auto.tick(1/60);
      assert(step<3600);
      assert(auto.describe().includes(({trip:'行程已完成',vector:'导出 SVG',beacon:'过关 3 星',pulse:'街区安全'})[kind]));
    }
  }
});

test('住宅在宽窄屏都可转动剖面、选房、调灯调速、跨楼切换和撤销全屋关闭',()=>{
  for(const width of [1000,390]){
    const v=lib.hearth(),s=v.state;
    v.resize(width);
    const click=id=>{
      const b=v.controls().find(b=>b.id===id);
      assert.ok(b,id);
      tap(v,b.x+b.w/2,b.y+b.h/2);
    };
    const room=id=>{
      const b=v.tags().find(t=>t.room.id===id);
      tap(v,b.x,b.y);assert.equal(s.selected,id);
    };
    const start=s.yaw;
    v.down({id:4,x:120,y:280});v.move({id:4,x:226,y:235});v.up({id:4});
    assert.ok(s.yaw<start);
    click('level1');run(v,60);room(0);run(v,65);
    const [living,kitchen]=s.rooms;
    click('light0');click('dim2');click('speed3');run(v,12);
    assert.ok(living.glow[0]>0&&living.glow[0]<1);
    assert.ok(living.rpm>0&&living.rpm<84);
    assert.equal(kitchen.lights[0],false);
    const angle=living.angle;
    room(2);run(v,78);
    assert.notEqual(living.angle,angle);assert.equal(living.rpm,84);
    click('level2');run(v,60);room(6);run(v,60);
    click('scene1');run(v,35);assert.equal(s.rooms[6].speed,1);
    click('scene3');run(v,110);
    assert.ok(s.rooms.every(r=>!r.lights.some(Boolean)&&!r.rpm));
    click('undo2');run(v,60);
    assert.equal(living.speed,3);assert.ok(living.lights[0]);
    assert.equal(s.rooms[6].speed,1);assert.equal(kitchen.lights[2],true);
    click('level1');run(v,60);room(0);run(v,60);click('fan');run(v,15);
    assert.ok(living.rpm>0&&living.rpm<84);
    run(v,80);assert.equal(living.rpm,0);
  }
});

test('住宅演示可接管，双指缩放后抬一指仍能转动，取消不会误切设备',()=>{
  for(const width of [1000,390]){
    const v=lib.hearth(),s=v.state;v.resize(width);
    for(let f=0;f<=1470;f++){v.replay(f);v.tick(1/60);}
    v.up({id:1});v.up({id:2});
    assert.equal(s.level,1);assert.equal(s.selected,0);assert.equal(s.focus,1);
    const b=v.controls().find(b=>b.id==='light0'),p={id:1,x:b.x+12,y:b.y+15};
    v.down(p);v.up(p,true);assert.equal(s.rooms[0].lights[0],false);
    v.down({id:1,x:118,y:240});v.down({id:2,x:238,y:240});
    v.move({id:2,x:295,y:240});assert.ok(s.zoom>1.3);v.up({id:1});
    const yaw=s.yaw;
    v.move({id:2,x:267,y:240});v.blur();
    assert.notEqual(s.yaw,yaw);assert.equal(s.selected,0);
    v.key('l');v.key('f');run(v,45);
    assert.ok(s.rooms[0].lights[0]);assert.ok(s.rooms[0].rpm>0);
    v.key('Escape');run(v,55);assert.equal(s.selected,-1);
    v.key('0');run(v,50);assert.equal(s.level,0);
  }
});

test('住宅减少动态时直接到达剖面和灯光状态，扇叶保持静止',()=>{
  const v=lib.hearth(undefined,true),s=v.state;
  v.key('1');v.key('r');v.key('f');v.key('l');
  const r=s.rooms[0],angle=r.angle;
  assert.equal(s.focus,1);assert.equal(r.glow[0],1);assert.ok(r.speed);
  run(v,60);assert.equal(r.angle,angle);
  v.key('z');assert.equal(r.glow[0],0);
});

test('住宅窄屏工具条随镜头和底栏升降，按住移动中的按钮时保持原触控目标',()=>{
  const v=lib.hearth(),s=v.state;
  v.resize(390);v.key('1');run(v,60);
  const control=id=>v.controls().find(b=>b.id===id);
  const pos=id=>{
    const b=control(id);
    return {id:5,x:b.x+b.w/2,y:b.y+b.h/2};
  };
  const top=control('home').y;
  const tag=v.tags().find(t=>t.room.id===0);
  tap(v,tag.x,tag.y);
  assert.equal(control('home').y,top);
  assert.ok(control('panel').y>=v.h);
  run(v,28);
  const {focus}=s,home=control('home'),panel=control('panel');
  assert.ok(focus>.4&&focus<.8);
  assert.ok(Math.abs((top-home.y)/(top-398)-focus)<1e-6);
  assert.ok(Math.abs((v.h-panel.y)/(v.h-456)-focus)<1e-6);
  assert.ok(home.y+home.h<panel.y);
  const p=pos('light0');
  assert.ok(p.y<v.h);
  v.down(p);run(v,6);
  assert.ok(control('light0').y+control('light0').h<p.y);
  v.up(p);
  assert.ok(s.rooms[0].lights[0]);
  assert.equal(s.rooms[0].speed,0);
  const plus=pos('plus');
  v.down(plus);run(v,5);v.up(plus,true);run(v,30);
  assert.equal(s.zoom,1);
  v.key('Escape');run(v,14);
  assert.ok(control('home').y>398&&control('home').y<top);
  assert.ok(control('home').y+home.h<control('panel').y);
  assert.ok(!control('light0'));
  run(v,20);
  assert.equal(control('home').y,top);
  assert.ok(!control('panel'));
});

test('芽芽远足 · 取消抓取与换装，喂食、接球和小睡分别改变当前伙伴',()=>{
  for(const width of [1280,390]){
    const v=lib.sprig(),s=v.state,p=s.pets[0];v.resize(width);
    const x=s.home.x,y=s.home.y;
    v.down({id:3,x,y:y-110});v.move({id:3,x:x+95,y:y-225});
    assert.ok(s.home.z>100);v.up({id:3},true);
    assert.deepEqual([s.home.x,s.home.y,s.home.z],[x,y,0]);
    tap(v,width===390?82:485,v.h-53);run(v,32);assert.equal(p.food,92);
    tap(v,v.w/2,v.h-53);run(v,120);assert.equal(p.joy,80);assert.equal(p.energy,74);
    v.key('n');run(v,170);assert.equal(p.energy,100);
    v.key('b');v.key('ArrowRight');v.key('3');v.key('Escape');
    assert.equal(s.active,0);assert.equal(s.pets[1].hat,1);
    v.key('b');v.key('ArrowRight');v.key('4');assert.match(s.note,/星星/);
    v.key('3');v.key('Enter');v.key('Enter');v.key('1');v.key('Escape');
    assert.equal(s.active,1);assert.equal(s.pets[1].hat,2);assert.equal(s.pets[1].food,74);
  }
});

test('芽芽远足 · 草地受碰与拾心、两次返家及夜路腾空，全程使用真实触点',()=>{
  for(const width of [1280,390]){
    const v=lib.sprig(null,width===390),s=v.state;v.resize(width);
    for(let i=0;i<=2360;i++){
      const done=v.replay(i);v.tick(1/60);
      if(i===470)assert.equal(s.draft.active,1);
      if(i===690)assert.equal(s.menu,'out');
      if(i===790)assert.equal(s.pets[0].energy,81);
      if(i===810){assert.equal(s.pets[0].energy,73);assert.ok(s.field.shield>0);}
      if(i===839)assert.deepEqual([s.field.rivals[0].hp,s.field.rivals[1].hp,s.stars],[6,12,1]);
      if(i===882){assert.equal(s.field.rivals[0].hp,0);assert.equal(s.stars,1);}
      if(i===906){assert.ok(s.field.rivals[0].banked);assert.equal(s.stars,4);}
      if(i===945)assert.ok(s.field.friend);
      if(i===968)assert.equal(s.field.rivals[1].hp,6);
      if(i===994)assert.ok(s.field.rivals[1].hp===0&&s.field.rivals[1].pal);
      if(i===1060)assert.ok(s.field.rewards.some(a=>a.pal&&a.count===1));
      if(i===1169)assert.deepEqual([s.scene,s.stars,s.lastTrip],['home',9,9]);
      if(i===1606){
        assert.ok(s.car.wheels.every(a=>!a.touch));assert.equal(s.car.stars.size,13);
        assert.equal(s.car.cans.size,1);
      }
      if(i===2100)assert.equal(s.car.end,'arrived');
      if(i===2360)assert.ok(done);
    }
    assert.deepEqual([s.scene,s.stars,s.lastTrip,s.earned,s.pets[0].hat],['home',46,37,0,1]);
    v.key('b');v.key('4');v.key('Enter');assert.equal(s.pets[0].hat,3);
  }
});

test('芽芽远足 · 松开演示油门、刹停倒车、耗尽燃油和重试不重复收星',()=>{
  const v=lib.sprig(),s=v.state;v.key('Enter');v.key('2');
  v.down({id:1,x:1175,y:667});run(v,45);v.up({id:1});
  const speed=s.car.v;run(v,8);assert.ok(s.car.v<speed);
  v.key('ArrowRight');let right=true;
  for(let i=0;i<2200&&!s.car.end;i++){
    if(right&&s.car.x>750){right=false;v.release('ArrowRight');v.key('ArrowLeft');}
    if(!right&&s.car.x<350){right=true;v.release('ArrowLeft');v.key('ArrowRight');}
    v.tick(1/60);
  }
  assert.equal(s.car.end,'empty');assert.equal(s.stars,4);
  v.key('r');v.key('ArrowRight');run(v,110);v.blur();
  assert.equal(s.stars,4);assert.ok(s.car.fuel>80);
  v.key('Escape');assert.equal(s.lastTrip,4);
});

test('芽芽远足 · 半条体力时接手再摇铃，刺栗退场时直接回家只记一次奖励',()=>{
  for(const takeOver of [false,true]){
    const v=lib.sprig(),s=v.state;
    for(let i=0;i<=839;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});v.up({id:2});
    if(takeOver)tap(v,485,667);
    run(v,39);
    assert.equal(s.field.rivals[0].hp,takeOver?0:6);
    assert.equal(s.stars,1);
    tap(v,1200,47);run(v,90);
    assert.equal(s.scene,'home');assert.equal(s.stars,takeOver?4:1);assert.equal(s.lastTrip,s.stars);
    v.key('Escape');assert.equal(s.stars,s.lastTrip);
  }
});

test('芽芽远足 · 手动按里程跳跃，后轮先接地，前悬挂压缩和回弹，减动保留轨迹',()=>{
  for(const reduced of [false,true]){
    const v=lib.sprig(null,reduced),s=v.state;
    v.resize(reduced?390:1280);v.key('Enter');v.key('2');v.key('ArrowRight');
    const c=s.car,[rear,front]=c.wheels;
    const range=[38,104,202];let solo=0,high=0,compressed=0,rebound=0;
    for(let i=0;i<850&&!c.end;i++){
      if(range.length&&c.x/20>=range[0]){range.shift();v.key(' ');v.release(' ');}
      v.tick(1/60);
      assert.ok(Math.abs(Math.hypot(front.x-rear.x,front.y-rear.y)-132)<.01);
      if(c.x<4100||c.x>4750)continue;
      if(!c.grounded)high=Math.max(high,-c.a);
      if(rear.touch&&!front.touch)solo++;
      compressed=Math.max(compressed,front.dip);
      rebound=Math.min(rebound,front.dip);
    }
    assert.ok(high>.53&&solo>=5);
    assert.ok(reduced?compressed===0&&rebound===0:compressed>7&&rebound<-1);
    assert.equal(c.end,'arrived');assert.equal(c.stars.size,37);
  }
});

test('引灯深林 · 只松一枚仍被拦住，点错、取消、撤回与反向解网',()=>{
  for(const small of [false,true]){
    const v=lib.glade(),s=v.state;v.resize(small?390:1280);
    const from=small?[146,503]:[345,647],left=small?[184,225]:[402,232],right=small?[333,269]:[625,298];
    const drag=([x,y],cancelled)=>{
      v.down({x:from[0],y:from[1],id:1});v.move({x,y,id:1});v.up({x,y,id:1},cancelled);
    };
    drag(left,true);run(v,40);
    assert.equal(s.aim,null);assert.equal(s.knots,3);
    drag(small?[243,284]:[491,320]);run(v,16);
    assert.equal(s.wisps,1);assert.equal(s.knots,3);
    run(v,19);assert.equal(s.wisps,2);
    assert.equal(s.misses,1);assert.equal(s.knots,3);assert.ok(s.impact>0);
    tap(v,...right);run(v,10);assert.equal(s.knots,3);assert.equal(s.wisps,2);
    run(v,8);assert.equal(s.inFlight,1);assert.equal(s.wisps,1);assert.equal(s.knots,3);
    run(v,50);assert.equal(s.knots,1);assert.equal(s.slack[1],1);
    tap(v,...right);run(v,40);assert.equal(s.knots,1);
    tap(v,...(small?[367,147]:[676,116]));run(v,102);
    assert.equal(s.open,false);assert.equal(s.y,424);assert.ok(s.impact>0);
    tap(v,...(small?[399,35]:[862,42]));assert.equal(s.y,674);
    drag(left);run(v,41);assert.equal(s.knots,0);assert.ok(s.collapse>0&&!s.open);
    run(v,33);assert.equal(s.open,true);
    v.key('z');assert.equal(s.knots,1);assert.equal(s.open,false);assert.equal(s.collapse,0);
    v.key('1');run(v,75);assert.equal(s.open,true);
    tap(v,...(small?[367,147]:[676,116]));run(v,240);
    assert.equal(s.zone,'树梢灯台');assert.equal(s.mode,'won');assert.equal(s.light,1);
    tap(v,v.w/2,v.h-62);assert.equal(s.mode,'play');assert.equal(s.y,674);assert.equal(s.knots,3);
  }
});

test('引灯深林 · 接手坡道，移动可中止，回放与减少动态均可点灯',()=>{
  for(const width of [390,1280])for(const reduced of [false,true]){
    const v=lib.glade(null,reduced),s=v.state;v.resize(width);
    for(let f=0;f<=654;f++){
      assert.equal(v.replay(f),f===654);v.tick(1/60);
      if(f===173)assert.equal(s.knots,2);
      if(f===300)assert.ok(s.open&&s.y===674);
      if(f===445)assert.ok(s.y<424&&s.zone==='引灯深林');
      if(f===523)assert.ok(s.zone==='树梢灯台'&&!s.light);
    }
    assert.equal(s.mode,'won');
    v.key('z');assert.equal(s.y,186);assert.equal(s.light,0);
    v.key('ArrowDown');run(v,30);v.release('ArrowDown');
    const stopped=s.y;run(v,15);assert.ok(stopped>186&&s.y===stopped);
    v.key('ArrowDown');run(v,20);v.blur();run(v,60);assert.equal(s.zone,'引灯深林');assert.equal(s.y,s.target);
    v.key('r');v.key('1');v.key('2');run(v,106);assert.ok(s.open);
    v.key(' ');run(v,237);assert.equal(s.mode,'won');
    if(reduced)assert.equal(v.tick(1/60),false);
  }
});

test('引灯深林 · 登阶时支撑脚在原地，抬脚越阶并切换树灯提示',()=>{
  for(const width of [390,1280]){
    const v=lib.glade(),s=v.state;v.resize(width);
    let support,y;
    for(let f=0;f<=508;f++){
      v.replay(f);v.tick(1/60);
      if(f===111){assert.equal(s.solved,0);assert.equal(s.inFlight,0);}
      if(f===143)assert.equal(s.solved,1);
      if(f===312)assert.equal(s.solved,2);
      if(f===492){support=s.feet[0];y=s.y;}
      if(f>=492&&f<=498){
        const foot=s.feet[0];assert.ok(foot.planted);
        assert.ok(Math.hypot(foot.x-support.x,foot.y-support.y)<.01);
      }
      if(f===496){
        assert.ok(s.feet[1].lift>10);assert.match(v.describe(),/树梢灯台，点亮上方的树灯/);
      }
      if(f===498)assert.ok(y-s.y>15);
    }
    assert.ok(s.feet[1].planted&&s.feet[1].y<support.y);
  }
});

test('熄灯入弯 · 红灯抢跑、重试、错过起跑与失焦暂停',()=>{
  for(const width of [390,1280]){
    const v=lib.grid(undefined,true),s=v.state;
    v.resize(width);
    const start=()=>tap(v,v.w/2,v.h-80);
    start();run(v,128);
    assert.equal(s.mode,'lights');assert.equal(s.lights,5);
    v.blur();const frozen=v.describe();run(v,128);
    assert.equal(v.describe(),frozen);assert.equal(s.paused,true);
    v.key('p');start();assert.equal(s.mode,'false');assert.equal(s.player.d,0);
    start();assert.equal(s.mode,'lights');assert.equal(s.lights,1);
    run(v,225);assert.equal(s.mode,'go');assert.equal(s.lights,0);
    run(v,160);assert.equal(s.mode,'dnf');assert.equal(s.reason,'错过起跑');
    v.key('r');assert.equal(s.mode,'ready');assert.equal(s.rank,14);
  }
});

test('熄灯入弯 · 宽窄屏在同一车阵换镜、入弯制动并按位置结算',()=>{
  for(const width of [390,1280]){
    const v=lib.grid(),s=v.state;v.resize(width);
    let ended=false,highestRank=20;
    for(let i=0;i<=1300&&!ended;i++){
      ended=v.replay(i);v.tick(1/60);
      if(i===204)assert.equal(s.mode,'go');
      if(i===530){assert.equal(s.mode,'race');assert.ok(s.rank<14);assert.ok(s.speed>210);}
      if(i===590)assert.equal(s.camera,1);
      if(i===671)assert.equal(s.braking,true);
      if(i===746){assert.ok(s.player.d>370&&s.player.d<400);assert.ok(s.speed>100&&s.speed<135);}
      if(i===800)assert.equal(s.camera,2);
      if(i===986)assert.equal(s.camera,0);
      assert.equal(s.rank,1+s.cars.filter(a=>a.d>s.player.d).length);
      highestRank=Math.min(highestRank,s.rank);
    }
    assert.equal(ended,true);assert.equal(s.mode,'finished');
    assert.equal(s.cars.length,20);assert.ok(s.top>266);assert.ok(s.reaction<220);
    assert.ok(s.rank<10);assert.ok(s.rank>highestRank);assert.equal(s.hits,0);
    const result=v.describe();run(v,180);assert.equal(v.describe(),result);
    v.key('Enter');assert.equal(s.mode,'lights');assert.equal(s.rank,14);assert.equal(s.top,0);
  }
});

test('熄灯入弯 · 同一高速点接手，松刹不减速会冲出赛道',()=>{
  const v=lib.grid(),s=v.state;
  for(let i=0;i<=590;i++){v.replay(i);v.tick(1/60);}
  v.up({id:1});v.up({id:2});
  const d=s.player.d;
  v.key('c');assert.equal(s.camera,2);assert.equal(s.player.d,d);
  v.key('1');assert.equal(s.camera,0);assert.equal(s.player.d,d);
  v.down({id:2,x:1175,y:648});run(v,2);assert.equal(s.braking,true);
  v.up({id:2},true);run(v,1);assert.equal(s.braking,false);
  v.blur();const position=s.player.d;run(v,90);assert.equal(s.player.d,position);
  v.key('p');run(v,260);assert.equal(s.mode,'dnf');assert.equal(s.reason,'冲出赛道');
});

test('熄灯入弯 · 弯中留出车距，冲线后环拍保留整列车的位置与名次',()=>{
  const v=lib.grid(),s=v.state;
  let lastPass=-100,passes=0,smokeBrake=false,smokeExit=false;
  for(let i=0;i<1150&&s.mode!=='finished';i++){
    const old=s.rank;
    v.replay(i);v.tick(1/60);
    if(s.player.d>=370&&s.player.d<477&&s.rank<old){
      assert.equal(old-s.rank,1);assert.ok(i-lastPass>=15);lastPass=i;passes++;
    }
    if(s.smoke.some(f=>f.player&&f.lock))smokeBrake=true;
    if(s.smoke.some(f=>f.player&&!f.lock))smokeExit=true;
    if(i<670)continue;
    for(const a of s.cars)for(const b of s.cars){
      if(a.id<b.id&&Math.abs(a.d-b.d)<4.88)assert.ok(Math.abs(a.x-b.x)>2.25);
    }
  }
  assert.equal(s.mode,'finished');assert.ok(passes>=3);
  assert.ok(smokeBrake&&smokeExit);
  const order=()=>JSON.stringify([s.rank,s.time,s.cars.map(a=>[a.id,a.x,a.d,a.v])]);
  const finish=order();assert.ok(v.tick(1/60));run(v,96);assert.equal(order(),finish);
});

test('熄灯入弯 · 同一车阵下制动距离改变冲线名次，超速侧撞会退赛',()=>{
  function drive(mark){
    const v=lib.grid(undefined,true),s=v.state;
    for(let i=0;i<=590;i++){v.replay(i);v.tick(1/60);}
    v.up({id:1});v.up({id:2});v.key('1');
    let pressed=false;
    for(let i=0;i<700&&s.mode==='race';i++){
      if(!pressed&&s.player.d>=mark){v.key('s');pressed=true;}
      if(pressed&&s.speed<=128)v.release('s');
      v.tick(1/60);assert.equal(s.smoke.length,0);
    }
    return s;
  }
  const early=drive(265),timely=drive(295),late=drive(320);
  assert.equal(early.mode,'finished');assert.equal(timely.mode,'finished');
  assert.ok(early.rank>timely.rank);assert.ok(early.time>timely.time);
  assert.equal(timely.hits,0);assert.equal(late.mode,'dnf');assert.equal(late.reason,'侧撞退赛');
});

test('熄灯入弯 · 八个标记在宽窄屏都能用同一套起跑与左右操控接手',()=>{
  const marks=vm.runInContext('prototypes.grid.marks',lib);
  const modes=['lights','go','race','race','race','race','race','finished'];
  assert.equal(marks.length,modes.length);
  for(const width of [390,1280]){
    const small=width<660;
    for(const [i,[time]] of marks.entries()){
      const v=lib.grid(undefined,small),s=v.state;
      v.resize(width);lib.jumpToMoment('grid',v,i);
      assert.equal(s.mode,modes[i],time+' '+v.describe());
      if(i===0)assert.equal(s.lights,5);
      if(i===3)assert.equal(s.camera,1);
      if(i===5)assert.equal(s.camera,2);
      if(s.mode==='finished')tap(v,small?215:965,small?706:450);
      for(let j=0;j<225&&s.mode==='lights';j++)v.tick(1/60);
      if(s.mode==='go'){tap(v,v.w/2,v.h-65);run(v,30);}
      assert.equal(s.mode,'race');assert.equal(s.braking,false);
      const origin=s.player.x;
      tap(v,small?55:73,v.h-(small?77:64));run(v,4);
      const left=s.player.x;assert.ok(left<origin,time+' 左移');
      tap(v,small?133:169,v.h-(small?77:64));run(v,4);
      assert.ok(s.player.x>left,time+' 右移');
      assert.equal(s.mode,'race');
    }
  }
});

test('熄灯入弯 · 切线擦碰后两车分离，松刹时仍可见失速',()=>{
  const v=lib.grid(),s=v.state;
  lib.jumpToMoment('grid',v,3);v.key('1');
  for(let i=0;i<80&&s.player.d<295;i++)v.tick(1/60);
  v.key('s');
  for(let i=0;i<90&&s.player.d<350;i++)v.tick(1/60);
  v.key('ArrowLeft');run(v,2);v.release('ArrowLeft');
  let before;
  for(let i=0;i<20&&!s.hits;i++){before=s.speed;v.tick(1/60);}
  assert.equal(s.hits,1);assert.ok(before-s.speed>15);
  const x=s.player.x,other=s.cars[7],adjacent=other.x,after=s.speed;
  v.release('s');run(v,16);
  assert.equal(s.mode,'race');assert.ok(s.speed<=after);
  assert.ok(s.player.x>x+.3);assert.ok(other.x<adjacent-.08);
});

test('熄灯入弯 · 三种事故停表后展示碰撞位置，抢跑和错过起跑即时重来',()=>{
  for(const [reaction,mark,reason] of [[.14,500,'冲出赛道'],[.2,500,'侧撞退赛'],[.45,350,'追尾退赛']]){
    const v=lib.grid(),s=v.state;
    tap(v,640,656);
    for(let i=0;i<200&&s.mode==='lights';i++)v.tick(1/60);
    v.tick(reaction);tap(v,640,656);
    v.down({id:1,x:640,y:456});
    for(let i=0;i<=68;i++){
      const t=i/68;
      v.move({id:1,x:640+164.3*t*t*(3-2*t),y:456});v.tick(1/60);
    }
    v.up({id:1});
    for(let i=0;i<610&&s.mode==='race';i++){
      if(s.player.d>=mark&&!s.braking)v.key('s');
      v.tick(1/60);
    }
    assert.equal(s.reason,reason);
    const frozen=JSON.stringify(s);
    run(v,28);assert.equal(v.tick(1/60),true);
    run(v,32);assert.equal(v.tick(1/60),false);
    assert.equal(JSON.stringify(s),frozen);
    tap(v,965,450);assert.equal(s.mode,'lights');
    tap(v,640,656);assert.equal(s.mode,'false');assert.equal(v.tick(1/60),false);
    tap(v,965,450);run(v,390);assert.equal(s.reason,'错过起跑');assert.equal(v.tick(1/60),false);
  }
});
