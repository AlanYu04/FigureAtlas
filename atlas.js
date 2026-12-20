#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
require('./src/vectors.js');
require('./src/design.js');
require('./src/preference.js');
const api=require('./src/api.js');
module.exports=api;
if(require.main===module){
  (async()=>{
  const [action,file,...extra]=process.argv.slice(2);
  const usage='node atlas.js catalog | practice | <sample|rank|research|icons|icon|draw|run|papers|team|direct|svg|pptx|figma> <request.json 或 ->';
  try{
    if(!action||action==='--help'){console.log(usage);}
    else{
      if(extra.length||(!file&&!['catalog','practice','icons'].includes(action)))throw Error(usage);
      let request={};
      if(file){
        const fd=file==='-'?0:fs.openSync(file,'r');
        try{
          const max=32*1024**2,parts=[];
          let size=0;
          for(;;){
            const buf=Buffer.alloc(65536),n=fs.readSync(fd,buf,0,buf.length,null);
            if(!n)break;
            if((size+=n)>max)throw Error('请求超过 32 MiB');
            parts.push(buf.subarray(0,n));
          }
          request=JSON.parse(Buffer.concat(parts).toString('utf8').replace(/^\uFEFF/,''));
        }finally{if(file!=='-')fs.closeSync(fd);}
      }
      let result;
      if(action==='papers')result=await require('./src/papers').search(request);
      else if(action==='team')result=await require('./src/team').run(request);
      else if(action==='direct')result=await require('./src/director').direct(request);
      else if(['figma','svg','pptx'].includes(action)){
        const S=require('./src/scene');
        const scene=value=>value?.nodes?S.validate(value):value?.scene?S.validate(value.scene):
          value?.plan?require('./src/team').execute(value.plan):require('./src/template').fromDesign(value?.design||value);
        const list=Array.isArray(request)?request.map(scene):[scene(request)];
        if(!list.length)throw Error('没有可导出的图稿');
        if(action==='pptx'){process.stdout.write(require('./src/pptx').encode(list));return;}
        if(action==='svg'&&list.length!==1)throw Error('SVG 每次导出一张');
        result=action==='svg'?S.svg(list[0]):list.length===1?list[0]:list;
      }else result=api.run(action==='run'?request:{...request,action});
      process.stdout.write(typeof result==='string'?result:JSON.stringify(result,null,2)+'\n');
    }
  }catch(error){
    console.error(error instanceof SyntaxError?'JSON 格式错误':error.code?'无法读取输入文件':error.message);
    process.exitCode=1;
  }
  })();
}
