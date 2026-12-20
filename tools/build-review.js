#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {validate}=require('../src/review');
const read=name=>fs.readFileSync(path.join(__dirname,'..',name),'utf8');
const [file,...extra]=process.argv.slice(2);
if(extra.length)throw Error('用法 node tools/build-review.js [本地候选.json]');
let pack=null;
if(file){
  const st=fs.lstatSync(file);
  if(!st.isFile()||st.size>80*1024**2)throw Error('请提供不超过 80 MiB 的候选文件');
  pack=JSON.parse(fs.readFileSync(file,'utf8'));
  validate(pack);
}
const page=read('review.html')
  .replace('<link rel="stylesheet" href="src/styles/review.css">',()=>'<style>'+read('src/styles/review.css')+'</style>')
  .replace(/<script src="(src\/(?:board-gestures|review|review-ui)\.js)"><\/script>/g,
    (_,file)=>'<script>'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>')
  .replace('id="review-data" type="application/json">null</script>',
    ()=>'id="review-data" type="application/json">'+JSON.stringify(pack).replaceAll('<','\\u003c')+'</script>');
process.stdout.write(page);
