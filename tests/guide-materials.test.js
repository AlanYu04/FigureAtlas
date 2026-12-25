'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const {inflateSync,crc32}=require('node:zlib');
const {fonts,palettes}=require('../src/picker/guide-materials');
const {catalogue}=require('../src/craft/materials');

test('guided schemes are distinct and pass the native scheme and contrast checks',()=>{
  assert.ok(palettes.length>=20);
  const catalog=catalogue(palettes);
  assert.equal(new Set(palettes.map(p=>[...p.series].sort().join())).size,palettes.length);
  for(const p of palettes){
    assert.deepEqual(catalog.get('palette',p.id).series,p.series);
    assert.match(catalog.view({axis:'palette',id:p.id,reasons:[]}).image,/^data:image\/svg\+xml;base64,/);
  }
});

// These assets use a single unfiltered, 4-bit grayscale PNG stream.
function pixels(image){
  assert.match(image,/^data:image\/png;base64,/);
  const file=Buffer.from(image.split(',')[1],'base64');
  assert.equal(file.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
  let offset=8;
  function chunk(type){
    const start=offset+4,end=start+4+file.readUInt32BE(offset);
    assert.equal(file.toString('ascii',start,start+4),type);
    assert.equal(crc32(file.subarray(start,end)),file.readUInt32BE(end));
    offset=end+4;
    return file.subarray(start+4,end);
  }
  assert.equal(chunk('IHDR').toString('hex'),'000002f80000017c0400000000');
  const raw=inflateSync(chunk('IDAT'));
  assert.equal(raw.length,381*380);
  assert.equal(chunk('IEND').length,0);
  assert.equal(offset,file.length);
  return raw;
}

test('portable type samples contain three readable, uncropped lines of distinct raster text',()=>{
  assert.ok(fonts.length>=20);
  assert.equal(new Set(fonts.map(f=>f.id)).size,fonts.length);
  assert.equal(new Set(fonts.map(f=>f.font)).size,fonts.length);
  const seen=new Set();
  for(const {font,id,family,image} of fonts){
    assert.match(id,/^type-[a-z0-9-]+$/);
    assert.ok(family);
    const raw=pixels(image);
    seen.add(crc32(raw));
    const lines=[0,0,0];
    for(let y=0;y<380;y++){
      const row=raw.subarray(y*381,(y+1)*381);
      assert.equal(row[0],0);
      for(let x=1;x<=380;x++){
        if(row[x]===255)continue;
        assert.ok(x>8&&x<373&&y>15&&y<364,font);
        lines[y<150?0:y<242?1:2]++;
      }
    }
    assert.ok(lines.every(ink=>ink>500),font+' '+lines.join());
  }
  assert.equal(seen.size,fonts.length);
});

test('the chosen family survives drawing, scene export, Figma import, and accepted memory',async()=>{
  const Pilot=require('../src/export/pilot'),Scene=require('../src/craft/scene');
  const {encode}=require('../src/export/pptx'),Memory=require('../src/picker/memory');
  const vm=require('node:vm'),fs=require('node:fs');
  const figma={showUI(){},ui:{},async loadFontAsync({family,style}){
    if(family==='Futura'&&style==='Regular')throw Error('Only Medium available');
  }};
  const importer=vm.runInNewContext(fs.readFileSync(require.resolve('../figma/code'),'utf8')+'\n({parse,fontFor})',{figma,__html__:''});
  assert.equal((await importer.fontFor('Futura','Regular')).style,'Medium');
  assert.equal(require('../src/craft/starter').list.length,3);
  for(const {font} of fonts){
    const run=await Pilot.run({title:'Overview',steps:['Query','Retrieve','Rank'],mix:{font}});
    const draft=run.candidates[run.index];
    const json=JSON.stringify(draft.scene);
    const scene=Scene.validate(JSON.parse(json));
    assert.equal(scene.font,font);
    assert.ok(Scene.svg(scene).includes('font-family="'+font+','));
    assert.ok(Buffer.from(encode(scene)).includes('<a:latin typeface="'+font+'"/>'));
    assert.deepEqual(Object.keys(importer.parse(json).fonts),[font]);
    const memory=Memory.remember(null,draft);
    assert.equal(Memory.learn({role:draft.role,memory}).font,font);
  }
});
