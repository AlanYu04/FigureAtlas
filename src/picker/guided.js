'use strict';
// A guided job owns its reference decisions. The underlying renderer only sees
// the specific settings it needs, never the author's complete local history.
const Pilot=require('../export/pilot'),Mix=require('./board-mix');
const {axes,check,strings,createDeck}=require('./guide-deck');
const {tag}=require('../craft/vocabulary');
const validAxes=list=>Array.isArray(list)&&list.length>0&&list.every(a=>axes.includes(a))&&new Set(list).size===list.length;
function context(data){
  const {role='方法',brief='',axes:requested=axes,perAxis=20}=data;
  check(Pilot.roles.includes(role)&&validAxes(requested),'请检查图的用途与候选类别');
  check(Number.isSafeInteger(perAxis)&&perAxis>=6&&perAxis<=20,'每类候选数量需在 6 至 20 之间');
  check(typeof brief==='string'&&brief.length<=480&&!/[\r\n]/.test(brief),'请用一句话概括图意');
  const keywords=strings(data.keywords??tag({title:brief}).topics);
  return {role,brief,axes:requested,perAxis,keywords,operations:strings(data.operations),iconUses:strings(data.iconUses)};
}
function sections(j){
  return j.axes.map(axis=>{
    const votes=j.votes.filter(v=>v.axis===axis);
    return {axis,seen:votes.length,kept:votes.filter(v=>v.choice==='keep').length,total:j.guide.deck[axis].length};
  });
}
function advance(j,focus){
  const start=j.axes.indexOf(focus);
  check(start>=0,'该类别不在本次任务中');
  for(const axis of [...j.axes.slice(start),...j.axes.slice(0,start)]){
    const index=j.votes.filter(v=>v.axis===axis).length;
    const card=j.guide.deck[axis][index];
    if(card){
      j.phase='references';j.card=card;j.guide.active=axis;return;
    }
  }
  j.phase='saved';delete j.card;
}
function act(j,action,deck){
  const g=j.guide;
  if(action.startsWith('focus-')){
    const axis=action.slice(6);
    check(j.phase==='references'&&sections(j).some(s=>s.axis===axis&&s.seen<s.total),'请选择尚未看完的类别');
    advance(j,axis);return;
  }
  if(action==='undo'){
    const last=j.nav.pop();
    check(last,'没有可撤销的选择');
    j.votes.length=last.seen;
    advance(j,last.axis);
    return;
  }
  if(action==='more'){
    check(j.phase==='saved'&&j.votes.length<j.count,'没有更多候选');
    if(j.nav.at(-1)?.seen===j.votes.length)j.nav.pop();
    advance(j,g.active);return;
  }
  check(j.phase==='references'&&['finish','keep','skip','unavailable'].includes(action),'请先打开本次候选');
  const {axis,id}=j.card;
  if(action==='unavailable'){
    const index=j.votes.filter(v=>v.axis===axis).length;
    const more=g.reserve[axis].shift();
    check(more,'本类备用图已用完，请恢复图库后刷新。进度和选票已保留');
    g.deck[axis].splice(index,1,more);
    advance(j,axis);return;
  }
  j.nav.push({seen:j.votes.length,axis});
  if(action==='finish'){j.phase='saved';delete j.card;return;}
  check(deck.display(j.card).image,'预览已变化，请略过这张图');
  const accepted=action==='keep'?deck.inspect(j.card):undefined;
  if(accepted&&axis==='layout'){
    const {layout,visual}=deck.rowFor(j.card);
    const hint=Mix.recommend({rows:[{id,layout,visual}],votes:[{id,choice:'keep'}]},j.task.role,{});
    if(hint?.layout)accepted.geometry=hint.layout;
  }
  j.votes.push({axis,id,choice:action,accepted});
  advance(j,axis);
}
function guided(app,library,history=[],palettes){
  let cache;
  const source=()=>cache??=createDeck(library,history,palettes);
  const current=(s,role)=>s.memory?.[role]||{};
  function learn(s,data){
    const old=s.job;
    check(data.resume===undefined||typeof data.resume==='boolean','resume 必须是布尔值');
    if(data.resume&&old?.guide){
      check(old.learn&&(!data.role||old.task.role===data.role)&&Object.keys(data).every(k=>['role','resume'].includes(k)),
        '续选使用原来的类别和上下文，只传 resume 即可');
      if(old.phase==='saved')act(old,'more',source());
      return;
    }
    // Existing explicit-count clients and their saved rounds retain their own protocol.
    if(data.count!==undefined||data.resume){
      check(!old?.guide,'请在独立目录使用旧版轮次');
      check(data.brief===undefined&&data.operations===undefined&&data.iconUses===undefined&&data.perAxis===undefined,'逐类筛选请省略 count');
      return app.learn(s,data);
    }
    check(!old||['chosen','exhausted'].includes(old.phase),'已有未完成的会话，请续选或另用私有目录');
    const ctx=context(data);
    const {deck,reserve}=source().build(ctx,current(s,ctx.role));
    const j={learn:true,task:{role:ctx.role,mix:{}},keywords:ctx.keywords,axes:ctx.axes,phase:'references',
      count:Object.values(deck).flat().length,nav:[],votes:[],skipped:0,guide:{ctx,deck,reserve}};
    advance(j,j.axes[0]);s.job=j;
  }
  function kept(j){
    return (j.guide.votes||j.votes).filter(v=>v.choice==='keep').map(v=>v.accepted);
  }
  function status(s){
    const j=s.job;
    if(!j?.guide)return {...app.status(s),memory:s.memory||{},axis:j?.card?.axis};
    const {ctx,active}=j.guide;
    const votes=j.guide.votes||j.votes;
    const picks=kept(j);
    const handoff={};
    for(const axis of ['task','style']){
      const chosen=picks.filter(c=>c.axis===axis).map(c=>c.id);
      if(chosen.length)handoff[axis]={from:'current',ids:chosen};
      else if(current(s,ctx.role)[axis])handoff[axis]={from:'confirmed',ids:current(s,ctx.role)[axis].ids};
    }
    const base=app.status({...s,job:null});
    return {...base,memory:s.memory||{},phase:j.phase,learn:!!j.learn,role:ctx.role,brief:ctx.brief,
      keywords:ctx.keywords,axis:active,seen:votes.length,picks,handoff,sections:sections({...j,axes:ctx.axes,votes}),
      skippedDrafts:j.skipped,remembered:j.output&&j.guide.remembered===j.output,
      ...(j.phase==='chosen'?{selected:j.tasks[j.index],output:j.output}:{})};
  }
  function view(s,draft){
    const j=s.job;
    if(!j?.guide||!j.learn)return app.view(s,draft);
    const stats=sections(j),kept=stats.reduce((sum,r)=>sum+r.kept,0);
    const common={revision:s.revision,phase:j.phase,learn:true,canUndo:!!j.nav.length,kept,sections:stats};
    if(j.phase==='saved')return {...common,total:j.votes.length,canMore:j.votes.length<j.count,
      counts:Object.fromEntries(stats.map(r=>[r.axis,r.kept]))};
    const {axis,theme}=j.card,part=stats.find(r=>r.axis===axis);
    return {...common,axis,theme,index:part.seen+1,total:part.total,canMore:false,...source().display(j.card)};
  }
  function apply(s,task){
    const role=s.job.task.role,memory=task.starter?{}:current(s,role),cards=kept(s.job);
    const last=axis=>cards.findLast(c=>c.axis===axis);
    const mix={};
    const layout=last('layout');
    if(layout?.geometry)mix.layout=layout.geometry;
    else if(!layout&&memory.layout)mix.layout=memory.layout.value;
    if(last('font'))mix.font=last('font').font;
    else if(memory.font)mix.font=memory.font.value;
    const out={...task,role,mix:{...mix,...task.mix}};
    if(!task.accents&&!task.scheme&&!task.paletteId&&!task.mix?.palette){
      const color=cards.findLast(c=>['palette','colors'].includes(c.axis));
      if(color?.axis==='palette')out.scheme=Pilot.scheme(color);
      else if(color)out.accents=color.colors.split(' ');
      else if(memory.palette&&!memory.colors?.latest)out.scheme=memory.palette.scheme;
      else if(memory.colors)out.accents=memory.colors.value;
    }
    // An icon is only reused for a matching operation. A kept illustration
    // never assigns arbitrary symbols to unrelated steps.
    const icons=cards.filter(c=>c.axis==='icons').map(c=>c.id);
    const votes=(icons.length?icons:memory.icons?.ids||[]).map(id=>({axis:'icons',choice:'keep',id}));
    if(votes.length&&!task.mix?.icons&&Array.isArray(task.steps))out.steps=task.steps.map(step=>{
      const obj=typeof step==='string'?{label:step}:step;
      if(obj.icon!==undefined)return obj;
      const exact=cards.findLast(c=>c.axis==='icons'&&c.theme===obj.label);
      const icon=exact?.id??source().assets.iconFor(obj.label,{votes,avoid:[],prefer:[]});
      return icon?{...obj,icon}:obj;
    });
    return out;
  }
  async function ask(s,data,refine=false){
    const j=s.job;
    if(!j?.guide)return app.ask(s,data,refine);
    check((data.count??0)===0&&(!data.task?.role||data.task.role===j.task.role),'出稿请沿用原用途和 count 0');
    if(refine)check(j.phase==='chosen','请先选定一稿');
    else check(['saved','exhausted'].includes(j.phase)&&data.task,'请先结束筛选，确认后再交绘图任务');
    const guide=j.guide;
    if(j.learn)guide.votes=j.votes;
    // Keep the renderer's transient profile separate from the persisted one.
    const work={...s,profiles:{},job:refine?j:null};
    const task=refine?data.task:apply(s,data.task);
    await app.ask(work,{...data,task,count:0},refine);
    work.job.guide=guide;s.job=work.job;
  }
  function remember(s,{output,axes:requested}){
    const j=s.job;
    check(j?.guide&&j.phase==='chosen'&&j.output&&j.output===output,'只能记住当前选定的导出版本');
    check(validAxes(requested),'请明确作者要沿用的方面');
    const t=j.tasks[j.index],cards=kept(j),patch={};
    for(const axis of requested){
      const ids=cards.filter(c=>c.axis===axis).map(c=>c.id);
      if(axis==='font'||axis==='layout')patch[axis]={value:t.mix[axis]};
      else if(axis==='colors'){
        const value=t.accents||globalThis.AtlasStarter.list.find(x=>x.id===t.mix.palette)?.colors;
        check(value?.length,'当前版本没有可复用的颜色');patch.colors={value};
      }else if(axis==='palette'){
        check(t.scheme,'当前版本没有成套色板，请改选原图配色');patch.palette={scheme:t.scheme};
      }else if(axis==='icons'){
        const chosen=[...new Set(t.steps.map(x=>x.icon).filter(x=>typeof x==='string'))];
        check(chosen.length,'当前版本没有可复用图标');patch.icons={ids:chosen};
      }else{
        check(ids.length,'该维度没有作者留下的参考');patch[axis]={ids};
      }
    }
    s.memory??={};
    const role=t.role;
    s.memory[role]={...current(s,role),...patch};
    if(patch.colors)patch.colors.latest=!patch.palette;
    if(patch.palette&&s.memory[role].colors)delete s.memory[role].colors.latest;
    j.guide.remembered=j.output;
  }
  return {...app,learn,ask,view,status,remember,
    act(s,action){
      if(s.job?.guide&&s.job.learn)return act(s.job,action,source());
      check(!action.startsWith('focus-'),'当前轮次不能换类');
      return app.act(s,action);
    },
    tune(s,data){
      if(!s.job?.guide)return app.tune(s,data);
      check(false,'本轮候选已固定，请保留进度，用新目录更换主题');
    },
    suggest(s,data){
      if(!s.job?.guide)return app.suggest(s,data);
      const ctx=s.job.guide.ctx,role=data.role??ctx.role;
      const keywords=data.keywords??(role===ctx.role?ctx.keywords:[]);
      const memory=current(s,role);
      const result=app.suggest({...s,job:null},{...data,role,keywords});
      return {...result,confirmed:memory};
    }
  };
}
module.exports={guided,axes};
