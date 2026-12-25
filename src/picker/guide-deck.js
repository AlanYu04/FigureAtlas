'use strict';
// A deck stores stable source keys and fingerprints, never the images themselves.
const {createHash}=require('node:crypto');
const {rank,primaryRole,experimentCandidate}=require('./recommend');
const {tag}=require('../craft/vocabulary');
const Pilot=require('../export/pilot');
const {catalogue}=require('../craft/materials');
const {examples}=require('./guide-examples');
const {fonts,palettes}=require('./guide-materials');
const axes=['task','layout','style','colors','palette','icons','font'];
const check=(ok,message)=>{if(!ok)throw Error(message);};
const grouped=cards=>[...new Set(cards.map(c=>c.theme))].flatMap(t=>cards.filter(c=>c.theme===t));
function fingerprint(image){
  if(!image)return;
  const bytes=Buffer.from(image.slice(image.indexOf(',')+1),'base64');
  // Reject empty/truncated previews. The picker also waits for browser decode.
  if(bytes.length<40)return;
  if(image.startsWith('data:image/png;')&&bytes.toString('ascii',bytes.length-8,bytes.length-4)!=='IEND')return;
  if(image.startsWith('data:image/jpeg;')&&bytes.lastIndexOf(Buffer.from([255,217]))<2)return;
  if(image.startsWith('data:image/webp;')&&bytes.readUInt32LE(4)+8>bytes.length)return;
  return createHash('sha256').update(bytes).digest('hex');
}
function strings(list=[]){
  check(Array.isArray(list)&&list.length<=20&&list.every(x=>typeof x==='string'&&x.trim()&&x.length<=48&&!/[\r\n<>]|:\/\//.test(x)),'请提供简短的检索词');
  return [...new Set(list.map(x=>x.trim()))];
}
function operation(row,terms){
  const text=[row.caption,row.title,...row.topics].join(' ').toLowerCase();
  return terms.find(t=>text.includes(t.toLowerCase()))||row.operation||
    (/(检索|retrieve|query|search|locat)/.test(text)?'检索与定位':
     /(判断|比较|compar|rank|select|decid)/.test(text)?'比较与选择':
     /(反馈|重试|repeat|feedback|refine|iterat)/.test(text)?'反馈与修正':
     /(合并|分解|merg|split|fus|branch)/.test(text)?'拆分与组合':'输入与输出');
}
// Use the visible metaphor in several icon families. A matching tag like
// "save money" must not turn an answer-saving step into a discount coupon.
function iconQuery(label){
  const direct=Pilot.match(label);
  if(direct==='lucide-snowflake')return {keywords:['冻结','snowflake','ice','locked'],match:/snowflake|frozen|-(ice|lock|locked)$/};
  if(direct==='lucide-flame')return {keywords:['火焰','flame','fire'],match:/flame|fire$|campfire|kindling/};
  const groups=[
    [/检索|查找|搜索|retrieve|search/i,['search','放大镜'],/search|magnif|retriev|zoom-in/],
    [/保存|存档|存储|save|store|archive/i,['floppy','archive','database','download'],/floppy|database|save|archive|file-download|cloud-download/],
    [/冻结|不可训练|frozen|freeze/i,['snowflake','ice','locked'],/snowflake|frozen|-(ice|lock|locked)$/],
    [/解冻|可训练|火焰|trainable/i,['flame','fire'],/flame|fire$|campfire|kindling/],
    [/评审|检查|核验|审核|review|verify/i,['check','clipboard'],/check|review|clipboard/],
    [/智能体|机器人|agent|robot/i,['robot','bot','brain'],/brain|robot|agent|-bot\b/],
    [/筛选|过滤|filter/i,['filter','funnel'],/filter|funnel/]
  ];
  const [,aliases=[],match]=groups.find(([pattern])=>pattern.test(label))||[];
  return {keywords:[label,...aliases],match};
}
const signature=info=>createHash('sha256').update(JSON.stringify(info)).digest('hex');
function createDeck(library,history,custom){
  const rows=library.rows.map(tag);
  const lookup=new Map(rows.map(row=>[row.id,row]));
  const extra=examples(),samples=new Map(extra.rows.map(r=>[r.id,r]));
  const types=new Map(fonts.map(f=>[f.id,f]));
  const stock=catalogue(palettes),assets=catalogue(custom);
  const V=globalThis.AtlasVectors;
  const paper=globalThis.AtlasPreference.paper;
  const rowFor=c=>(c.sample?samples:lookup).get(c.id);
  function inspect(c){
    const {id,axis,theme}=c;
    const item={id,axis,theme};
    if(axis==='font'){
      const {font,family}=types.get(id);
      return {...item,title:font,font,family};
    }
    if(['palette','icons'].includes(axis))return {...item,...(c.sample?stock:assets).describe(axis,id)};
    const r=rowFor(c);
    const source=c.sample||library.examples?'项目示例':'本机图库';
    const result={...item,title:r.title,source:r.source,number:r.number,origin:source,role:r.role,
      publicationStatus:r.publicationStatus,venue:r.venue,year:r.year};
    if(axis==='task')result.operation=theme;
    if(axis==='task'||axis==='style')result.clue=r.caption?.slice(0,160).toWellFormed();
    if(axis==='style')result.tone=r.tone;
    if(axis==='layout')result.layout=r.layoutHint||r.layout;
    if(axis==='colors')result.colors=r.colors;
    return result;
  }
  function preview(c){
    const {id,axis}=c;
    if(axis==='font')return types.get(id)?.image;
    if(['palette','icons'].includes(axis))return (c.sample?stock:assets).view({...c,reasons:[]}).image;
    return (c.sample?extra:library).image(id);
  }
  function display(card){
    const info=inspect(card);
    let image;
    try{image=preview(card);if(fingerprint(image)!==card.hash)image=null;}catch{image=null;}
    if(card.signature&&card.signature!==signature(info))image=null;
    const source=info.origin||({font:'字体样张',palette:card.sample?'示例色板':'色板',icons:card.id.split('-')[0]})[card.axis];
    const title=[source,info.title,info.number?'Fig. '+info.number:''].filter(Boolean).join(' · ');
    const colors=info.colors?.split(' ')||info.series||[];
    const reason=card.axis==='font'?'导出需本机安装该字体':card.axis==='icons'?info.category:
      [info.layout,card.reason,info.publicationStatus==='preprint-unconfirmed'?'预印本，发表状态待核':''].filter(Boolean).join(' · ');
    return {title,colors,image,reason};
  }
  // Prefer papers from the requested purpose. Explicit past keeps are ranking
  // evidence, not a vote on a new figure. Do not reuse a paper in one category.
  function build(ctx,memory){
    const {role,keywords,operations,iconUses}=ctx;
    const deck={},reserve={},used=new Set(),seenImages=new Set();
    const terms=[...new Set([...keywords,...operations])];
    const previous=history.filter(v=>v.auto===false&&v.decision==='keep'&&!v.scope?.trim()&&!v.parts?.length&&
      (!v.axis||v.axis==='style')&&lookup.get(v.id)?.title===v.title&&
      globalThis.AtlasGroups.names[globalThis.AtlasGroups.assigned(v)]===role);
    for(const axis of ctx.axes){
      const cards=[],ids=new Set(),hashes=new Set(),papers=new Set(),sets=new Set();
      const limit=ctx.perAxis??20;
      const full=()=>cards.length>=limit+4;
      const add=(id,theme,reason,sample=false,allowRepeat=false)=>{
        if(full()||ids.has(id))return;
        const card={axis,id,theme,reason,sample};
        const row=['task','style','layout','colors'].includes(axis)?rowFor(card):null;
        const key=row&&paper(row);
        if(row&&(papers.has(key)||!allowRepeat&&used.has(key)))return;
        const colors=axis==='colors'?row.colors:axis==='palette'?inspect(card).series?.join(' '):null;
        const palette=colors?.toUpperCase().split(' ').sort().join();
        if(palette&&sets.has(palette))return;
        try{card.hash=fingerprint(preview(card));}catch{return;}
        if(!card.hash||hashes.has(card.hash)||!allowRepeat&&seenImages.has(card.hash))return;
        if(row){papers.add(key);used.add(key);}
        if(palette)sets.add(palette);
        card.signature=signature(inspect(card));
        ids.add(id);hashes.add(card.hash);seenImages.add(card.hash);cards.push(card);
      };
      const past=memory[axis]?.ids||[];
      if(axis==='font'){
        for(const f of [...fonts].sort((a,b)=>Number(b.font===memory.font?.value)-Number(a.font===memory.font?.value)))
          add(f.id,f.family);
      }else if(axis==='palette'){
        const opts={role,keywords,limit:100,seeds:[memory.palette?.scheme?.series,memory.colors?.value].filter(Boolean)};
        for(const bank of [assets,stock]){
          for(const p of bank.rank(axis,opts)){
            if(full())break;
            add(p.id,'',p.reasons[0],bank===stock);
          }
        }
      }else if(axis==='icons'){
        const labels=iconUses.length?iconUses:keywords;
        const groups=labels.map(label=>{
          const {keywords,match}=iconQuery(label);
          const list=assets.rank('icons',{role,keywords,limit:120}).filter(c=>!match||match.test(c.id));
          return [label,list];
        });
        // Alternate series within each use, then concatenate those use groups.
        const take=(label,list,quota)=>{
          const families=new Map();
          for(const c of list){
            const family=c.id.split('-')[0];
            if(!families.has(family))families.set(family,[]);
            families.get(family).push(c.id);
          }
          const end=cards.length+quota;
          while(!full()&&cards.length<end&&families.size){
            for(const [name,queue] of families){
              const id=queue.shift();
              if(!queue.length)families.delete(name);
              add(id,label||V.get(id).category);
              if(full()||cards.length>=end)break;
            }
          }
        };
        for(const [label,hits] of groups){
          hits.sort((a,b)=>Number(past.includes(b.id))-Number(past.includes(a.id)));
          take(label,hits,Math.ceil(limit/groups.length));
        }
        for(const [label,hits] of groups)take(label,hits,limit);
        const direct=labels.map(label=>Pilot.match(label));
        const eligible=v=>v.nativeReady&&
          (!(direct.includes('lucide-snowflake')&&!direct.includes('lucide-flame'))||!/flame|fire$|campfire/.test(v.id))&&
          (!(direct.includes('lucide-flame')&&!direct.includes('lucide-snowflake'))||!/snowflake|frozen|-ice$/.test(v.id));
        const related=new Set(cards.map(c=>V.get(c.id).category).filter(c=>c!=='排版与设计'));
        for(const category of [...related,'流程与控制','数据与存储','协作与审核','智能体与工具']){
          if(full())break;
          take('补充 · '+category,V.items.filter(v=>eligible(v)&&v.category===category),5);
        }
        if(!full())take('',V.items.filter(eligible),24);
      }else{
        const eligible=row=>(role!=='实验'||experimentCandidate(row))&&
          (axis!=='colors'||row.colors)&&(axis!=='layout'||row.layout||row.layoutHint||row.visual);
        const pool=rows.filter(r=>eligible(r)&&(library.examples||!r.role||primaryRole(r.role)===role));
        const opts={role,keywords:axis==='task'?terms:keywords,primaryOnly:false,
          axis:['layout','colors'].includes(axis)?axis:undefined,limit:60};
        const votes=[...new Set([...past,...(axis==='style'?previous.map(v=>v.id):[])])]
          .map(id=>({id,choice:'keep',axis:axis==='task'?'style':axis}));
        const present=(r,reason,sample=false,repeat=false)=>{
          const theme=axis==='task'?operation(r,operations):'';
          add(r.id,theme,reason,sample,repeat);
        };
        // A confirmed favourite can return in its own category, including in
        // the offline kit. Its earlier vote never carries into this job.
        for(const id of past){
          const row=pool.find(r=>r.id===id)||samples.get(id);
          if(row)present(row,'同用途已确认的参考',row===samples.get(id),true);
        }
        const available=pool.filter(r=>!used.has(paper(r)));
        const ranked=rank(available,{...opts,votes});
        for(const candidate of ranked){
          if(full())break;
          const row=lookup.get(candidate.id);
          const match=candidate.keywordMatch?.matched;
          present(row,match?.length?'命中 '+match.join('、'):library.examples?'示意图':row.role?'同用途参考':'用途待核');
        }
        if(!full())for(const row of pool){
          if(full())break;
          present(row,row.role?'同类补充':'用途待核');
        }
        if(!full()&&!library.examples)for(const row of pool){
          if(full())break;
          present(row,'换个方面再看',false,true);
        }
        // Small or offline collections can reuse a diagram for a different
        // question. Never relabel it as a paper or silently reuse its vote.
        const ordered=extra.rows.map(r=>({...r,hits:terms.filter(t=>[r.title,r.caption,...r.topics].join(' ').includes(t)).length}))
          .sort((a,b)=>b.hits-a.hits);
        for(const repeat of [false,true])for(const r of ordered){
          if(full())break;
          present(r,r.caption,true,repeat);
        }
      }
      if(!full()&&library.examples&&['task','layout','colors','style'].includes(axis)){
        for(const r of rows){
          if(full())break;
          if(axis!=='colors'||r.colors)add(r.id,axis==='task'?operation(r,operations):'','示例',false,true);
        }
      }
      check(cards.length>=limit,axis+' 只有 '+cards.length+' 个不同且可读取的预览，请补充后再开始');
      reserve[axis]=cards.splice(limit);
      deck[axis]=['task','icons'].includes(axis)?grouped(cards):cards;
    }
    return {deck,reserve};
  }
  return {build,display,inspect,rowFor,assets};
}
module.exports={createDeck,axes,strings,check};
