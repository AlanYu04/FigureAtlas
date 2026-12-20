'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {rank}=require('../src/recommend');
const keep=id=>({id,choice:'keep'}),skip=id=>({id,choice:'skip'});
const ids=hits=>hits.map(x=>x.id);
const sample=[
  {id:'a',title:'An agent team',role:'方法',layout:'并行分支',tone:'冷色',colors:'#176AB5'},
  {id:'b',title:'An agent policy',role:'方法',layout:'循环',tone:'暖色',colors:'#D93212'},
  {id:'c',title:'Agent tools',role:'方法',layout:'并行分支',tone:'冷色',colors:'#176AB4'},
  {id:'d',title:'Agent planning',role:'方法',layout:'循环',tone:'暖色',colors:'#DB3212'}
];

test('article terms, role and bilingual hints work without prior votes',()=>{
  const rows=[
    {id:'x',title:'A reagent',role:'方法'},
    {id:'y',title:'Multi-Agent Systems',role:'动机'},
    {id:'z',title:'A survey',caption:'An overview of multi-agent reasoning',role:'方法'}
  ];
  const query={keywords:['多智能体'],role:'方法'};
  const hits=rank(rows,query);
  assert.deepEqual(ids(hits),['z','y','x']);
  assert.match(hits[0].reasons.join(' '),/多智能体/);
  assert.deepEqual(rank(rows.slice().reverse(),query),hits);
  assert.equal(rank([{id:'one',title:'parallel'},{id:'two',topics:['RL']}],{keywords:['rl']})[0].id,'two');
  assert.equal(rank([{id:'one',category:'作者收集的自定义类型'},{id:'two'}],
    {keywords:'自定义类型'})[0].id,'one');
});

test('style keywords, positive and negative votes, corrections and undo are independent',()=>{
  const original=structuredClone(sample);
  const votes=[keep('a'),skip('b')];
  assert.deepEqual(ids(rank(sample,{votes})),['c','d']);
  assert.deepEqual(ids(rank(sample,{votes:[...votes,skip('a'),keep('b')]})),['d','c']);
  assert.deepEqual(ids(rank(sample,{votes})),['c','d']);
  const fresh=rank(sample,{prefer:['暖色'],avoid:['并行'],votes});
  assert.equal(fresh[0].id,'d');
  assert.match(fresh[0].reasons.join(' '),/暖色/);
  assert.deepEqual(sample,original);
  assert.ok(rank(sample,{prefer:'parallel'})[0].reasons.some(r=>r.includes('parallel')));
  assert.equal(rank(sample,{prefer:'#176ab5'})[0].id,'a');
});

test('score every figure before collapsing paper versions, omit the entire seen paper',()=>{
  const rows=[
    {id:'a1',source:'https://arxiv.org/pdf/2602.12345v1.pdf',caption:'quantitative results'},
    {id:'a2',source:'https://arxiv.org/abs/2602.12345v2',caption:'retrieval'},
    {id:'x1',source:'https://example.org/2#page=4'},
    {id:'x2',source:'https://example.org/2#page=1'},
    {id:'new'}
  ];
  assert.equal(rank(rows,{keywords:['检索']})[0].id,'a2');
  assert.equal(rank(rows).length,3);
  assert.deepEqual(ids(rank(rows,{seen:['x1'],votes:[keep('a1')]})),['new']);
  assert.deepEqual(rank(rows,{limit:0}),[]);
});

