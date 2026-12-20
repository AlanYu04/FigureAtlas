'use strict';
// The project wordmark and the entire plate are native scene primitives.
// Project each open half of a ring separately so no clipping mask is needed.
const {canvas,round,validate}=require('../src/scene');
function plate(){
  const c=canvas('FigureAtlas',1600,450);
  c.scene.font='Georgia';
  const navy='#0E3045',paper='#FBFAF4',orange='#DF672F',teal='#097369',pale='#CBDED9';
  c.rect('Ivory paper',0,0,1600,450,paper);
  const pi=Math.PI,cos=Math.cos,sin=Math.sin;
  const at=(x,y)=>[round(x),round(y)].join(' ');
  const disk=(name,x,y,r,fill,line='none',sw=1)=>c.oval(name,x,y,r,r,fill,line,sw);
  const polar=(x,y,r,t)=>[x+r*cos(t),y+r*sin(t)];
  const point=(x,y)=>at(1160+x*cos(-.33)-y*sin(-.33),224+x*sin(-.33)+y*cos(-.33));
  function star(x,y,size,color){
    const pts=Array.from({length:8},(_,i)=>polar(x,y,i%2===0?size:size*.23,i*pi/4));
    c.path('Starlight','M'+pts.map(p=>at(...p)).join(' L')+' Z',color);
  }
  c.group('Celestial chart',()=>{
    for(const r of [186,196,204])disk('Dial',1160,224,r,'none',pale,.95);
    for(let i=0;i<120;i++){
      const a=i*pi/60;
      c.line('Minute tick',...polar(1160,224,i%5?197:191,a),...polar(1160,224,204,a),i%5?'#A1C6C1':'#517F86',i%5?1:1.6);
    }
    c.path('Inclination','M745 393 Q995 325 1178 225 Q1384 113 1548 71','none','#ABC9C4',1.15,true);
    c.path('Polar axis','M1088 15 L1232 435','none','#97BAB6',1.35,true);
    for(const [x,y,r] of [[827,101,13],[926,115,8],[882,50,5],[1398,347,12],[1490,262,7],[1494,391,6],[747,204,9],[1541,180,8],[960,391,5]]){
      star(x,y,r,r>10?orange:teal);
    }
    for(const [x,y] of [[808,135],[904,165],[864,183],[934,58],[1510,329],[1436,293],[1412,392],[1370,367],[1271,28],[785,67],[790,278],[1514,213],[1458,227],[866,393],[1030,40]])disk('Star',x,y,2,navy);
    disk('Outer moon',1401,287,25,'#F7D397',navy,1.8);
    c.path('Lunar shadow','M1387 308 Q1414 305 1409 264 C1441 277 1425 326 1387 308 Z','#CF6A38',navy,1.35);
    for(const [u,v,r] of [[1390,283,5],[1403,296,3],[1399,274,2.5]])disk('Crater',u,v,r,'#E5A257');
    disk('Inner moon',901,164,13,'#A6DACD',navy,1.6);
    disk('Inner moon highlight',897,160,4,paper);
  });
  const rings=[
    [205,208,'#618883'],[211,217,'#92B7AA'],[220,245,'#D9E5CD'],[236,239,'#94B4A6'],
    [245,248,navy],[250,259,'#F7D4A2'],[259,282,'#F0A452'],[269,273,'#FFE6B6'],
    [282,289,'#D7602B'],[289,294,'#F9BB74'],[294,305,'#9F3F28'],[305,308,navy],
    [318,321,navy],[321,338,'#E97F4C'],[333,335,'#B64924'],[338,347,'#F4C084'],
    [347,351,navy],[357,360,'#D57642'],[366,367,navy]
  ];
  function ringHalf(side){
    const b=.233*side;
    function half(r,d){
      const y=b*r;
      return ' C'+point(r*d,.5523*y)+' '+point(.5523*r*d,y)+' '+point(0,y)+
        ' C'+point(-.5523*r*d,y)+' '+point(-r*d,.5523*y)+' '+point(-r*d,0);
    }
    for(const [a,z,col] of rings){
      c.path('Ring '+a,'M'+point(z,0)+half(z,1)+' L'+point(-a,0)+half(a,-1)+' Z',col,col,.62);
    }
  }
  c.group('Far rings',()=>ringHalf(-1));
  const R=153;
  const bands=[
    [-1,'#125B67','#0B384D'],[-.91,'#27817F','#115463'],[-.84,'#71BDA6','#207476'],
    [-.80,'#499F94','#105060'],[-.73,'#B6DEBF','#4A9792'],[-.67,'#DBECD0','#66AEA0'],
    [-.56,'#80C2A5','#327D81'],[-.47,'#429D91','#17626B'],[-.4,'#63B8A3','#266E78'],
    [-.34,'#257F81','#114C60'],[-.26,'#2A8E8C','#154959'],[-.15,'#0D656D','#0C3A50'],
    [-.04,'#237F80','#114353'],[.17,'#0B5666','#0D3549'],[.38,'#6CB8A4','#246D75'],
    [.425,'#A3D1AC','#36817D'],[.49,'#248487','#115063'],[.54,'#1B727A','#0D384A'],
    [.67,'#145468','#0B3449'],[.73,'#327D81','#104354'],[.8,'#0F495B','#0A2B40'],
    [.87,'#113B51','#082A3F']
  ];
  // The same bowed meridian bounds the lit and dark part of every band.
  function lat(h,u){
    return point(R*Math.sqrt(Math.max(0,1-h*h))*u,R*(h+.2*(1-h*h)*(1-u*u)));
  }
  function band(a,b,lo,hi,color){
    const pts=[];
    for(let i=0;i<=24;i++)pts.push(lat(a,lo+(hi-lo)*i/24));
    for(let i=1;i<=10;i++)pts.push(lat(a+(b-a)*i/10,hi));
    for(let i=1;i<=24;i++)pts.push(lat(b,hi-(hi-lo)*i/24));
    for(let i=1;i<=10;i++)pts.push(lat(b-(b-a)*i/10,lo));
    c.path('Latitude '+a,'M'+pts.join(' L')+' Z',color,color,.85);
  }
  c.group('Atmosphere',()=>{
    disk('Planet',1160,224,R,navy);
    for(let j=0;j<bands.length;j++){
      const [a,sun,shadow]=bands[j],b=bands[j+1]?.[0]??1;
      band(a,b,-1,.32,sun);band(a,b,.32,1,shadow);
    }
    for(let j=0;j<78;j++){
      const h=Math.sin((j+1)*pi/80-pi/2);
      const lo=-.93+.075*Math.cos(2.1*j),hi=.94;
      const pts=Array.from({length:21},(_,i)=>lat(h,lo+(hi-lo)*i/20));
      c.path('Wind line','M'+pts.join(' L'),'none',j%4===1?'#D2E8C1':navy,j%7===0?1.4:.68);
    }
    disk('Limb',1160,224,R,'none',navy,2.5);
  });
  c.group('Near rings',()=>ringHalf(1));
  c.group('Orbiting particles',()=>{
    for(const [u,v,r,tone] of [[840,296,6,orange],[1010,197,4,teal],[1310,258,6,navy],[1472,94,5,orange],[1106,66,5,navy]]){
      disk('Particle halo',u,v,r+2,paper);disk('Particle',u,v,r,tone);
    }
  });
  c.group('Nameplate',()=>{
    c.text('Name','FigureAtlas',79,123,652,103,navy,true);
    c.text('Description','Editable scientific illustrations',84,271,631,36,teal);
    c.line('Key line',86,95,157,95,orange,4);
    star(175,95,10,orange);
    c.line('Fine rule',192,95,371,95,'#AAC8B9',1.5);
  });
  return validate(c.scene);
}
if(require.main===module)console.log(JSON.stringify(plate()));
module.exports=plate;
