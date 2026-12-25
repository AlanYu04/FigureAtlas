// Bind once to the persistent viewport. A decision happens on release, never on press.
(() => {
  'use strict';
  function bind(surface,{vote,active}){
    let drag=null,distance=0,lastWheel=-Infinity,latched=false;
    function clearPreview(){
      delete surface.dataset.direction;
      surface.style.removeProperty('--drag');
    }
    function reset(){
      const current=drag;
      drag=null;
      distance=0;
      clearPreview();
      if(current&&surface.hasPointerCapture(current.id))surface.releasePointerCapture(current.id);
      // Keep the trackpad latch across a card change until momentum subsides.
    }
    function horizontal(dx,dy){
      return Math.abs(dx)>1.35*Math.abs(dy);
    }
    surface.addEventListener('pointerdown',e=>{
      if(drag||!e.isPrimary){reset();return;}
      if(e.button!==0||!active())return;
      surface.setPointerCapture(e.pointerId);
      drag={id:e.pointerId,x:e.clientX,y:e.clientY,moved:false};
    });
    surface.addEventListener('pointermove',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const dx=e.clientX-drag.x,dy=e.clientY-drag.y;
      if(!active()||Math.abs(dy)>12&&!horizontal(dx,dy)){reset();return;}
      if(Math.hypot(dx,dy)>9)drag.moved=true;
      if(!drag.moved||Math.abs(dx)<8){clearPreview();return;}
      surface.dataset.direction=dx<0?'keep':'skip';
      surface.style.setProperty('--drag',Math.round(dx*.35)+'px');
    });
    surface.addEventListener('pointerup',e=>{
      if(!drag||drag.id!==e.pointerId)return;
      const {x,y,moved}=drag;
      reset();
      if(!active())return;
      const {left,top,width,height}=surface.getBoundingClientRect();
      const dx=e.clientX-x,dy=e.clientY-y;
      if(!moved&&Math.hypot(dx,dy)<=9){
        if(e.clientX<left||e.clientX>=left+width||e.clientY<top||e.clientY>=top+height)return;
        vote(x<left+width/2?'keep':'skip');
      }else if(horizontal(dx,dy)&&Math.abs(dx)>=Math.min(64,Math.max(32,width*.1))){
        vote(dx<0?'keep':'skip');
      }
    });
    for(const name of ['pointercancel','lostpointercapture']){
      surface.addEventListener(name,e=>{if(drag?.id===e.pointerId)reset();});
    }
    // Ignore the browser's synthetic click after a touch or drag.
    surface.addEventListener('click',e=>{e.preventDefault();e.stopPropagation();},true);
    surface.addEventListener('dragstart',e=>e.preventDefault());
    surface.addEventListener('wheel',e=>{
      if(!active()||e.ctrlKey||!horizontal(e.deltaX,e.deltaY))return;
      e.preventDefault();
      if(e.timeStamp-lastWheel>200){distance=0;latched=false;}
      lastWheel=e.timeStamp;
      if(latched||drag)return;
      const dx=e.deltaX*(e.deltaMode===1?16:e.deltaMode===2?100:1);
      distance=distance*dx<0?dx:distance+dx;
      if(Math.abs(distance)<70)return;
      latched=true;
      // Natural scrolling reports a positive horizontal delta for a leftward swipe.
      vote(distance>0?'keep':'skip');
    },{passive:false});
    return reset;
  }
  globalThis.AtlasBoardGestures={bind};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasBoardGestures;
})();