test('the next single card explores within the topic, including after a run of skips',()=>{
  const rows=Array.from({length:9},(_,i)=>({
    id:String(i),title:'Agent '+i,role:'方法',layout:'分阶段',tone:'暖色',colors:'#dc3618'
  }));
  rows.push({id:'rare',title:'Another agent',role:'方法',layout:'循环',tone:'冷色',colors:'#128ae7'},
    {id:'off',title:'A different topic',role:'方法',layout:'层级',chart:'雷达图',tone:'中性'});
  const opts={keywords:['智能体'],limit:1};
  const [near]=rank(rows,{...opts,votes:[keep('0')]});
  assert.equal(near.explore,false);
  assert.notEqual(near.id,'rare');
  for(const votes of [[keep('0'),keep('1'),keep('2')],[skip('0'),skip('1'),skip('2'),skip('3')]]){
    const [next]=rank(rows,{...opts,votes});
    assert.equal(next.id,'rare');
    assert.equal(next.explore,true);
    assert.match(next.reasons.join(' '),/探索/);
  }
});

test('no implicit likes, pasted history or automatic choices influence recommendations',()=>{
  const dirty=sample.map((r,i)=>({...r,note:'秘密',decision:'keep',auto:true,rank:9-i}));
  const actual=rank(dirty,{votes:[{id:'a',choice:'auto'},skip('unknown')]});
  assert.deepEqual(actual,rank(sample));
  assert.ok(actual.every(r=>r.reasons.length&&Number.isFinite(r.score)));
  assert.doesNotMatch(JSON.stringify(actual),/秘密|decision|choice/);
});

test('layout and colour votes stay in their lane, including during exploration',()=>{
  const rows=[sample[0],sample[1],{...sample[2],tone:'暖色',colors:'#D93212'},
    {...sample[3],tone:'冷色',colors:'#176AB5'}];
  const votes=[keep('a'),skip('b')];
  const layout=rank(rows,{votes,axis:'layout'});
  const colors=rank(rows,{votes,axis:'colors'});
  assert.deepEqual(ids(layout),['c','d']);
  assert.deepEqual(ids(colors),['d','c']);
  assert.doesNotMatch(JSON.stringify(layout),/色调|配色/);
  assert.doesNotMatch(JSON.stringify(colors),/构图/);
  const extra=[...rows,{...sample[0],id:'third',title:'Third agent'}];
  const explore={votes:[keep('a'),skip('b'),keep('third')],axis:'colors'};
  const changed=extra.map(row=>({...row,layout:row.id==='c'?'新构图':'旧构图',chart:row.id}));
  assert.deepEqual(rank(extra,explore),rank(changed,explore));
  assert.throws(()=>rank(rows,{axis:'__proto__'}),/构图/);
});

test('exploration stays on topic while relevant references are available',()=>{
  const rows=Array.from({length:4},(_,n)=>({id:'r'+n,title:'Agent '+n,layout:'循环',tone:'冷色'}));
  rows.push({id:'other',title:'Electric vehicles',layout:'矩阵',tone:'暖色'});
  const options={keywords:['智能体'],votes:[skip('r0'),skip('r1'),skip('r2')]};
  assert.deepEqual(ids(rank(rows,options)),['r3','other']);
  assert.deepEqual(ids(rank(rows,{...options,seen:['r3']})),['other']);
});

test('the order of an imported vote history does not imply consecutive user skips',()=>{
  const rows=[...sample,{id:'odd',layout:'层级',tone:'冷暖对照'}];
  const [next]=rank(rows,{votes:[skip('a'),skip('b'),skip('c')],recent:[]});
  assert.equal(next.explore,false);
  assert.doesNotMatch(next.reasons.join(' '),/连续跳过/);
});

test('a rare approved layout gets exposure even when the archive is dominated by stages',()=>{
  const rows=Array.from({length:25},(_,n)=>({id:'p'+n,title:'Agent '+n,layout:'分阶段'}));
  rows.push({id:'old',title:'Agent references',layout:'循环'},{id:'loop',title:'Agent revision',layout:'循环'});
  const votes=[...rows.slice(0,20).map(r=>keep(r.id)),keep('old')];
  const opts={votes,axis:'layout',keywords:['智能体'],recent:[]};
  const [first,second]=rank(rows,opts);
  assert.equal(first.id.startsWith('p'),true);
  assert.equal(second.id,'loop');
  assert.match(second.reasons[0],/另一种/);
  assert.equal(rank(rows,{...opts,seen:[first.id],recent:[keep(first.id)],limit:1})[0].id,'loop');
});

