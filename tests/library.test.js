'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {load}=require('../tools/library');

function temp(t){
  const dir=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-library-'));
  t.after(()=>fs.rmSync(dir,{recursive:true,force:true}));
  const previews=path.join(dir,'previews'),file=path.join(dir,'rows.json');
  fs.mkdirSync(previews);
  const write=(data)=>fs.writeFileSync(file,JSON.stringify(data));
  return {dir,previews,file,write};
}
const png=Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVQIW2NgYGD4DwABBAEAHnOcQAAAAABJRU5ErkJggg==','base64');

test('bundled examples work without a private directory, with no arbitrary path lookup',()=>{
  const {rows,image}=load();
  assert.ok(rows.length>=8);
  assert.equal(rows.length,new Set(rows.map(r=>r.id)).size);
  for(const r of rows){
    assert.ok(r.title&&r.layout&&r.colors);
    assert.match(image(r.id),/^data:image\/(?:svg\+xml|png);base64,/);
  }
  assert.throws(()=>image('../.env'));
});

test('Atlas CSV decisions are ignored and exact filenames beat local- aliases',t=>{
  const {dir,previews}=temp(t);
  const file=path.join(dir,'rows.csv');
  fs.writeFileSync(file,'\uFEFF记录ID,论文题名,图注,用途,构图标签,配色,图形,色调,选择,代选,备注\n'+
    'local-a,"Review, revise","Two\nbranches",方法,并行分支,#aabbcc #112233,流程图,冷色,精选,是,private\n');
  fs.writeFileSync(path.join(previews,'a.png'),png);
  const {rows,image}=load(file,previews);
  assert.equal(rows[0].id,'local-a');
  assert.equal(rows[0].caption,'Two branches');
  assert.equal(rows[0].colors,'#aabbcc #112233');
  assert.equal(rows[0].chart,'流程图');
  assert.doesNotMatch(JSON.stringify(rows),/decision|auto|private/);
  assert.equal(image('local-a'),'data:image/png;base64,'+png.toString('base64'));
  fs.writeFileSync(path.join(previews,'local-a.jpg'),Buffer.from([255,216,255,224,1,2,3,4]));
  assert.match(load(file,previews).image('local-a'),/^data:image\/jpeg;/);
  assert.throws(()=>image('a'));
});

test('JSON permits style metadata but cannot specify an image path or URL',t=>{
  const {previews,file,write}=temp(t);
  write([{id:'a',title:'Review',number:3,page:9,year:2026,venue:'Venue',category:'Architecture',topics:['agents'],visual:Array(32).fill(.5),
    colors:['#aabbcc','#001122'],choice:'keep',image:'https://example.org/a',original:'hidden'}]);
  const webp=Buffer.from('RIFF    WEBPVP8 ');
  fs.writeFileSync(path.join(previews,'a.webp'),webp);
  const {rows,image}=load(file,previews);
  assert.equal(rows[0].category,'Architecture');
  assert.equal(rows[0].number,'3');
  assert.equal(rows[0].page,'9');
  assert.equal(rows[0].year,'2026');
  assert.equal(rows[0].venue,'Venue');
  assert.deepEqual(rows[0].topics,['agents']);
  assert.equal(rows[0].colors,'#aabbcc #001122');
  assert.equal(rows[0].visual.length,32);
  assert.doesNotMatch(JSON.stringify(rows),/choice|image|original|example\.org/);
  assert.equal(image('a'),'data:image/webp;base64,'+webp.toString('base64'));
  assert.throws(()=>image('bad'));
  for(const bad of ['../a','a/b','\\a','a\0b','',1,null]){
    write([{id:bad,title:'Review'}]);assert.throws(()=>load(file,previews));
  }
  const a={id:'a',title:'Paper'};
  for(const invalid of [[a,a],[{...a,source:'file:///outside'}],[{...a,visual:[1]}],[],{rows:[a]}]){
    write(invalid);assert.throws(()=>load(file,previews));
  }
});

