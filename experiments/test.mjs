// Run with node --test experiments/test.mjs. These tests issue controls, not writes to scene state.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';

const lib=vm.createContext({Math,Number,Array,Map,Set,Object,JSON,Date});
for (const name of ['surface','ink','daylight','ticket','shards','replay']) {
  vm.runInContext(readFileSync(new URL(name+'.js',import.meta.url),'utf8'),lib,{filename:name+'.js'});
}
const {daylight,ticket,shards,replay}=lib;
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

test('运动途中接手不跳动，双指转动后松开一指不跳位',()=>{
  for(const n of [1,4,8,18,40]){
    const t=ticket();tap(t,210,160);run(t,n);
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
    assert.equal(t.state.angle,0);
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
test('演示用普通操作从发球走到清屏',()=>{
  const v=shards();
  for(let f=0;f<3600;f++){if(replay('game',v,f))break;v.tick(1/60);}
  assert.equal(v.state.mode,'won');assert.equal(v.state.broken,v.state.total);
  v.key('Enter');assert.equal(v.state.broken,0);
});

test('十四个原片标记映射到可接手的交互状态',()=>{
  for(let i=0;i<6;i++) {
    const d=daylight();
    lib.jumpToMoment('day',d,i);
    assert.equal(d.state.minute,[570,600,840,660,900,1173][i]);
    if(i>=4){assert.equal(d.state.floor,0);continue;}
    if(i===1)assert.equal(d.booking(d.state.selected).end,690);
    if(i===2){
      assert.match(d.state.note,/冲突/);
      for(let k=0;k<4;k++)d.key('ArrowRight');
      d.key('Enter');assert.match(d.state.note,/成功/);
    }
    const t=ticket();
    lib.jumpToMoment('ticket',t,i);
    if(i===1)assert(t.state.p>.3 && t.state.p<.95);
    if(i===2)assert(t.state.angle>1);
    if(i===3)assert(Math.abs(t.state.angle)<.001);
    const {x,y,angle}=t.state;
    t.down({id:4,x,y});t.move({id:4,x:x+30,y});
    assert(t.state.angle>angle);t.up({id:4,x:x+30,y});
    const g=shards(),s=g.state;
    lib.jumpToMoment('game',g,i);
    assert.deepEqual([s.broken,s.balls.length],[[49,1],[127,13],[1120,48],[1229,37]][i]);
    g.down({id:5,x:212,y:650});g.move({id:5,x:256,y:650});
    assert.equal(s.goal,256);
  }
});
