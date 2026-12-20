#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
require('./vectors.js');
require('./design.js');
require('./preference.js');
const api=require('./api.js');
module.exports=api;
if(require.main===module){
  const [action,file,...extra]=process.argv.slice(2);
  const usage='node atlas.js catalog | practice | <sample|rank|research|icons|icon|draw|run> <request.json 或 ->';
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
      const result=api.run(action==='run'?request:{...request,action});
      process.stdout.write(typeof result==='string'?result:JSON.stringify(result,null,2)+'\n');
    }
  }catch(error){
    console.error(error instanceof SyntaxError?'JSON 格式错误':error.code?'无法读取输入文件':error.message);
    process.exitCode=1;
  }
}
