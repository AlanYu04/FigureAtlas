'use strict';
// One source drawing, one edited stroke. The three central cutaways reuse its groups.
const S=require('../src/scene.js');
const ink='#18363E',blue='#215CA0',orange='#E65D24',teal='#087664';
const white='#FFFFFF',green='#83D3AC',mint='#C7F1DF',gold='#FFBC39';
const font='Chalkboard SE';
const {round}=S;
function artwork(name,width,height){
  const c=S.canvas(name,width,height);
  c.scene.font=font;
  c.rect('Paper',0,0,width,height,white);
  return c;
}
function pen(c,x,y,k=1,angle=0){
  const a=Math.cos(angle),b=Math.sin(angle);
  const point=(u,v)=>[round(x+k*(a*u-b*v)),round(y+k*(b*u+a*v))];
  function path(name,d,fill='none',stroke=ink,w=3){
    const tokens=d.match(/[MLCQZ]|-?\d+(?:\.\d+)?/g),out=[];
    for(let i=0;i<tokens.length;i++){
      if(/[MLCQZ]/.test(tokens[i]))out.push(tokens[i]);
      else out.push(...point(+tokens[i],+tokens[++i]));
    }
    c.path(name,out.join(' '),fill,stroke,round(w*k));
  }
  const dot=(name,u,v,r,color,stroke='none',w=2)=>c.oval(name,...point(u,v),r*k,r*k,color,stroke,round(k*w));
  return {path,dot};
}
function star(c,x,y,k,fill){
  pen(c,x,y,k).path('Star','M0 -13 Q1 -1 11 0 Q1 1 0 13 Q-1 1 -11 0 Q-1 -1 0 -13 Z',fill,ink,1.6);
}
function globe(c,x,y,k){
  const {path:p,dot}=pen(c,x,y,k);
  dot('Atmosphere',0,0,113,'#C7EDF7',ink,3.8);
  p('Ocean shade','M-94 60 C-36 118 74 82 92 -21 Q98 -61 62 -93 C138 -43 124 68 44 103 Q-43 133 -94 60 Z','#91C9E8','none');
  p('Meridians','M0 -112 C-68 -85 -77 78 0 111 M0 -112 C62 -96 87 47 0 111 M-105 -37 Q-4 -5 106 -38 M-106 37 Q3 69 107 36','none','#70B7D8',2);
  p('Western coast','M-109 -24 Q-100 -70 -55 -97 L-37 -92 L-42 -80 L-20 -78 L-15 -61 L-29 -54 L-24 -45 L-33 -35 L-49 -34 L-55 -21 L-73 -24 L-77 -15 L-61 4 L-65 13 L-86 0 L-95 -18 Z',green,teal,2.4);
  p('Southern coast','M-62 11 L-39 8 L-21 22 L-5 26 L-9 42 L-22 49 L-25 64 L-40 72 L-47 90 L-57 72 L-55 49 L-68 33 Z',green,teal,2.4);
  p('Eastern coast','M16 -61 L33 -80 L45 -77 L55 -88 L73 -82 Q88 -69 96 -54 L81 -36 L76 -15 L69 -18 L56 -34 L42 -29 L28 -42 L15 -39 L9 -49 Z',green,teal,2.4);
  p('Central coast','M10 -23 L27 -28 L48 -20 L54 -4 L73 4 L58 24 L56 43 L34 63 L24 52 L19 23 L0 19 L-9 6 L-3 -11 Z',green,teal,2.4);
  p('Islands','M68 42 L81 28 L88 36 L78 49 L69 51 Z M-7 -94 L13 -98 L8 -81 L-1 -75 Z',green,teal,2);
  p('Polar light','M-90 -55 Q-66 -97 -16 -102 M-100 -35 L-98 -41','none',white,5);
  p('Eastern cloud','M31 -60 Q39 -70 51 -63 Q61 -77 72 -64 L78 -60 Z',white,white,3);
  p('Coastal cloud','M-80 -38 Q-71 -51 -62 -45 Q-53 -54 -44 -39 L-37 -36 L-82 -36 Z',white,white,2);
  p('Cloud trail','M-50 -29 L-30 -29 M37 -53 L54 -53','none',white,3);
  dot('Planet edge',0,0,113,'none',ink,3.8);
}
function satellite(c,x,y,k){
  const {path:p,dot}=pen(c,x,y,k,-.32);
  p('Truss','M-90 -3 L90 -3 L90 5 L-90 5 Z','#B8D9D4',ink,3.2);
  for(const sign of [-1,1]){
    const a=32*sign,b=99*sign;
    p('Solar panel','M'+a+' -23 L'+b+' -23 L'+b+' 22 L'+a+' 22 Z','#397FB3',ink,3.5);
    p('Reflected light','M'+a+' -21 L'+(a+29*sign)+' -21 L'+(a+11*sign)+' 20 L'+a+' 20 Z','#6BAFDD','none');
    for(let u=1;u<4;u++)p('Cell seam','M'+(a+16.75*sign*u)+' -21 L'+(a+16.75*sign*u)+' 20','none',white,1.65);
    p('Cell row','M'+(a+sign*2)+' 0 L'+(b-sign*2)+' 0','none',white,1.65);
  }
  p('Instrument case','M-23 -25 L7 -25 L23 -14 L23 27 L-10 27 L-23 17 Z',gold,ink,3.5);
  p('Lit face','M-22 -24 L7 -24 L22 -14 L-9 -14 Z','#FFE8AC',ink,2.5);
  p('Side face','M-22 -23 L-9 -14 L-9 26 L-22 17 Z','#F67E38',ink,2.5);
  p('Antenna','M6 -24 L6 -48 M-3 28 L-12 44','none',ink,4);
  dot('Beacon',6,-48,5,'#ED7452',ink,2.6);
  dot('Lens',7,5,8,white,ink,2.8);dot('Lens glass',7,5,4,blue);
  p('Dish','M-34 32 Q-13 12 1 50 Q-14 49 -34 32 Z',white,ink,3);
  p('Feed arm','M-18 42 L-25 53','none',ink,3);
  dot('Feed',-25,53,3.2,gold,ink,1.8);
  p('Radio waves','M-36 51 Q-33 59 -26 61 M-44 55 Q-39 66 -28 69','none',teal,3.8);
}
function orbit(c,x,y,k,stroke){
  const p=pen(c,x,y,k).path;
  const d='M-103 -44 C-277 27 -243 126 -25 68 C153 21 312 -156 85 -75';
  p('Paper clearance',d,'none',white,16);
  p('Orbit',d,'none',stroke,8);
}
function view(c,x,y,k,stroke){
  c.group('Sky',()=>{
    for(const [u,v,r] of [[-168,-102,1.05],[-128,112,.78],[158,46,1],[115,100,.56],[-132,-135,.48]]){
      star(c,x+k*u,y+k*v,r*k,gold);
    }
    for(const [u,v] of [[-193,-46],[-129,-81],[180,73],[123,53],[-181,102],[-40,-146]]){
      c.oval('Distant star',x+u*k,y+v*k,2.8*k,2.8*k,ink);
    }
  });
  c.group('Earth',()=>globe(c,x,y,k));
  c.group('Trajectory',()=>orbit(c,x,y,k,stroke));
  c.group('Satellite',()=>satellite(c,x+162*k,y-111*k,.73*k));
}
function scene(stroke=blue){
  const c=artwork('Orbital illustration',560,428);
  view(c,268,228,1.11,stroke);
  c.group('Caption',()=>c.text('Label','Earth orbit',105,375,350,30,ink,true,'center'));
  return S.validate(c.scene);
}
function hero(){
  const c=artwork('FigureAtlas · Edit one layer',1600,620);
  const label=(name,t,x,y,w,size,color=ink)=>c.text(name,t,x,y,w,size,color,true,'center');
  c.group('FigureAtlas',()=>{
    const p=pen(c,51,64).path;
    p('Paper edge','M-27 10 L0 24 L27 10','none',ink,5);
    p('Middle page','M-27 0 L0 14 L27 0','none',teal,5);
    p('Top page','M-29 -12 L0 -26 L29 -12 L0 2 Z',mint,ink,3);
    p('Cutout','M-11 -12 L0 -18 L11 -12 L0 -6 Z',gold,ink,1.5);
    c.text('Brand','FigureAtlas',96,20,425,69,ink,true);
    c.path('Brush','M96 106 Q281 92 466 108 L460 117 Q300 107 98 121 Z',mint);
    c.path('Amber highlight','M1260 79 Q1365 70 1450 78 L1444 98 Q1368 90 1266 98 Z','#FFE3A3');
    label('Instruction','“Just change the orbit to orange.”',536,27,1027,51,ink);
  });
  c.group('Before',()=>view(c,263,354,1,blue));
  c.group('After',()=>view(c,1320,354,1,orange));
  for(const [y,name,stroke,fill,desc] of [[439,'Earth','#72968E','#EBF8F1','Earth'],[309,'Orbit path',orange,'#FFF2DB','Orbit'],[179,'Satellite','#72968E','#F1F8FB','Satellite']]){
    c.group(name+' layer',()=>{
      const p=pen(c,766,y+37).path;
      p('Clear sheet','M-155 11 L-37 -58 L154 -10 L36 59 Z',fill,stroke,name==='Orbit path'?4:2.3);
      p('Paper edge','M-155 11 L-155 18 L36 66 L154 -3 L154 -10 L36 59 Z',stroke,'none');
      if(name==='Earth')globe(c,766,y+32,.41);
      else if(name==='Satellite')satellite(c,766,y+23,.77);
      else p('Selected path','M-93 10 C-95 -14 88 -36 92 -13 C96 12 -90 37 -93 10 Z','none',orange,7);
      c.line('Callout',917,y+25,937,y+25,stroke,2.5);
      c.text('Layer label',desc,946,y+6,145,29,desc==='Orbit'?'#B64417':ink,true);
    });
  }
  c.group('Read left to right',()=>{
    for(const x of [533,1040]){
      const p=pen(c,x,392).path;
      p('Arrow','M-35 -3 Q-4 -6 27 -2','none',ink,5);
      p('Arrowhead','M17 -15 L42 -1 L16 10 Q24 -1 17 -15 Z',ink,'none');
    }
    label('Before caption','Original drawing',20,537,480,35,blue);
    label('Middle caption','Editable layers',531,537,538,35,teal);
    label('After caption','One stroke changed',1110,537,443,35,'#B64417');
  });
  return S.validate(c.scene);
}
if(require.main===module){
  const key=process.argv[2]||'hero';
  if(!['hero','before','after'].includes(key))throw Error('Use hero, before or after');
  console.log(JSON.stringify(key==='hero'?hero():scene(key==='after'?orange:blue),null,2));
}
module.exports={hero,scene};