test('untrusted previews are lazy, raster-only and cannot redirect reads via links',t=>{
  const {dir,previews,file,write}=temp(t);
  write([{id:'a',title:'A'}]);
  const target=path.join(previews,'a.png'),outside=path.join(dir,'private.png');
  fs.writeFileSync(outside,png);
  fs.writeFileSync(target,png);
  const lib=load(file,previews);
  fs.writeFileSync(target,'<svg/>');
  assert.throws(()=>lib.image('a'));
  fs.unlinkSync(target);
  fs.symlinkSync(outside,target);
  assert.throws(()=>lib.image('a'));
  fs.unlinkSync(target);
  fs.linkSync(outside,target);
  assert.throws(()=>lib.image('a'));
  fs.unlinkSync(target);
  fs.renameSync(previews,previews+'-old');
  fs.symlinkSync(dir,previews);
  assert.throws(()=>lib.image('a'));
  assert.throws(()=>load(file,previews));
  assert.throws(()=>load(file));
  assert.throws(()=>load(undefined,previews));
});
test('a prefix cannot select a hidden file and links cannot replace an index',t=>{
  const {dir,previews,file,write}=temp(t);
  write([{id:'local-.hidden',title:'A'}]);
  fs.writeFileSync(path.join(previews,'.hidden.png'),png);
  const lib=load(file,previews);
  assert.throws(()=>lib.image('local-.hidden'));
  const link=path.join(dir,'alias.json');
  fs.symlinkSync(file,link);
  assert.throws(()=>load(link,previews));
});

test('projection hints pass through JSON metadata separately from layout',t=>{
  const {previews,file,write}=temp(t);
  write([{id:'x',title:'Method',layoutHint:'上二下一',layout:'分阶段'}]);
  const [row]=load(file,previews).rows;
  assert.equal(row.layoutHint,'上二下一');
  assert.equal(row.layout,'分阶段');
});

test('a preprint is labeled before selection and retains its provenance after selection',t=>{
  const {file,previews,write}=temp(t);
  const raw={id:'pre-2601.00123',title:'Comparison',number:2,year:2026,venue:'arXiv',
    publicationStatus:'preprint-unconfirmed',captionSource:'machine summary',source:'https://arxiv.org/abs/2601.00123'};
  write([raw]);
  fs.writeFileSync(path.join(previews,raw.id+'.png'),png);
  const lib=load(file,previews);
  const {session,empty}=require('../src/picker/session');
  const app=session(lib),state=empty();
  app.learn(state,{count:1,axes:['style']});
  const view=app.view(state);
  assert.match(view.title,/^arXiv 2026 · 预印本（发表状态待核） · Comparison · Fig. 2/);
  app.act(state,'keep');
  const [pick]=app.status(state).picks;
  assert.equal(pick.publicationStatus,raw.publicationStatus);
  assert.equal(pick.captionSource,'machine summary');
  assert.equal(pick.source,raw.source);
  write([{...raw,publicationStatus:undefined}]);
  const captionOnly=session(load(file,previews)),second=empty();
  captionOnly.learn(second,{count:1,axes:['style']});
  captionOnly.act(second,'keep');
  assert.equal(captionOnly.status(second).picks[0].captionSource,'machine summary');
  write([{...raw,publicationStatus:'verified by user'}]);
  assert.throws(()=>load(file,previews),/发表状态/);
});

test('chapter evidence and confidence are validated without requiring them in legacy rows',t=>{
  const {previews,file,write}=temp(t);
  const item={id:'section',title:'Study',section:'5.1',sectionTitle:'Ablations',roleConfidenceBand:'high'};
  write([{...item,sectionVerified:true,featured:true},{id:'number',title:'Study II',section:4,sectionVerified:false}]);
  const [row,other]=load(file,previews).rows;
  assert.equal(row.section,'5.1');
  assert.equal(row.sectionTitle,'Ablations');
  assert.equal(row.roleConfidenceBand,'high');
  assert.equal(other.section,'4');
  assert.equal(row.sectionVerified,true);
  assert.equal(row.featured,true);
  write([{...item,featured:'yes'}]);
  assert.throws(()=>load(file,previews),/精选/);
  assert.equal(other.sectionVerified,false);
  write([{...item,sectionVerified:'false'}]);
  assert.throws(()=>load(file,previews),/章节/);
  write([{...item,roleConfidenceBand:'user-approved'}]);
  assert.throws(()=>load(file,previews),/置信/);
});
