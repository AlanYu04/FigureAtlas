'use strict';
const S=require('../scene'),T=require('../template');
const cases=require('./method-data');
const ink='#183440',muted='#415D69',teal='#006F65',blue='#2E5694',rust='#A7472C',plum='#754172';
const colors=[teal,blue,rust,plum],tints=['#DEF1E9','#E6EDFA','#FBE7D7','#F5E6F1'];
const white='#FFFFFF';
const lanes=(n,mid,gap)=>Array.from({length:n},(_,i)=>mid+(i-(n-1)/2)*gap);
function board(title,brief){
  const c=S.canvas(title,1200,640),notices=new Set();
  const {group,oval,path,rect,text,line}=c;
  c.scene.font='Arial';
  function label(name,str,x,y,w,size,color=ink,bold=true,align='center'){
    const em=Array.from(str).reduce((sum,ch)=>sum+(/[ iIl.,'!]/.test(ch)?.38:/[MWmw@]/.test(ch)?1:/[A-Z0-9]/.test(ch)?.77:.61),0);
    const fit=Math.min(size,Math.floor(w/em));
    text(name,str,x,y-fit*.61,w,fit,color,bold,align);
  }
  function icon(name,id,x,y,side){
    const glyph=T.fromIcon('fluent-'+id,teal,x-side/2,y-side/2,side);
    for(const value of glyph.notices||[])notices.add(value);
    let children=glyph.nodes;
    while(children.length===1&&children[0].type==='group')children=children[0].children;
    let i=0;
    S.walk(children,n=>{n.name=name+' detail '+(++i);});
    c.scene.nodes.push({type:'group',name,children});
  }
  function arrow(name,points,color=ink,dash=false){
    const [x,y]=points.at(-1),[a,b]=points.at(-2);
    const angle=Math.atan2(y-b,x-a),dx=Math.cos(angle),dy=Math.sin(angle);
    const tip=k=>[S.round(x-dx*15-dy*k),S.round(y-dy*15+dx*k)].join(' ');
    group(name,()=>{
      path(name+' line','M '+points.map(p=>p.join(' ')).join(' L '),'none',color,4,dash);
      path(name+' head','M '+tip(7)+' L '+x+' '+y+' L '+tip(-7)+' Z',color,color,2);
    });
  }
  function stamp(name,id,x,y,size,value,caption,width){
    oval(name+' halo',x,y,size*.6,size*.6,tints[0]);
    icon(name+' symbol',id,x,y,size);
    group(name+' labels',()=>{
      label(name+' object',value,x-width/2,y+size*.6+30,width,25);
      label(name+' note',caption,x-width/2,y+size*.6+66,width,19,muted,false);
    });
  }
  function finish(){
    c.scene.notices=[...notices];
    return S.validate(c.scene);
  }
  rect('Paper',0,0,1200,640,white);
  group('Heading',()=>{
    rect('Accent',40,33,10,80,teal,5);
    label('Title',title,73,52,1089,38,ink,true,'left');
    label('Explanation',brief,73,100,1089,22,muted,false,'left');
  });
  return {...c,label,icon,arrow,stamp,finish};
}

function align(b,d){
  const {group,label,rect,oval,line,arrow,stamp}=b;
  const rows=lanes(d.channels.length,376,112);
  d.channels.forEach((source,i)=>{
    const name='Source '+(i+1),y=rows[i],color=colors[i];
    group(name,()=>{
      rect(name+' sheet',45,y-42,295,84,tints[i],12);
      for(let j=0;j<3;j++)rect(name+' row '+j,63,y-21+17*j,35,7,color,3);
      label(name+' label',source,115,y,208,23,ink,true,'left');
      const port=376+(y-376)*.38;
      pathToPort(name,348,y,477,port,color);
    });
  });
  function pathToPort(name,x,y,end,v,color){
    b.path(name+' stream','M '+x+' '+y+' C '+(x+68)+' '+y+' '+(end-68)+' '+v+' '+end+' '+v,'none',color,4);
    oval(name+' port',end,v,7,7,white,color,4);
  }
  group('Join operation',()=>{
    rect('Join plate',486,251,232,250,'#E6F0F0',26);
    label('Join type','Align records',492,284,220,24);
    const gap=20;
    d.channels.forEach((_,i)=>{
      const y=lanes(d.channels.length,361,gap)[i];
      for(let j=0;j<5;j++)rect('Join cell '+i+'-'+j,519+34*j,y-7,27,14,j===2?colors[i]:white,3);
    });
    rect('Highlighted key',583,316,35,90,'none',5,ink,3);
    label('Field','Shared key',502,432,200,18,muted,false);
    label('Key',d.key,497,466,210,24,teal);
  });
  arrow('Store joined row',[[733,376],[844,376]]);
  stamp('Joined',d.glyph,1001,340,156,d.unit,'Matched sources',282);
  line('Join stem',1001,515,1001,535,ink,3);
  group('Joined fields',()=>d.channels.forEach((_,i)=>{
    rect('Field '+i,lanes(d.channels.length,1001,56)[i]-24,535,48,24,colors[i],5);
  }));
}
function validateInputs(b,d){
  const {label,path,group,arrow,stamp,rect,oval}=b;
  stamp('Incoming',d.glyph,140,265,124,d.unit,d.key,230);
  const gates=[
    [421,'Required fields','All present?', 'Request missing fields',d.channels.join(' / ')],
    [775,'Signal quality',d.test,'Inspect source',d.repair]
  ];
  for(const [x,stage,question,action,detail] of gates){
    const i=x===421?0:1;
    group(stage,()=>{
      path(stage+' diamond','M '+x+' 157 L '+(x+139)+' 282 L '+x+' 407 L '+(x-139)+' 282 Z',tints[i],colors[i],3);
      label(stage+' heading',stage,x-95,253,190,19,colors[i]);
      label(stage+' test',question,x-111,290,222,22);
      label(stage+' success','Yes',x+142,256,61,19,teal);
      arrow(stage+' reject',[[x,414],[x,480]],rust);
      label(stage+' failure','No',x+10,444,48,19,rust);
      rect(stage+' follow-up',x-167,490,334,104,'#FDF0E6',14);
      label(stage+' response',action,x-158,520,316,22,rust);
      if(i===0){
        const mid=Math.ceil(d.channels.length/2);
        [d.channels.slice(0,mid),d.channels.slice(mid)].forEach((fields,j)=>{
          label(stage+' sources '+j,fields.join(' / '),x-160,552+24*j,320,17,ink,false);
        });
      }else label(stage+' detail',detail,x-157,561,314,20,ink,false);
    });
  }
  arrow('Check fields',[[235,282],[271,282]]);
  arrow('Inspect quality',[[568,282],[624,282]],teal);
  arrow('Pass both gates',[[923,282],[989,282]],teal);
  group('Valid output',()=>{
    oval('Accepted seal',1078,282,75,75,tints[0]);
    path('Tick','M 1043 282 L 1068 308 L 1115 253','none',teal,13);
    label('Passed','Accept',980,397,196,25,teal);
    label('Next operation','Extract features',972,435,211,19,muted,false);
  });
}
function retrieve(b,d){
  const {group,label,rect,oval,arrow,stamp,icon}=b;
  stamp('Query',d.glyph,153,288,148,d.unit,'Validated input',264);
  arrow('Encode query',[[262,288],[343,288]]);
  group('Feature extraction',()=>{
    rect('Encoder',355,201,302,174,tints[0],24);
    label('Encoder name','Encode query',368,233,276,23,teal);
    const w=212/d.channels.length;
    d.channels.forEach((_,i)=>rect('Feature block '+i,400+w*i,265,w-5,32,colors[i],5));
    label('Feature name',d.feature,369,333,274,25);
  });
  const ys=lanes(d.routes.length,508,47);
  label('Index label','Reference classes',36,508,232,21,blue);
  group('Reference index',()=>d.routes.forEach(([name],i)=>{
    const y=ys[i];
    rect('Class row '+i,303,y-20,300,40,tints[i],10);
    oval('Class mark '+i,328,y,8,8,colors[i]);
    label('Class '+i,name,354,y,230,21,ink,true,'left');
    b.line('Pool '+i,603,y,635,y,blue,3);
  }));
  b.line('Index bus',635,ys[0],635,ys.at(-1),blue,3);
  arrow('Candidate features',[[635,508],[804,508],[804,393]],blue);
  arrow('Query features',[[669,288],[713,288]],teal);
  icon('Search','magnifying-glass-tilted-right',805,282,130);
  label('Distance','Compare',711,367,188,22,blue);
  arrow('Nearest match',[[892,288],[962,288]]);
  group('Rank result',()=>{
    for(let i=2;i>=0;i--)rect('Result page '+i,977+i*12,218-i*12,150,161,i?white:tints[2],14,ink,3);
    for(let i=0;i<3;i++){
      oval('Rank mark '+i,1008,256+i*44,9,9,i?muted:rust);
      rect('Rank line '+i,1032,249+i*44,72-i*18,14,i?muted:rust,4);
    }
    label('Prediction','Best match',946,426,232,25,rust);
    label('Review status','Provisional label',936,463,253,20,muted,false);
  });
}
function review(b,d){
  const {stamp,arrow,group,oval,path,rect,label}=b;
  stamp('Proposal',d.glyph,165,295,150,d.unit,'Provisional label',275);
  stamp('Independent source','memo',500,223,94,d.evidence,'Independent check',273);
  arrow('Consider proposed label',[[269,295],[324,295],[324,395],[641,395]]);
  arrow('Read corroboration',[[581,220],[778,220],[778,274]],blue);
  group('Agreement test',()=>{
    path('Decision','M 778 284 L 898 395 L 778 506 L 658 395 Z',tints[1],blue,3);
    label('Comparison','Evidence',699,375,158,22,blue);
    label('Decision question','agrees?',706,411,145,25);
    label('Accept answer','Yes',913,369,63,21,teal);
    label('Reject answer','No',790,530,47,21,rust);
  });
  arrow('Accept',[[909,395],[994,395]],teal);
  group('Approval',()=>{
    oval('Check ring',1082,395,70,70,tints[0],teal,3);
    path('Confirm label','M 1047 393 L 1071 418 L 1115 365','none',teal,11);
    label('Status','Keep label',968,504,224,24,teal);
  });
  group('Revision',()=>{
    rect('Correction panel',321,487,330,115,tints[2],18);
    label('Correction action',d.repair,335,522,302,24,rust);
    label('Correction instruction','Reassess the label',335,566,302,20,muted,false);
  });
  arrow('Revise',[[778,514],[778,546],[663,546]],rust);
  arrow('Recheck',[[310,546],[165,546],[165,474]],rust,true);
}
function route(b,d){
  const {stamp,group,rect,arrow,line,label,oval}=b;
  stamp('Verified record',d.glyph,163,328,158,d.unit,'Verified label',278);
  arrow('Look up class',[[273,328],[346,328]]);
  group('Router',()=>{
    rect('Router core',358,235,155,186,'#E7EDF7',22);
    const ports=lanes(d.routes.length,306,27);
    line('Input',384,306,411,306,blue,4);
    for(const [i,y] of ports.entries()){
      line('Switch '+i,411,306,461,y,colors[i],3);
      oval('Output pin '+i,465,y,7,7,colors[i]);
    }
    label('Route label','Route by',369,366,133,20,blue);
    label('Selector','class',369,392,133,20,blue);
  });
  const ys=lanes(d.routes.length,376,d.routes.length===4?111:147);
  d.routes.forEach(([labelText,action],i)=>{
    const y=ys[i],name='Route '+(i+1),col=colors[i];
    group(name,()=>{
      const start=lanes(d.routes.length,328,35)[i];
      b.path(name+' branch','M 517 '+start+' C 572 '+start+' 566 '+y+' 615 '+y,'none',col,4);
      oval(name+' selector',619,y,7,7,col);
      rect(name+' tag',636,y-35,180,70,tints[i],15);
      label(name+' class',labelText,643,y,166,23,col);
      arrow(name+' handoff',[[832,y],[880,y]],col);
      label(name+' action',action,902,y,269,24,ink,true,'left');
    });
  });
}

const plates=[
  ['Source alignment',d=>'Join '+d.channels.length+' input streams on '+d.key+' to build a single record.',align],
  ['Quality gates',d=>'Check required inputs and inspect the signal before computing '+d.feature.toLowerCase()+'.',validateInputs],
  ['Prototype search',d=>'Use '+d.feature.toLowerCase()+' to match a query against '+d.routes.length+' reference classes.',retrieve],
  ['Label revision',d=>'Compare a provisional label with evidence from a second source before keeping it.',review],
  ['Class routing',d=>'Select one of '+d.routes.length+' follow-up actions according to the verified label.',route]
];
module.exports=function build(){
  return cases.flatMap(d=>plates.map(([family,description,draw])=>{
    const title=d.topic+'  /  '+family;
    const caption=description(d);
    const b=board(title,caption);
    draw(b,d);
    return {title,topic:d.topic,family,brief:d.topic+'. '+caption,scene:b.finish()};
  }));
};
