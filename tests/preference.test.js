'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
require('../src/picker/preference.js');
const {sample, rank, profile} = globalThis.AtlasPreference;
const yes = id => ({id, choice:'keep'});
const no = id => ({id, choice:'skip'});
const visual = x => Array(32).fill(x);
const rows = [
  {id:'a', layout:'对照', role:'方法', tone:'冷色', colors:'#0060aa', visual:visual(.1)},
  {id:'b', layout:'循环', role:'方法', tone:'暖色', colors:'#aa3300', visual:visual(.5)},
  {id:'c', layout:'对照', role:'方法', tone:'冷色', colors:'#005fa9', visual:visual(.11)},
  {id:'d', layout:'循环', role:'方法', tone:'暖色', colors:'#ab3300', visual:visual(.49)},
];
const votes = [yes('a'),no('b')];
const ids = results => results.map(r => r.id);

test('blind sample is stable across reorderings, covers rare layouts and ignores old choices', () => {
  const pool = Array.from({length:500}, (_,i)=>({id:'s'+i,layout:i===499?'循环':'对照'}));
  const picked = ids(sample(pool));
  assert.equal(new Set(picked).size,50);
  assert.ok(picked.includes('s499'));
  assert.deepEqual(ids(sample(pool.reverse())),picked);
  assert.deepEqual(sample(pool,0),[]);
  const dirty = rows.map((r,i)=>({...r,rank:String(i),batch:'手选',auto:true,decision:'keep',note:'跳过'}));
  assert.deepEqual(ids(sample(dirty)),ids(sample(rows)));
  assert.deepEqual(rank(dirty,votes),rank(rows,votes));
  assert.deepEqual(profile(dirty,votes),profile(rows,votes));
});

test('one preview per paper, including versions and URL fragments, distinct uploads survive', () => {
  const data = [
    {id:'v1',arxiv:'2603.12345v1'},{id:'v2',source:'https://arxiv.org/pdf/2603.12345v2.pdf'},
    {id:'z',source:'https://example.org/a#p1'},{id:'y',source:'https://example.org/a#p9'},
    {id:'t',title:' Paper'},{id:'u',title:'paper '},{id:'upload-1',title:'1.jpg'},
    {id:'upload-2',title:'1.jpg'},{id:'f'},{id:'g'}
  ];
  assert.equal(sample(data).length,7);
  assert.deepEqual(ids(rank(data,[yes('v2'),no('y'),yes('t')])).sort(),['f','g','upload-1','upload-2']);
  const same = rows.map(r=>({...r, paperId:'cd'.includes(r.id)?'paper':r.id}));
  assert.deepEqual(ids(rank(same,votes)),['c']);
});

test('only the latest explicit vote counts and corrections reverse ranking', () => {
  const first = rank(rows,votes);
  assert.deepEqual(ids(first),['c','d']);
  assert.ok(first[0].score>0 && first[1].score<0);
  assert.ok(first[0].reasons.some(s=>s.includes('保留')));
  const corrected = [...votes,no('a'),yes('b'),yes('absent'),{id:'a',choice:'auto'}];
  assert.deepEqual(ids(rank(rows,corrected)),['d','c']);
  const summary = profile(rows,corrected);
  assert.equal(summary.kept,1);
  assert.equal(summary.skipped,1);
  assert.equal(profile(rows,votes).summary.some(s=>s.includes('对照')),true);
});

test('missing signals, no decisions and one-sided feedback are disclosed', () => {
  const unknown = [{id:'x',layout:'待核',visual:[NaN]}, {id:'y',colors:'red',visual:visual(4)}];
  for(const v of [[],[yes('x')],[no('x')]]){
    assert.ok(profile(unknown,v).summary.length);
    for(const hit of rank(unknown,v)){
      assert.equal(hit.score,0);
      assert.ok(hit.reasons.length);
    }
  }
  assert.deepEqual(ids(rank(rows,[yes('a')]))[0],'c');
  assert.deepEqual(ids(rank(rows,[no('a')])).at(-1),'c');
  assert.match(profile(rows,[no('a')]).summary.join(''),/只有跳过/);
  assert.match(profile(rows,[yes('a')]).summary.join(''),/只有保留/);
});

test('visual-only, palette-only and tag-only similarity each discriminate', () => {
  for(const key of ['visual','colors','tone','layout']){
    const data=rows.map(r=>({id:r.id,[key]:r[key]}));
    assert.deepEqual(ids(rank(data,votes)),['c','d']);
    assert.deepEqual(ids(rank(data,[no('a'),yes('b')])),['d','c']);
  }
  const data = [{id:'a',chart:'柱状图、环形图'}, {id:'b',chart:'饼图'}, {id:'c',chart:'环形图'}, {id:'d',chart:'饼图'}];
  assert.deepEqual(ids(rank(data,votes)),['c','d']);
});

test('majority class cannot overwhelm a minority by raw counts', () => {
  const many=Array.from({length:49},(_,i)=>({...rows[1],id:'n'+i}));
  const result=rank([rows[0],...many,...rows.slice(2)],[yes('a'),...many.map(x=>no(x.id))]);
  assert.ok(result[0].score>0 && result[1].score<0);
  const flat=rank([{id:'a',role:'方法'},{id:'c',role:'方法'},...many],[yes('a'),...many.map(x=>no(x.id))]);
  assert.equal(flat[0].score,0);
});

test('missing metadata in one group cannot manufacture opposite taste', () => {
  const pool = [{id:'a',tone:'冷色'},{id:'b',layout:'循环'},{id:'c',layout:'循环',tone:'冷色'}];
  assert.equal(rank(pool,votes)[0].score,0);
  assert.match(profile(pool,votes).summary.join(''),/缺少可比较/);
  const richer = [...rows,{id:'empty',tone:'待核'}];
  assert.equal(rank(richer,votes).at(-1).id,'empty');
});

test('the next vote removes that entire paper and re-evaluates the remainder', () => {
  const candidates=[...rows,{id:'c2',paperId:'c',tone:'暖色'}].map(r=>({...r,paperId:r.paperId||r.id}));
  const result=rank(candidates,[...votes,yes('c')]);
  assert.deepEqual(ids(result),['d']);
  assert.equal(profile(candidates,[...votes,yes('c')]).kept,2);
  assert.deepEqual(rank(candidates,[...votes,yes('c'),no('d')]),[]);
});
