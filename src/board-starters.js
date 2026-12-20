(() => {
  'use strict';
  const tips={
    field:'圆润手写体和描边插图，适合讲清一个过程。',
    press:'衬线字和版画纹理，适合印刷阅读。',
    studio:'无衬线字和轴测图形，适合拆解模块与图层。'
  };
  function recommend(list,score){
    // Style IDs can also be art IDs. Exclude topic boosts when comparing fonts and palettes.
    const scores=score(list.map(item=>({...item,topics:[]})));
    // Keep the catalogue order on a tie. A zero score means no matching evidence.
    let best=0;
    list.forEach(({id},i)=>{
      if((scores.get(id)?.score||0)>(scores.get(list[best].id)?.score||0))best=i;
    });
    return {best,reason:scores.get(list[best].id)?.reason};
  }
  function bind(author,assets,key){
    const $=id=>document.getElementById(id),dialog=$('starters'),image=$('starter-art');
    const list=globalThis.AtlasStarter.list;
    let current=0;
    const buttons=list.map(({name},i)=>{
      const button=document.createElement('button');
      button.textContent=name;
      button.onclick=()=>show(i);
      $('starter-tabs').append(button);
      return button;
    });
    function show(i){
      current=(i+list.length)%list.length;
      const {id,name,font,colors}=list[current];
      buttons.forEach((button,j)=>button.setAttribute('aria-pressed',String(j===current)));
      image.alt='FigureAtlas 架构图 · '+name;
      image.src=assets[id]||'samples/styles/'+id+'.svg';
      $('starter-tip').textContent=tips[id];
      $('starter-font').textContent=font;
      $('starter-swatches').replaceChildren(...colors.map(c=>{
        const dot=document.createElement('span');
        dot.title=c;
        dot.style.backgroundColor=c;
        return dot;
      }));
    }
    function open(){
      const {best,reason}=recommend(list,author.scores);
      const {name}=list[best];
      const role=$('purpose').value;
      $('starter-reason').textContent='首推'+name+' · '+(reason?role+' · '+reason:'适合初次试画');
      $('starter-task').textContent=role+' · '+($('brief').value.trim()||'请先在清单里填写任务');
      $('starter-save').disabled=!$('brief').value.trim();
      show(best);
      dialog.showModal();
    }
    $('starter-zoom').onclick=()=>{
      $('q-heading').textContent=image.alt;
      const enlarged=new Image();
      enlarged.alt=image.alt;
      enlarged.src=image.src;
      $('q-scroll').replaceChildren(enlarged);
      $('q-dialog').showModal();
      $('q-scroll').scrollTo(0,0);
    };
    $('starter-save').onclick=()=>{
      const task={brief:$('brief').value,role:$('purpose').value,starter:list[current].id};
      const a=document.createElement('a');
      a.href=URL.createObjectURL(new Blob([JSON.stringify(task,null,2)],{type:'application/json'}));
      a.download='FigureAtlas-task.json';
      a.click();
      setTimeout(()=>URL.revokeObjectURL(a.href),5000);
    };
    dialog.onkeydown=e=>{
      if(e.isComposing||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey||!['ArrowLeft','ArrowRight'].includes(e.key))return;
      e.preventDefault();
      show(current+(e.key==='ArrowLeft'?-1:1));
      buttons[current].focus({preventScroll:true});
    };
    const mix=globalThis.AtlasBoardMix.bind(author,key,id=>show(list.findIndex(o=>o.id===id)));
    $('starter-custom').onclick=()=>mix(list[current].id);
    $('mx-back').onclick=()=>$('mixer').close();
    $('starter-open').onclick=open;
    $('starter-open').disabled=false;
    const followLink=()=>{
      const view=location.hash||(document.body.dataset.start==='mix'?'#mix':'');
      if(!['#styles','#mix'].includes(view)||document.querySelector('dialog[open]'))return;
      open();
      if(view==='#mix')mix(list[current].id);
    };
    window.addEventListener('hashchange',followLink);
    followLink();
  }
  globalThis.AtlasBoardStarters={bind,recommend};
})();
