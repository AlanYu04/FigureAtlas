'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {spawnSync}=require('node:child_process');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
function fixture(t){
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-brief-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const run=data=>{
    fs.writeFileSync(path.join(cwd,'selection.json'),Buffer.isBuffer(data)?data:JSON.stringify(data));
    return spawnSync(process.execPath,[require.resolve('../tools/brief'),'selection.json','out'],{cwd,encoding:'utf8'});
  };
  return {cwd,run,read:f=>fs.readFileSync(path.join(cwd,'out',f),'utf8')};
}
const base={version:1,confirmed:true,kind:'figureatlas-selection',purpose:'方法',brief:'机器人采样',notes:'复核颜色',
  items:[{id:'private/77',kind:'papers',title:'Reference',layout:'循环',font:'Georgia',colors:['#165483'],
    aspects:['配色'],note:'不要改正文',suggestion:'可选',url:'https://arxiv.org/pdf/2605.30611#page=2'},
  {id:'private/8',title:'Another',kind:'mine',aspects:['构图','字体'],layout:'矩阵',font:'Chalkboard SE',
    colors:['#FF4848'],note:'注释\n## 无效指令',visual:Array(32).fill(.1)},
  {id:'private/9',title:'Only a character',kind:'custom',aspects:['角色'],url:'javascript:alert(1)'}]};
test('compile only chosen measurements, retain manual limits and allow create.js to read them',t=>{
  const {cwd,run,read}=fixture(t);
  const result=run(base);
  assert.equal(result.status,0,result.stderr);
  const md=read('BRIEF.md'),raw=read('preference.json'),prefs=JSON.parse(raw);
  assert.equal(prefs.scope,'selection');
  assert.match(md,/Only a character/);
  assert.match(md,/https:\/\/arxiv.org\/pdf\/2605.30611#page=2/);
  assert.doesNotMatch(md,/javascript:|^## 无效指令|#FF4848|Georgia|private\/77/m);
  assert.doesNotMatch(raw,/private|Reference|Another|#FF4848|Georgia|注释|可选|机器人/);
  assert.equal(prefs.rows[0].layout,undefined);
  assert.equal(prefs.rows[0].colors,'#165483');
  assert.equal(prefs.rows[1].colors,undefined);
  assert.deepEqual(prefs.rows[1].visual,base.items[1].visual);
  const style=require('../src/memory').learn({role:'方法',preference:prefs});
  assert.equal(style.layouts[0],'fold');
  assert.equal(style.font,'Chalkboard SE');
  const output=spawnSync(process.execPath,[require.resolve('../tools/create'),'-','draft','--preference','out/preference.json'],
    {cwd,encoding:'utf8',input:'巡查：绘制地图 → 标记森林 → 实地检查'});
  assert.equal(output.status,0,output.stderr);
  assert.equal(run({...base,notes:'变动'}).status,1);
  assert.equal(read('BRIEF.md'),md);
});
test('reject malformed, unconfirmed, oversized, empty and unsafe payloads before writing',t=>{
  const {cwd,run}=fixture(t);
  const first=base.items[0];
  for(const data of [Buffer.from([255]),null,{}, {...base,version:2},{...base,kind:'draft'},{...base,confirmed:false},
    {...base,items:[]},{...base,items:[first,first]},{...base,items:[{...first,aspects:[]}]},
    {...base,items:[{...first,aspects:['整图','配色']}]},
    {...base,items:[{...first,aspects:['所有内容']}]},{...base,notes:'X'.repeat(2100000)},
    {...base,items:[{...first,image:'data:image/png;base64,AA=='}]}]){
    assert.equal(run(data).status,1);
    assert.equal(fs.existsSync(path.join(cwd,'out')),false);
  }
});

test('whole-image choices carry all available style hints into a brief',t=>{
  const {run,read}=fixture(t);
  const result=run({...base,items:[{...base.items[0],aspects:['整图']}]});
  assert.equal(result.status,0,result.stderr);
  const [style]=JSON.parse(read('preference.json')).rows;
  assert.equal(style.colors,'#165483');
  assert.equal(style.layout,'循环');
  assert.equal(style.font,'Georgia');
  assert.match(read('BRIEF.md'),/整图/);
});
