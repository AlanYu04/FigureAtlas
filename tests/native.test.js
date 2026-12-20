'use strict';
const test=require('node:test'),assert=require('node:assert/strict'),{spawnSync}=require('node:child_process');
const cli=(name,request)=>spawnSync(process.execPath,[require.resolve('../atlas.js'),name,'-'],{input:JSON.stringify(request)});
test('CLI can plan, review and export both a scene and a regular template',()=>{
 const result=cli('team',require('../src/team').examples[1]);
 assert.equal(result.status,0);
 const out=JSON.parse(result.stdout);
 assert.equal(out.scene.version,1);
 assert.ok(cli('svg',out).stdout.toString().startsWith('<svg'));
 const deck=cli('pptx',out);
 assert.equal(deck.stdout.toString('ascii',0,2),'PK');
 const native=JSON.parse(cli('figma',require('../samples/method.json')).stdout);
 assert.equal(native.width,800);
 assert.equal(cli('figma',native).status,0);
 assert.notEqual(cli('team',{brief:'do not contact any service'}).status,0);
});
