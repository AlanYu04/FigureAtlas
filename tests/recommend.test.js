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

test('a full slate of primary matches wins over topic, alternate use and exploration',()=>{
  const rows=[
    {id:'secondary',role:'动机',also:'方法',title:'Agent memory',layout:'循环'},
    {id:'category',role:'宣传首图',category:'方法',title:'Agent planning'},
    {id:'a',role:'方法',title:'System'},
    {id:'b',role:'method',title:'Architecture'}
  ];
  const hits=rank(rows,{role:'方法',keywords:['智能体'],limit:2,recent:[skip('1'),skip('2'),skip('3')]});
  assert.deepEqual(ids(hits).sort(),['a','b']);
});

test('experiment ranking prefers body sections and never includes a first figure',()=>{
  const rows=[
    {id:'first',role:'实验',number:'1',title:'Agent',section:'5'},
    {id:'other',role:'实验',number:'Figure 1',title:'Agent zoo'},
    {id:'legacy',role:'实验',number:'3',title:'My agents'},
    {id:'low',role:'实验',number:'4',section:'4',title:'Study',roleConfidenceBand:'low'},
    {id:'verified',role:'实验',number:5,section:'5.1',sectionVerified:true,title:'Benchmark',roleConfidenceBand:'high'}
  ];
  for(const number of ['Figure 1 (a)','Fig. 1.','图 01b','1 (c)']){
    assert.deepEqual(rank([{...rows[0],number}],{role:'实验'}),[]);
  }
  const hits=rank(rows,{role:'实验',limit:3});
  assert.deepEqual(ids(hits),['verified','legacy','low']);
});

test('a featured chart breaks ties without overriding the requested subject',()=>{
  const standard={id:'one',role:'实验',title:'Robotic agents',number:'4'};
  const picked={...standard,id:'two',title:'Other',featured:true};
  const opts={role:'实验',limit:1};
  const [best]=rank([standard,picked],opts);
  assert.equal(best.id,'two');
  assert.ok(best.reasons.includes('图库精选'));
  assert.deepEqual(ids(rank([standard,picked],{...opts,keywords:['robotic']})),['one']);
});

test('an unrelated tentative chapter cannot suppress a requested preprint chart',()=>{
  const unrelated={id:'tentative',role:'实验',number:2,title:'Other',section:'3',sectionTitle:'Methods',sectionVerified:false,roleConfidenceBand:'low'};
  const radar={id:'radar',role:'实验',number:4,title:'Agent',chart:'雷达图',roleConfidenceBand:'high',publicationStatus:'preprint-unconfirmed'};
  const opts={role:'实验',keywords:['agent','雷达图'],limit:1};
  assert.deepEqual(ids(rank([unrelated,radar],opts)),['radar']);
  assert.deepEqual(rank([unrelated],opts),rank([{...unrelated,section:undefined}],opts));
  assert.deepEqual(rank([unrelated],opts),rank([{...unrelated,sectionVerified:undefined}],opts));
  const body={...radar,id:'body',title:'Agent team',section:'5.1',sectionVerified:true};
  assert.deepEqual(ids(rank([radar,body],opts)),['body']);
});

test('reclassified first figures inform the selected axis without entering the experiment feed',()=>{
  const rows=[
    {id:'lead',role:'宣传首图',number:1,paperId:'a',colors:'#001122'},
    {id:'sibling',role:'实验',number:4,paperId:'a',colors:'#001122'},
    {id:'near',role:'实验',number:3,colors:'#001122'},
    {id:'far',role:'实验',number:2,colors:'#ffeecc'},
    {id:'other',role:'方法',number:3,colors:'#001122'}
  ];
  const opts={role:'实验',primaryOnly:true,axis:'colors',recent:[]};
  const kept=rank(rows,{...opts,votes:[keep('lead')]});
  assert.deepEqual(ids(kept),['near','far']);
  assert.match(kept[0].reasons.join(' '),/配色接近保留组/);
  assert.deepEqual(ids(rank(rows,{...opts,votes:[skip('lead')]})),['far','near']);
  assert.deepEqual(ids(rank(rows,{...opts,seen:['lead']})).sort(),['far','near']);
  assert.deepEqual(rank(rows,{...opts,votes:[{...keep('lead'),axis:'layout'}]}),rank(rows,opts));
});

test('joint tastes prefer two recurring combinations over a blend of unrelated liked attributes',()=>{
  const a={layout:'循环',colors:'#1133dd',tone:'冷色',font:'Georgia'};
  const b={layout:'双栏',colors:'#e83c1a',tone:'暖色',font:'Arial'};
  const history=[a,b,a,b,a,b].map((r,i)=>({...r,id:'h'+i}));
  const pool=[...history,{...a,id:'left'},{...b,id:'right'},
    {...a,id:'mixed',layout:b.layout,font:b.font}];
  const options={votes:history.map(x=>keep(x.id)),recent:[],limit:1,strategy:'neighbors'};
  const score=r=>rank([...history,r],options)[0].score;
  assert.ok(score(pool[6])>score(pool[8]));
  assert.ok(score(pool[7])>score(pool[8]));
  assert.deepEqual(rank(pool,options),rank(pool.slice().reverse(),options));
  assert.match(rank(pool,options)[0].reasons.join(' '),/组合/);
});

test('layout similarity ignores chroma and automatic, partial or cross-purpose votes',()=>{
  const grid=x=>[...Array(16).fill(.14),...Array(16).fill(x)];
  const rows=sample.map((r,i)=>({...r,visual:grid(i/4)}));
  const opts={role:'方法',axis:'layout',votes:[keep('a'),skip('b')]};
  const original=rank(rows,opts);
  assert.deepEqual(original,rank(rows.map(x=>({...x,visual:grid(.6)})),opts));
  for(const extra of [{auto:true},{parts:['配色']},{scope:'use once'},{role:'实验'}]){
    assert.deepEqual(original,rank(rows,{...opts,votes:[...opts.votes,{...keep('c'),...extra}]}));
  }
});

