// A record can be proposed for several uses. A manual decision belongs to one collection.
(() => {
  'use strict';
  const names={motivation:'动机',teaser:'宣传首图',method:'方法',experiment:'实验'};
  const keys=Object.keys(names);
  const goals=[50,75,100];
  function role(value){
    switch(String(value||'').trim().toLowerCase()){
      case '动机':case 'motivation':return 'motivation';
      case '宣传首图':case '宣传':case 'teaser':return 'teaser';
      case '方法':case 'method':return 'method';
      case '实验':case '定量实验':case '定性实验':case 'experiment':case 'experiments':return 'experiment';
      default:return '';
    }
  }
  function assigned(row){
    return role(row.collection)||role(row.role);
  }
  function positive(value){
    if(typeof value==='string'&&/^\d+$/.test(value.trim()))value=Number(value);
    return Number.isSafeInteger(value)&&value>0?value:0;
  }
  function bodySection(row){
    if(row.sectionVerified===false)return '';
    const dotted=row.sectionVerified===true&&typeof row.section==='string'&&/^[1-9]\d*(?:\.\d+)+$/.test(row.section);
    const section=positive(dotted?row.section.split('.')[0]:row.section);
    return section>=3&&positive(row.number)>1&&positive(row.page)>=4&&role(row.role)==='experiment'
      ?String(section):'';
  }
  function inMode(row,key,mode){
    if(key!=='experiment'||!mode)return true;
    const section=bodySection(row);
    if(mode==='five')return section==='5';
    if(mode==='body')return !!section;
    return mode==='legacy'&&!section;
  }
  function bodyMode(key,mode){
    return key==='experiment'&&(mode==='body'||mode==='five');
  }
  function unit(row,body){
    const paper=AtlasPreference.paper(row);
    return body?JSON.stringify([paper,positive(row.number)]):paper;
  }
  function level(row,key,allowUnknown){
    if(role(row.role)===key)return 0;
    const secondary=String(row.also||'').split(/[、,，;；]/).map(role);
    if(secondary.includes(key))return 1;
    if(key==='experiment'&&String(row.chart||'').trim()&&!['待核','未知','?'].includes(row.chart))return 2;
    if(allowUnknown&&!role(row.role)&&!secondary.some(Boolean)&&!row.chart)return 3;
    return -1;
  }
  const reason=['主用途','兼有该用途','含图表，需核实','用途待确认'];
  function summary(all){
    const counts={kept:0,skipped:0,other:0,papers:0};
    const papers=new Set();
    for(const key of keys)counts[key]=0;
    for(const r of all){
      if(r.decision==='keep'){
        counts.kept++;
        papers.add(AtlasPreference.paper(r));
        counts[assigned(r)||'other']++;
      }else if(r.decision==='skip')counts.skipped++;
    }
    counts.papers=papers.size;
    return counts;
  }
  function scope(all,key,allowUnknown,mode=''){
    if(!keys.includes(key))throw Error('未知用途');
    return all.filter(r=>r.decision?
      (r.decision==='keep'||r.decision==='skip')&&assigned(r)===key:
      level(r,key,allowUnknown)>=0&&inMode(r,key,mode));
  }
  const votes=rows=>rows.filter(r=>r.decision==='keep'||r.decision==='skip')
    .map(r=>({id:r.id,choice:r.decision}));
  function bodyCandidates(rows,later){
    const hidden=new Set(later);
    const seen=new Set(rows.filter(r=>r.decision||hidden.has(r.id)).map(r=>unit(r,true)));
    return rows.filter(r=>{
      const id=unit(r,true);
      if(!bodySection(r)||seen.has(id))return false;
      seen.add(id);
      return true;
    });
  }
  function shortlist(rows,key,later,mode=''){
    const P=AtlasPreference;
    const hidden=new Set(later);
    const body=bodyMode(key,mode);
    const known=rows.filter(r=>r.decision);
    const log=votes(known);
    const excluded=new Set(known.map(P.paper));
    const seen=new Set(known.map(P.paper));
    // Rank one candidate per paper at a time. Keep feedback features, but prevent
    // rank() from excluding other figures in a paper that was already reviewed.
    const training=body?known.map(r=>({...r,paperId:'reviewed:'+r.id})):known;
    const groups=[[],[],[],[],[]];
    for(const r of body?bodyCandidates(rows,later):rows){
      if(!inMode(r,key,mode)||(!body&&(r.decision||hidden.has(r.id)||excluded.has(P.paper(r)))))continue;
      if(body){
        const priority=(bodySection(r)==='5'?0:2)+(seen.has(P.paper(r))?1:0);
        groups[priority].push(r);
        continue;
      }
      const k=level(r,key,true);
      if(k<0)continue;
      const reserve=key!=='experiment'&&level(r,'experiment',false)>=0;
      groups[reserve?4:k].push(r);
    }
    const selected=[],papers=new Set();
    for(const group of groups){
      if(!group.length)continue;
      const set=group.filter(r=>!papers.has(P.paper(r)));
      const byId=new Map(set.map(r=>[r.id,r]));
      const ranked=log.length?P.rank([...training,...set],log).map(h=>byId.get(h.id)):P.sample(set,10);
      // Show some less common styles as well as the closest candidates.
      const head=ranked.slice(0,8);
      const batch=head.concat(P.sample(ranked.slice(8),2));
      for(const r of batch){
        const paper=P.paper(r);
        if(papers.has(paper))continue;
        selected.push(r.id);
        papers.add(paper);
        if(selected.length===10)return selected;
      }
      // Refill this tier before offering other chapters or previously seen papers.
      if(body&&selected.length)break;
    }
    return selected;
  }
  function open(book,all,key,allowUnknown,mode=''){
    const track=book.tracks[key]??={goal:50,history:[],queue:[],later:[]};
    if(key!=='experiment')mode='';
    if((track.mode||'')!==mode)track.queue=[];
    track.mode=mode;
    const body=bodyMode(key,mode);
    const rows=scope(all,key,allowUnknown,mode);
    const byId=new Map(rows.map(r=>[r.id,r]));
    const unseen=id=>byId.has(id)&&!byId.get(id).decision;
    track.key=key;
    // A decision in another group can be undone later. Keep deferrals dormant until then.
    track.history=track.history.filter(v=>v.choice==='later'||
      (byId.get(v.id)?.collection===names[key]&&byId.get(v.id).decision===v.choice));
    track.later=track.history.filter(v=>v.choice==='later'&&unseen(v.id)).map(v=>v.id);
    if(mode){
      const deferred=new Set(track.history.filter(v=>v.choice==='later').map(v=>v.id));
      track.undoableLater=all.filter(r=>!r.decision&&deferred.has(r.id)&&level(r,key,allowUnknown)>=0).map(r=>r.id);
    }else delete track.undoableLater;
    const postponed=new Set(track.later);
    const used=new Set(rows.filter(r=>r.decision).map(r=>unit(r,body)));
    track.queue=track.queue.filter(id=>unseen(id)&&!postponed.has(id)&&!used.has(unit(byId.get(id),body)));
    const done=summary(rows).kept>=track.goal;
    if(!done&&!track.queue.length)track.queue=shortlist(rows,key,track.later,mode);
    return {rows,track,done};
  }
  function select(track,key,row,choice){
    if(!['keep','skip','later'].includes(choice)||row.decision||track.queue[0]!==row.id)return false;
    track.queue.shift();
    track.history.push({id:row.id,choice});
    if(choice==='later'){track.later.push(row.id);track.undoableLater?.push(row.id);}
    else{row.decision=choice;row.collection=names[key];}
    return true;
  }
  function undoIndex(track){
    return track.history.findLastIndex(v=>v.choice!=='later'||(track.undoableLater||track.later).includes(v.id));
  }
  function undo(track,byId){
    const i=undoIndex(track);
    if(i<0)return;
    const last=track.history[i];
    const row=byId.get(last.id);
    if(!row)return;
    if(last.choice==='later'){
      if(row.decision)return;
      track.later=track.later.filter(id=>id!==row.id);
      if(track.undoableLater)track.undoableLater=track.undoableLater.filter(id=>id!==row.id);
    }
    else{
      if(row.decision!==last.choice||row.collection!==names[track.key])return;
      row.decision='';delete row.collection;
    }
    track.history.splice(i,1);
    track.queue=[row.id,...track.queue.filter(id=>id!==row.id)];
    return row;
  }
  globalThis.AtlasGroups={names,keys,goals,assigned,bodySection,bodyCandidates,unit,level,reason,summary,scope,votes,shortlist,open,select,undoIndex,undo};
})();
