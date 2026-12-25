'use strict';
const test=require('node:test'),a=require('node:assert/strict');
const {validateMix}=require('../src/craft/starter');
const {suggest}=require('../src/export/feedback');
const mix=Object.freeze({layout:'flow',icons:'studio',palette:'field',font:'Chalkboard SE',density:'regular',title:'show'});
test('explicit feedback changes only the requested axes',()=>{
  a.deepEqual(suggest('换个排版，配色和图标别动，去掉标题',mix),{layout:'arc',title:'hide'});
  a.deepEqual(suggest('字小了、太空、信息密度低',mix),{density:'compact'});
  a.deepEqual(suggest('图标换圆章，改用 Arial，弧形布局，换个配色',mix),
    {icons:'press',font:'Arial',layout:'arc',palette:'press'});
  for(const request of ['排版也可以改一改','排版也可以在改一改','布局再改一改']){
    a.deepEqual(suggest(request,mix),{layout:'arc'});
  }
  for(const command of ['不要标题','不需要图名','别加大标题','不要显示标题']){
    a.deepEqual(suggest(command,mix),{title:'hide'});
  }
  a.deepEqual(suggest('换个排版，配色和图标别动，字太小了，不需要标题',mix),
    {layout:'arc',density:'compact',title:'hide'});
  a.deepEqual(suggest('别用手写体',mix),{font:'Arial'});
  a.deepEqual(suggest('别用手写体',{...mix,font:'Georgia'}),{});
  a.deepEqual(suggest('换个配色',{...mix,palette:'studio'}),{palette:'field'});
});
test('unactionable judgments, negations, conflicting directions and unchanged fields are ignored',()=>{
  for(const note of ['太AI了','这个手写体太严重了','你想用 Georgia 吗','避免使用圆章','不要换个排版','配色不变','不要去掉标题','横向布局','图标太卡通了',
    '太空，太挤','弧形布局，折返布局','换个配色，配色别动','显示标题，去掉标题','不要弧形布局',
    '图标换圆章，保留图标','分支并行，步骤串行','',null])a.deepEqual(suggest(note,mix),{},note);
});
test('suggestions are accepted by the mix validator and never include notes or task fields',()=>{
  a.equal(globalThis.AtlasFeedback.suggest,suggest);
  const patch=suggest('我的私人说明，太挤了，显示标题，换个排版，配色换酒红，图标换圆章，改用 Georgia',
    {...mix,title:'hide',density:'compact'});
  a.deepEqual(patch,{density:'regular',layout:'arc',title:'show',palette:'press',icons:'press',font:'Georgia'});
  a.deepEqual(validateMix(patch),patch);
});
