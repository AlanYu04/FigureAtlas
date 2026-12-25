#!/usr/bin/env node
'use strict';
// Patch a single named layer. The source file is read-only, output is a raw v1 scene.
const fs=require('node:fs');
const S=require('../src/craft/scene.js');
const {edit}=require('../src/export/layer-edit.js');

function run(args){
  const [file,name,key,value]=args;
  if(args.length!==4)throw Error('用法 node tools/edit.js <scene.json 或 -> <唯一图层名> <stroke|fill|text> <值>');
  const source=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(file==='-'?0:file));
  const before=S.validate(JSON.parse(source));
  const dir=process.env.FIGUREATLAS_TRACE_DIR;
  function record(after,error){
    if(!dir)return;
    try{require('../src/export/trajectory.js').recordEdit({dir,before,after,action:{name,key,value},error});}
    catch{throw Error('无法保存编辑轨迹，请检查轨迹目录与权限');}
  }
  let after;
  try{after=edit(before,name,key,value);}
  catch(err){record(before,err.message);throw err;}
  record(after);
  return after;
}

try{
  process.stdout.write(JSON.stringify(run(process.argv.slice(2)),null,2)+'\n');
}catch(err){
  console.error(err instanceof SyntaxError?'场景 JSON 无效':err.code?'无法读取 UTF-8 场景文件':err.message);
  process.exitCode=1;
}
