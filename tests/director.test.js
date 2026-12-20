'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../src/director.js'),T=require('../src/team.js');
test('text-only inference calls a planner, parallel critics, revision and recheck',async()=>{
  const order=[];
  const agents=create({url:'http://localhost:1234/chat',model:'fixture',send:async(url,options)=>{
    const [instruction,task]=JSON.parse(options.body).messages;
    const verb=instruction.content.split(' ')[0];
    order.push(verb);
    const result=verb==='Plan'?{scene:T.execute(T.examples[0].plan)}:
      verb==='Given'?{patches:[{layer:'First crossing',size:25}]}:
      {issues:JSON.parse(task.content).round===0?[{layer:'First crossing',issue:'tight'}]:[]};
    return {ok:true,json:async()=>({choices:[{message:{content:JSON.stringify(result)}}]})};
  }});
  const result=await T.run({brief:'navigation',apiKey:'ignore'},agents);
  assert.deepEqual(order,['Plan','Review','Review','Review','Given','Review','Review','Review']);
  assert.equal(result.issues,0);
  assert.equal(result.approval,'pending');
  assert.throws(()=>create({model:'fixture',url:'http://example.com'}));
});
