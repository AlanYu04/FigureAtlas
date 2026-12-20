'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const cp=require('node:child_process');
const path=require('node:path');
require('../src/design.js');
const cli=(args,stdin='')=>cp.spawnSync(process.execPath,[path.join(__dirname,'../render.js'),...args],{encoding:'utf8',input:stdin});
test('the CLI and browser produce identical SVG for single designs and selected revisions',()=>{
  const example=cli(['--example']);
  assert.equal(example.status,0,example.stderr);
  const spec=JSON.parse(example.stdout);
  assert.deepEqual(spec,AtlasDesign.initial());
  const other={...spec,title:'A & B',type:'nested'};
  for(const input of [other,{version:1,index:1,frames:[{spec},{spec:other}]}]){
    const result=cli(['-'],JSON.stringify(input));
    assert.equal(result.status,0,result.stderr);
    assert.equal(result.stdout,AtlasDesign.draw(other));
  }
});
test('CLI rejects invalid input without emitting partial SVG or disclosing content',()=>{
  for(const text of ['{}','{','{"version":1,"index":20,"frames":[]}',JSON.stringify({private:'private-sentinel',type:'bar'})]){
    const r=cli(['-'],text);
    assert.notEqual(r.status,0);
    assert.equal(r.stdout,'');
    assert.ok(!r.stderr.includes('private-sentinel'));
  }
});
test('offline distribution contains only documented public references',()=>{
  const page=cp.execFileSync(process.execPath,[path.join(__dirname,'../bundle.js')],{encoding:'utf8',maxBuffer:32*1024*1024});
  for (const id of ['vector-data','library-data']) assert.ok(page.includes('id="'+id+'">null</script>'));
  assert.doesNotMatch(page,/id="preview-|<script src=|\/Users\/|data:image\/webp;base64,UklG/);
  require('../src/references.js');
  assert.equal(AtlasReferences.length,40);
  assert.equal(new Set(AtlasReferences.map(r=>r.title)).size,20);
  assert.equal(AtlasReferences.filter(r=>r.font).length,26);
  assert.ok(AtlasReferences.every(r=>r.source.startsWith('https://')&&r.source.endsWith('#page='+r.page)));
});

test('single-design export excludes data from other templates without altering the SVG',()=>{
  const D=AtlasDesign;
  for(const type of Object.keys(D.types)){
    const item={...D.initial(),type,stages:['输入','检索','不公开的模块'],
      table:'甲,6,8\n乙,9,4',series:['甲组','私有系列']};
    const keep=D.forExport(item);
    assert.equal(D.draw(item),D.draw(keep));
    assert.equal(item.table,'甲,6,8\n乙,9,4');
    if(D.isDiagram(type))assert.equal(keep.table,'');
    else assert.ok(!JSON.stringify(keep).includes('不公开的模块'));
    if(type!=='nested')assert.ok(!JSON.stringify(keep).includes('私有系列'));
    if(D.isTable(type))assert.equal(keep.table,item.table);
    if(['pie','ring','bar'].includes(type))assert.equal(keep.table,'甲,6\n乙,9');
  }
});

test('a style file affects appearance only and unsupported versions fail closed',t=>{
  const fs=require('node:fs'),os=require('node:os');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'figureatlas-style-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'style.json');
  const spec=JSON.parse(cli(['--example']).stdout);
  const colors=['#150111','#461340','#8150aa','#101e2f'];
  fs.writeFileSync(file,JSON.stringify({version:1,...spec,colors,title:'不采用该标题'}));
  const actual=cli(['-','--style',file],JSON.stringify(spec));
  assert.equal(actual.status,0,actual.stderr);
  assert.equal(actual.stdout,AtlasDesign.draw({...spec,colors}));
  fs.writeFileSync(file,JSON.stringify({version:7,...spec}));
  assert.notEqual(cli(['-','--style',file],JSON.stringify(spec)).status,0);
  assert.notEqual(cli(['-'],JSON.stringify({...spec,series:[]})).status,0);
  assert.notEqual(cli(['-'],JSON.stringify({...spec,title:'X'.repeat(33)})).status,0);
});
test('sample charts use the actual simulated cohorts, including both nested rings',()=>{
  const fixed=require('../src/results/personal.json');
  const closed=require('../src/results/closed-loop.json');
  const chart=require('../samples/review.json');
  const observed=chart.table.split('\n').map(row=>row.split(',').slice(1).map(Number));
  ['stable','independent'].forEach((distribution,i)=>{
    const r=closed.results.find(row=>row.distribution===distribution&&row.method==='personal');
    const n=closed.authors*closed.rounds;
    assert.deepEqual(observed.map(row=>row[i]),[(1-r.silentRate)*n,(r.silentRate-r.missedRate)*n,r.missedRate*n]);
  });
  const first=require('../samples/matches.json');
  assert.deepEqual(first.table.split('\n').map(row=>row.split(',')[1]),fixed.history.map(k=>
    (100*fixed.results.find(row=>row.k===k&&row.distribution==='stable'&&row.method==='personal').success).toFixed(2)));
  for(const name of ['method','review','matches']){
    const r=cli([path.join(__dirname,'../samples/'+name+'.json')]);
    assert.equal(r.status,0,r.stderr);
    assert.match(r.stdout,/^<svg/);
  }
});

test('pasted tabs round-trip through single-series export, and single-line fields stay single-line',()=>{
  const D=AtlasDesign;
  const pasted={...D.initial(),type:'bar',table:'\t甲,6,8\n乙,9,4\t'};
  const clean=D.forExport(pasted);
  assert.equal(clean.table,'甲,6\n乙,9');
  assert.equal(D.draw(clean),D.draw(pasted));
  assert.throws(()=>D.readDesign({...pasted,title:'第一行\n第二行'}));
  assert.throws(()=>D.readDesign({...pasted,stages:['A\nB','C','D']}));
});

test('motivation and table samples round-trip as individual editable designs',()=>{
  for(const type of ['style','evidence','failure','rules','matrix']){
    const spec=require('../samples/'+type+'.json');
    assert.equal(spec.type,type);
    assert.deepEqual(AtlasDesign.forExport(spec),spec);
    assert.ok(AtlasDesign.draw(spec).includes(spec.title));
  }
});

test('the real vector library renders line art and full-color characters in the CLI',()=>{
  require('../src/vectors.js');
  for(const icon of ['lucide-flame','lucide-snowflake','fluent-bear','fluent-teacher']){
    const spec={...AtlasDesign.initial(),icon};
    const result=cli(['-'],JSON.stringify(spec));
    assert.equal(result.status,0,result.stderr);
    assert.equal(result.stdout,AtlasDesign.draw(spec));
    assert.match(result.stdout,/<metadata>/);
    assert.doesNotMatch(result.stdout,/currentColor/);
    if(icon.startsWith('lucide-'))assert.ok(result.stdout.includes('stroke="'+spec.colors[1]+'"'));
  }
});
