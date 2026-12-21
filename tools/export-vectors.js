#!/usr/bin/env node
// Extract the reviewed, bundled artwork into a new directory. No network requests.
'use strict';
const fs=require('node:fs'),path=require('node:path');
const {items}=require('../src/vectors.js');
const dest=process.argv[2];
if(!dest||process.argv.length!==3)throw Error('node tools/export-vectors.js <新目录>');
fs.mkdirSync(dest);
const safe=s=>s.replace(/[\\/:*?"<>|]/g,'_');
const cell=s=>'"'+s.replaceAll('"','""')+'"';
const lines=['ID,名称,分类,关键词,SVG,原生可编辑'];
for(const {id,name,category,tags,svg,nativeReady} of items){
  const file=safe(category)+'/'+safe(name)+'_'+id+'.svg';
  fs.mkdirSync(path.join(dest,safe(category)),{recursive:true});
  fs.writeFileSync(path.join(dest,file),svg,{flag:'wx'});
  lines.push([id,name,category,tags,file,nativeReady?'是':'否'].map(cell).join(','));
}
fs.writeFileSync(path.join(dest,'index.csv'),'\uFEFF'+lines.join('\r\n')+'\r\n');
// The standalone guide lives beside licenses/ and tools/, one level above docs/.
const guide=fs.readFileSync(path.join(__dirname,'../docs/VECTORS.md'),'utf8');
fs.writeFileSync(path.join(dest,'VECTORS.md'),guide.replaceAll('](../',']('),{flag:'wx'});
for(const file of ['licenses/lucide.txt','licenses/feather.txt','licenses/microsoft.txt','licenses/tabler.txt','licenses/icons8.txt','tools/vector-list.txt','tools/vector-extended.txt','tools/research-icons.json']){
  fs.mkdirSync(path.dirname(path.join(dest,file)),{recursive:true});
  fs.copyFileSync(path.join(__dirname,'..',file),path.join(dest,file));
}
console.log(items.length+' SVG');