test('uncertainty probes require real competing decisions and do not promote another subject',()=>{
  const rows=[
    {id:'liked',layout:'矩阵',title:'Agent 1'}, {id:'skipped',layout:'矩阵',title:'Agent 2'},
    {id:'sure',layout:'对照',title:'Agent 3'}, {id:'known',layout:'对照',title:'Agent 4'},
    {id:'both',layout:'矩阵',title:'Agent 5'}, {id:'other',layout:'矩阵',title:'Sailing'}
  ];
  const votes=[keep('liked'),skip('skipped'),keep('sure')];
  const opts={axis:'layout',keywords:['agent'],limit:1,votes,strategy:'neighbors'};
  const [probe]=rank(rows,opts);
  assert.equal(probe.id,'both');
  assert.match(probe.reasons[0],/分歧/);
  assert.equal(probe.explore,true);
  assert.equal(rank(rows,{...opts,recent:[]})[0].id,'known');
  assert.doesNotMatch(JSON.stringify(rank(rows,{...opts,votes:votes.slice(1)})),/分歧/);
});

test('automatic strategy waits for both kinds of evidence and supports a baseline',()=>{
  const rows=Array.from({length:12},(_,i)=>({id:'p'+i,layout:i%2?'循环':'折返',colors:i%3?'#00aabb':'#ffeebb'}));
  const votes=[keep('p0'),keep('p1'),keep('p2'),skip('p3'),skip('p4'),skip('p5')];
  const run=(n,strategy)=>rank(rows,{strategy,votes:votes.slice(0,n)});
  assert.deepEqual(run(5),run(5,'average'));
  assert.deepEqual(run(6),run(6,'neighbors'));
  assert.notDeepEqual(run(6),run(6,'average'));
  assert.throws(()=>run(6,'invalid'),/strategy/);
});

test('replay keeps each held paper out of training, excludes partial votes and checks coverage',()=>{
  const {replay}=require('../tools/replay-ranker');
  const rows=Array.from({length:60},(_,i)=>({id:'row-'+i,paperId:i>>1,title:'private title '+(i>>1),
    role:i%2?'动机':'方法',layout:i%3?'折返':'循环'}));
  const votes=rows.map(({id,title},i)=>({id,title,decision:i%4<2?'keep':'skip',role:'方法',auto:false}));
  votes[0].auto=true;
  votes[2].scope='partial';
  votes[4].axis='colors';
  votes[6].parts=['layout'];
  votes[8].title='different';
  const seen=new Set();
  const result=replay(rows,votes,(pool,opts)=>{
    const training=new Set(opts.votes.map(x=>x.id));
    const sources=new Set(pool.filter(x=>training.has(x.id)).map(x=>x.paperId));
    for(const x of pool.filter(x=>!training.has(x.id))){
      assert.equal(sources.has(x.paperId),false);
      assert.equal(seen.has(x.paperId),false);
      seen.add(x.paperId);
    }
    return rank(pool,opts);
  });
  assert.equal(seen.size,25);
  assert.equal(result.find(x=>x.role==='方法').slots,15);
  assert.equal(result.find(x=>x.role==='动机').skipped,'insufficient support');
  assert.doesNotMatch(JSON.stringify(result),/private title|row-/);
  assert.throws(()=>replay(rows,votes,()=>[]),/coverage/);
});

test('topic coverage comes before novelty and title bonuses, with one vote per alias group',()=>{
  const rows=[
    {id:'one',title:'Multi-agent framework',role:'方法',layout:'循环',roleConfidenceBand:'high'},
    {id:'both',title:'System',caption:'Multi-agent planning',role:'方法',layout:'并行分支',roleConfidenceBand:'low'},
    {id:'none',title:'Other',role:'方法',layout:'矩阵'}
  ];
  const opts={role:'方法',keywords:['多智能体','multi-agent','规划'],prefer:['循环'],recent:[skip('a'),skip('b'),skip('c')]};
  const results=rank(rows,opts);
  assert.deepEqual(ids(results),['both','one','none']);
  assert.deepEqual(results.map(r=>r.keywordMatch),[
    {matched:['多智能体','规划'],missing:[]},
    {matched:['多智能体'],missing:['规划']},
    {matched:[],missing:['多智能体','规划']}
  ]);
  assert.equal(rank(rows,{...opts,avoid:['并行分支']})[0].id,'one');
  assert.deepEqual(rank(rows.slice().reverse(),opts),results);
  assert.equal(rank(rows,{keywords:[]})[0].keywordMatch,undefined);
});

test('keyword matching keeps experimental chart aliases together and never combines fields into a phrase',()=>{
  const rows=[
    {id:'a',title:'Tool',caption:'Calling the baseline',role:'实验',number:4},
    {id:'b',title:'Analysis',caption:'Tool calling',role:'实验',chart:'柱状图',number:3},
    {id:'c',title:'Tool calling with bar charts',role:'实验',number:1}
  ];
  const {tag}=require('../src/vocabulary');
  assert.ok(tag({title:'Agent tool calls'}).topics.includes('工具调用'));
  const results=rank(rows.map(tag),{role:'实验',keywords:['工具调用','bar chart','柱状图']});
  assert.deepEqual(ids(results),['b','a']);
  assert.deepEqual(results[0].keywordMatch.matched,['工具调用','bar chart']);
  assert.deepEqual(results[1].keywordMatch.matched,[]);
});
