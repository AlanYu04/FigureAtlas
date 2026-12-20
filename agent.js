// Tiny, finite-horizon edit environment. Bits 1, 2, 4 are palette, corners, stroke.
// Only the simulator and evaluator see target. The live policy sees a history summary.
(() => {
  'use strict';
  const cost = 0.45;
  const count = [0,1,1,2,1,2,2,3];
  const names = ['配色','圆角','线宽'];
  const label = mask => names.filter((_,i) => mask & (1<<i)).join(' + ') || '停止';
  const priors = {
    aligned: [32,4,3,5,6,3,7,40],
    independent: [1,1,1,1,1,1,1,1],
    shifted: [4,32,5,3,3,6,40,7],
  };
  // All targets for which toggling the proposed subset is an improvement on every bit.
  const good = Array.from({length:8}, (_,look) =>
    Array.from({length:8}, (_,action) => {
      let bits=0;
      for(let t=0;t<8;t++) if(((look^t)&action)===action) bits |= 1<<t;
      return bits;
    }));
  function start(initial=0, lock=0, left=3) {
    if (![initial,lock,left].every(Number.isInteger) || initial<0 || initial>7 ||
        lock<0 || lock>7 || left<0 || left>3) throw Error('无效的起始状态');
    return {initial,look:initial,lock,left,possible:255};
  }
  function actions(s) {
    const valid=[0];
    if (s.left) {
      for (let a=1;a<=7;a++) {
        if (!(s.lock&a) && (s.possible & good[s.look][a])) valid.push(a);
      }
    }
    return valid;
  }
  function step(s,a,yes) {
    if (a===0) return {...s,left:0};
    if(!Number.isInteger(a)||a<1||a>7||!s.left||(a&s.lock)) throw Error('不可执行的修改');
    const matches=good[s.look][a];
    if(!(matches&s.possible)) throw Error('该提案已被排除');
    const possible=s.possible & (yes ? matches : ~matches);
    // A human can change their mind. End a contradictory session instead of guessing.
    return {...s,look:yes ? s.look^a : s.look,left:possible ? s.left-1 : 0,possible};
  }
  const accepts=(s,a,t)=>Boolean(good[s.look][a] & (1<<t));
  const reward=(a,yes)=>a ? (yes ? count[a] : 0)-cost : 0;
  const key=s=>(((s.possible*8+s.look)*8+s.lock)*4+s.left);
  function rng(seed) {
    let x=seed>>>0;
    return () => {
      x=(Math.imul(x,1664525)+1013904223)>>>0;
      return x/4294967296;
    };
  }
  function sample(random,prior=priors.aligned) {
    const initial=Math.floor(random()*8);
    const lock=random()<0.65 ? 0 : 1+Math.floor(random()*6);
    let r=random()*prior.reduce((a,b)=>a+b,0), target=0;
    while(target<7 && (r-=prior[target])>=0) target++;
    return {initial,lock,target};
  }
  function model(gamma) {
    const table=new Map();
    const blank = new Float64Array(8);
    const values=s=>table.get(key(s))?.q || blank;
    function choose(s) {
      const q=values(s);
      let best=0;
      for(const a of actions(s)) if(q[a]>q[best])best=a;
      return best;
    }
    function update(s,a,yes,rate) {
      const next=step(s,a,yes);
      if(!a)return next;
      const k=key(s);
      if(!table.has(k)) table.set(k,{q:new Float64Array(8),n:new Uint32Array(8)});
      const {q,n}=table.get(k);
      const alpha=rate ?? Math.pow(++n[a],-0.65);
      // Q learning: stopping has value zero, no bootstrap after step 3.
      const future=next.left ? values(next)[choose(next)] : 0;
      q[a]+=alpha*(reward(a,yes)+gamma*future-q[a]);
      return next;
    }
    return {table,values,choose,update};
  }
  function train(seed=17,episodes=60000,gamma=1,prior=priors.aligned) {
    const random=rng(seed),policy=model(gamma);
    for(let i=0;i<episodes;i++) {
      const {initial,lock,target}=sample(random,prior);
      let s=start(initial,lock);
      const epsilon=0.65-0.5*i/episodes;
      while(s.left) {
        const valid=actions(s);
        if(valid.length===1)break;
        const a=random()<epsilon ? valid[1+Math.floor(random()*(valid.length-1))] : policy.choose(s);
        if(!a)break;
        s=policy.update(s,a,accepts(s,a,target));
      }
    }
    return policy;
  }
  function exportTable(policy) {
    return Object.fromEntries([...policy.table].map(([k,{q}])=>[k,Array.from(q)]));
  }
  // Costs, priors, palette definitions and train/eval seeds are shared with the UI.
  function theme(look) {
    const [primary,accent]=look&1 ? ['#55448c','#b44623'] : ['#184876','#087966'];
    return {primary,accent,radius:look&2 ? 0 : 12,weight:look&4 ? 3.5 : 1.7};
  }
  globalThis.AtlasAgent={start,actions,step,accepts,reward,key,train,exportTable,
    cost,count,label,names,priors,rng,sample,theme};
})();
