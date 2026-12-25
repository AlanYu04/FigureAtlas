// A personal profile is local guidance. It grants no approval to use a reference.
(() => {
  'use strict';
  const roles=['宣传首图','方法','动机','实验'];
  const empty=()=>({version:1,kind:'figureatlas-profile',revision:0,roles:{}});
  const blank=()=>({enabled:true,preferences:'',avoid:'',workflow:'',topics:[],rows:[]});
  const clean=(v,n)=>typeof v==='string'&&v.length<=n&&v.isWellFormed()&&
    !/[\x00-\x08\x0b\x0c\x0e-\x1f\u202a-\u202e\u2066-\u2069]|data\s*:.*;base64,|[a-z0-9+/]{500,}/i.test(v);
  const only=(o,keys)=>!!o&&Object.getPrototypeOf(o)===Object.prototype&&Object.keys(o).every(k=>keys.includes(k));
  const list=v=>Array.isArray(v)&&v.length<=12&&new Set(v).size===v.length&&v.every(t=>clean(t,24)&&t.trim());
  function validRow(r){
    return only(r,['id','choice','topics','layout','colors','font','visual'])&&r.choice==='keep'&&
      typeof r.id==='string'&&/^[a-zA-Z0-9_.-]{1,100}$/.test(r.id)&&list(r.topics)&&
      (r.colors===undefined||typeof r.colors==='string'&&/^#[0-9a-f]{6}( #[0-9a-f]{6}){0,7}$/i.test(r.colors))&&
      (r.layout===undefined||clean(r.layout,64))&&(r.font===undefined||clean(r.font,64))&&
      (r.visual===undefined||Array.isArray(r.visual)&&r.visual.length===32&&r.visual.every(v=>Number.isFinite(v)&&v>=0&&v<=1));
  }
  function validate(p){
    return only(p,['version','kind','revision','roles'])&&p.version===1&&p.kind==='figureatlas-profile'&&
      Number.isSafeInteger(p.revision)&&p.revision>=0&&only(p.roles,roles)&&Object.values(p.roles).every(a=>
        only(a,Object.keys(blank()))&&typeof a.enabled==='boolean'&&list(a.topics)&&
        [a.preferences,a.avoid,a.workflow].every(s=>clean(s,1200))&&
        Array.isArray(a.rows)&&a.rows.length<=510&&a.rows.every(validRow)&&
        new Set(a.rows.map(r=>r.id)).size===a.rows.length);
  }
  // Read only the aspects the author picked. Do not retain text, links or images.
  function capture(items,getTopics=x=>x.topics||[]){
    const rows=new Map();
    for(const x of items){
      if(x.kind==='custom'||!Array.isArray(x.aspects)||!x.aspects.length)continue;
      const uses=a=>x.aspects.includes('整图')||x.aspects.includes(a);
      const tags=['角色','内容','主体','叙事','反馈'].some(uses)?getTopics(x):[];
      const row={id:x.id,choice:'keep',topics:[...new Set(tags.filter(t=>clean(t,24)&&t.trim()))].slice(0,12)};
      if(uses('配色')&&x.colors?.length)row.colors=x.colors.slice(0,8).join(' ');
      if(uses('字体')&&x.font&&clean(x.font,64))row.font=x.font;
      if(uses('构图')){
        if(x.layout&&clean(x.layout,64))row.layout=x.layout;
        if(x.visual)row.visual=x.visual;
      }
      if(!validRow(row))throw Error('请检查选材的编号和风格数据');
      rows.set(row.id,row);
    }
    return [...rows.values()];
  }
  function preference(profile,role){
    if(!validate(profile))throw Error('请检查偏好档案');
    const record=profile.roles[role];
    if(!record?.enabled)return null;
    const rows=record.rows.filter(r=>r.layout||r.colors||r.font||r.visual).map(({layout,colors,font,visual},i)=>
      ({id:'author-'+i,role,layout,colors,font,visual}));
    return {rows,votes:rows.map(({id})=>({id,choice:'keep'}))};
  }
  // Stable ordering: user-pinned topics outrank inferred topics and visual similarity.
  function scores(profile,role,items,getTopics){
    const result=new Map(),p=preference(profile,role);
    if(!p)return result;
    const {topics,rows}=profile.roles[role];
    const counts=new Map();
    for(const row of rows)for(const t of row.topics)counts.set(t,(counts.get(t)||0)+1);
    const pool=items.map((x,i)=>({id:'candidate-'+i,layout:x.layout,colors:x.colors?.join(' '),font:x.font,visual:x.visual}));
    const visual=new Map();
    if(p.rows.length){
      if(!globalThis.AtlasPreference&&typeof require==='function')require('./preference');
      const ranker=globalThis.AtlasPreference;
      for(const r of ranker.rank(p.rows.concat(pool),p.votes))visual.set(r.id,r);
    }
    items.forEach((x,i)=>{
      const tags=getTopics(x),match=tags.find(t=>topics.includes(t));
      const best=tags.slice().sort((a,b)=>(counts.get(b)||0)-(counts.get(a)||0))[0];
      const n=counts.get(best)||0,v=visual.get(pool[i].id);
      const score=(match?150:0)+30*n/Math.max(1,rows.length)+(v?.score||0);
      const reason=match?'优先主题 · '+match:n?'已选中有 '+n+' 项「'+best+'」':v?.score?v.reasons[0]:'';
      result.set(x.id,{score,reason});
    });
    return result;
  }

  // Local, reviewable sentence suggestions. Never store the source conversation.
  function suggest(raw){
    const out={preferences:[],avoid:[],workflow:[]};
    const speaker=/^\s*(用户|我|user|作者|assistant|助手|系统|system|开发者|developer|AI|ChatGPT)\s*[:：]/i;
    const lines=raw.slice(0,20000).split(/\r?\n/);
    let author=!lines.some(s=>speaker.test(s));
    for(let line of lines){
      const m=line.match(speaker);
      if(m){author=/^(用户|我|user|作者)$/i.test(m[1]);line=line.slice(m[0].length);}
      if(!author||/^\s*>|https?:|@|密码|密钥|令牌|password|secret|bearer|credential|ghp_|api[_ -]?key|token|sk-|\/Users\//i.test(line))continue;
      for(const text of line.split(/[。！？!?；;]|[，,](?=\s*(?:我|请)?(?:不|喜欢|希望|想要|偏好|保留|优先|避免|别用))/).map(x=>x.trim())){
        if(!clean(text,180)||text.length<3||!/(喜欢|希望|想要|想让|偏好|保留|应该|优先|尽量|不要|别用|不想|不需要|不应该|避免|用.*[字体色图]|prefer|avoid)/i.test(text))continue;
        const type=/工作台|快选|快筛|按钮|界面|滑动|左滑|右滑|快捷键|一屏|交互|勾选/.test(text)?'workflow':
          /不喜欢|不希望|不偏好|别用|不要|不想|不需要|不应该|避免|avoid/i.test(text)?'avoid':'preferences';
        if(out[type].length<6&&!out[type].includes(text))out[type].push(text);
      }
    }
    return out;
  }
  const api={empty,blank,validate,capture,preference,scores,suggest};
  globalThis.AtlasAuthor=api;
  if(typeof module!=='undefined')module.exports=api;
})();
