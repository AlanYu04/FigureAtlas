'use strict';
const assert=require('node:assert/strict'),test=require('node:test');
const A=require('../src/picker/author');
function fixture(){
  const profile=A.empty();
  profile.roles['动机']={...A.blank(),rows:A.capture([
    {id:'a',aspects:['配色'],colors:['#112233'],layout:'循环',topics:['甲'],title:'private',url:'x'},
    {id:'b',aspects:['角色'],colors:['#ffffff'],layout:'对比',topics:['乙']},
    {id:'c',aspects:['整图'],layout:'矩阵',topics:['乙'],visual:Array(32).fill(.1)},
    {id:'custom-X',kind:'custom',aspects:['内容'],title:'secret'}
  ])};
  return profile;
}
test('only selected aspects contribute, topic-only choices are not drawing measurements',()=>{
  const p=fixture();
  assert.ok(A.validate(p));
  assert.deepEqual(p.roles['动机'].rows.slice(0,2),[
    {id:'a',choice:'keep',colors:'#112233',topics:[]},
    {id:'b',choice:'keep',topics:['乙']}
  ]);
  assert.doesNotMatch(JSON.stringify(p),/private|secret|循环|ffffff/);
  const hints=A.preference(p,'动机');
  assert.equal(hints.rows.length,2);
  assert.equal(hints.rows[0].role,'动机');
  assert.doesNotMatch(JSON.stringify(hints),/乙|"a"|"b"/);
  assert.equal(A.preference(p,'实验'),null);
  p.roles['动机'].enabled=false;
  assert.equal(A.preference(p,'动机'),null);
});
test('bounded, duplicate-free, purpose-specific profile with no arbitrary data fields',()=>{
  const p=fixture(),r=p.roles['动机'];
  for(const bad of [null,{},[],{...p,revision:-2},{...p,roles:{other:r}},{...p,rawChat:'private'},
    {...p,roles:{'动机':{...r,preferences:'x'.repeat(1500)}}}])assert.equal(A.validate(bad),false);
  for(const row of [{choice:'skip'},{topics:['a','a']},{url:'x'},{image:'abc'},{visual:[0]},{id:'b'},{id:'../x'},{colors:'red'}]){
    const copy=structuredClone(p);Object.assign(copy.roles['动机'].rows[0],row);
    assert.equal(A.validate(copy),false);
  }
});
test('explicit topics outrank visual matches without filtering the queue',()=>{
  const p=fixture(),list=[{id:'one',topics:['丙'],colors:['#eeddcc']},{id:'two',topics:['乙'],colors:['#112233']}];
  const scores=()=>A.scores(p,'动机',list,x=>x.topics);
  let s=scores();assert.ok(s.get('one').score<s.get('two').score);
  p.roles['动机'].topics=['丙'];
  s=scores();assert.ok(s.get('one').score>s.get('two').score);
  assert.match(s.get('one').reason,/丙/);
  assert.equal(A.scores(p,'实验',list,x=>x.topics).size,0);
});
test('dialogue suggestions separate workflow from style and omit other speakers and obvious private lines',()=>{
  const result=A.suggest('用户：我喜欢浅色背景。不要边框。\n助手：我喜欢红色。\n我想要立体图。\n用户：我希望一屏看一张。\\n'.replace('\\n','\n')+'用户：我喜欢 https://example.test\n用户：我希望保留密钥');
  assert.deepEqual(result,{preferences:['我喜欢浅色背景'],avoid:['不要边框'],workflow:['我希望一屏看一张']});
  assert.deepEqual(A.suggest('我不希望再用粗边框。不要用红色，我喜欢蓝色。\n希望保留 password'),{
    preferences:['我喜欢蓝色'],avoid:['我不希望再用粗边框','不要用红色'],workflow:[]
  });
  assert.deepEqual(A.suggest('我喜欢蓝色。我喜欢蓝色。').preferences,['我喜欢蓝色']);
});
