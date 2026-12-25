'use strict';
const test=require('node:test');
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const vm=require('node:vm');
const S=require('../src/craft/scene.js');
const dir=path.join(__dirname,'../figma');
const manifest=JSON.parse(fs.readFileSync(path.join(dir,'manifest.json'),'utf8'));
const code=fs.readFileSync(path.join(dir,manifest.main),'utf8');
const html=fs.readFileSync(path.join(dir,manifest.ui),'utf8');

function example(){
  const c=S.canvas('One');
  c.group('Agent',()=>{
    c.rect('Panel',10,12,500,300,'#ffffff',10);
    c.group('Branch',()=>{
      c.text('Text','A & B',130,100,160,40,'#004466',true,'center');
      c.oval('Dot',100,150,20,10,'#4455cc');
      c.path('Line','M140 120 L130 100','none','#114433',2,true);
    });
  });
  return {...S.validate(c.scene),notices:['MIT — Example']};
}

// Figure anatomy and undo boundaries are tested offline. Figma owns font metrics.
function sandbox(options={}){
  const replies=[],loaded=[];
  let undos=0,serial=0;
  const page={type:'PAGE',children:[],selection:[],appendChild};
  function appendChild(node){
    if(node.parent)node.parent.children.splice(node.parent.children.indexOf(node),1);
    this.children.push(node);
    node.parent=this;
  }
  function create(type){
    const data={};
    const layer={id:String(++serial),type,appendChild,children:[],x:0,y:0,
      setPluginData(k,v){if(options.denyData)throw Error('Missing ID');data[k]=v;},getPluginData(k){if(options.denyData)throw Error('Missing ID');return data[k]||'';},
      resize(w,h){this.width=w;this.height=h;},
      remove(){this.removed=true;this.parent.children.splice(this.parent.children.indexOf(this),1);},
      set vectorPaths(paths){
        if(options.fail)throw Error('Vector error');
        this.paths=paths;
        // Model the editor normalizing a reversed line to its own bounding box.
        this.vectorNetwork={vertices:options.absolute?[{x:130,y:100},{x:140,y:120}]:[{x:10,y:20},{x:0,y:0}]};
      }
    };
    page.appendChild(layer);
    return layer;
  }
  const figma={pluginId:options.denyData?undefined:'test-only',currentPage:page,showUI(){},commitUndo(){undos++;},
    ui:{postMessage(v){replies.push(v);}},viewport:{center:{x:0,y:0},scrollAndZoomIntoView(){}},
    async loadFontAsync(font){
      if(options.noGeorgia && font.family==='Georgia')throw Error('No Georgia');
      if(options.noChalk && font.family==='Chalkboard SE')throw Error('No Chalkboard');
      if(options.noArial && font.family==='Arial')throw Error('No Arial');
      loaded.push(font);
      if(options.onLoad)options.onLoad();
    },
    createFrame:()=>create('FRAME'),createText:()=>create('TEXT'),createVector:()=>create('VECTOR'),
    createRectangle:()=>create('RECTANGLE'),createEllipse:()=>create('ELLIPSE'),
    group(children,parent){
      const group=create('GROUP');
      parent.appendChild(group);
      for(const n of children)group.appendChild(n);
      return group;
    }
  };
  vm.runInNewContext(code,{figma,__html__:html});
  async function send(type,body){
    await figma.ui.onmessage({type,...body});
    return replies.at(-1);
  }
  return {page,loaded,send,undos:()=>undos,importFile:scene=>send('import',{json:JSON.stringify(scene)})};
}

