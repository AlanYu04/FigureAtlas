'use strict';
// The calling agent owns the conversation. The session receives only a drawing plan and short tags.
const Pilot=require('../export/pilot'),Mix=require('./board-mix'),Plan=require('../export/chat-plan');
const {rank,refreshKeywords,projection,primaryRole,experimentCandidate}=require('./recommend'),{tag,facets}=require('../craft/vocabulary');
const Starter=globalThis.AtlasStarter;
const {catalogue,isAsset,identity,axes:assetAxes}=require('../craft/materials');
const allAxes=['style','colors','layout',...assetAxes];
const check=(ok,why='请检查绘图请求')=>{if(!ok)throw Error(why);};
const empty=()=>({version:1,revision:0,profiles:{},job:null});
const unique=list=>[...new Set(list)];
function words(list=[]){
  check(Array.isArray(list)&&list.length<=32&&list.every(x=>typeof x==='string'&&x.trim()&&x.length<=48&&
    !/[<>\r\n]|:\/\//.test(x)),'请提供简短关键词');
  return unique(list.map(s=>s.trim()));
}
function profile(state,role){
  const prior=state.profiles[role]||{prefer:[],avoid:[],votes:[]},job=state.job;
  if(!job||job.task.role!==role)return prior;
  const votes=[...prior.votes,...job.votes].slice(-500);
  const mix=job.phase==='chosen'?job.tasks[job.index].mix:prior.mix;
  const accents=job.phase==='chosen'?job.tasks[job.index].accents:prior.accents;
  const scheme=job.phase==='chosen'?job.tasks[job.index].scheme:prior.scheme;
  return {...prior,votes,mix,accents,scheme};
}
function merge(p,prefer,avoid){
  const add=(old,yes,no)=>unique([...old.filter(x=>!no.includes(x)),...yes]).slice(-32);
  check(!prefer.some(s=>avoid.includes(s)),'同一个词不能既要又避开');
  return {...p,prefer:add(p.prefer,prefer,avoid),avoid:add(p.avoid,avoid,prefer)};
}
function session(library,history=[],palettes){
  const assets=catalogue(palettes);
  const rows=library.rows.map(tag),byId=new Map(rows.map(x=>[x.id,x]));
  const pools={style:rows,colors:rows.filter(x=>x.colors),layout:rows.filter(r=>projection(r)||globalThis.AtlasMemory.layoutHint(r))};
  const paper=globalThis.AtlasPreference.paper;
  const unit=v=>isAsset(v.axis)?identity(v.axis,v.id):identity('paper',paper(byId.get(v.id)));
  const seenPapers=job=>new Set(job.votes.map(unit));
  const unavailableId=card=>isAsset(card.axis)?unit(card):card.id;
  const enabled=(job,axis)=>!(axis==='layout'&&job.task.mix.layout||axis==='colors'&&(job.task.mix.palette||job.task.accents));
  function capacity(state){
    const job=state.job;
    const papers=seenPapers(job),unavailable=new Set(job.unavailable);
    for(const axis of job.axes||['layout','colors']){
      if(!enabled(job,axis))continue;
      if(isAsset(axis)){
        const ctx=materialContext(state,job.task.role,job.keywords);
        for(const item of assets.rank(axis,{...ctx,seen:new Set([...papers,...unavailable]),limit:100})){
          papers.add(unit(item));
          if(papers.size>=100)return 100;
        }
        continue;
      }
      for(const row of pools[axis]){
        if(unavailable.has(row.id)||job.task.role==='实验'&&!experimentCandidate(row))continue;
        papers.add(identity('paper',paper(row)));
        if(papers.size>=100)return 100;
      }
    }
    return papers.size;
  }
  // Old whole-image judgments inform ranking only. A match needs both the stable ID and title.
  const prior=new Map();
  for(const item of history){
    const id=item.id,row=byId.get(id);
    if(item.axis&&item.axis!=='style'||item.scope?.trim()||item.parts?.length||!row||item.auto!==false||item.title!==row.title||!['keep','skip'].includes(item.decision))continue;
    const role=globalThis.AtlasGroups.names[globalThis.AtlasGroups.assigned(item)];
    if(role)prior.set(id,{id,role,choice:item.decision});
  }
  const historical=role=>[...prior.values()].filter(v=>v.role===role);
  function materialContext(state,role,keywords){
    const p=profile(state,role),recent=state.job?.task.role===role?state.job.votes:[];
    const seeds=[...p.votes].reverse().filter(v=>v.axis==='colors'&&v.choice==='keep')
      .map(v=>byId.get(v.id)?.colors?.split(' ')).filter(Boolean);
    if(p.accents?.length)seeds.push(p.accents);
    if(!seeds.length)for(const v of [...historical(role),...p.votes].reverse()){
      if(v.choice!=='keep'||v.axis&&v.axis!=='style')continue;
      const colors=byId.get(v.id)?.colors;
      if(colors)seeds.push(colors.split(' '));
      if(seeds.length>=8)break;
    }
    return {...p,role,keywords,recent,seeds,font:p.mix?.font};
  }
  function next(state){
    const job=state.job,role=job.task.role,p=profile(state,role);
    // Explicit votes on layout never become colour votes. Do not show two copies of one paper.
    const seen=seenPapers(job);
    const axes=job.axes||['layout','colors'];
    const start=(job.votes.length-(job.offset||0))%axes.length;
    const rotation=[...axes.slice(start),...axes.slice(0,start)];
    // Try every useful axis of the requested purpose before broadening a small catalogue.
    const passes=job.openRole?[false]:[true,false];
    const unavailable=new Set(job.unavailable);
    for(const primaryOnly of passes)for(const axis of rotation){
      if(!enabled(job,axis))continue;
      if(isAsset(axis)){
        if(!primaryOnly&&!job.openRole)continue;
        const [card]=assets.rank(axis,{...materialContext(state,role,job.keywords),seen:new Set([...seen,...unavailable])});
        if(card)return card;
        continue;
      }
      const pool=pools[axis].filter(row=>!unavailable.has(row.id));
      const seenIds=pool.filter(row=>seen.has(identity('paper',paper(row)))).map(row=>row.id);
      const options={role,primaryOnly,axis:axis==='style'?undefined:axis,seen:seenIds,recent:job.votes.filter(v=>v.axis===axis),keywords:job.keywords,prefer:p.prefer,avoid:p.avoid,limit:1,
        votes:[...historical(role),...p.votes.filter(v=>v.axis===axis)]};
      // If the catalogue is small, a new round can revisit older references, never this round's.
      const [candidate]=rank(pool,options);
      if(!candidate&&pool.length){
        const [repeat]=rank(pool,{...options,votes:[]});
        if(repeat)return {...repeat,axis,reasons:['重看以前的参考',...repeat.reasons]};
      }
      if(candidate)return {...candidate,axis};
    }
    return null;
  }
  function referenceStyle(state){
    const {task,votes}=state.job,p=profile(state,task.role);
    const past=historical(task.role),defaults=Mix.defaults(task.starter??'field',task.role);
    const hints=Mix.recommend({rows:past.map(v=>byId.get(v.id)),votes:past,collection:task.role},task.role,defaults);
    const currentStyles=votes.filter(v=>v.axis==='style'&&v.choice==='keep'&&byId.has(v.id));
    const styles=currentStyles.length?currentStyles:p.votes.filter(v=>v.axis==='style'&&byId.has(v.id));
    const mix=state.job.preset?defaults:{...defaults,...hints,...p.mix};
    if(!state.job.preset&&(!p.mix||currentStyles.length)){
      // The task role governs explicit selections, even if a reference came from a different section.
      const samples=styles.map(({id})=>{
        const {layout,visual,colors,font}=byId.get(id);
        return {id,layout,visual,colors,font};
      });
      Object.assign(mix,Mix.recommend({rows:samples,votes:styles},task.role,mix));
    }
    // Use today's approved features first. Never infer layout from a colour-only keep.
    for(const axis of ['layout','colors']){
      const useful=list=>list.filter(v=>v.axis===axis&&v.choice==='keep'&&byId.has(v.id));
      const picks=useful(votes);
      if(!picks.length&&(p.mix||state.job.preset))continue;
      const evidence=picks.length?picks:useful(p.votes);
      const samples=evidence.map(({id})=>{
        const {layout,visual,colors}=byId.get(id);
        return axis==='layout'?{id,layout,visual}:{id,colors};
      });
      const recommendation=Mix.recommend({rows:samples,votes:evidence},task.role,mix);
      if(recommendation)Object.assign(mix,recommendation);
    }
    const font=votes.findLast(v=>v.axis==='font'&&v.choice==='keep');
    if(font)mix.font=assets.get('font',font.id).font;
    return {...mix,...task.mix};
  }
  // Derive a snapshot without changing the archive. Undo can then replay votes exactly.
  function snapshot(state,role){
    const p=profile(state,role),j=state.job;
    if(!j?.learn||j.task.role!==role||!j.votes.some(v=>v.choice==='keep'))return p;
    const chosen=j.votes.filter(v=>v.choice==='keep'&&v.axis==='colors');
    const restyled=j.votes.some(v=>v.axis==='style'&&v.choice==='keep'&&byId.get(v.id)?.colors);
    const color=j.votes.findLast(v=>v.choice==='keep'&&['palette','colors'].includes(v.axis));
    const scheme=color?.axis==='palette'?color.scheme:color||restyled?undefined:p.scheme;
    const accents=scheme?.series??(chosen.length?swatches(chosen.slice(-4).reverse()):restyled?undefined:p.accents);
    const changesMix=j.votes.some(v=>v.choice==='keep'&&!['palette','icons'].includes(v.axis));
    return {...p,mix:changesMix?referenceStyle(state):p.mix,accents,scheme};
  }
  function swatches(votes){
    return unique(votes.flatMap(v=>byId.get(v.id).colors.split(' '))).slice(0,8);
  }
  function draw(state){
    const j=state.job,p=profile(state,j.task.role),mix=referenceStyle(state);
    const locks={...j.task.mix},initial=mix.palette;
    const styles={font:{'Chalkboard SE':'手写体','Georgia':'衬线体','Arial':'无衬线体'},
      icons:{studio:'轴测',press:'圆章',field:'描边插画'},palette:{studio:'钴蓝',press:'酒红',field:'松绿'},
      density:{regular:'舒展',compact:'紧凑'},layout:{flow:'横排',arc:'弧线',fold:'折返'}};
    const blocked=(k,value)=>!Object.hasOwn(locks,k)&&p.avoid.some(t=>t===value||t===styles[k][value]);
    for(const [key,options] of Object.entries(styles)){
      if(Object.hasOwn(locks,key))continue;
      const valid=Object.keys(options).filter(v=>!blocked(key,v));
      check(valid.length,'偏好已排除所有可用的 '+key+'，请在对话里指定本轮设置');
      const preferred=valid.find(v=>p.prefer.includes(options[v])||p.prefer.includes(v));
      const axis=key==='palette'?'colors':key;
      if(preferred&&!j.preset&&!j.votes.some(v=>v.choice==='keep'&&v.axis===axis))mix[key]=preferred;
      if(blocked(key,mix[key]))mix[key]=valid[0];
    }
    const base={...j.task,mix};
    const kept=j.votes.filter(v=>v.choice==='keep'&&v.axis==='colors');
    const recent=p.votes.filter(v=>v.axis==='colors'&&v.choice==='keep'&&byId.has(v.id)).slice(-4).reverse();
    const adopted=kept.length?kept.slice(-4).reverse():p.mix||j.preset||p.scheme?[]:recent;
    const selected=swatches(adopted);
    const inherit=!j.preset&&(p.mix?.palette??initial)===mix.palette&&
      (!p.scheme||assets.allowedScheme(p.scheme,p));
    const inherited=inherit?p.accents:undefined;
    const scheme=base.scheme??(!base.accents&&!locks.palette&&!selected.length&&inherit?p.scheme:undefined);
    const accents=base.accents??(locks.palette?null:selected.length?selected:inherited);
    j.phase='drafts';j.index=0;
    j.tasks=[base];
    for(let offset=0;offset<18;offset+=6){
      const variants=Plan.plan({message:'换一批',base,offset,locks});
      j.tasks.push(...variants.filter(t=>!Object.keys(styles).some(k=>blocked(k,t.mix[k]))));
    }
    if(accents)for(const t of j.tasks)if(base.accents||t.mix.palette===mix.palette)t.accents=accents;
    if(scheme)for(const t of j.tasks)if(base.scheme||t.mix.palette===mix.palette){
      t.scheme=scheme;t.accents=scheme.series;
    }
    j.limit=Math.min(6,j.tasks.length);
    delete j.card;
  }
  function finish(state){
    if(state.job.learn){
      delete state.job.card;
      state.job.phase='saved';
    }else draw(state);
  }
  function learn(state,data){
    const old=state.job,role=data.role??old?.task.role??'方法',count=data.count??50;
    const resume=data.resume===true;
    const inherit=resume&&old?.learn&&data.axes==null;
    const axes=inherit?old.axes:data.axes??['style','colors','layout'];
    check(Pilot.roles.includes(role)&&Number.isInteger(count)&&count>0&&count<=100);
    check(Array.isArray(axes)&&axes.length>0&&axes.length<=allAxes.length&&new Set(axes).size===axes.length&&
      axes.every(k=>allAxes.includes(k)));
    check(!resume||old&&old.task.role===role&&old.phase!=='chosen'&&old.votes.length<count,'请检查要续选的轮次和数量');
    if(old&&!resume)state.profiles[old.task.role]=snapshot(state,old.task.role);
    state.profiles[role]=merge(profileWithoutJob(state,role),words(data.prefer),words(data.avoid));
    const votes=resume?old.votes:[];
    state.job={learn:true,task:{role,mix:{}},phase:'references',keywords:words(data.keywords??(resume?old.keywords:[])),
      axes,count,offset:inherit?old.offset??0:votes.length,votes,nav:[],skipped:0,
      unavailable:resume?old.unavailable??[]:[]};
    recommend(state);
  }
  function recommend(state){
    const j=state.job;
    j.card=j.votes.length<j.count?next(state):null;
    if(!j.card)finish(state);
  }
  async function ask(state,data,refine=false){
    const old=state.job;
    check(!refine||old?.phase==='chosen','请先选定一稿，再基于它修改');
    const base=refine?old.tasks[old.index]:null;
    let raw=data.task;
    check(!data.feedback||base&&!raw&&typeof data.feedback==='string','请分别提交改稿指令或完整任务');
    if(!raw&&base&&typeof data.feedback==='string'){
      check(Plan.isEdit(data.feedback)&&!Plan.isMore(data.feedback),'请由对话助手整理成修改后的 task');
      raw=Plan.plan({message:data.feedback,base})[0];
    }
    check(raw&&typeof raw==='object'&&Array.isArray(raw.steps),'请由对话助手提供图稿步骤');
    const learnedRole=old?.learn?old.task.role:undefined;
    const role=raw.role??base?.role??learnedRole??'方法',starter=raw.starter??base?.starter??'field';
    const count=data.count??(refine||learnedRole===role?0:6);
    const preset=raw.starter!==undefined&&!refine;
    check(!refine||role===base.role,'更换用途请用 ask 新开一张图');
    const inherited={...base?.mix};
    if(count){delete inherited.layout;delete inherited.palette;}
    const edits=Starter.validateMix(raw.mix??{});
    if(count&&data.feedback&&base){
      const pinned=Plan.pinned(data.feedback,base.mix);
      for(const key of ['layout','palette'])if(!pinned[key]&&edits[key]===base.mix[key])delete edits[key];
    }
    const locked=Starter.validateMix({...inherited,...edits});
    const parsed=await Mix.readTask({role,starter,parallel:raw.parallel??base?.parallel??false,
      title:raw.title??base?.title??role,mix:locked,steps:raw.steps.map(x=>typeof x==='string'?{label:x}:x)});
    const task=Mix.taskFor(parsed);
    const prior=merge(snapshot(state,role),words(data.prefer),words(data.avoid));
    const iconContext=preset||locked.icons?{votes:[],prefer:[],avoid:prior.avoid}:prior;
    if(!refine)for(const step of task.steps){
      if(step.icon!==undefined)continue;
      const icon=assets.iconFor(step.label,iconContext);
      if(icon!==undefined)step.icon=icon;
    }
    // Freeze the icons the author sees so renaming a label cannot change them later.
    const resolved=await Pilot.run({...task,accents:raw.accents});
    task.steps=resolved.story.steps;
    task.mix=locked;
    check(raw.paletteId===undefined||!raw.accents&&!raw.scheme&&!edits.palette,'每次只指定一种配色');
    if(raw.paletteId!==undefined){
      const selected=assets.get('palette',raw.paletteId);
      check(selected,'色板 ID 不存在');task.scheme=Pilot.scheme(selected);task.accents=task.scheme.series;
    }else if(raw.scheme!==undefined&&!(data.feedback&&base?.mix.palette!==locked.palette)){
      task.scheme=Pilot.scheme(raw.scheme);
      check(!raw.accents||JSON.stringify(raw.accents)===JSON.stringify(task.scheme.series),'请检查色板与强调色');
      task.accents=task.scheme.series;
    }else if(raw.accents&&!(data.feedback&&base?.mix.palette!==locked.palette))task.accents=raw.accents;
    else if(base?.accents&&base.mix.palette===locked.palette){
      task.accents=base.accents;
      if(base.scheme)task.scheme=base.scheme;
    }
    check(Number.isInteger(count)&&count>=0&&count<=100,'每轮可看 0–100 张参考');
    if(old)state.profiles[old.task.role]=snapshot(state,old.task.role);
    state.profiles[role]=prior;
    const keywords=words(data.keywords??(refine?old.keywords:[]));
    const openRole=!refine&&raw.role==null&&!learnedRole;
    state.job={task,count,keywords,preset,openRole,phase:'references',votes:[],nav:[],skipped:0};
    // Validate using the same generator as the last vote before opening a round.
    if(count)draw(structuredClone(state));
    recommend(state);
  }
  function profileWithoutJob(state,role){
    return profile({...state,job:null},role);
  }
  // Keep the reference ID when undo revisits a card after a query change.
  // This also lets older sessions explain a card without rewriting their votes.
  function explainCard(card,j){
    return isAsset(card.axis)?card:refreshKeywords(card,byId.get(card.id),j.keywords);
  }
  function tune(state,data){
    const j=state.job;
    check(j?.phase==='references','请在选参考时调整关键词');
    const role=j.task.role;
    state.profiles[role]=merge(state.profiles[role],words(data.prefer),words(data.avoid));
    if(data.keywords){
      j.keywords=words(data.keywords);
      for(const prior of j.nav)if(prior.phase==='references')prior.card=explainCard(prior.card,j);
    }
    if(data.mix){check(!j.learn,'偏好采集不设置画稿参数');Object.assign(j.task.mix,Starter.validateMix(data.mix));}
    if(!j.learn)draw(structuredClone(state));
    recommend(state);
  }
  function act(state,action){
    const j=state.job;
    check(j,'请等待助手提交任务');
    if(action==='unavailable'){
      check(j.phase==='references');
      (j.unavailable??=[]).push(unavailableId(j.card));
      recommend(state);
      return;
    }
    const undo=action==='undo',more=action==='more';
    if(undo){
      const last=j.nav.pop();
      check(last,'没有可撤销的选择');
      j.votes.length=last.seen;
      delete last.seen;delete j.output;
      if(last.phase==='references'){delete j.tasks;delete j.index;delete j.limit;}
      Object.assign(j,last);
      return;
    }
    if(more&&j.phase==='saved')check(canContinue(state),'没有更多可选参考');
    if(more&&j.phase==='references')check(j.count<capacity(state),'没有更多可选参考');
    const {phase,card,index,limit,count,skipped}=j;
    j.nav.push({phase,card,index,limit,count,skipped,seen:j.votes.length});
    if(j.phase==='references'){
      if(action==='finish'){finish(state);return;}
      if(more){j.count=Math.min(capacity(state),j.count+6);return;}
      check(['keep','skip'].includes(action));
      const {id,axis,reasons}=j.card;
      const vote={id,axis,choice:action,reason:reasons[0]};
      if(isAsset(axis))check(assets.get(axis,id),'请跳过不可用的素材');
      if(axis==='palette'&&action==='keep')vote.scheme=Pilot.scheme(assets.get(axis,id));
      j.votes.push(vote);
      recommend(state);
      return;
    }
    if(more&&j.phase==='saved'){
      j.count=Math.min(capacity(state),Math.max(j.count,j.votes.length+10));
      j.phase='references';recommend(state);return;
    }
    if(more&&['drafts','exhausted'].includes(j.phase)){
      check(j.limit<j.tasks.length,'本轮候选已看完');
      j.index=j.limit;j.limit=Math.min(j.limit+6,j.tasks.length);j.phase='drafts';
      return;
    }
    check(j.phase==='drafts'&&['keep','skip'].includes(action),'当前稿已经选定或已看完');
    if(action==='skip')j.skipped++;
    if(action==='keep')j.phase='chosen';
    else if(j.index+1===j.limit)j.phase='exhausted';
    else j.index++;
  }
  function canContinue(state){
    return state.job.votes.length<capacity(state)&&!!next(state);
  }
  function status(state){
    const j=state.job;
    const profiles={};
    for(const role of Pilot.roles){
      const {prefer,avoid,votes,mix,accents,scheme}=snapshot(state,role);
      const past=historical(role);
      const priorStyle=Mix.recommend({rows:past.map(v=>byId.get(v.id)),votes:past,collection:role},role,Mix.defaults('field',role));
      profiles[role]={prefer,avoid,mix,accents,scheme,priorStyle,priorVotes:past.length,kept:votes.filter(v=>v.choice==='keep').length,seen:votes.length};
    }
    const info={revision:state.revision,library:rows.length,materials:assets.counts,profiles,phase:j?.phase||'idle'};
    if(!j)return info;
    const picks=j.votes.filter(v=>v.choice==='keep').map(({id,axis})=>{
      if(isAsset(axis))return assets.describe(axis,id);
      const {title,source,number,layout,layoutHint,colors,publicationStatus,captionSource,venue,year,
        role,roleConfidenceBand,section,sectionTitle,sectionVerified}=byId.get(id)||{};
      const provenance=(publicationStatus||captionSource)?{publicationStatus,captionSource,venue,year}:{};
      return {id,axis,title,source,number,role,roleConfidenceBand,section,sectionTitle,sectionVerified,...provenance,...(axis==='layout'?{layout,layoutHint}:axis==='colors'?{colors}:{layout,layoutHint,colors})};
    });
    return {...info,learn:!!j.learn,role:j.task.role,keywords:j.keywords,picks,seen:j.votes.length,
      skippedDrafts:j.skipped,
      ...(j.phase==='chosen'?{selected:j.tasks[j.index],output:j.output}:{})};
  }
  function view(state,draft){
    const j=state.job,revision=state.revision;
    if(!j)return {phase:'idle',revision};
    const refs=j.phase==='references',total=refs?capacity(state):0;
    const card=refs&&j.keywords?.length&&!j.card.keywordMatch?explainCard(j.card,j):j.card;
    const common={revision,phase:j.phase,learn:!!j.learn,kept:j.votes.filter(v=>v.choice==='keep').length,
      canUndo:!!j.nav.length,
      canMore:refs?j.count<total:j.phase==='saved'?canContinue(state):j.phase!=='chosen'&&j.limit<j.tasks.length};
    if(j.phase==='saved')return {...common,total:j.votes.length,counts:Object.fromEntries(unique([...j.axes,...j.votes.map(v=>v.axis)]).map(axis=>
      [axis,j.votes.filter(v=>v.axis===axis&&v.choice==='keep').length]))};
    if(refs&&isAsset(card.axis))return {...common,...assets.view(card),index:j.votes.length+1,total:Math.min(total,j.count)};
    if(refs){
      const {title,colors,number,publicationStatus,venue,year,role,roleConfidenceBand,section,sectionTitle,sectionVerified}=byId.get(card.id);
      const chapter=[section?(sectionVerified===true?'前置章节 §':'§')+section:'',sectionTitle,sectionVerified===false?'章节待核':''].filter(Boolean).join(' ');
      const purpose=!role?'用途待核':primaryRole(role)===j.task.role?role:'跨类参考「'+role+'」';
      const note=roleConfidenceBand==='low'?'分类待核':'';
      const reasons=card.reasons.filter(r=>r!=='用途相符'&&r!=='正文实验');
      const origin=publicationStatus?[venue,year].filter(Boolean).join(' '):'';
      const label=publicationStatus==='preprint-unconfirmed'?'预印本（发表状态待核）':'';
      const heading=[origin,label,title].filter(Boolean).join(' · ');
      let image;
      try{image=library.image(card.id);}catch{image=null;} // Advance without inventing a vote.
      return {...common,title:heading+(number?' · Fig. '+number:''),axis:card.axis,
        image,colors:colors?.split(' ').filter(Boolean)||[],...(card.keywordMatch?{keywordMatch:card.keywordMatch}:{}),
        reason:[purpose,note,chapter,...reasons.slice(0,card.keywordMatch?3:2)].filter(Boolean).join(' · '),
        index:j.votes.length+1,total:Math.min(total,j.count)};
    }
    return {...common,title:j.task.title,index:j.index+1,total:j.limit,
      image:'data:image/svg+xml;base64,'+Buffer.from(globalThis.AtlasScene.svg(draft.scene)).toString('base64'),
      reason:draft.issues?draft.issues+' 处待复查':(j.task.parallel?Pilot.branchNames:Pilot.names)[draft.layout]};
  }
  function suggest(state,data={}){
    const role=data.role??state.job?.task.role??'方法';
    check(Pilot.roles.includes(role));
    const current=state.job?.task.role===role?state.job:undefined;
    const keywords=words(data.keywords??current?.keywords),labels=words(data.labels??keywords.slice(0,8));
    check(labels.length<=8,'一次至多提供八个图标主题');
    const p=snapshot(state,role),past=historical(role),defaults=Mix.defaults('field',role);
    const mix={...(p.mix||Mix.recommend({rows:past.map(v=>byId.get(v.id)),votes:past,collection:role},role,defaults)||defaults)};
    const layoutNames={flow:'横排',arc:'弧线',fold:'折返'};
    const layoutsAllowed=Object.keys(layoutNames).filter(k=>!p.avoid.includes(k)&&!p.avoid.includes(layoutNames[k]));
    mix.layout=layoutsAllowed.find(k=>p.prefer.includes(k)||p.prefer.includes(layoutNames[k]))||
      (layoutsAllowed.includes(mix.layout)?mix.layout:layoutsAllowed[0]);
    const ctx={...materialContext(state,role,keywords),font:mix.font,suggest:true,limit:3};
    const find=(axis,terms=keywords)=>assets.rank(axis,{...ctx,keywords:terms}).map(card=>
      ({...assets.describe(axis,card.id),reasons:card.reasons}));
    const recent=ctx.recent.filter(v=>v.axis==='layout');
    const layouts=rank(pools.layout,{role,axis:'layout',primaryOnly:true,keywords,limit:3,
      prefer:p.prefer,avoid:p.avoid,recent,votes:[...past,...p.votes.filter(v=>v.axis==='layout')],
      seen:ctx.recent.filter(v=>!isAsset(v.axis)).map(v=>v.id)}).map(({id,reasons,keywordMatch})=>{
        const r=byId.get(id);
        return {id,reasons,...(keywordMatch?{keywordMatch}:{}),layout:r.layoutHint||r.layout,geometry:globalThis.AtlasMemory.layoutHint(r)};
      });
    return {revision:state.revision,role,layout:mix.layout,layouts,iconStyle:mix.icons,activeScheme:assets.allowedScheme(p.scheme,p)?p.scheme:undefined,
      palettes:find('palette'),fonts:find('font'),icons:labels.map(label=>({label,options:find('icons',[label])}))};
  }
  return {ask,learn,tune,act,status,view,suggest};
}
module.exports={empty,session,facets};
