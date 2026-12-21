// Recompute from explicit votes on each turn. Never mutate the catalogue or accept a card.
(()=>{
  'use strict';
  if(!globalThis.AtlasPreference&&typeof module!=='undefined')require('./preference');
  const pref=globalThis.AtlasPreference;
  const normalize=s=>String(s||'').normalize('NFKC').toLowerCase()
    .replace(/[^\p{L}\p{N}#]+/gu,' ').trim();

  // Query expansion, not a closed taxonomy. Unknown terms still match catalogue text.
  const aliases=new Map();
  for(const group of [
    ['智能体','agent','agents','agentic'],['多智能体','multi-agent','multi-agents','multiagent','multi agent systems'],
    ['强化学习','reinforcement learning','rl'],['检索','retrieval','retrieve'],['检索增强','rag','retrieval augmented'],
    ['记忆','memory'],['规划','planning','planner'],['推理','reasoning'],['多模态','multimodal','multi-modal'],
    ['方法','method','framework','architecture','架构'],['动机','motivation'],['宣传首图','teaser','宣传'],['实验','experiment','experiments','results','定性实验','定量实验'],
    ['并行','parallel','并行分支'],['循环','loop','cycle'],['分阶段','pipeline','stages'],['层级','hierarchy'],
    ['对照','comparison','对比'],['冷色','cool'],['暖色','warm'],['手写体','手写','Chalkboard SE','handwritten']
  ]){
    const forms=group.map(normalize);
    for(const form of forms)aliases.set(form,forms);
  }
  const contains=(target,key)=>/[\u3400-\u9fff]/u.test(key)?target.includes(key):target.includes(' '+key+' ');
  function terms(input){
    const values=Array.isArray(input)?input:[input];
    const unique=new Map();
    for(const value of values){
      if(typeof value!=='string')continue;
      const label=value.trim().slice(0,80),key=normalize(label);
      if(!key)continue;
      const variants=aliases.get(key)||[key];
      if(!unique.has(variants[0]))unique.set(variants[0],{label,variants});
    }
    return [...unique.values()];
  }
  const matches=(text,list)=>list.filter(({variants})=>variants.some(word=>contains(text,word)));
  const words=(...values)=>' '+normalize(values.join(' '))+' ';

  // Score the image's style separately from its article. The same paper can have several
  // relevant figures, so postpone paper-level de-duplication until all signals are combined.
  // A projected panel arrangement is a search cue only. Never add edges to a drawing.
  const projection=row=>row.layoutHint&&!['未知','待核','待标注','未识别','?'].includes(row.layoutHint)?row.layoutHint:'';
  const axes={layout:['layout','layoutHint','visual','chart'],colors:['colors','tone']};
  function evidence(row,axis){
    const fields=axis?axes[axis]:['layout','visual','chart','colors','tone','font'];
    const result={id:row.id,paperId:row.id};
    for(const field of fields)result[field]=row[field];
    // Namespace the separate hint inside the ranker's private categorical features.
    if(axis!=='colors'&&projection(row))result.layout=[row.layout,'projection:'+projection(row)].join('、');
    return result;
  }
  function facets(row,axis){
    const features=[];
    for(const field of ['layout','layoutHint','tone','chart','font','category']){
      if(axis&&!axes[axis].includes(field))continue;
      const label=normalize(row[field]);
      if(label&&!['待核','未知','待标注','未识别'].includes(label))features.push(field+':'+label);
    }
    if(axis!=='layout'){
      const hex=String(row.colors||'').match(/#[\da-f]{6}/i)?.[0];
      if(hex)features.push('rgb:'+([1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)>>6).join('')));
    }
    if(axis!=='colors'&&Array.isArray(row.visual)&&row.visual.length===32&&row.visual.every(Number.isFinite))
      features.push('ink:'+Math.floor(row.visual.slice(0,16).reduce((a,b)=>a+b,0)));
    return features;
  }
  // Prototype keys group similar kept cards. Other fields still participate in continuous
  // pixel and palette similarity. Unknown attributes must never stand in for a contrast.
  function attributes(tags){
    const first=key=>tags.find(t=>t.startsWith(key+':'));
    return [first('layoutHint')||first('layout')||first('chart'),first('rgb')||first('tone'),first('font')];
  }
  function contrast(a,b){
    if(!a)return '';
    let change='',same=0;
    for(let i=0;i<a.length;i++){
      if(!a[i]&&!b[i])continue;
      if(!a[i]||!b[i])return '';
      if(a[i]===b[i])same++;
      else if(change)return '';
      else change=['构图','配色','字体'][i];
    }
    return same?change:'';
  }
  function primaryRole(value){
    const key=normalize(value);
    return aliases.get(key)?.[0]||key;
  }
  const firstFigure=row=>/^(?:(?:fig(?:ure)?\.?|图)\s*)?0*1(?:\s*(?:[a-z]|\([a-z]\)))?\.?$/i.test(String(row.number||'').trim());
  const experimentCandidate=row=>!firstFigure(row)&&(!row.role||primaryRole(row.role)==='实验');
  const hasSection=row=>row.sectionVerified===true&&Number(row.number)>1&&/^[1-9]\d*(?:\.\d+)*$/.test(row.section)&&parseInt(row.section,10)>=3;
  function rank(rows,{role,keywords=[],prefer=[],avoid=[],votes=[],seen=[],limit=8,axis,recent,primaryOnly}={}){
    if(axis!==undefined&&!Object.hasOwn(axes,axis))throw Error('请选择构图 layout 或配色 colors');
    if(!Number.isSafeInteger(limit)||limit<=0)return [];
    const byId=new Map(),target=primaryRole(role);
    const inScope=v=>v&&(!v.axis||v.axis===(axis||'style'));
    const scoped=votes.filter(v=>inScope(v)&&['keep','skip'].includes(v.choice));
    // Reclassification changes eligibility, not the author's earlier style evidence.
    // These references and their sibling figures are excluded by taken below.
    const referenced=new Set([...seen,...scoped.map(v=>v.id)]);
    for(const row of rows){
      if(typeof row?.id!=='string'||!row.id||byId.has(row.id))continue;
      if(!referenced.has(row.id)){
        if(target==='实验'&&!experimentCandidate(row))continue;
        if(primaryOnly&&target!==primaryRole(row.role))continue;
      }
      byId.set(row.id,row);
    }
    const decisions=new Map();
    for(const v of scoped){
      if(!byId.has(v.id))continue;
      decisions.delete(v.id);
      decisions.set(v.id,v);
    }
    const history=[...decisions.values()],taken=new Set(),known=new Set();
    const remember=f=>f.forEach(tag=>known.add(tag));
    for(const id of [...seen,...decisions.keys()]){
      const row=byId.get(id);
      if(!row)continue;
      taken.add(pref.paper(row));
      remember(facets(row,axis));
    }
    const context=terms(keywords),want=terms(prefer),avoidTerms=terms(avoid);
    const features=Array.from(byId.values(),r=>evidence(r,axis));
    const kept=history.filter(v=>v.choice==='keep'),skipped=history.filter(v=>v.choice==='skip');
    const penalties=new Map(skipped.length?pref.rank(features,skipped).map(h=>[h.id,h]):[]);
    const turns=recent?recent.filter(inScope):history;
    const mode=attrs=>attrs.filter(Boolean).join('|');
    const attributesFor=id=>attributes(facets(byId.get(id)||{},axis));
    const modes=new Set(kept.map(v=>mode(attributesFor(v.id))).filter(Boolean));
    const exposure=new Map();
    const expose=key=>exposure.set(key,(exposure.get(key)||0)+1);
    for(const v of turns)expose(mode(attributesFor(v.id)));
    const anchor=turns.findLast(v=>v.choice==='keep');
    const reference=anchor&&attributesFor(anchor.id);
    const candidates=[];
    for(const hit of pref.rank(features,kept)){
      const row=byId.get(hit.id),paper=pref.paper(row);
      if(taken.has(paper))continue;
      const common=words(row.topics,row.category);
      const relevant=matches(words(common,row.title,row.caption,row.chart,row.layout,projection(row)),context);
      const sameRole=!!target&&target===primaryRole(row.role);
      const body=sameRole&&target==='实验'&&hasSection(row);
      const confidence=row.roleConfidenceBand==='high'?8:row.roleConfidenceBand==='low'?-12:0;
      const style=axis?words(...axes[axis].filter(k=>k!=='visual').map(k=>row[k])):
        words(common,row.layout,projection(row),row.tone,row.chart,row.font,row.colors);
      const liked=matches(style,want),avoided=matches(style,avoidTerms);
      // These are additive ranking points, never a probability or an approval threshold.
      const headline=matches(words(row.title),context);
      const topic=relevant.length?42+14*relevant.length/context.length+
        (headline.length?Math.min(16,10+3*headline.length):0):0;
      const explicit=liked.length?20+10*liked.length/want.length:0;
      const penalty=penalties.get(row.id);
      // Catalogue curation is a small tie-breaker, independent of past author feedback.
      const curated=sameRole&&target==='实验'&&row.featured===true;
      const score=topic+(sameRole?17+confidence:0)+(body?6:0)+(curated?4:0)+explicit-(avoided.length?65:0)+
        hit.score*.24+(penalty?.score||0)*.06;
      const reasons=[];
      if(relevant.length)reasons.push('主题匹配「'+(headline[0]||relevant[0]).label+'」');
      if(sameRole)reasons.push(body?'正文实验':'用途相符');
      if(liked.length)reasons.push('偏好「'+liked[0].label+'」');
      if(curated)reasons.push('图库精选');
      if(avoided.length)reasons.push('降低「'+avoided[0].label+'」的优先级');
      if(hit.score)reasons.push(...hit.reasons);
      if(penalty?.score)reasons.push(...penalty.reasons);
      if(!reasons.length)reasons.push('补充候选');
      const tags=facets(row,axis),attrs=attributes(tags);
      candidates.push({id:row.id,paper,score,reasons,tags,topic,sameRole,
        avoid:avoided.length>0,key:mode(attrs),probe:contrast(reference,attrs)});
    }

    // A direct query can fall back across roles if there are too few distinct primary papers.
    const strict=primaryOnly??(!!target&&new Set(candidates.filter(c=>c.sameRole).map(c=>c.paper)).size>=limit);
    // Imported CSV order is not a chronological sequence of this session's gestures.
    const widen=turns.length>=3&&turns.slice(-3).every(v=>v.choice==='skip');
    const result=[];
    while(result.length<limit){
      const turn=turns.length+result.length+1;
      const explore=widen||turn%4===0||(!kept.length&&turn<=3&&turn>1);
      const rotate=modes.size>1&&turn%4===2;
      // A rare layout from another subject should not leapfrog a close topical match.
      const eligible=item=>!taken.has(item.paper)&&(!strict||item.sameRole);
      const onTopic=candidates.some(item=>eligible(item)&&item.topic);
      const relevant=item=>eligible(item)&&(!onTopic||item.topic);
      const onRole=candidates.some(item=>relevant(item)&&item.sameRole);
      const canExplore=item=>!item.avoid&&(!onRole||item.sameRole);
      let minViews=Infinity,maxViews=0;
      if(rotate)for(const item of candidates){
        if(!relevant(item)||!canExplore(item)||!modes.has(item.key))continue;
        const views=exposure.get(item.key)||0;
        minViews=Math.min(minViews,views);
        maxViews=Math.max(maxViews,views);
      }
      let best,points=-Infinity,reason='';
      for(const item of candidates){
        if(!relevant(item))continue;
        let extra=0,why='';
        if(canExplore(item)){
          if(explore){
            const novel=item.tags.filter(tag=>!known.has(tag)).length;
            if(novel){
              extra=(widen?55:38)*novel/item.tags.length;
              why=widen?'连续跳过，扩大探索范围':'探索未看过的样式';
              if(!widen&&item.probe){
                extra=44;
                why='探索相似参考中的'+item.probe+'变化';
              }
            }
          }else if(minViews<maxViews&&modes.has(item.key)&&(exposure.get(item.key)||0)===minViews){
            // On rotation slots outweigh the full positive similarity span (24 pts).
            extra=26;
            why='尝试另一种已选组合';
          }
        }
        if(item.score+extra>points){
          best=item;points=item.score+extra;reason=why;
        }
      }
      if(!best)break;
      taken.add(best.paper);remember(best.tags);expose(best.key);
      const reasons=reason?[reason,...best.reasons]:best.reasons;
      result.push({id:best.id,score:Math.round(points*100)/100,reasons,explore:!!reason});
    }
    return result;
  }
  globalThis.AtlasRecommend={rank,projection,primaryRole,experimentCandidate};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasRecommend;
})();
