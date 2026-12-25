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
    ['工具调用','tool calling','tool call','tool calls','tool use'],['机器人','robot','robots','robotics'],
    ['语言模型','llm','llms','language model','language models'],['扩散','diffusion'],
    ['柱状图','条形图','bar chart','bar charts','bar plot','bar plots'],
    ['折线图','line plot','line plots','line chart','line charts'],
    ['散点图','scatter plot','scatter plots','scatterplot'],['雷达图','radar chart','radar plot'],
    ['热力图','热图','heatmap','heatmaps','heat map'],['环形图','donut chart','doughnut chart'],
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
  function topicHits(row,context){
    if(!context.length)return [];
    // Avoid joining a title ending in “tool” to a caption starting with “calling”.
    const fields=[row.topics,row.category,row.title,row.caption,row.chart,row.layout,projection(row)];
    return matches(fields.flat().filter(Boolean).map(field=>words(field)).join('\n'),context);
  }
  function keywordReason({matched,missing}){
    const summary=matched.slice(0,3).join('、')+(matched.length>3?'…':'');
    if(!matched.length)return '关键词未命中，补充参考';
    if(!missing.length)return '主题匹配「'+summary+'」';
    return '命中 '+matched.length+'/'+(matched.length+missing.length)+' 个关键词「'+summary+'」';
  }
  // Annotate an existing card without changing the score or the reasons it was selected.
  function annotate(card,context,hits){
    const {keywordMatch:old,...out}=card;
    const previous=old&&keywordReason(old);
    const reasons=card.reasons.filter(r=>previous?r!==previous:!r.startsWith('主题匹配「'));
    if(context.length){
      out.keywordMatch={matched:hits.map(t=>t.label),missing:context.filter(t=>!hits.includes(t)).map(t=>t.label)};
      reasons.unshift(keywordReason(out.keywordMatch));
    }
    out.reasons=reasons.length?reasons:['补充候选'];
    return out;
  }
  function refreshKeywords(card,row,keywords){
    const context=terms(keywords);
    return annotate(card,context,topicHits(row,context));
  }
  const axes={layout:['layout','layoutHint','visual','chart'],colors:['colors','tone']};
  // Each neighbour is one actual decision. Joint matches keep a cool grid and
  // a warm loop distinct, even when every attribute occurs equally often.
  const dimensions=[
    ['layout','构图',3],['layoutHint','分区',2],['chart','图形',2],
    ['tone','色调',1],['font','字体',1],['colors','配色',4],['visual','图面密度',5]
  ];
  const linear=Array.from({length:256},(_,i)=>{
    const c=i/255;
    return c<=.04045?c/12.92:((c+.055)/1.055)**2.4;
  });
  function oklab(hex){
    const [r,g,b]=[1,3,5].map(i=>linear[parseInt(hex.slice(i,i+2),16)]);
    const l=Math.cbrt(.412221*r+.536333*g+.051446*b);
    const m=Math.cbrt(.211903*r+.680700*g+.107397*b);
    const s=Math.cbrt(.088302*r+.281719*g+.629979*b);
    return [.210454*l+.793618*m-.004072*s,1.977998*l-2.428592*m+.450594*s,
      .025904*l+.782772*m-.808676*s];
  }
  function nearestColors(a,b){
    let sum=0;
    for(const x of a){
      let d=Infinity;
      for(const y of b)d=Math.min(d,(x[0]-y[0])**2+(x[1]-y[1])**2+(x[2]-y[2])**2);
      sum+=1/(1+d/.0144);
    }
    return sum/a.length;
  }
  function descriptor(row,fields,axis){
    return fields.map(([key])=>{
      const value=row[key];
      if(key==='visual'){
        if(!Array.isArray(value)||value.length!==32)return;
        // The second half measures chroma, which layout-only votes cannot authorize.
        const ink=axis==='layout'?value.slice(0,16):value;
        return Array.from(ink).every(v=>Number.isFinite(v)&&v>=0&&v<=1)?ink:undefined;
      }
      const items=String(value||'').split(key==='colors'?/[\s,、]+/:/[、,，;；]/)
        .map(v=>v.trim()).filter(v=>v&&!/^(?:未知|待核|待标注|未识别|\?)$/.test(v));
      const unique=[...new Set(items)].slice(0,8);
      const result=key==='colors'?unique.filter(v=>/^#[0-9a-f]{6}$/i.test(v)).map(oklab):unique;
      return result.length?result:undefined;
    });
  }
  function similarity(key,a,b){
    if(key==='colors')return (nearestColors(a,b)+nearestColors(b,a))/2;
    if(key==='visual'){
      let d=0;
      for(let i=0;i<a.length;i++)d+=(a[i]-b[i])**2;
      return 1/(1+d/(.01*a.length));
    }
    let overlap=0;
    for(const x of a)if(b.includes(x))overlap++;
    return overlap/(a.length+b.length-overlap);
  }

  // Compatibility path for sparse votes and explicit control comparisons.
  function average(byId,kept,skipped,axis){
    const features=Array.from(byId.values(),row=>{
      const out={id:row.id,paperId:row.id};
      for(const k of axis?axes[axis]:['layout','visual','chart','colors','tone','font'])out[k]=row[k];
      if(axis!=='colors'&&projection(row))out.layout=[row.layout,'projection:'+projection(row)].join('、');
      if(axis==='layout'&&Array.isArray(out.visual)&&out.visual.length===32)
        out.visual=out.visual.slice(0,16).concat(Array(16).fill(0));
      return out;
    });
    const penalties=new Map(skipped.length?pref.rank(features,skipped).map(h=>[h.id,h]):[]);
    return pref.rank(features,kept).map(h=>{
      const penalty=penalties.get(h.id),reasons=[];
      if(h.score)reasons.push(...h.reasons);
      if(penalty?.score)reasons.push(...penalty.reasons);
      return {id:h.id,score:h.score*.24+(penalty?.score||0)*.06,reasons};
    });
  }

  function affinity(byId,history,axis){
    const fields=dimensions.filter(([k])=>!axis||axes[axis].includes(k));
    const examples=history.map(v=>({choice:v.choice,values:descriptor(byId.get(v.id),fields,axis)}))
      .filter(r=>r.values.some(Boolean));
    if(!examples.length)return ()=>({score:0,reasons:[],conflict:false});
    // Very sparse annotations should not outweigh measurements shared by many votes.
    const weights=fields.map(([, ,weight],i)=>{
      const n=examples.reduce((s,r)=>s+Number(!!r.values[i]),0);
      return weight*n/(n+2);
    });
    const scale=weights.reduce((a,b)=>a+b,0);
    const empty=()=>({peak:0,second:0,sum:0,n:0,reason:'',matches:0});
    // The nearest two keep a minority style visible. The mean limits the impact
    // of a single exceptional vote. A long run of skips cannot swamp a small group.
    const value=g=>!g.n?0:.4*g.sum/g.n+.6*(g.peak+g.second)/Math.min(2,g.n);
    return row=>{
      const x=descriptor(row,fields,axis),positive=empty(),negative=empty();
      for(const ex of examples){
        let total=0,best=0,label='',matches=0;
        for(let i=0;i<fields.length;i++){
          if(!x[i]||!ex.values[i])continue;
          const sim=similarity(fields[i][0],x[i],ex.values[i]);
          const contribution=weights[i]*sim;
          total+=contribution;
          if(sim>.6)matches++;
          if(contribution>best){best=contribution;label=fields[i][1];}
        }
        const g=ex.choice==='keep'?positive:negative,score=total/scale;
        g.n++;g.sum+=score;
        if(score>g.peak){
          g.second=g.peak;g.peak=score;g.reason=label;g.matches=matches;
        }else if(score>g.second)g.second=score;
      }
      const pos=value(positive),neg=value(negative),reasons=[];
      if(pos>0)reasons.push(positive.reason+'接近保留组'+(positive.matches>=2?'，多项特征组合相近':''));
      if(neg>0)reasons.push(negative.reason+'接近跳过组');
      const conflict=Math.min(positive.peak,negative.peak)>.65&&Math.abs(positive.peak-negative.peak)<.12;
      // A skip in isolation is ambiguous. As both groups accumulate, compare
      // them symmetrically to discount styles prevalent throughout the library.
      const balance=Math.min(1,Math.max(0,Math.min(positive.n,negative.n)-1)/4);
      return {score:(24-12*balance)*pos-(6+6*balance)*neg,reasons,conflict};
    };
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
  function rank(rows,{role,keywords=[],prefer=[],avoid=[],votes=[],seen=[],limit=8,axis,recent,primaryOnly,strategy='auto'}={}){
    if(!['auto','average','neighbors'].includes(strategy))throw Error('Unknown ranking strategy');
    if(axis!==undefined&&!Object.hasOwn(axes,axis))throw Error('请选择构图 layout 或配色 colors');
    if(!Number.isSafeInteger(limit)||limit<=0)return [];
    const byId=new Map(),target=primaryRole(role);
    const inScope=v=>v&&!v.auto&&!v.parts?.length&&!String(v.scope||'').trim()&&(!target||!v.role||primaryRole(v.role)===target)&&
      (!v.axis||v.axis===(axis||'style'));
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
    const kept=history.filter(v=>v.choice==='keep');
    const skipped=history.filter(v=>v.choice==='skip');
    const joint=strategy==='neighbors'||(strategy==='auto'&&Math.min(kept.length,skipped.length)>=3);
    const predict=joint&&affinity(byId,history,axis);
    const turns=recent?recent.filter(v=>inScope(v)&&['keep','skip'].includes(v.choice)):history;
    const mode=attrs=>attrs.filter(Boolean).join('|');
    const attributesFor=id=>attributes(facets(byId.get(id)||{},axis));
    const modes=new Set(kept.map(v=>mode(attributesFor(v.id))).filter(Boolean));
    const exposure=new Map();
    const expose=key=>exposure.set(key,(exposure.get(key)||0)+1);
    for(const v of turns)expose(mode(attributesFor(v.id)));
    const anchor=turns.findLast(v=>v.choice==='keep');
    const reference=anchor&&attributesFor(anchor.id);
    const candidates=[];
    // Reuse the deterministic cold-start tie order without collapsing sibling figures.
    const order=joint?pref.rank(Array.from(byId.keys(),id=>({id,paperId:id}))):average(byId,kept,skipped,axis);
    for(const entry of order){
      const {id}=entry;
      const row=byId.get(id),paper=pref.paper(row);
      if(taken.has(paper))continue;
      const common=words(row.topics,row.category);
      const relevant=topicHits(row,context);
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
      const hit=joint?predict(row):entry;
      // Catalogue curation is a small tie-breaker, independent of past author feedback.
      const curated=sameRole&&target==='实验'&&row.featured===true;
      const score=topic+(sameRole?17+confidence:0)+(body?6:0)+(curated?4:0)+explicit-(avoided.length?65:0)+
        hit.score;
      const reasons=[];
      if(sameRole)reasons.push(body?'正文实验':'用途相符');
      if(liked.length)reasons.push('偏好「'+liked[0].label+'」');
      if(curated)reasons.push('图库精选');
      if(avoided.length)reasons.push('降低「'+avoided[0].label+'」的优先级');
      reasons.push(...hit.reasons);
      const tags=facets(row,axis),attrs=attributes(tags);
      candidates.push({id:row.id,paper,score,reasons,tags,matched:relevant,sameRole,
        avoid:avoided.length>0,conflict:hit.conflict,key:mode(attrs),probe:contrast(reference,attrs)});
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
      // Exhaust the best available keyword coverage before exploring looser matches.
      // An avoided style never displaces an otherwise suitable partial match.
      let coverage=0,allowedCoverage=0;
      for(const item of candidates)if(eligible(item)){
        coverage=Math.max(coverage,item.matched.length);
        if(!item.avoid)allowedCoverage=Math.max(allowedCoverage,item.matched.length);
      }
      const relevant=item=>eligible(item)&&(allowedCoverage
        ?!item.avoid&&item.matched.length===allowedCoverage
        :item.matched.length===coverage);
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
            if(!widen&&turns.length&&item.conflict){
              extra=12;why='保留和跳过记录有分歧，探索相近样式';
            }
            if(novel){
              extra=(widen?55:38)*novel/item.tags.length;
              why=widen?'连续跳过，扩大探索范围':'探索未看过的样式';
              if(!widen&&item.probe){
                extra=44;
                why='探索相似参考中的'+item.probe+'变化';
              }
            }
          }else if(minViews<maxViews&&modes.has(item.key)&&(exposure.get(item.key)||0)===minViews){
            // On rotation slots outweigh the full similarity span (at most 30 pts).
            extra=joint?31:26;
            why='尝试另一种已选组合';
          }
        }
        if(item.score+extra>points){
          best=item;points=item.score+extra;reason=why;
        }
      }
      if(!best)break;
      taken.add(best.paper);remember(best.tags);expose(best.key);
      const entry=annotate({id:best.id,score:Math.round(points*100)/100,reasons:best.reasons,explore:!!reason},context,best.matched);
      if(reason)entry.reasons.unshift(reason);
      result.push(entry);
    }
    return result;
  }
  globalThis.AtlasRecommend={rank,refreshKeywords,oklab,projection,primaryRole,experimentCandidate};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasRecommend;
})();
