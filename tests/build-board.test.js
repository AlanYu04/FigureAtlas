'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const fs=require('node:fs'),os=require('node:os'),path=require('node:path');
const {spawnSync}=require('node:child_process');
test('the standalone selection board embeds only explicitly requested references',t=>{
  const cwd=fs.mkdtempSync(path.join(os.tmpdir(),'atlas-build-'));
  t.after(()=>fs.rmSync(cwd,{recursive:true,force:true}));
  const run=(...args)=>spawnSync(process.execPath,[require.resolve('../tools/build-board'),...args],{cwd,encoding:'utf8',maxBuffer:8*1024**2});
  const row={id:'ref-123',title:'private</script>marker',kind:'mine',image:'data:image/png;base64,AAAA'};
  const write=x=>fs.writeFileSync(path.join(cwd,'data.json'),JSON.stringify(x));
  write([row]);
  const pub=run();
  assert.equal(pub.status,0);
  assert.doesNotMatch(pub.stdout,/private.*marker|<script src=|<link rel="stylesheet"/);
  const privateBoard=run('--catalog','data.json');
  assert.equal(privateBoard.status,0);
  assert.doesNotMatch(privateBoard.stdout,/private<\/script>marker/);
  assert.match(privateBoard.stdout,/private\\u003c\/script>marker/);
  write([{...row,recommend:false,visual:Array(32).fill(.4)}]);
  const page=run('--catalog','data.json').stdout;
  const data=JSON.parse(page.split('id="board-data" type="application/json">')[1].split('</script>')[0]);
  assert.deepEqual(data.picks,[]);
  assert.equal(data.rows[0].visual.length,32);
  for(const input of [[{...row,id:['ref-A']}],[{...row,image:[row.image]}],[row,row],[{...row,image:'https://example.com/'}],[{...row,id:'cast'}]]){
    write(input);assert.notEqual(run('--catalog','data.json').status,0);
  }
});
