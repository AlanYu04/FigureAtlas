(() => {
  'use strict';

  // IDs only break ties. Past choices, ranks, batches and free text are not features.
  function shuffleKey(id) {
    let h = 2166136261;
    for (const c of id) h = Math.imul(h ^ c.codePointAt(0),16777619);
    h = Math.imul(h ^ (h >>> 16),0x7feb352d);
    h = Math.imul(h ^ (h >>> 15),0x846ca68b);
    return (h ^ (h >>> 16)) >>> 0;
  }
  const order = (a,b) => a.key-b.key || (a.id<b.id ? -1 : a.id>b.id ? 1 : 0);
  function paper(row) {
    if (row.paperId || row.paperId===0) return 'paper:'+row.paperId;
    const source = String(row.source || '').trim().split('#')[0];
    const arxiv = row.arxiv || source.match(/^https?:\/\/(?:www\.)?arxiv\.org\/(?:abs|pdf)\/([^?#]+)/i)?.[1];
    if (arxiv) return 'arxiv:'+String(arxiv).trim().toLowerCase().replace(/^arxiv:\s*/,'').replace(/(?:v\d+)?(?:\.pdf)?$/,'');
    if (source) return 'url:'+source;
    const title = String(row.title || '').trim().toLowerCase();
    return title && !row.id.startsWith('upload-') ? 'title:'+title : 'id:'+row.id;
  }
  function distinct(rows) {
    const found = new Map();
    for (const row of rows) {
      if (typeof row?.id !== 'string' || !row.id || found.has(row.id)) continue;
      found.set(row.id,{row,id:row.id,paper:paper(row),key:shuffleKey(row.id)});
    }
    return found;
  }

  const labels = {layout:'构图',tone:'色调',chart:'图形',role:'用途',font:'字体',colors:'配色',visual:'墨迹与彩色分布'};
  const weights = {layout:3,tone:2,chart:2,role:1,font:1,colors:3,visual:4};
  const categories = ['layout','tone','chart','role','font'];
  function features(row) {
    const f = {};
    for (const k of categories) {
      const value = k==='role' ? [row.role,row.also].join(',') : String(row[k] || '');
      const tags = value.split(/[、,，;；]/).map(t=>t.trim())
        .filter(t=>t && !/^(?:待核|待标注|未知|未识别|\?)$/.test(t));
      if (tags.length) f[k] = [...new Set(tags)].slice(0,8);
    }
    const colors = String(row.colors || '').split(/[\s,]+/).filter(c=>/^#[\da-f]{6}$/i.test(c));
    if (colors.length) f.colors = colors.slice(0,4).map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
    const v = row.visual;
    if (Array.isArray(v) && v.length===32 && Array.from(v).every(x=>Number.isFinite(x) && x>=0 && x<=1)) f.visual=v;
    return f;
  }

  // Interleave uniform draws with coverage of uncommon, previously unseen features.
  function sample(rows,n=50) {
    const unique = new Map();
    for (const item of [...distinct(rows).values()].sort(order)) {
      if (!unique.has(item.paper)) unique.set(item.paper,item.row);
    }
    const pool = [...unique.values()];
    const count = Math.min(pool.length,Math.max(0,Math.floor(n)));
    if (count===pool.length) return pool;
    const tags = pool.map(row=>{
      const f = features(row);
      const keys = [];
      for (const k of categories) for (const name of f[k] || []) keys.push(k+':'+name);
      if (f.colors) keys.push('c:'+f.colors[0].map(x=>x>>6).join(''));
      if (f.visual) keys.push('v:'+Math.floor(f.visual.reduce((a,b)=>a+b,0)));
      return keys;
    });
    const seen = new Set(), picked = [];
    let next = 0;
    while (picked.length<count) {
      while (!tags[next]) next++;
      let index = next;
      if (picked.length%3===1) {
        let max = 0;
        for (let i=next;i<pool.length;i++) {
          if (!tags[i]) continue;
          let novelty = 0;
          for (const t of tags[i]) if (!seen.has(t)) novelty++;
          if (novelty>max) { index=i; max=novelty; }
        }
      }
      for (const t of tags[index]) seen.add(t);
      tags[index] = null;
      picked.push(pool[index]);
    }
    return picked;
  }

  function paletteMatch(a,b) {
    let sum = 0;
    for (const x of a) {
      let best = Infinity;
      for (const y of b) {
        const d = (x[0]-y[0])**2 + (x[1]-y[1])**2 + (x[2]-y[2])**2;
        if (d<best) best=d;
      }
      sum+=1/(1+best/6400);
    }
    return sum/a.length;
  }
  function similarity(k,a,b) {
    if (k==='colors') return (paletteMatch(a,b)+paletteMatch(b,a))/2;
    if (k==='visual') {
      let d=0;
      for (let i=0;i<32;i++) d+=(a[i]-b[i])**2;
      return 1/(1+d/.32);
    }
    let common=0;
    for (const name of a) if (b.includes(name)) common++;
    return common/(a.length+b.length-common);
  }

  function prepare(rows,votes) {
    const items=distinct(rows), choices=new Map(), papers=new Set();
    for (const v of votes) {
      if (items.has(v?.id) && (v.choice==='keep' || v.choice==='skip')) choices.set(v.id,v.choice);
    }
    const keep=[], skip=[];
    for (const [id,choice] of choices) {
      const item=items.get(id);
      papers.add(item.paper);
      (choice==='keep' ? keep : skip).push(features(item.row));
    }
    const fields=[];
    for (const [k,weight] of Object.entries(weights)) {
      const pos=keep.map(f=>f[k]).filter(Boolean), neg=skip.map(f=>f[k]).filter(Boolean);
      // A missing label is not evidence against that group.
      if ((!pos.length && keep.length) || (!neg.length && skip.length) || !(pos.length+neg.length)) continue;
      const support=Math.min(pos.length || Infinity,neg.length || Infinity);
      fields.push({k,pos,neg,weight:weight*support/(support+2)});
    }
    return {items,papers,fields,kept:keep.length,skipped:skip.length};
  }
  function mean(k,x,examples) {
    let sum=0;
    for (const y of examples) sum+=similarity(k,x,y);
    return examples.length ? sum/examples.length : 0;
  }
  function rank(rows,votes=[]) {
    const {items,papers,fields,kept,skipped}=prepare(rows,votes);
    const scale=fields.reduce((s,x)=>s+x.weight,0) || 1;
    const scores=[];
    for (const item of items.values()) {
      if (papers.has(item.paper)) continue;
      const f=features(item.row), signals=[];
      let total=0, comparable=false;
      for (const {k,pos,neg,weight} of fields) {
        if (!f[k]) continue;
        comparable=true;
        const delta=weight*(mean(k,f[k],pos)-mean(k,f[k],neg));
        total+=delta;
        if (Math.abs(delta)>1e-8) signals.push({k,delta});
      }
      const reasons=signals.sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta)).slice(0,2)
        .map(({k,delta})=>labels[k]+'接近'+(delta>0?'保留':'跳过')+'组');
      if (!reasons.length) reasons.push(!kept && !skipped ? '尚未投票' :
        !comparable ? '缺少可比较的特征' : '没有明显的偏好差异');
      scores.push({...item,comparable,score:Math.round(10000*total/scale)/100 || 0,reasons});
    }
    scores.sort((a,b)=>b.comparable-a.comparable || b.score-a.score || order(a,b));
    const result=[];
    for (const {paper,id,score,reasons} of scores) {
      if (papers.has(paper)) continue;
      papers.add(paper);
      result.push({id,score,reasons});
    }
    return result;
  }

  function profile(rows,votes=[]) {
    const {kept,skipped,fields}=prepare(rows,votes);
    const summary=[];
    if (!kept && !skipped) summary.push('尚未投票，当前顺序不代表个人偏好。');
    else {
      if (!skipped) summary.push('只有保留样本，暂按相似程度排序。');
      if (!kept) summary.push('只有跳过样本，暂时避开相似图片。');
      if (!fields.length) summary.push('缺少可比较的特征，请补充图片或标注。');
      const trends=[];
      for (const {k,pos,neg,weight} of fields) {
        if (!categories.includes(k)) continue;
        const countsByTag = new Map();
        for (const [index,group] of [pos,neg].entries()) {
          for (const tags of group) for (const tag of tags) {
            if (!countsByTag.has(tag)) countsByTag.set(tag,[0,0]);
            countsByTag.get(tag)[index]++;
          }
        }
        for (const [tag,[a,b]] of countsByTag) {
          const delta=a/(pos.length || 1) - b/(neg.length || 1);
          if (!delta) continue;
          const counts=[];
          if (kept) counts.push('保留 '+a+'/'+pos.length);
          if (skipped) counts.push('跳过 '+b+'/'+neg.length);
          trends.push({value:weight*delta,text:labels[k]+'「'+tag+'」 · '+counts.join('，')});
        }
      }
      trends.sort((a,b)=>Math.abs(b.value)-Math.abs(a.value) || b.value-a.value);
      for (const trend of trends.slice(0,3)) summary.push(trend.text);
      if (!trends.length && fields.length) summary.push(fields.some(x=>x.k==='visual'||x.k==='colors') ?
        '按可用的像素或颜色特征比较，暂未发现有区分度的文字标签。' : '已标注的类别暂时看不出偏好差异。');
    }
    return {kept,skipped,summary};
  }
  globalThis.AtlasPreference={sample,rank,profile,paper};
})();
