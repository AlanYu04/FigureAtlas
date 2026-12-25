'use strict';
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const zlib = require('node:zlib');
const {encode} = require('../src/export/pptx.js');

const scene = {
  version:1, width:1600, height:900, name:'Editing',
  nodes:[{type:'group', name:'Group "A"', children:[
    {type:'rect', name:'Panel', x:100, y:150, w:750, h:260, r:24, fill:'#eeffff'},
    {type:'ellipse', name:'Spot', x:140, y:230, w:100, h:100, fill:'#13ab87'},
    {type:'path', name:'Link', d:'M140 235 C160 210 210 180 230 230 Q250 260 230 320 L140 235 Z', stroke:'#cc6611', sw:5, dash:true},
    {type:'text', name:'Label', text:'A & B <一>', x:300, y:220, w:450, h:120, size:52, bold:true, align:'center', fill:'#004466'}
  ]}]
};

// Inspect the ZIP directory and verify every part's offset, CRC and length.
function unpack(data) {
  const buf=Buffer.from(data), end=buf.length-22;
  assert.equal(buf.readUInt32LE(end),0x06054b50);
  let at=buf.readUInt32LE(end+16);
  const parts={};
  for(let i=0;i<buf.readUInt16LE(end+10);i++){
    assert.equal(buf.readUInt32LE(at),0x02014b50);
    const local=buf.readUInt32LE(at+42), length=buf.readUInt16LE(at+28);
    assert.equal(buf.readUInt32LE(local),0x04034b50);
    assert.equal(buf.readUInt16LE(local+8),0);
    const name=buf.toString('utf8',at+46,at+46+length);
    const start=local+30+length, bytes=buf.subarray(start,start+buf.readUInt32LE(at+24));
    assert.equal(zlib.crc32(bytes),buf.readUInt32LE(at+16));
    parts[name]=bytes.toString();
    at+=46+length;
  }
  assert.equal(at,end);
  return parts;
}

test('PowerPoint exports native editable groups, curves, labels and multiple slides',()=>{
  const deck=unpack(encode([scene,scene]));
  const slide=deck['ppt/slides/slide1.xml'];
  assert.equal(slide,deck['ppt/slides/slide2.xml']);
  assert.match(slide,/<p:grpSp>/);
  assert.match(slide,/Group &quot;A&quot;/);
  assert.match(slide,/<a:t>A &amp; B &lt;一&gt;<\/a:t>/);
  assert.match(slide,/sz="3900"/);
  assert.match(slide,/<a:quadBezTo>/);
  assert.match(slide,/<a:cubicBezTo>/);
  assert.match(slide,/prst="ellipse"/);
  assert.match(slide,/prst="roundRect"/);
  assert.match(slide,/<a:prstDash val="dash"/);
  assert.doesNotMatch(slide,/<p:pic/);
  assert.match(deck['ppt/presentation.xml'],/cx="15240000" cy="8572500"/);
  assert.match(deck['ppt/_rels/presentation.xml.rels'],/slides\/slide2.xml/);
  assert.ok(deck['ppt/slideMasters/slideMaster1.xml']);
  assert.ok(deck['ppt/slideLayouts/slideLayout1.xml']);
  assert.ok(deck['ppt/theme/theme1.xml']);
});

test('Offline browser and Node produce identical PPTX without dependencies',()=>{
  const browser={TextEncoder};
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/export/pptx.js'),'utf8'),browser);
  assert.deepEqual(Buffer.from(browser.AtlasPPTX.encode(scene)),Buffer.from(encode(scene)));
});

test('PowerPoint rejects unsupported content or inconsistent canvas sizes',()=>{
  for (const input of [[],{},[scene,{...scene,width:1200}],{...scene,version:2},
    ...[{type:'path',d:'M0 1 L 2'}, {type:'path',d:'M0 2 l1 2'}, {type:'image'},
      {type:'rect',x:0,y:0,w:-5,h:1}, {type:'ellipse',x:0,y:0,w:5,h:5,fill:'#fff"'}]
      .map(node=>({...scene,nodes:[{name:'Example',...node}]}))]) assert.throws(()=>encode(input));
});

test('optional scene font is allowlisted and isolated to each slide and SVG',()=>{
  const S=require('../src/craft/scene.js');
  const chalk={...scene,font:'Chalkboard SE'};
  const arial={...scene,font:'Arial'};
  assert.equal(S.svg(scene),S.svg(arial));
  assert.match(S.svg(chalk),/font-family="Chalkboard SE, Arial, Helvetica, PingFang SC, sans-serif"/);
  assert.deepEqual(encode(scene),encode(arial));
  const slides=unpack(encode([scene,chalk,arial]));
  assert.match(slides['ppt/slides/slide2.xml'],/<a:latin typeface="Chalkboard SE"\/>/);
  assert.match(slides['ppt/slides/slide1.xml'],/<a:latin typeface="Arial"\/>/);
  assert.equal(slides['ppt/slides/slide1.xml'],slides['ppt/slides/slide3.xml']);
  for(const font of [null,{},'Inter','Arial" bad="x']){
    assert.throws(()=>S.svg({...scene,font}));
    assert.throws(()=>encode({...scene,font}));
  }
});

test('Georgia uses serif SVG fallbacks and native PowerPoint text',()=>{
  const serif={...scene,font:'Georgia'};
  const svg=require('../src/craft/scene.js').svg(serif);
  assert.match(svg,/font-family="Georgia, Times New Roman, serif"/);
  assert.match(unpack(encode(serif))['ppt/slides/slide1.xml'],/<a:latin typeface="Georgia"\/>/);
});