test('Figma importer is offline and includes a standalone local UI',()=>{
  assert.deepEqual(manifest.networkAccess.allowedDomains,['none']);
  assert.equal(manifest.documentAccess,'dynamic-page');
  assert.doesNotMatch(html+code,/fetch\(|<script\s+src=|createImage\(/);
  new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
});
test('Figma import creates native nested layers with absolute positions and notices',async()=>{
  const f=sandbox({noArial:true});
  assert.equal((await f.importFile([example(),example()])).ok,true);
  assert.equal(f.page.children.length,2);
  const [first,second]=f.page.children;
  assert.equal(first.width,1600);
  assert.ok(first.x+1600<second.x);
  assert.equal(first.children[0].name,'Agent');
  const [panel,branch]=first.children[0].children;
  assert.equal(panel.type,'RECTANGLE');
  assert.equal(panel.cornerRadius,10);
  const [text,ellipse,vector]=branch.children;
  assert.deepEqual([text.type,ellipse.type,vector.type],['TEXT','ELLIPSE','VECTOR']);
  assert.deepEqual([text.x,text.y,ellipse.x,ellipse.y,vector.x,vector.y],[130,100,80,140,130,100]);
  assert.equal(text.fontName.family,'Inter');
  assert.equal(text.fontName.style,'Bold');
  assert.equal(text.characters,'A & B');
  assert.equal(vector.paths[0].data,'M 140 120 L 130 100');
  assert.deepEqual(Array.from(vector.dashPattern),[11,10]);
  assert.equal(JSON.parse(first.getPluginData('notices'))[0],'MIT — Example');
  assert.equal(f.undos(),1);
});
test('Figma import validates the full batch and removes partial work on errors',async()=>{
  const f=sandbox(), g=sandbox({fail:true});
  const bad={...example(),nodes:[{type:'path',name:'x',d:'M10 12 L4'}]};
  assert.equal((await f.importFile([example(),bad])).ok,false);
  assert.equal(f.page.children.length,0);
  assert.equal((await f.importFile(example())).ok,true);
  const prior=f.page.children[0];
  assert.equal((await f.importFile({...example(),nodes:[{name:'x',type:'image'}]})).ok,false);
  assert.equal(f.page.children[0],prior);
  assert.equal((await g.importFile(example())).ok,false);
  assert.equal(g.page.children.length,0);
});
test('Text editing protects locked ancestors and rechecks selection after loading fonts',async()=>{
  const options={}, f=sandbox(options);
  await f.importFile(example());
  const frame=f.page.children[0], text=frame.children[0].children[1].children[0];
  frame.locked=true;
  f.page.selection=[text];
  assert.equal((await f.send('edit',{text:'X'})).ok,false);
  frame.locked=false;
  options.onLoad=()=>{f.page.selection=[];};
  assert.equal((await f.send('edit',{text:'X'})).ok,false);
  assert.equal(text.characters,'A & B');
  f.page.selection=[text];
  options.onLoad=null;
  assert.equal((await f.send('edit',{text:'Y'})).ok,true);
  assert.equal(text.characters,'Y');
  assert.equal(text.name,'Text');
  assert.equal(f.undos(),2);
});

test('Template and multi-agent scenes share the Figma import contract',async()=>{
  const {fromDesign}=require('../src/craft/template.js');
  const D=globalThis.AtlasDesign, team=require('../src/export/team.js');
  const templates=Object.keys(D.types).map(type=>fromDesign({...D.initial(),type}));
  const series=await Promise.all([require('../samples/orchestra.json'),require('../samples/recall.json')].map(async task=>(await team.run(task)).scene));
  for(const batch of [templates,series]){
    const f=sandbox();
    const result=await f.importFile(batch);
    assert.equal(result.ok,true,result.message);
    assert.equal(f.page.children.length,batch.length);
    batch.forEach((scene,i)=>assert.equal(f.page.children[i].name,scene.name));
  }
});

test('ID-less development can still import paths and edit its own new labels',async()=>{
  const f=sandbox({denyData:true,absolute:true});
  const result=await f.importFile(example());
  assert.equal(result.ok,true,result.message);
  const [text,,path]=f.page.children[0].children[0].children[1].children;
  assert.equal(path.x,0);
  assert.equal(path.y,0);
  f.page.selection=[text];
  assert.equal((await f.send('edit',{text:'Draft'})).ok,true);
  f.page.selection=[{id:'different',type:'TEXT',getPluginData(){throw Error('Missing ID');}}];
  assert.equal((await f.send('edit',{text:'X'})).ok,false);
});

test('Figma prioritizes individual scene fonts then falls back to Arial and Inter',async()=>{
  const chalk={...example(),font:'Chalkboard SE'};
  const plain={...example(),font:'Arial'};
  for(const [options,expected] of [[{},'Chalkboard SE'],[{noChalk:true},'Arial'],[{noChalk:true,noArial:true},'Inter']]){
    const f=sandbox(options);
    const imported=await f.importFile([chalk,plain,example()]);
    assert.equal(imported.ok,true);
    assert.equal(imported.message.includes('替代字体'),!!options.noChalk);
    const labels=f.page.children.map(frame=>frame.children[0].children[1].children[0]);
    assert.deepEqual(labels.map(n=>n.fontName.family),[expected,options.noArial?'Inter':'Arial',options.noArial?'Inter':'Arial']);
    assert.ok(labels.every(n=>n.fontName.style==='Bold'));
  }
  const f=sandbox();
  assert.equal((await f.importFile([chalk,{...example(),font:'Invalid'}])).ok,false);
  assert.equal(f.page.children.length,0);
});

test('Georgia preserves the requested face or reports the actual fallback',async()=>{
  for(const [opts,expected] of [[{},'Georgia'],[{noGeorgia:true},'Arial'],[{noGeorgia:true,noArial:true},'Inter']]){
    const f=sandbox(opts);
    const result=await f.importFile({...example(),font:'Georgia'});
    assert.equal(result.ok,true);
    assert.equal(result.message.includes('替代字体'),expected!=='Georgia');
    assert.equal(f.page.children[0].children[0].children[1].children[0].fontName.family,expected);
  }
});
