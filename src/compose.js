// Each edition uses the same ordered story and native, independently editable layers.
(()=>{
  'use strict';
  if(typeof module!=='undefined'){require('./scene');require('./template');require('./starter');}
  const S=globalThis.AtlasScene,T=globalThis.AtlasTemplate;
  const ink='#193938',paper='#FFFFFF',fallback=['#23857D','#F3A23A','#D35737','#4B76AD','#AD7198'];
  const clamp=(v,min,max,otherwise)=>Number.isFinite(v)?Math.max(min,Math.min(v,max)):otherwise;
  const mix=(a,b,t)=>'#'+[1,3,5].map(i=>Math.round(parseInt(a.slice(i,i+2),16)*(1-t)+
    parseInt(b.slice(i,i+2),16)*t).toString(16).padStart(2,'0')).join('');
  function span(text){
    let total=0;
    for(const c of text){
      if(/[ iIl.,'!]/.test(c))total+=.37;
      else if(/[MWmw@]/.test(c))total+=1.06;
      else if(/[a-z0-9]/.test(c))total+=.65;
      else if(/[A-Z]/.test(c))total+=.8;
      else total+=1.07;
    }
    return total;
  }
  const valid=(s,n)=>typeof s==='string'&&s.trim()&&Array.from(s).length<=n;
  const pt=(x,y)=>S.round(x)+' '+S.round(y);
  function frame(b,starter,id,x,y,r,point,color,dark){
    const {path,oval}=b;
    if(starter==='field'){
      path('Accent'+id,'M '+point(-.54,.93)+' Q '+point(0,.86)+' '+point(.54,.93)+
        ' L '+point(.5,.98)+' Q '+point(0,.94)+' '+point(-.52,1)+' Z',color);
    }else if(starter==='press'){
      oval('Accent'+id,x,y,r,r,'none',color,7);
      oval('Inner rim'+id,x,y,.92*r,.92*r,'none',color,3);
    }else{
      const l=point(-1,.57),c=point(0,.96),right=point(1,.57),base=point(0,1.12);
      path('Accent'+id,'M '+l+' L '+c+' L '+base+' L '+point(-1,.73)+' Z',color,dark,3);
      path('Side'+id,'M '+c+' L '+right+' L '+point(1,.73)+' L '+base+' Z',mix(color,dark,.55),dark,3);
      path('Deck'+id,'M '+l+' L '+point(0,.18)+' L '+right+' L '+c+' Z',mix(color,paper,.68),dark,3);
    }
  }
  function draw(story,style={},layout='flow'){
    const {title,steps}=story||{};
    if(!valid(title,60)||!Array.isArray(steps)||steps.length<3||steps.length>5||
       steps.some(step=>!valid(step?.label,34)))throw Error('需要标题与 3 至 5 个步骤，请检查文字长度');
    if(!['flow','arc','fold'].includes(layout))throw Error('未知构图');
    const colors=Array.isArray(style.colors)?style.colors.filter(c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c)):[];
    if(!colors.length)colors.push(...fallback);
    const arc=layout==='arc',fold=layout==='fold';
    const {starter}=style,press=starter==='press',studio=starter==='studio',field=starter==='field';
    if(starter!==undefined&&!field&&!press&&!studio)throw Error('未知起始风格');
    const W=1600,H=Math.round(W/clamp(style.aspect,1.45,2.25,arc?1.83:fold?1.75:2.12));
    const air=clamp(style.whitespace,0,1,.55),n=steps.length,gap=(W-80)/n;
    const radius=Math.min(gap*(.355-air*.05),H*(fold ? .126:.179));
    const b=S.canvas(title,W,H),{scene,path,line,oval,group,rect,text}=b;
    scene.font=style.font||'Georgia';
    rect('Paper',0,0,W,H,paper);
    const center=arc||fold,dark=field?'#182E32':press?'#362631':studio?'#202B44':mix(ink,colors[0],.24);
    const size=Math.min(arc?72:76,Math.floor((center?1430:1290)/span(title)));
    const titleY=H*(arc ? .856:.142);
    text('Title',title,center?85:77,titleY-size*.61,center?1430:1290,size,dark,true,center?'center':'left');

    // The small registration mark repeats the palette without adding another legend.
    if(!starter)group('Printer mark',()=>{
      const cx=arc?800:fold?800:1448,cy=H*(arc ? .944:fold ? .216:.14);
      const spread=arc||fold?18:28,r=spread*.38;
      if(center){
        const d=Math.max(3,n)*spread*.5+11;
        for(const k of [-1,1])line('Rule '+k,cx+d*k,cy,cx+(d+122)*k,cy,mix(dark,paper,.46),2);
      }
      colors.slice(0,n).forEach((color,i)=>{
        const x=cx+(i-(Math.min(n,colors.length)-1)/2)*spread;
        oval('Pigment '+(i+1),x,cy,r,r,color,dark,.7);
      });
    });
    const positions=steps.map((step,i)=>{
      const t=i/(n-1),rise=Math.sin(t*Math.PI);
      let y=press ? .51:.515-.063*Math.sin(t*Math.PI*1.75);
      if(arc)y=.458-.221*rise;
      if(fold)y=i%2 ? .692:(starter ? .485:.537);
      return {x:40+(i+.5)*gap,y:H*y,r:radius*(arc ? .85+.15*rise:1)};
    });

    // The connector terminates outside both illustrations. Its head follows the last tangent.
    group('Reading order',()=>{
      for(let i=1;i<n;i++){
        const a=positions[i-1],z=positions[i],s=i+' → '+(i+1);
        const u=Math.atan2(z.y-a.y,z.x-a.x);
        const k=fold ? .95:.64;
        const edge=(o,dir)=>[o.x+dir*(o.r+24)*Math.cos(k*u),o.y+dir*(o.r+24)*Math.sin(k*u)];
        const [x,y]=edge(a,1),[ex,ey]=edge(z,-1);
        const bend=arc?-Math.min(36,(ex-x)*.28):fold||press?0:i%2?-31:26;
        const dx=(ex-x)*.42,dy=fold?0:(ey-y)*.4;
        const c1=pt(x+dx,y+dy+bend),c2=pt(ex-dx,ey-dy+bend);
        const theta=studio?0:Math.atan2(dy-bend,dx);
        const side=f=>pt(ex-19*Math.cos(theta+f),ey-19*Math.sin(theta+f));
        if(studio){
          const mid=(x+ex)/2;
          path('Connector '+s,'M '+pt(x,y)+' L '+pt(mid,y)+' L '+pt(mid,ey)+' L '+pt(ex,ey),'none',dark,5);
        }else{
          path('Connector '+s,'M '+pt(x,y)+' C '+c1+' '+c2+' '+pt(ex,ey),'none',dark,starter?5:3.5,!starter&&arc);
        }
        const head='M '+side(-.43)+' L '+pt(ex,ey)+' L '+side(.43);
        if(starter)path('Arrow '+s,head+' Z',dark,dark,2);
        else path('Arrow '+s,head,'none',dark,4);
      }
    });
    // Reuse accepted icon inks without overriding the author's new layout or frame.
    const iconInk=starter??globalThis.AtlasStarter?.list.find(p=>p.font===style.font&&
      p.colors.slice(0,3).every((c,i)=>c===colors[i]?.toUpperCase()))?.id;
    const notices=new Set();
    const glyphSize=Math.min(starter?44:38,...steps.map(s=>Math.floor((gap-22)/span(s.label))));
    for(const [i,step] of steps.entries()){
      const {x,y,r}=positions[i],index=i+1,id=' '+index;
      const color=colors[i%colors.length],wash=mix(color,paper,.7+air*.18);
      const accent=field&&color==='#F3B64A'?'#995212':starter?mix(color,dark,.12):mix(color,ink,.67),above=fold&&!(i%2),dir=above?-1:1;
      const point=(a,b)=>pt(x+a*r,y+b*r);
      group('Step'+id,()=>{
        if(starter){
          // Memory identifies the layout from the original decoration names.
          group((arc?'Orbit':fold?'Crease':'Ground')+id,()=>frame(b,starter,id,x,y,r,point,color,dark));
        }else if(arc){
          oval('Wash'+id,x,y,r,r,wash);
          path('Orbit'+id,'M '+point(-1.08,0)+' C '+point(-1.08,-1.44)+' '+point(1.08,-1.44)+' '+point(1.08,0),'none',color,3);
          for(let j=-2;j<=2;j++){
            const a=j*.15;
            line('Bearing'+id+'.'+j,x+r*1.04*Math.sin(a),y-r*1.04*Math.cos(a),
              x+r*1.13*Math.sin(a),y-r*1.13*Math.cos(a),accent,2);
          }
        }else if(fold){
          const v=j=>point(j,dir*(Math.abs(j)*.55-.97));
          path('Wash'+id,'M '+v(-1)+' L '+v(0)+' L '+v(1)+' L '+point(.92,.73*dir)+' L '+point(-.92,.92*dir)+' Z',wash);
          path('Crease'+id,'M '+v(-1)+' L '+v(0)+' L '+v(1),'none',color,3);
        }else{
          path('Wash'+id,'M '+point(-1,.36)+' C '+point(-1.19,-.72)+' '+point(-.32,-1.16)+' '+point(.24,-.95)+
            ' C '+point(.97,-.73)+' '+point(1.17,.06)+' '+point(.93,.5)+' Q '+point(.37,.98)+' '+point(-1,.36)+' Z',wash);
          oval('Ground'+id,x,y+.68*r,.90*r,.127*r,mix(color,paper,.61));
          for(let j=-1;j<=1;j++){
            const l=.37+j*.12,h=.87+j*.058;
            path('Hatch'+id+'.'+j,'M '+point(-l,h)+' Q '+point(.2,h+.044)+' '+point(l+.05,h),'none',accent,1.6);
          }
        }
        const iy=y+dir*(r*1.12+20);
        if(!starter){
          oval('Accent'+id,x,iy,19,19,color);
          oval('Medallion'+id,x,iy,16,16,paper);
          text('Index'+id,String(index),x-16,iy-13.42,32,22,accent,true,'center');
        }
        text('Label'+id,step.label,x-gap/2+10,iy+dir*(starter?15:47)-glyphSize*.61,gap-20,glyphSize,dark,true,'center');
        if(!step.icon){
          // A neutral rosette avoids implying an object that the author never named.
          group('Rosette'+id,()=>{
            const petals=4+index;
            for(let j=0;j<petals;j++){
              const angle=2*Math.PI*j/petals;
              const tip=(v,u)=>point(v*Math.cos(angle)+u*Math.sin(angle),v*Math.sin(angle)-u*Math.cos(angle));
              path('Petal'+id+'.'+j,'M '+tip(.02,0)+' Q '+tip(.48,.34)+' '+tip(.63,0)+
                ' Q '+tip(.48,-.34)+' '+tip(.02,0)+' Z',j%2?color:paper,accent,2.5);
            }
            oval('Center'+id,x,y,r*.105,r*.105,accent,paper,2);
          });
        }
      });
      if(step.icon){
        const side=r*(field?1.72:press?1.31:studio?1.54:step.icon.startsWith('lucide-')?1.17:1.64);
        const icon=T.fromIcon(step.icon,accent,x-side/2,y-side/2-(studio?r*.18:starter||arc||fold?0:r*.08),side,iconInk);
        for(const notice of icon.notices||[])notices.add(notice);
        let children=icon.nodes,part=0;
        while(children.length===1&&children[0].type==='group')children=children[0].children;
        S.walk(children,node=>{node.name='Detail'+id+'.'+(++part);});
        scene.nodes.at(-1).children.push({type:'group',name:'Icon'+id+' · '+step.icon,children});
      }
    }
    if(notices.size)scene.notices=[...notices];
    return S.validate(scene);
  }
  globalThis.AtlasCompose={draw};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasCompose;
})();
