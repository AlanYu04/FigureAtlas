'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const gestures=require('../src/picker/board-gestures');

function setup(){
  const events={},votes=[],style=new Map(),dataset={};
  let enabled=true,capture=null;
  const surface={
    dataset,style:{setProperty:(k,v)=>style.set(k,v),removeProperty:k=>style.delete(k)},
    getBoundingClientRect:()=>({left:100,width:600,top:20,height:300}),
    addEventListener:(k,f)=>{events[k]=f;},
    setPointerCapture:id=>{capture=id;},hasPointerCapture:id=>capture===id,
    releasePointerCapture:()=>{capture=null;}
  };
  const reset=gestures.bind(surface,{active:()=>enabled,vote:value=>{votes.push(value);reset();}});
  function emit(name,x=200,y=100,extra={}){
    let prevented=false;
    events[name]({button:0,pointerId:1,isPrimary:true,clientX:x,clientY:y,
      timeStamp:1,preventDefault:()=>{prevented=true;},stopPropagation(){},...extra});
    return prevented;
  }
  const down=(...args)=>emit('pointerdown',...args);
  const move=(...args)=>emit('pointermove',...args);
  const up=(...args)=>emit('pointerup',...args);
  return {emit,votes,reset,style,dataset,down,move,up,disable:()=>{enabled=false;}};
}
test('entire surface taps and drags vote once, left keeps, right skips',()=>{
  const {emit,votes,style,dataset,down,move,up}=setup();
  for(const x of [140,680]){down(x);up(x);assert.ok(emit('click',x));}
  down(680);move(460);
  assert.equal(dataset.direction,'keep');assert.match(style.get('--drag'),/^-/);
  up(450);emit('click');assert.equal(style.size,0);assert.equal(dataset.direction,undefined);
  down(160);move(240);assert.equal(dataset.direction,'skip');up(250);
  assert.deepEqual(votes,['keep','skip','keep','skip']);
});
test('cancellation, pinch, incidental movements, navigation and inactive cards never vote',()=>{
  const {emit,votes,style,down,move,up,reset,disable}=setup();
  down();move(220);up(220);
  down();move(220,225);up();
  down();move(340);emit('pointercancel');up(400);
  down();move(300);emit('lostpointercapture');up(350);
  down();move(300);down(160,140,{isPrimary:false,pointerId:2});up();
  down();move(350);reset();up(355);
  down(240,100,{button:2});up(240);
  down();up(200,410);
  down();disable();up();down();up();
  assert.equal(style.size,0);assert.deepEqual(votes,[]);
});
test('trackpad horizontal bursts vote once despite momentum, and leave zoom and vertical scroll alone',()=>{
  const {emit,votes,reset}=setup();
  const wheel=(timeStamp,deltaX,deltaY=0,extra={})=>emit('wheel',0,0,{deltaX,deltaY,timeStamp,deltaMode:0,...extra});
  assert.ok(!wheel(1,130,150));assert.ok(!wheel(2,130,0,{ctrlKey:true}));
  assert.ok(wheel(500,29));assert.deepEqual(votes,[]);
  wheel(525,45);wheel(560,150);wheel(592,100);wheel(645,80);
  assert.deepEqual(votes,['keep']);
  wheel(1000,-100);assert.deepEqual(votes,['keep','skip']);
  wheel(1400,-35);reset();wheel(1420,-32);wheel(1450,28);
  assert.equal(votes.length,2);
});
