'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/agent.js');
const A = globalThis.AtlasAgent;
test('rejection gives information without mutating the draft', () => {
  const s=A.start(0,0);
  const no=A.step(s,3,false);
  assert.equal(no.look,0);
  assert.equal(no.left,2);
  assert(!A.actions(no).includes(3));
  assert(A.actions(no).includes(1));
  assert(A.actions(no).includes(2));
  assert.equal(s.possible,255);
  assert.equal(A.reward(3,false),-A.cost);
});
test('all reachable transitions respect locks and keep the hidden target feasible', () => {
  function visit(s,t) {
    assert(s.possible & (1<<t));
    assert.equal(s.look & s.lock,s.initial & s.lock);
    const actions=A.actions(s);
    if(!s.left)assert.deepEqual(actions,[0]);
    for(const a of actions) {
      if(!a)continue;
      assert(!(a & s.lock));
      const accept=A.accepts(s,a,t);
      const child=A.step(s,a,accept);
      assert.equal(child.look,accept ? s.look ^ a : s.look);
      assert(!(A.actions(child).includes(a)));
      visit(child,t);
    }
  }
  for(let i=0;i<8;i++)for(let t=0;t<8;t++)for(let l=0;l<8;l++)visit(A.start(i,l),t);
  assert.throws(()=>A.step(A.start(1,2),2,true));
  assert.equal(A.step(A.start(),0,false).left,0);
});
test('training is deterministic and decisions use observations only',()=>{
  const m=A.train(11,3000),n=A.train(11,3000);
  assert.deepEqual(A.exportTable(m),A.exportTable(n));
  assert(Object.keys(A.exportTable(m)).length>10);
  const s=A.start(0,0);
  assert.equal(m.choose(s),m.choose({...s,target:7}));
  assert.equal(m.choose(A.start(0,7)),0);
  const old=m.values(s)[1];
  m.update(s,1,true,0.5);
  assert.notEqual(old,m.values(s)[1]);
});
