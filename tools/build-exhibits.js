// Inline original examples so a locally opened index never needs a server.
'use strict';
const fs=require('node:fs');
const S=require('../src/scene.js');
const all=[['orchestra','绘图流程'],['recall','记忆决策']].map(([id,label])=>{
  const value=require('../samples/'+id+'.json');
  S.validate(value.plan.scene);
  fs.writeFileSync(require('node:path').join(__dirname,'../samples/'+id+'.svg'),S.svg(value.plan.scene));
  return {...value,label};
});
process.stdout.write('globalThis.AtlasExhibits='+JSON.stringify(all).replaceAll('<','\\u003c')+';\n');
