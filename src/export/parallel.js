// In a fork the middle steps are peers. Changing layout never changes those edges.
(()=>{
  'use strict';
  const ink={field:'#182E32',press:'#362631',studio:'#202B44'};
  function draw(story,style,layout){
    const {title,steps}=story,n=steps.length,branches=n-2;
    if(![4,5].includes(n)||!['arc','flow','fold'].includes(layout))throw Error('并行图需要起点、2–3 个并行步骤和终点');
    const S=globalThis.AtlasScene,{frame,span}=globalThis.AtlasCompose;
    const kind=style.starter||'field',palette=style.palette||kind;
    if(!Object.hasOwn(ink,kind)||!Object.hasOwn(ink,palette))throw Error('请检查图标和配色');
    const paper=style.scheme?.background??'#FFFFFF',dark=style.scheme?.text??ink[palette],colors=style.colors?.length?style.colors:['#075F5B','#26558A','#AD4523','#F3B64A'];
    const compact=style.density==='compact',vertical=layout==='fold',arc=layout==='arc';
    const top=style.title==='hide'?0:106;
    const h=(vertical?830:arc?branches*295:branches*247)+(compact?0:80);
    const b=S.canvas(title,1600,top+h),{scene,rect,oval,path,group,text}=b;
    scene.font=style.font||'Arial';
    rect('Paper',0,0,1600,h+top,paper);
    function caption(id,value,x,y,w,size,strong,align='center'){
      const fontSize=Math.min(size,Math.floor(w/span(value)));
      text(id,value,align==='center'?x-w/2:x,y-fontSize*.61,w,fontSize,dark,strong,align);
    }
    if(top)caption('Title',title,800,58,1480,57,true);
    const middle=top+h/2,space=h/branches;
    const nodes=steps.map((step,i)=>{
      const edge=i===0||i===n-1;
      if(vertical){
        if(edge){
          const line=Math.max(span(step.label)*40,step.detail?span(step.detail)*29:0);
          const w=Math.min(645,Math.ceil(line)+4);
          return {x:800-(w+32)/2,y:top+(i===0?115:h-115),r:88,inline:true,w};
        }
        return {x:76+(i-.5)*1448/branches,y:middle-38,r:compact?94:86,w:1448/branches-20};
      }
      if(edge)return {x:i===0?205:1395,y:middle-42,r:compact?135:118,w:380};
      const y=top+space*(i-.5);
      if(arc)return {x:800,y:y-44,r:compact?79:73,w:532};
      return {x:603,y,r:compact?88:75,inline:true,w:403};
    });
    const pt=(x,y)=>S.round(x)+' '+S.round(y);
    function route(id,x1,y1,x2,y2,head=true){
      const x=(x1+x2)/2,y=(y1+y2)/2;
      const d=vertical?' C '+pt(x1,y)+' '+pt(x2,y)+' '+pt(x2,y2)
        :arc?' C '+pt(x+62,y1)+' '+pt(x-62,y2)+' '+pt(x2,y2)
        :' L '+pt(x,y1)+' L '+pt(x,y2)+' L '+pt(x2,y2);
      path('Connector '+id,'M '+pt(x1,y1)+d,'none',dark,5.5);
      if(!head)return;
      const side=sign=>vertical?pt(x2+sign*10,y2-20):pt(x2-20,y2+sign*10);
      path('Arrow '+id,'M '+side(1)+' L '+pt(x2,y2)+' L '+side(-1)+' Z',dark);
    }
    group('Reading order',()=>{
      const first=nodes[0],last=nodes.at(-1);
      for(let i=1;i<n-1;i++){
        const {x,y,r}=nodes[i],id=i+1;
        if(vertical){
          route('1 → '+id,800,first.y+113,x,y-r-18);
          route(id+' → '+n,x,y+r+112,800,last.y-87,i===1);
        }else{
          route('1 → '+id,first.x+first.r+18,first.y,x-r-20,y);
          route(id+' → '+n,arc?x+r+20:1136,y,last.x-last.r-18,last.y,i===1);
        }
      }
    });
    const notices=new Set();
    steps.forEach((step,i)=>{
      const {x,y,r,inline,w}=nodes[i],id=' '+(i+1),color=colors[i%colors.length];
      const point=(u,v)=>pt(x+u*r,y+v*r);
      group('Step'+id,()=>{
        group(({arc:'Orbit',flow:'Ground',fold:'Crease'})[layout]+id,()=>frame(b,kind,id,x,y,r,point,color,dark));
        const cx=inline?x+r+32:x,cy=inline?y-(step.detail?22:0):y+1.13*r+30;
        const align=inline?'left':'center';
        caption('Label'+id,step.label,cx,cy,w,40,true,align);
        if(step.detail)caption('Message'+id,step.detail,cx,cy+45,w,29,false,align);
        if(!step.icon)caption('Index'+id,String(i+1),x,y-(kind==='studio'?12:0),r,58,true);
      });
      if(!step.icon)return;
      const side=r*({studio:1.56,field:1.68,press:1.3})[kind];
      const art=globalThis.AtlasTemplate.fromIcon(step.icon,dark,x-side/2,y-side/2-(kind==='studio'?.18*r:0),side,palette);
      for(const note of art.notices||[])notices.add(note);
      let part=0;
      S.walk(art.nodes,node=>{node.name='Detail'+id+'.'+(++part);});
      scene.nodes.at(-1).children.push({type:'group',name:'Icon'+id+' · '+step.icon,children:art.nodes});
    });
    if(notices.size)scene.notices=[...notices];
    return S.validate(scene);
  }
  globalThis.AtlasParallel={draw};
})();
