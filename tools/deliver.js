#!/usr/bin/env node
'use strict';
// Package one supplied drawing locally. Review only, without automated repairs.
const fs=require('node:fs'),path=require('node:path');
const team=require('../src/export/team'),S=require('../src/craft/scene'),P=require('../src/export/pptx');

async function readInput(file){
  const chunks=[];
  let bytes=0;
  for await(const chunk of file==='-'?process.stdin:fs.createReadStream(file)){
    bytes+=chunk.length;
    if(bytes>32*1024**2)throw Error('图稿超过 32 MiB');
    chunks.push(chunk);
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(Buffer.concat(chunks)));
}

async function main(){
  const [file,dest,...extra]=process.argv.slice(2);
  if(!file||!dest||extra.length)throw Error('用法 node tools/deliver.js <图稿.json 或 -> <新目录>');
  const input=await readInput(file);
  const plan=input?.nodes?{scene:input}:input?.scene?{scene:input.scene}:
    input?.plan??(input?.type?{design:input}:input);
  if(!plan||!(plan.scene||plan.design||[0,1].includes(plan.kind)))throw Error('请提供单张场景或结构化绘图计划');
  const review=await team.run({plan,required:input.required,locks:['color','size']});
  const {scene,issues,approval}=review;
  const files={
    'figure.svg':S.svg(scene),
    'figure.pptx':P.encode(scene),
    'figure.scene.json':JSON.stringify(scene,null,2)+'\n',
    'review.json':JSON.stringify(review,null,2)+'\n'
  };
  // Validate and serialize everything before claiming a new directory.
  fs.mkdirSync(dest,{mode:0o700});
  for(const [name,data] of Object.entries(files)){
    fs.writeFileSync(path.join(dest,name),data,{flag:'wx',mode:0o600});
  }
  console.log(JSON.stringify({approval,issues,files:Object.keys(files)}));
}

main().catch(error=>{
  console.error(error.code==='EEXIST'?'目标已存在，请使用新目录':
    error instanceof SyntaxError?'JSON 格式错误':error.code?'文件读写失败 · '+error.code:error.message);
  process.exitCode=1;
});
