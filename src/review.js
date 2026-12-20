(() => {
  'use strict';
  const types={
    架构:{kind:'papers',aspects:['构图','反馈','标注','叙事','留白']},
    角色:{kind:'elements',aspects:['角色','线条']},
    图标:{kind:'elements',aspects:['用图标','线条']},
    图形:{kind:'elements',aspects:['线条','标注','构图','反馈']},
    配色:{kind:'style',aspects:['配色']}
  };
  const check=v=>{if(!v)throw Error('请检查候选文件或本地进度');};
  const text=(s,max=500)=>typeof s==='string'&&s.length<=max&&s.isWellFormed()&&
    !/(?:data\s*:\s*(?:image|audio|video|application)\/|;base64,|[A-Za-z0-9+/]{500,})/i.test(s)&&
    !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u202a-\u202e\u2066-\u2069]/.test(s);
  function validate(pack){
    check(text(pack?.brief,1500)&&Array.isArray(pack.rows)&&pack.rows.length&&pack.rows.length<=500);
    check(Object.keys(pack).every(k=>k==='rows'||k==='brief'));
    const ids=new Set(),fields=new Set(['id','group','title','source','url','figure','note','tag']);
    for(const r of pack.rows){
      check(typeof r?.id==='string'&&/^ref-[\w-]{1,80}$/.test(r.id)&&!ids.has(r.id)&&Object.hasOwn(types,r.group)&&typeof r.group==='string');
      check(Object.keys(r).every(k=>fields.has(k)||k===(r.group==='配色'?'colors':'image')));
      ids.add(r.id);
      check([r.title,r.source].every(s=>text(s)&&s.trim()));
      for(const s of [r.note,r.tag,r.figure])check(s===undefined||text(s));
      if(r.url!==undefined){
        check(text(r.url,1200)&&URL.canParse(r.url));
        const link=new URL(r.url);
        check(link.protocol==='https:'&&!link.username&&!link.password);
      }
      if(r.group==='配色'){
        check(Array.isArray(r.colors)&&r.colors.length>=2&&r.colors.length<=8&&
          r.colors.every(c=>typeof c==='string'&&/^#[a-f0-9]{6}$/i.test(c)));
      }else{
        // Images are rendered only as img sources, never as inline SVG or links.
        check(typeof r.image==='string'&&r.image.length<16*1024**2&&
          /^data:image\/(?:png|jpeg|webp|svg\+xml);base64,[a-zA-Z0-9+/]+={0,2}$/.test(r.image));
      }
    }
  }
  function start(pack,draft={index:0,decisions:[]}){
    validate(pack);
    const rows=new Map(pack.rows.map(r=>[r.id,r]));
    const batches=[];
    for(const group of Object.keys(types)){
      const groupRows=pack.rows.filter(r=>r.group===group);
      for(let i=0;i<groupRows.length;i+=5)batches.push(groupRows.slice(i,i+5));
    }
    let index=0,priority;
    function move(n){
      check(Number.isInteger(n)&&n>=0&&n<batches.length);
      index=n;
      priority=undefined;
    }
    move(draft.index);
    const decided=new Map();
    function record(id,aspect){
      const row=rows.get(id);
      check(row&&!decided.has(id)&&(aspect==='skip'||types[row.group].aspects.includes(aspect)));
      decided.set(id,aspect);
    }
    check(Array.isArray(draft.decisions));
    for(const pair of draft.decisions){
      check(Array.isArray(pair)&&pair.length===2);
      record(...pair);
    }
    if(draft.priority!==undefined){
      check(batches[index].some(r=>r.id===draft.priority)&&!decided.has(draft.priority));
      priority=draft.priority;
    }
    const current=()=>rows.get(priority)||batches[index].find(r=>!decided.has(r.id));
    function vote(action,aspect){
      const row=current();
      check(row&&(action==='skip'||action==='keep'&&aspect!=='skip'));
      record(row.id,action==='skip'?'skip':aspect);
      priority=undefined;
    }
    function reopen(id){
      check(decided.delete(id));
      move(batches.findIndex(b=>b.some(r=>r.id===id)));
      priority=id;
    }
    function undo(){
      if(decided.size)reopen([...decided.keys()].at(-1));
    }
    function progress(list=pack.rows){
      const answers=list.map(r=>decided.get(r.id)).filter(Boolean);
      return {seen:answers.length,kept:answers.filter(x=>x!=='skip').length,total:list.length};
    }
    function selection(notes=''){
      const items=[];
      for(const [id,aspect] of decided){
        if(aspect==='skip')continue;
        const r=rows.get(id);
        const item={id,kind:types[r.group].kind,title:r.title,aspects:[aspect],note:'',
          subtitle:[r.source,r.figure].filter(Boolean).join(' · '),url:r.url||'',suggestion:r.note||''};
        if(aspect==='配色')item.colors=r.colors;
        if(aspect==='构图')item.layout=r.tag||'';
        items.push(item);
      }
      check(items.length&&text(notes,1500));
      const output={version:1,kind:'figureatlas-selection',confirmed:true,purpose:'方法',brief:pack.brief,notes,items};
      check(new TextEncoder().encode(JSON.stringify(output)).length<=2*1024**2);
      return output;
    }
    return {batches,current,move,vote,undo,reopen,progress,selection,
      get index(){return index;},answer:id=>decided.get(id),draft:()=>({index,priority,decisions:[...decided]})};
  }
  const api={types,validate,start};
  if(typeof module!=='undefined')module.exports=api;
  else globalThis.AtlasReview=api;
})();
