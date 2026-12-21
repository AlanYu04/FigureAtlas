'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {create}=require('../src/council');
const {canvas}=require('../src/scene');
const url='http://localhost:8111/v1/chat/completions';
const story={title:'Where to?',steps:[{label:'Ship',icon:'fluent-bear'},{label:'Map'},{label:'Port'}]};
const request={brief:'A ship reads a map to reach port.',role:'方法',required:['Ship'],memory:'private',
  style:{colors:['#101010','private'],layouts:['flow','arc','private'],icons:['private'],title:'private',font:'Georgia'}};
function candidate(layout,issues=0){
  const c=canvas('private');
  c.group('private',()=>c.text('private','private',200,150,120,24,'#101010'));
  return {story,layout,scene:c.scene,issues};
}
const response=data=>new Response(JSON.stringify({choices:[{message:{content:JSON.stringify(data)}}]}));
test('a planner and three concurrent independent voters see only bounded task summaries',async()=>{
  const seen=[];
  let active=0,peak=0;
  const council=create({url,model:'default',models:{fidelity:'fact',outline:'author',taste:'art'},key:'secret',send:async(target,opts)=>{
    assert.equal(target.href,url);
    assert.equal(opts.headers.authorization,'Bearer secret');
    assert.equal(opts.redirect,'error');
    assert.doesNotMatch(opts.body,/private|secret|nodes|memory|reviews/);
    const {model,messages}=JSON.parse(opts.body);
    seen.push(model);
    const task=JSON.parse(messages[1].content);
    assert.deepEqual(task.style.colors,['#101010']);
    if(model==='author')return response({...story,ignored:'field'});
    assert.equal(task.candidates.length,2);
    peak=Math.max(peak,++active);
    await new Promise(resolve=>setImmediate(resolve));
    active--;
    return response({choice:model==='art'?0:1,reason:'review'});
  }});
  assert.deepEqual(await council.outline(request),story);
  const result=await council.evaluate({...request,candidates:[candidate('arc'),candidate('flow')]});
  assert.equal(peak,3);
  assert.deepEqual(seen,['author','default','fact','art']);
  assert.equal(result.index,1);
  assert.deepEqual(result.reviews.map(r=>r.role),['composition','fidelity','taste']);
  const guarded=await council.evaluate({...request,candidates:[candidate('arc'),candidate('flow',2)]});
  assert.equal(guarded.index,0);
});
test('reject malformed tasks, invented numbers, missing phrases and malformed or oversized votes',async()=>{
  for(const bad of ['http://example.org','https://user@example.org','https://example.org?token=bad']){
    assert.throws(()=>create({url:bad,model:'m'}));
  }
  let count=0,output;
  const council=create({url,model:'m',send:async()=>{count++;return response(output);}});
  await assert.rejects(council.outline({...request,brief:''}));
  await assert.rejects(council.evaluate({...request,candidates:[candidate('flow')]}));
  assert.equal(count,0);
  for(output of [null,{...story,title:'Faster by 32%'},{...story,steps:story.steps.slice(1)},
    {...story,steps:[{label:'substitute'},...story.steps.slice(1)]},{...story,title:'h'.repeat(61)}]){
    await assert.rejects(council.outline(request));
  }
  for(output of [{choice:2,reason:'invalid'},{choice:'1',reason:'string'},{choice:1,reason:' '},
    {choice:0,reason:'valid',extra:'X'.repeat(1100000)}]){
    await assert.rejects(council.evaluate({...request,candidates:[candidate('flow'),candidate('arc')]}));
  }
});
test('ATLAS_JSON_SCHEMA=1 constrains only review votes; default requests remain compatible',async t=>{
  const env=process.env,formats=[];
  t.mock.method(globalThis,'fetch',async(_target,options)=>{
    const body=JSON.parse(options.body);
    formats.push(body.response_format);
    const payload=JSON.parse(body.messages[1].content);
    return response(payload.candidates?{choice:0,reason:'Same flow as the brief.'}:story);
  });
  try{
    for(const flag of ['0','true','1']){
      process.env={ATLAS_CHAT_URL:url,ATLAS_MODEL:'local',ATLAS_JSON_SCHEMA:flag};
      const council=require('../src/council').fromEnv();
      await council.outline(request);
      await council.evaluate({...request,candidates:[candidate('arc'),candidate('flow')]});
      assert.deepEqual(formats.shift(),{type:'json_object'});
      for(const format of formats.splice(0)){
        if(flag!=='1'){assert.deepEqual(format,{type:'json_object'});continue;}
        assert.equal(format.type,'json_schema');
        const {strict,schema}=format.json_schema;
        assert.equal(strict,true);
        assert.equal(schema.additionalProperties,false);
        assert.deepEqual(schema.required,['choice','reason']);
        assert.deepEqual(schema.properties.choice,{type:'integer',enum:[0,1]});
        assert.deepEqual(schema.properties.reason,{type:'string',minLength:1,maxLength:240});
      }
    }
  }finally{process.env=env;}
});
test('review summaries preserve local illustration IDs without copying shapes',async()=>{
  const a=candidate('arc'),b=candidate('fold');
  a.story=b.story={title:'Edit',steps:[{label:'Ship',icon:'atlas-author'},{label:'QA',icon:'atlas-invalid'},{label:'Save'}]};
  const council=create({url,model:'local',send:async(_,opts)=>{
    const data=JSON.parse(JSON.parse(opts.body).messages[1].content);
    assert.deepEqual(data.candidates[0].story.steps,[{label:'Ship',icon:'atlas-author'},{label:'QA'},{label:'Save'}]);
    assert.doesNotMatch(opts.body,/<path|<svg/);
    return response({choice:0,reason:'OK'});
  }});
  await council.evaluate({...request,candidates:[a,b]});
});
test('unknown catalogue IDs fall back to label matching instead of substring search',async()=>{
  const council=create({url,model:'local',send:async()=>response({...story,steps:[
    {label:'Ship',icon:'fluent-map'},{label:'Map',icon:'lucide-ma'},{label:'Port',icon:'bear'}
  ]})});
  const result=await council.outline(request);
  assert.deepEqual(result.steps,[{label:'Ship'},{label:'Map'},{label:'Port',icon:'fluent-bear'}]);
});

test('optional reviewers see the parallel structure and bounded step captions only',async()=>{
  const agents=create({url,model:'local',send:async(_target,opts)=>{
    const {messages}=JSON.parse(opts.body);
    const {candidates}=JSON.parse(messages[1].content);
    assert.ok(candidates.every(c=>c.story.parallel&&c.story.steps[1].detail==='Spacing'));
    assert.match(messages[0].content,/independent branches/);
    assert.doesNotMatch(opts.body,/private/);
    return response({choice:0,reason:'OK'});
  }});
  const inputs=[candidate('flow'),candidate('arc')];
  for(const c of inputs)c.story={...story,parallel:true,steps:[story.steps[0],{label:'Layout',detail:'Spacing',raw:'private'},...story.steps.slice(1)]};
  await agents.evaluate({...request,candidates:inputs});
});

test('new source IDs must resolve exactly even when their segments match other icons',async()=>{
  const council=create({url,model:'local',send:async()=>response({...story,steps:[
    {label:'Ship',icon:'tabler-chart'},{label:'Map',icon:'flat-heat'},
    {label:'Port',icon:'research-agent'},{label:'Review',icon:'RESEARCH-CRITIC'}
  ]})});
  const result=await council.outline(request);
  assert.deepEqual(result.steps,[{label:'Ship'},{label:'Map'},{label:'Port'},{label:'Review',icon:'research-critic'}]);
});
