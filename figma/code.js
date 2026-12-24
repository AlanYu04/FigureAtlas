// Figma sandbox entry. No external scripts, networking or document-wide mutations.
'use strict';
figma.showUI(__html__, {width:390,height:506});
let busy=false;
// Standalone sandbox, kept in sync with the scene allowlist by the export test.
const sceneFonts=['Arial','Chalkboard SE','Georgia',
  'Avenir Next','Helvetica Neue','Gill Sans','Futura','Optima','DIN Condensed','Verdana','Trebuchet MS','Arial Narrow',
  'Baskerville','Iowan Old Style','Palatino','Times New Roman','Charter','Didot','Cochin','Rockwell','American Typewriter',
  'Menlo','Monaco','Courier New','Andale Mono',
  'Noteworthy','Marker Felt'];
// Plugin data is keyed by a Figma-assigned ID. Without one, restrict edits to this run.
const sessionLabels=new Set();

/** @param {unknown} valid @param {string} message @returns {asserts valid} */
function check(valid,message) {
  if (!valid) throw Error(message);
}
function clean(str,max) {
  return typeof str==='string' && str.length<=max && !/[\x00-\x1f\ufffe\uffff]/.test(str);
}
function numeric(x) {
  return Number.isFinite(x) && Math.abs(x)<=32768;
}
/** @returns {SolidPaint[]} */
function paint(hex) {
  if (hex==null || hex==='none') return [];
  check(typeof hex==='string' && /^#[0-9a-f]{6}$/i.test(hex),'颜色应为六位十六进制值或 none。');
  const v=parseInt(hex.slice(1),16);
  return [{type:'SOLID',color:{r:(v>>16)/255,g:((v>>8)&255)/255,b:(v&255)/255}}];
}

// Figma wants space-separated absolute commands. Track only endpoints, since
// control points are tangents and don't appear in vectorNetwork.vertices.
function pathInfo(d) {
  check(clean(d,140000) && /^M[MLCQZ \d.,-]+$/.test(d),'路径含有不支持的字符。');
  const tokens=d.match(/[MLCQZ]|-?\d+(?:\.\d+)?|[^ ,]/g);
  let x=Infinity, y=Infinity, i=0;
  while (i<tokens.length) {
    const command=tokens[i++];
    const count={M:2,L:2,C:6,Q:4,Z:0}[command];
    check(count!==undefined,'需要显式 M、L、Q、C 或 Z 路径命令。');
    if (!count) continue;
    for(let j=0;j<count;j++) check(numeric(Number(tokens[i++])),'路径坐标错误。');
    x=Math.min(x,Number(tokens[i-2]));
    y=Math.min(y,Number(tokens[i-1]));
  }
  return {x,y,data:tokens.join(' ')};
}

function parse(json) {
  check(typeof json==='string' && json.length<=8*1024*1024,'请导入 8 MB 内的场景。');
  let input;
  try { input=JSON.parse(json.replace(/^\uFEFF/,'')); }
  catch (err) { throw Error('请检查场景 JSON 文件格式。'); }
  const scenes=Array.isArray(input)?input:[input];
  check(scenes.length && scenes.length<=30,'每批支持 1 至 30 张图。');
  const fonts={};
  let total=0;
  for (const scene of scenes) {
    check(scene && scene.version===1 && clean(scene.name,160) &&
      [scene.width,scene.height].every(n=>numeric(n) && n>=16),'请使用 v1 场景，检查名称和画布尺寸。');
    check(scene.font===undefined||sceneFonts.includes(scene.font),'不支持的场景字体。');
    const family=scene.font||'Arial';
    if(!fonts[family])fonts[family]={};
    if(scene.notices!==undefined) {
      check(Array.isArray(scene.notices) && scene.notices.every(s=>typeof s==='string') &&
        JSON.stringify(scene.notices).length<=30000,'许可说明过长或格式无效。');
    }
    let count=0, chars=0;
    function visit(nodes,depth) {
      check(depth<=10 && Array.isArray(nodes) && nodes.length>0,'请检查图层或分组深度。');
      for (const n of nodes) {
        check(++total<=10000 && ++count<=3500 && n && clean(n.name,180),'请检查图层名称及数量。');
        if(n.type==='group'){visit(n.children,depth+1);continue;}
        paint(n.fill);
        paint(n.stroke);
        check(n.sw===undefined || (numeric(n.sw) && n.sw>=0 && n.sw<=500),'线宽无效。');
        if(n.type==='path') {
          n.path=pathInfo(n.d);
          check((chars+=n.d.length)<2000000,'路径数据过长。');
          continue;
        }
        check(['text','rect','ellipse'].includes(n.type) && [n.x,n.y,n.w,n.h].every(numeric)
          && n.w>0 && n.h>0 && (n.r===undefined || (numeric(n.r) && n.r>=0)),'图形类型或尺寸无效。');
        if(n.type==='text') {
          check(clean(n.text,600) && numeric(n.size) && n.size>=1 && n.size<500 &&
            [undefined,'left','center','right'].includes(n.align),'文本、字号或对齐方式无效。');
          fonts[family][n.bold?'Bold':'Regular']=null;
        }
      }
    }
    visit(scene.nodes,0);
  }
  return {scenes,fonts,total};
}

async function fontFor(preferred,style) {
  const alternate={'DIN Condensed':'Bold',Futura:'Medium',Noteworthy:'Light','Marker Felt':style==='Bold'?'Wide':'Thin',Monaco:'Regular','Andale Mono':'Regular'};
  const families=preferred==='Arial'?['Arial','Inter']:[preferred,'Arial','Inter'];
  for (const family of families) {
    const fallback=family===preferred&&alternate[family];
    for(const face of fallback&&fallback!==style?[style,fallback]:[style]){
      const font={family,style:face};
      try { await figma.loadFontAsync(font); return font; }
      catch (err) { /* Try the next locally available face. */ }
    }
  }
  throw Error('请先启用 Arial 或 Inter 的 '+style+' 字体。');
}

function draw(frame,n,fonts) {
  if (n.type==='group') {
    // Draw in frame coordinates first. Figma preserves world positions on grouping.
    const children=n.children.map(child=>draw(frame,child,fonts));
    const group=figma.group(children,frame);
    group.name=n.name;
    return group;
  }
  const layer=n.type==='path'?figma.createVector():n.type==='text'?figma.createText():
    n.type==='rect'?figma.createRectangle():figma.createEllipse();
  try { frame.appendChild(layer); }
  catch (err) { layer.remove(); throw err; }
  if (layer.type==='VECTOR') {
    layer.vectorPaths=[{windingRule:paint(n.fill).length?'NONZERO':'NONE',data:n.path.data}];
    const vertices=layer.vectorNetwork.vertices;
    check(vertices.length,'路径未产生可编辑的顶点。');
    // Some hosts normalize path geometry to a local origin. Recover the offset
    // independent of point ordering or the extrema of Bézier control handles.
    let left=Infinity, top=Infinity;
    for(const v of vertices){left=Math.min(left,v.x);top=Math.min(top,v.y);}
    layer.x=n.path.x-left;
    layer.y=n.path.y-top;
  } else {
    if (layer.type==='TEXT') {
      layer.fontName=fonts[n.bold?'Bold':'Regular'];
      layer.fontSize=n.size;
      layer.characters=n.text;
      layer.textAutoResize='NONE';
      layer.textAlignHorizontal=n.align==='center'?'CENTER':n.align==='right'?'RIGHT':'LEFT';
      layer.textAlignVertical='CENTER';
      layer.autoRename=false;
      if(figma.pluginId)layer.setPluginData('editable','figure-atlas-label');
      else sessionLabels.add(layer.id);
    }
    layer.resize(n.w,n.h);
    layer.x=n.x;
    layer.y=n.y;
    if (layer.type==='RECTANGLE') layer.cornerRadius=Math.min(n.r||0,n.w/2,n.h/2);
  }
  layer.name=n.name;
  layer.fills=paint(n.fill);
  layer.strokes=n.sw===0?[]:paint(n.stroke);
  if (layer.strokes.length) {
    layer.strokeWeight=n.sw===undefined?1:n.sw;
    layer.strokeAlign='CENTER';
    layer.strokeJoin='ROUND';
    if (n.type==='path') layer.strokeCap='ROUND';
    if (n.dash) layer.dashPattern=[11,10];
  }
  return layer;
}

async function importScenes(json) {
  const {scenes,fonts,total}=parse(json);
  const page=figma.currentPage;
  for(const family of Object.keys(fonts)){
    for(const style of Object.keys(fonts[family]))fonts[family][style]=await fontFor(family,style);
  }
  check(page.id===figma.currentPage.id,'页面已切换，请重新导入。');
  const center=figma.viewport.center;
  let x=center.x-scenes[0].width/2;
  for(const child of page.children){
    const box=child.absoluteBoundingBox;
    if(box)x=Math.max(x,box.x+box.width+96);
  }
  const frames=[], previous=page.selection;
  try {
    for (const scene of scenes) {
      const frame=figma.createFrame();
      frames.push(frame);
      frame.name=scene.name;
      frame.resize(scene.width,scene.height);
      frame.x=x;
      frame.y=center.y-scenes[0].height/2;
      frame.clipsContent=false;
      frame.fills=[];
      if(figma.pluginId && scene.notices)frame.setPluginData('notices',JSON.stringify(scene.notices));
      for(const node of scene.nodes)draw(frame,node,fonts[scene.font||'Arial']);
      x+=scene.width+96;
    }
    page.selection=frames;
    figma.viewport.scrollAndZoomIntoView(frames);
    figma.commitUndo();
  } catch (err) {
    for(const frame of frames.reverse()) if(!frame.removed)frame.remove();
    page.selection=previous;
    throw Error('导入未完成，已清理本次新建的画框。请检查图形和字体。');
  }
  const fallback=Object.keys(fonts).some(family=>Object.keys(fonts[family]).some(style=>fonts[family][style].family!==family||fonts[family][style].style!==style));
  return '已新建 '+frames.length+' 个画框、'+total+' 个图层。'+(fallback?'部分文字采用了替代字体，请复核字宽。':'')+
    (figma.pluginId?'':'当前没有开发 ID，插件只记住本轮文字层。请单独保留许可说明。');
}

function selectedLabel() {
  const list=figma.currentPage.selection;
  const text=list[0];
  check(list.length===1 && text.type==='TEXT' &&
    (figma.pluginId?text.getPluginData('editable')==='figure-atlas-label':sessionLabels.has(text.id)),
    '请只选中一个通过此插件导入的文字层。');
  /** @type {BaseNode | null} */
  let cur=text;
  while(cur && cur.type!=='PAGE') {
    check(!('locked' in cur && cur.locked) && cur.type!=='INSTANCE','不能修改锁定层或组件实例。');
    cur=cur.parent;
  }
  const font=text.fontName;
  check(font!==figma.mixed && !text.hasMissingFont,'请先在 Figma 中处理混合字体或缺失字体。');
  return {text,font};
}

async function edit(text) {
  check(clean(text,600) && text.trim(),'请输入 1 至 600 个字符的单行文字。');
  const {text:target,font}=selectedLabel(), before=target.characters;
  await figma.loadFontAsync(font);
  const {text:current,font:currentFont}=selectedLabel();
  check(current.id===target.id && current.characters===before &&
    font.family===currentFont.family && font.style===currentFont.style,'选区或文字已改变，请重试。');
  current.characters=text;
  figma.commitUndo();
  return '已修改一个文字层，请复核字宽。';
}

figma.ui.onmessage=async message=>{
  if(busy)return;
  busy=true;
  try {
    check(message && (message.type==='import' || message.type==='edit'),'未知操作。');
    const result=message.type==='import'?await importScenes(message.json):await edit(message.text);
    figma.ui.postMessage({ok:true,message:result});
  } catch(err) {
    figma.ui.postMessage({ok:false,message:err.message||'请检查输入和当前选区。'});
  } finally { busy=false; }
};
