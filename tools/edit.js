#!/usr/bin/env node
'use strict';
// Patch a single named layer. The source file is read-only, output is a raw v1 scene.
const fs=require('node:fs');
const S=require('../src/scene.js');

function edit(args){
  const [file,name,key,value]=args;
  if(args.length!==4||!name.trim()||!['stroke','fill','text'].includes(key)){
    throw Error('用法 node tools/edit.js <scene.json 或 -> <唯一图层名> <stroke|fill|text> <值>');
  }
  if(key!=='text'&&!/^#[0-9a-f]{6}$/i.test(value))throw Error('颜色格式应为 #RRGGBB');
  const source=new TextDecoder('utf-8',{fatal:true}).decode(fs.readFileSync(file==='-'?0:file));
  const scene=S.validate(JSON.parse(source));
  const matches=[];
  S.walk(scene.nodes,node=>{if(node.name===name)matches.push(node);});
  if(matches.length!==1)throw Error('图层名须唯一匹配，当前命中 '+matches.length+' 个图层');
  const [layer]=matches;
  if(layer.type==='group'||!Object.hasOwn(layer,key)||(key==='text'&&layer.type!=='text')){
    throw Error('所选图层不支持该属性');
  }
  layer[key]=value;
  return S.validate(scene);
}

try{
  process.stdout.write(JSON.stringify(edit(process.argv.slice(2)),null,2)+'\n');
}catch(err){
  console.error(err instanceof SyntaxError?'场景 JSON 无效':err.code?'无法读取 UTF-8 场景文件':err.message);
  process.exitCode=1;
}