test('skip penalties are weaker than matching likes and labelled votes do not cross axes',()=>{
  const opts={axis:'colors',seen:['a','b']};
  const score=votes=>rank(sample,{...opts,votes}).find(r=>r.id==='c').score;
  const baseline=score([]),positive=score([keep('a')]),negative=score([skip('a')]);
  assert.ok(positive>baseline&&negative<baseline);
  assert.ok(baseline-negative<(positive-baseline)/2);
  assert.equal(score([{...keep('a'),axis:'layout'}]),baseline);
});

test('try a related single-attribute contrast before an unrelated or confounded change',()=>{
  const rows=Array.from({length:4},(_,i)=>({id:'i'+i,title:'Agent '+i,layout:'分阶段',tone:'暖色',font:'Arial'}));
  rows.push({id:'probe',title:'Agent memory',layout:'循环',tone:'暖色',font:'Arial'},
    {id:'other',title:'Agent vision',layout:'矩阵',tone:'中性',font:'Georgia'},
    {id:'off',title:'Geography',layout:'层级',tone:'暖色',font:'Arial'});
  const [hit]=rank(rows,{keywords:['智能体'],votes:[keep('i0'),keep('i1'),keep('i2')]});
  assert.equal(hit.id,'probe');
  assert.match(hit.reasons[0],/构图/);
  assert.equal(hit.explore,true);
});

test('a cold start rotates layouts within the requested subject and role',()=>{
  const rows=Array.from({length:100},(_,i)=>({id:'d'+i,title:'Agents '+i,role:'方法',layout:'分阶段'}));
  rows.push({id:'rare',title:'Agent layers',role:'方法',layout:'层级'},
    {id:'plot',title:'Agent accuracy',role:'实验',layout:'对照',chart:'折线图'});
  const hits=rank(rows,{keywords:'智能体',role:'方法',axis:'layout',limit:2});
  assert.ok(hits.some(h=>h.id==='rare'));
  assert.ok(!hits.some(h=>h.id==='plot'));
});

test('rotation continues after both modes have appeared and does not boost an avoided mode',()=>{
  const rows=Array.from({length:25},(_,n)=>({id:'p'+n,title:'Agent '+n,layout:'分阶段'}));
  rows.push({id:'old',title:'Agent references',layout:'循环'},{id:'loop',title:'Agent revision',layout:'循环'});
  const votes=[...rows.slice(0,20).map(r=>keep(r.id)),keep('old')];
  const opts={votes,recent:votes.slice(-5),axis:'layout',keywords:['智能体'],limit:1};
  assert.equal(rank(rows,opts)[0].id,'loop');
  assert.notEqual(rank(rows,{...opts,avoid:['循环']})[0].id,'loop');
});

test('spatial hints support retrieval, preference and layout-only feedback',()=>{
  const rows=[{id:'old',layoutHint:'上二下一'},{id:'new',layoutHint:'上二下一'},{id:'other',layoutHint:'双栏'}];
  for(const axis of [undefined,'layout']){
    const opts={seen:['old'],axis};
    assert.match(rank(rows,{...opts,keywords:['上二下一']})[0].reasons[0],/上二下一/);
    assert.match(rank(rows,{...opts,prefer:['上二下一']})[0].reasons[0],/上二下一/);
    const [near,far]=rank(rows,{...opts,votes:[keep('old')]});
    assert.equal(near.id,'new');
    assert.ok(near.score>far.score);
  }
  const opts={axis:'colors',votes:[keep('old')],prefer:['上二下一']};
  assert.deepEqual(rank(rows,opts),rank(rows.map(({id})=>({id})),opts));
});
