// Text-only example series. Every mark is authored from coordinates.
(() => {
  'use strict';
  const S=globalThis.AtlasScene, ink='#122F42',teal='#007568',muted='#456071',blue='#245AC3',coral='#D94732',
        sea='#E7F6F4',white='#FFFFFF',gold='#FFBE39';
  const names=['Can a boat remember the way?','Routing with a persistent map'];
  function paint(plan){
    const {kind}=plan;
    const c=S.canvas(plan.title||names[kind],1600,kind===0?787:806);
    const {rect:R,oval:O,path:P,line:L,text:T,group:G}=c;
    const outline=(d,color=ink,width=3,name='Contour')=>P(name,d,'none',color,width);
    const polygon=(name,points,fill,stroke='none',sw=1)=>P(name,'M '+points.map(a=>a.map(S.round).join(' ')).join(' L ')+' Z',fill,stroke,sw);
    const dot=(x,y,r,col,border='none',w=1)=>O('Marker',x,y,r,r,col,border,w);
    const arrow=(x,y,direction,color=ink)=>polygon('Direction',[[x,y],[x-16*direction,y-9],[x-16*direction,y+9]],color);
    const label=(text,x,y,w,size,color=ink,align='left',bold=false)=>T(text,text,x,y,w,size,color,bold,align);
    function island(x,y,w,h,k){
      const points=Array.from({length:16},(_,i)=>{
        const t=i*Math.PI/8,r=1+.16*Math.sin(t*3+k)+.11*Math.cos(t*5+k);
        return [Math.round(x+w*Math.cos(t)*r),Math.round(y+h*Math.sin(t)*r)];
      });
      const mid=(i,j)=>points[i].map((v,n)=>Math.round((v+points[j][n])/2)).join(' ');
      const d='M '+mid(15,0)+points.map((pt,i)=>' Q '+pt.join(' ')+' '+mid(i,(i+1)%16)).join('')+' Z';
      G('Bathymetry and coastline',()=>{
        P('Outer shelf',d,'none','#AADED3',47);
        P('Surf',d,'none',white,22);
        P('Sand',d,'#FFDCB4',ink,2.5);
        const inner=points.map(([a,b])=>[x+(a-x)*.76,y+(b-y)*.68]);
        polygon('Grass',inner,'#93C38B');
      });
    }
    function tree(x,y,h){
      L('Trunk',x,y,x,y-h*.53,ink,3);
      polygon('Pine',[[x-h*.27,y-h*.17],[x,y-h],[x+h*.27,y-h*.17]],teal,ink,2.5);
    }
    function boat(x,y,s){
      G('Survey vessel and skipper',()=>{
        const X=v=>S.round(x+v*s),Y=v=>S.round(y+v*s);
        const ring=(u,v,r,col,st='none',w=1)=>dot(X(u),Y(v),r*s,col,st,w*s);
        const box=(u,v,w,h,col,r=2)=>R('Bridge',X(u),Y(v),w*s,h*s,col,r*s,ink,3*s);
        const poly=(n,a,col,sw=3)=>polygon(n,a.map(([u,v])=>[X(u),Y(v)]),col,ink,sw*s);
        for(let j=0;j<3;j++)L('Wake',X(-96+j*19),Y(29+j*9),X(32-j*7),Y(29+j*9),white,6*s);
        L('Mast',X(-46),Y(-65),X(-46),Y(3),ink,4*s);
        poly('Pennant',[[-46,-64],[-75,-54],[-46,-47]],coral,2);
        box(-55,-24,85,32,gold,7);
        for(const u of [-22,22])ring(u,-59,11,'#B87843',ink,3);
        O('Bear',x,Y(-41),30*s,27*s,'#CB8952',ink,3*s);
        for(const u of [-9,13])ring(u,-45,3,ink);
        O('Muzzle',X(5),Y(-33),13*s,10*s,'#FFF3CF');
        ring(5,-37,4,ink);
        box(-22,-72,44,10,teal,5);
        box(-31,-22,62,12,coral,5);
        poly('Hull',[[-75,0],[3,0],[76,-12],[56,26],[-56,26]],blue);
        poly('Waterline',[[-64,13],[61,8],[56,25],[-55,25]],white,2);
        ring(-31,6,12,white,ink,2);ring(-31,6,7,coral);
        ring(-31,6,3,white);
      });
    }
    function light(x,y){
      G('Destination lighthouse',()=>{
        polygon('Tower',[[x-29,y],[x-16,y-111],[x+16,y-111],[x+29,y]],white,ink,4);
        for(const [v,w] of [[-75,20],[-35,24]])polygon('Daymark',[[x-w,y+v],[x+w,y+v],[x+w+2,y+v+17],[x-w-2,y+v+17]],coral);
        R('Entry',x-7,y-17,14,19,ink,4);
        R('Lamp',x-18,y-132,36,29,gold,4,ink,4);
        R('Deck',x-27,y-107,54,8,ink,3);
        polygon('Roof',[[x-24,y-132],[x,y-151],[x+24,y-132]],coral,ink,4);
        for(const dir of [-1,1])for(const v of [-1,1])L('Light',x+dir*33,y-118+v*3,x+dir*56,y-118+v*10,'#D58511',4);
      });
    }
    function seaGrid(x,y,w,h){
      R('Water',x,y,w,h,sea);
      for(let j=1;j<h/55;j++)for(let i=1;i<w/62;i++){
        const a=x+62*i,b=y+j*55;
        if((i*13+j*17)%7===0)outline('M '+(a-11)+' '+b+' Q '+(a-6)+' '+(b-5)+' '+a+' '+b+' Q '+(a+5)+' '+(b+5)+' '+(a+11)+' '+b,'#78B7B1',2);
      }
    }
    const title=(v,x,y,w,size)=>T('Title',v,x,y,w,size,ink,true);
    R('Paper',0,0,1600,c.scene.height,white);
    if(kind===0){
      G('Chart of the crossing',()=>{
        seaGrid(616,0,984,787);
        for(const xx of [735,965,1195,1425])L('Meridian',xx,0,xx,787,'#BDE3D9',1.5);
        for(const yy of [118,308,498,688])L('Parallel',616,yy,1600,yy,'#BDE3D9',1.5);
        island(1110,402,132,102,3);
        island(1390,235,123,61,0);
        island(799,162,71,39,7);
        island(1396,659,77,38,2);
        island(1445,477,40,26,4);
        tree(777,159,57);tree(803,170,72);tree(833,169,39);
        tree(1354,656,38);tree(1380,657,61);tree(1410,673,47);
        for(const [a,b,h] of [[1035,408,55],[1072,422,97],[1108,398,71],[1151,387,104],[1182,409,62]])tree(a,b,h);
        light(1408,245);
        tree(1349,235,44);tree(1324,241,32);
        P('Exploratory route','M 810 585 C 900 531 909 433 944 432 C 982 443 868 592 1042 623 C 1265 680 1335 403 1375 300','none',coral,7,true);
        P('Route with saved map','M 810 585 C 902 551 826 237 1065 221 C 1165 207 1190 286 1294 265','none',teal,9);
        for(const [x,y] of [[881,381],[1065,221],[1238,266]])dot(x,y,10,white,teal,5);
        arrow(1300,264,1,teal);
        G('Unseen obstacle',()=>{
          dot(944,432,21,white,coral,4);
          L('Cross',936,424,952,440,coral,5);L('Cross',936,440,952,424,coral,5);
        });
        boat(785,589,1.38);
        label('START',679,680,219,21,ink,'center',true);
        label('PORT',1397,319,161,21,ink,'center',true);
        label('Island',982,444,210,20,ink,'center',true);
        G('North',()=>{
          label('N',1028,39,70,22,ink,'center',true);
          polygon('Compass',[[1063,75],[1078,123],[1063,112],[1048,123]],white,ink,2.5);
          polygon('Needle',[[1063,75],[1063,112],[1048,123]],ink);
        });
      });
      G('Question',()=>{
        label('COASTAL NAVIGATION',74,75,486,22,teal,'left',true);
        plan.lines.forEach((v,i)=>title(v,70,168+i*88,514,78));
        label('A boat returns to the same port.',76,490,529,29,muted);
        label('What should it remember?',76,535,506,29,muted);
      });
      G('Route key',()=>{
        L('Exploration',77,665,147,665,coral,6,true);
        label('First crossing',173,647,413,27,ink,'left',true);
        L('Recall',77,723,147,723,teal,7);dot(112,723,8,white,teal,4);
        label('With a saved map',173,705,424,27,ink,'left',true);
      });
    }
    if(kind===1){
      G('Heading',()=>{
        label('ROUTE PLANNING',76,55,650,22,teal,'left',true);
        title(plan.title,73,103,1455,61);
      });
      G('Sensor footprint',()=>{
        for(let r=149;r>0;r-=44)dot(270,405,r,r===149?sea:'none','#77B8AD',2);
        for(let j=0;j<24;j++){
          const t=j*Math.PI/12;
          L('Bearing',270+137*Math.cos(t),405+137*Math.sin(t),270+147*Math.cos(t),405+147*Math.sin(t),teal,2);
        }
        P('Scan','M 270 405 L 366 294 Q 421 343 419 408 Z','#74C6B7');
        for(const [x,y] of [[329,365],[350,378],[385,385],[362,349]])dot(x,y,9,coral,white,3);
        boat(252,433,.88);
        label('Local scan',64,585,420,32,ink,'center',true);
        label('Check adjacent cells.',52,642,440,24,muted,'center');
      });
      function layer(cy,fill,accent,marks){
        const pos=(u,v)=>[800+(u-v)*23,cy+(u+v-8)*10.5];
        const box=(u,v,w,h)=>[pos(u,v),pos(u+w,v),pos(u+w,v+h),pos(u,v+h)];
        polygon('Grid plane',box(0,0,8,8),fill,ink,3);
        for(let j=1;j<8;j++){
          for(const [a,b] of [[pos(0,j),pos(8,j)],[pos(j,0),pos(j,8)]])
            L('Cell boundary',...a,...b,accent,1.3);
        }
        marks.forEach(([u,v])=>polygon('Blocked cell',box(u,v,1,1),coral,white,1.2));
      }
      G('Spatial memory',()=>{
        layer(485,'#B3D6F2','#7DA5C8',[[3,4],[3,5],[5,2]]);
        layer(408,'#B4DCDC','#79BFAF',[[3,4],[3,5],[5,2],[5,3],[5,4]]);
        layer(331,'#F8FDF9','#9BCAC7',[[3,4],[3,5],[5,2],[5,3],[5,4],[3,2],[3,3],[6,6],[7,6]]);
        for(const x of [616,984])L('Align layers',x,331,x,485,ink,2,true);
        label('Persistent map',571,585,458,32,ink,'center',true);
        label('Keep obstacles across trips.',560,642,480,24,muted,'center');
      });
      G('Shortest path on the known map',()=>{
        for(let i=0;i<9;i++)for(let j=0;j<7;j++){
          const wall=(i===3&&j>0&&j<5)||(i===6&&j>1&&j<7);
          R('Cell '+i+'·'+j,1140+i*40,269+j*40,36,36,wall?'#FFDCDC':'#DFEEED',5);
          if(wall)for(let k=0;k<2;k++)L('Rock',1147+i*40+k*10,290+j*40,1156+i*40+k*10,279+j*40,coral,2);
        }
        P('Planned path','M 1158 407 L 1238 407 L 1238 487 L 1358 487 L 1358 327 L 1478 327 L 1478 407','none',blue,9);
        dot(1158,407,13,white,blue,6);
        polygon('Goal',[[1478,420],[1464,396],[1492,396]],blue);
        label('Replan',1104,585,423,32,ink,'center',true);
        label('Move one step, then scan again.',1080,642,478,24,muted,'center');
      });
      for(const [x1,x2] of [[459,567],[1020,1100]]){
        L('Data flow',x1,405,x2,405,ink,4);arrow(x2,405,1);
      }
      P('Repeat','M 1321 699 L 1321 720 Q 1321 749 1293 749 L 301 749 Q 273 749 273 720 L 273 699','none',teal,3,true);
      polygon('Observe again',[[273,693],[263,712],[283,712]],teal);
      R('Loop label backing',574,725,452,44,white);
      label('Repeat until the boat reaches port',578,732,444,23,teal,'center',true);
    }

    return c.scene;
  }
  globalThis.AtlasCoast={paint,names};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasCoast;
})();
