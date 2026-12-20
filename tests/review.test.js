'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {validate,start}=require('../src/review');
const paper=i=>({id:'ref-paper'+i,group:'架构',title:'分支 '+i,source:'Example',url:'https://example.org/',
  image:'data:image/png;base64,AAAA',tag:'并行',note:'观察分流',figure:'Fig. '+i});
const role={...paper(8),group:'角色',id:'ref-role'};
const colors={id:'ref-style',group:'配色',title:'海洋',source:'本地',colors:['#006999','#ED8620']};
const pack={brief:'构图',rows:[...Array.from({length:7},(_,i)=>paper(i)),role,colors]};
test('review starts with zero choices, five at a time, navigating is neutral',()=>{
  const q=start(pack);
  assert.equal(q.current().id,'ref-paper0');
  assert.equal(q.batches.length,4);
  assert.equal(q.batches[0].length,5);
  q.move(1);
  assert.equal(q.current().id,'ref-paper5');
  assert.equal(q.progress().seen,0);
  assert.throws(()=>q.selection());
  q.move(0);
  q.vote('skip');
  assert.equal(q.current().id,'ref-paper1');
  q.vote('keep','反馈');
  assert.equal(q.progress().kept,1);
  q.move(2);
  q.undo();
  assert.equal(q.current().id,'ref-paper1');
  assert.equal(q.progress().kept,0);
  assert.equal(q.progress().seen,1);
});
test('scope is per item, reopening and skipping never approve a reference',()=>{
  const q=start(pack);
  assert.throws(()=>q.vote('keep','整图'));
  q.vote('keep','构图');
  q.vote('skip');
  q.move(2);
  q.vote('keep','角色');
  q.move(3);
  q.vote('keep','配色');
  const saved=JSON.parse(JSON.stringify(q.draft()));
  const next=start(pack,saved);
  assert.equal(next.current(),undefined);
  const s=next.selection('仅作参考');
  assert.deepEqual(s.items.map(i=>i.aspects),[['构图'],['角色'],['配色']]);
  assert.equal(s.confirmed,true);
  assert.deepEqual(s.items[2].colors,colors.colors);
  assert.equal(s.items[0].layout,'并行');
  assert.doesNotMatch(JSON.stringify(s),/image|base64|ref-paper1/);
  next.reopen('ref-role');
  assert.equal(next.current().id,'ref-role');
  assert.equal(next.selection().items.length,2);
  next.vote('skip');
  assert.equal(next.selection().items.length,2);
  assert.throws(()=>next.reopen('other'));
});
test('malformed rows, unknown decisions and remote images are rejected',()=>{
  for(const change of [{group:'other'},{id:'__proto__'},{url:'javascript:void(0)'},{image:'https://example.org/a.png'},
    {group:'配色',colors:['red','blue']},{title:''}]){
    assert.throws(()=>validate({...pack,rows:[{...paper(0),...change}]}));
  }
  assert.throws(()=>validate({...pack,rows:[paper(1),paper(1)]}));
  assert.throws(()=>start(pack,{index:0,decisions:[['ref-paper0','配色']]}));
  assert.throws(()=>start(pack,{index:0,decisions:[['ref-unknown','构图']]}));
  const q=start(pack);
  for(let i=0;i<5;i++)q.vote('skip');
  assert.equal(q.current(),undefined);
  assert.throws(()=>q.vote('keep','构图'));
  assert.equal(q.progress().seen,5);
});
test('reopening the fourth item retains priority on reload',()=>{
  const q=start(pack);
  for(let i=0;i<5;i++)q.vote('skip');
  q.reopen('ref-paper0');
  q.reopen('ref-paper3');
  const next=start(pack,q.draft());
  assert.equal(next.current().id,'ref-paper3');
  next.vote('keep','反馈');
  assert.equal(next.current().id,'ref-paper0');
});
test('private metadata and image data cannot be mixed into handoff text',()=>{
  assert.throws(()=>validate({...pack,profile:{}}));
  assert.throws(()=>validate({...pack,rows:[{...paper(1),path:'local'}]}));
  assert.throws(()=>validate({...pack,brief:'data:image/png;base64,AAAA'}));
  const q=start(pack);
  q.vote('keep','标注');
  assert.throws(()=>q.selection('data:image/png;base64,BBBB'));
  assert.equal(q.selection().items[0].layout,undefined);
});
test('build an offline review page without embedding markup from a reference',t=>{
  const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
  const {execFileSync}=require('node:child_process');
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-review-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const file=path.join(dir,'catalog.json');
  fs.writeFileSync(file,JSON.stringify({...pack,brief:'test</script>marker'}));
  const page=execFileSync(process.execPath,[require.resolve('../tools/build-review'),file],{encoding:'utf8'});
  assert.doesNotMatch(page,/test<\/script>marker|<script src=|<link rel="stylesheet"/);
  assert.equal(JSON.parse(page.split('id="review-data" type="application/json">')[1].split('</script>')[0]).brief,'test</script>marker');
});
