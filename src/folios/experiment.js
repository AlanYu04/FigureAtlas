'use strict';
const S=require('../scene');

// Each topic specifies cohorts, two candidate systems, five matched success rates
// and the component budget of the second system. All observations are fictional.
const topics=[
 ['Question answering','Factoid Numeric Table Multi-hop Temporal','Sparse search','Fusion search',[86,64,59,42,55],[89,72,78,68,61],[12,32,24,27,5]],
 ['Robot navigation','Corridor Stairs Doorway Atrium Ramp','Local map','Route memory',[94,45,76,81,70],[91,63,82,87,80],[23,18,33,16,10]],
 ['Document parsing','Poster Article Invoice Form Handbook','Text only','Page graph',[49,86,69,64,56],[67,89,85,83,74],[14,26,37,14,9]],
 ['Image retrieval','Indoor Street Sports Food Nature','Global vectors','Region index',[58,61,77,82,74],[73,78,85,86,83],[19,31,28,17,5]],
 ['Speech commands','Studio Cafe Office Car Garden','Raw audio','Noise filter',[93,56,78,66,71],[94,82,86,79,83],[22,35,26,11,6]],
 ['Plot reading','Lines Bars Scatter Heatmap Rings','OCR only','Mark parser',[74,89,51,66,63],[85,92,71,82,76],[13,39,27,14,7]],
 ['Scene matching','Dawn Noon Sunset Night Fog','Keypoints','Dense match',[65,90,71,39,53],[76,88,83,62,65],[11,40,20,21,8]],
 ['Tool selection','Calendar Search Mail Maps Editor','Direct call','Task router',[77,82,71,69,55],[86,90,81,77,73],[7,23,26,36,8]],
 ['Video grounding','Sport Travel Lecture Cooking Dance','Frame score','Clip memory',[64,61,79,70,52],[80,68,84,87,74],[18,28,26,21,7]],
 ['Map labeling','Coast Plains Valley City Delta','Fixed offset','Free anchors',[67,89,76,42,59],[86,90,85,72,78],[10,32,34,15,9]],
 ['Diagram editing','Size Color Shape Text Links','Full redraw','Layer edit',[57,71,62,68,46],[88,94,89,92,74],[15,20,30,24,11]],
 ['Grasp selection','Mug Spoon Towel Box Bottle','Top view','Multi-view',[69,47,50,92,72],[84,68,62,95,85],[29,24,26,14,7]],
 ['Music tagging','Jazz Folk Rock Classical Ambient','Short clips','Long context',[73,61,86,79,55],[87,73,85,91,74],[16,29,35,12,8]],
 ['Storefront OCR','Paint Neon Glass Wood Paper','Single scale','Scale pyramid',[78,58,52,72,91],[85,74,76,86,93],[21,22,31,17,9]],
 ['Memory lookup','Names Dates Routes Events Places','Recent only','Episodic',[83,56,46,68,74],[91,78,70,82,84],[9,24,38,20,9]],
 ['Shape recognition','Cube Sphere Cone Torus Prism','Silhouette','Depth cues',[89,84,75,72,61],[93,94,87,84,81],[18,32,33,10,7]],
 ['Caption alignment','Objects Actions Counts Spatial Order','Token match','Event graph',[84,70,62,55,44],[89,84,69,77,68],[11,29,30,24,6]],
 ['Point tracking','Rush Walk Spin Stop Turn','Optical flow','Track cache',[58,85,46,94,67],[76,90,71,93,82],[20,28,29,13,10]],
 ['Table lookup','Header Span Units Nested Notes','Cell lookup','Row context',[83,61,70,40,52],[92,84,86,67,72],[13,37,24,20,6]],
 ['Visual counting','Icons Cars People Birds Books','Grid count','Region count',[88,71,65,51,59],[93,85,79,65,78],[14,35,30,14,7]],
 ['Sketch retrieval','Chair House Lamp Bike Clock','Edges','Part graph',[71,84,63,58,80],[83,87,78,75,88],[16,34,22,18,10]],
 ['Route planning','Metro Bus Ferry Walk Bike','Greedy','Lookahead',[84,62,81,74,60],[91,84,87,83,75],[8,18,44,23,7]],
 ['Audio retrieval','Rain Waves Crowd Traffic Wind','Spectrum','Audio tokens',[74,65,78,84,52],[87,82,86,89,71],[12,42,23,16,7]],
 ['Object grounding','Color Texture Shape Relation Size','Single cue','Cue fusion',[91,68,76,45,70],[93,78,88,75,82],[16,28,32,18,6]],
 ['Web navigation','Forms Search Tabs Menus Lists','Direct click','Page memory',[51,87,66,59,75],[79,90,81,73,84],[10,24,31,25,10]]
];
const palettes=[
 ['#20658C','#B84C24','#4B9279','#D9A33C','#80588C'],
 ['#653E81','#007A73','#E68B4B','#7396C6','#A44A5F'],
 ['#3B7265','#9D375D','#DDA13D','#89AACA','#365388'],
 ['#3C5189','#A45112','#539E98','#CBB543','#A35C76'],
 ['#7C4B32','#286C9B','#4B9670','#E8AB46','#886890']
];
const ink='#162C40',muted='#44596E',grid='#CAD6DE',white='#FFFFFF';
const mean=arr=>arr.reduce((a,b)=>a+b,0)/arr.length;
const seq=(n,fn)=>Array.from({length:n},(_,i)=>fn(i));
const points=items=>'M '+items.map(pair=>pair.map(S.round).join(' ')).join(' L ');

function figure(topic,study,family,colors){
  const title=topic+' · '+study;
  const c=S.canvas(title,1200,700);
  const text=(id,s,x,y,w,size=22,color=ink,align='left',bold=false)=>
    c.text(id,String(s),x,y,w,size,color,bold,align);
  const middle=(id,s,x,y,w,size,color,bold)=>text(id,s,x-w/2,y,w,size,color,'center',bold);
  c.group('Heading',()=>{
    c.rect('Paper',0,0,1200,700,white);
    c.rect('Accent',41,34,10,46,colors[0],4);
    text('Study title',title,70,32,885,34,ink,'left',true);
    c.rect('Data flag',965,31,192,44,'#E8EEF1',10);
    middle('Data provenance','Synthetic data',1061,41,180,19,muted,true);
  });
  const metric=s=>text('Measure',s,43,104,575,23,muted,'left',true);
  function legend(labels,shapes=false){
    labels.forEach((label,i)=>{
      const x=666+246*i;
      if(i&&shapes)c.rect('Key mark '+i,x-9,110,18,18,colors[i],2);
      else c.oval('Key mark '+i,x,119,10,10,colors[i]);
      text('Series '+i,label,x+20,105,209,22,colors[i],'left',true);
    });
  }
  function chart(floor=0){
    const y=n=>557-(n-floor)*367/(100-floor);
    c.group('Scale',()=>{
      for(let t=floor;t<=100;t+=20){
        c.line('Rule '+t,110,y(t),1150,y(t),t===floor?muted:grid,t===floor?3:1.8);
        text('Tick '+t,t,28,y(t)-13,64,20,muted,'right');
      }
    });
    return y;
  }
  function marker(id,i,x,y,r=8){
    if(i)c.rect(id,x-r,y-r,2*r,2*r,colors[i],2,white,2);
    else c.oval(id,x,y,r,r,colors[i],white,2);
  }
  function finish(brief){
    c.group('Reading note',()=>{
      c.oval('Note marker',54,652,7,7,colors[1]);
      text('Guide',brief,75,637,1080,22,muted);
    });
    return {title,topic,family,brief:topic+' · '+brief,scene:c.scene};
  }
  return {c,text,middle,legend,metric,chart,marker,finish};
}

function comparison(d,paired){
  const {topic,groups,models,scores,colors}=d;
  const {c,text,middle,metric,legend,chart,finish}=figure(topic,'Cohort comparison',
    paired?'dumbbell':'grouped-bars',colors);
  metric('Task success (%)');
  legend(models);
  if(paired){
    c.group('Scale',()=>{
      for(let t=20;t<=100;t+=10){
        const x=235+(t-20)*10.5;
        c.line('Guide '+t,x,178,x,555,grid,1.8);
        middle('Tick '+t,t,x,568,60,20,muted);
      }
    });
  }
  const y=paired?null:chart();
  groups.forEach((g,i)=>c.group('Cohort '+g,()=>{
    const u=scores[0][i],v=scores[1][i];
    if(paired){
      const a=235+(u-20)*10.5,b=235+(v-20)*10.5,cy=208+78*i;
      text(g+' label',g,43,cy-15,154,23,ink,'left',true);
      const offset=Math.abs(a-b)<18?7:0;
      c.line(g+' span',a,cy-offset,b,cy+offset,'#8297A4',6);
      [a,b].forEach((x,k)=>{
        c.oval(g+' dot '+k,x,cy+(k?offset:-offset),8,8,colors[k],white,2);
        middle(g+' rate '+k,scores[k][i],x+(k===(a<b?0:1)?-36:36),cy-14,50,22,colors[k],true);
      });
    }else{
      const x=214+208*i;
      [u,v].forEach((s,k)=>{
        const cx=x-34+k*68;
        c.rect(g+' bar '+k,cx-29,y(s),58,557-y(s),colors[k],3);
        middle(g+' rate '+k,s,cx,y(s)-31,60,21,colors[k],true);
      });
      middle(g+' label',g,x,571,196,23,ink,true);
    }
  }));
  const gains=scores[1].map((n,j)=>n-scores[0][j]),best=Math.max(...gains);
  return finish('Largest gain for '+models[1]+' over '+models[0]+' · '+groups[gains.indexOf(best)]+' (+'+best+' percentage points).');
}

function learning(d,panels){
  const {topic,models,scores,colors,groups}=d;
  const {c,text,middle,metric,legend,chart,marker,finish}=figure(topic,'Label budget',
    panels?'small-multiples':'learning-curves',colors);
  metric('Task success (%)');
  legend(models,true);
  const budgets=[25,50,100,200,400,800];
  const at=(s,j)=>s-(5-j)*(s-20)/8;
  function curve(id,values,k,x,y,r){
    const p=values.map((v,j)=>[x(j),y(v)]);
    c.path(id+' trace',points(p),'none',colors[k],r*.55);
    p.forEach(([cx,cy],j)=>marker(id+' sample '+j,k,cx,cy,r));
  }
  if(panels){
    groups.forEach((g,i)=>c.group('Panel '+g,()=>{
      const left=66+i*224,x=j=>left+j*34,y=s=>550-3.1*s;
      middle(g+' name',g,left+85,176,196,23,ink,true);
      for(let p=0;p<=100;p+=25){
        c.line(g+' grid '+p,left,y(p),left+170,y(p),p===0?muted:grid,2);
        if(i===0)text('Tick '+p,p,8,y(p)-11,49,18,muted,'right');
      }
      scores.forEach((row,k)=>curve(g+' model '+k,budgets.map((n,j)=>at(row[i],j)),k,x,y,6));
      [0,2,5].forEach(j=>middle(g+' budget '+j,budgets[j],x(j),564,48,18,muted));
    }));
  }else{
    const y=chart(20),x=j=>126+200*j;
    scores.forEach((row,k)=>c.group('Series '+models[k],()=>{
      const values=budgets.map((n,j)=>at(mean(row),j));
      curve('Model '+k,values,k,x,y,9);
      values.forEach((v,j)=>middle('Mean '+k+' sample '+j,v.toFixed(1),x(j),y(v)+(k?-40:13),86,20,colors[k],true));
    }));
    budgets.forEach((n,i)=>middle('Budget '+n,n,x(i),569,98,22,muted));
  }
  return finish('Labeled examples (log scale) · Each step doubles the budget from 25 to 800'+(panels?' per cohort.':' across five cohorts.'));
}

function robustness(d,heat){
  const {topic,models,scores,colors,groups,budget}=d;
  const {c,text,middle,metric,finish}=figure(topic,heat?'Missing inputs':'Gain by cohort',
    heat?'heatmap':'intervals',colors);
  if(heat){
    metric(models[1]+' success (%)');
    text('Stress axis','Fraction of input removed (%)',627,104,521,22,muted,'right');
    const shades=['#EFF6F5','#CBE8E1','#96D4C6','#56B5A9','#197B79','#0D515B'];
    for(let j=0;j<6;j++)middle('Removed '+j,j*10,295+151*j,163,135,22,muted,true);
    groups.forEach((g,i)=>c.group('Row '+g,()=>{
      const top=209+77*i;
      text(g+' name',g,38,top+18,159,23,ink,'right',true);
      for(let j=0;j<6;j++){
        const v=Math.round(scores[1][i]*(1-j*.1*(.55+budget[i]/45)));
        const level=Math.max(0,Math.min(5,Math.floor((v-25)/12)));
        c.rect(g+' tile '+j,224+151*j,top,142,68,shades[level],7,white,2);
        const fg=level>=4?white:ink;
        middle(g+' score '+j,v,295+151*j,top+7,126,25,fg,true);
        c.rect(g+' measure '+j,245+151*j,top+49,v,6,fg,3);
      }
    }));
    return finish('Each cell gives a success rate for one input condition. Darker teal indicates higher success.');
  }
  metric('Difference in success (percentage points)');
  text('Contrast',models[1]+' minus '+models[0],620,104,530,22,muted,'right',true);
  const x=v=>357+15*v;
  for(let p=-10;p<=50;p+=10){
    c.line('Reference '+p,x(p),179,x(p),555,p===0?muted:grid,p===0?3:1.8);
    middle('Tick '+p,p,x(p),570,70,20,muted);
  }
  groups.forEach((g,i)=>c.group('Interval '+g,()=>{
    const y=207+i*78,diff=scores[1][i]-scores[0][i],span=2+(budget[i]%6);
    const a=x(diff-span),b=x(diff+span),color=diff>0?colors[1]:colors[0];
    text(g+' name',g,30,y-14,144,22,ink,'left',true);
    c.line(g+' interval',a,y,b,y,color,6);
    for(const cx of [a,b])c.line(g+' cap '+cx,cx,y-11,cx,y+11,color,4);
    c.oval(g+' mean',x(diff),y,11,11,color,white,2);
    text(g+' value',(diff>=0?'+':'')+diff,b+16,y-14,76,21,color,'left',true);
  }));
  return finish('Dots mark the mean gain across five paired runs. Whiskers span the lowest and highest gains.');
}

function speed(d,distribution){
  const {topic,models,scores,colors,budget}=d;
  const {c,middle,metric,legend,chart,marker,finish}=figure(topic,distribution?'Latency distribution':'Speed and quality',
    distribution?'empirical-cdf':'scatter',colors);
  metric(distribution?'Requests completed (%)':'Task success (%)');
  legend(models,true);
  const y=chart(distribution?0:20),x=ms=>110+5.2*ms;
  for(let t=0;t<=200;t+=25)middle('Latency '+t,t,x(t),570,86,20,muted);
  scores.forEach((row,k)=>c.group('Model '+models[k],()=>{
    if(distribution){
      const times=seq(20,j=>Math.round(13+12*k+budget[k]+j*(3+k)+j*j*.08+budget[j%5]*.65)).sort((u,v)=>u-v);
      const p=[[x(0),y(0)]];
      times.forEach((t,j)=>p.push([x(t),y(5*j)],[x(t),y(5*j+5)]));
      p.push([x(200),y(100)]);
      c.path('Distribution '+k,points(p),'none',colors[k],4);
      [4,9,14,19].forEach(j=>marker('Quantile '+k+' '+j,k,x(times[j]),y(5*j+5),10));
    }else{
      row.forEach((rate,i)=>{
        for(let level=0;level<4;level++){
          const ms=12+budget[i]+k*18+level*(28+budget[k]/4)+4*i;
          const score=rate-(3-level)*(rate-26)/6;
          marker('Point '+k+' '+i+' '+level,k,x(ms),y(score),9);
        }
      });
    }
  }));
  return finish(distribution?'Latency (ms) · Twenty requests per system. Markers indicate each quartile.':
    'Latency (ms) · Each point represents one cohort evaluated at one of four compute budgets.');
}

function resources(d,ring){
  const {topic,models,scores,colors,budget,groups}=d;
  const {c,text,middle,metric,finish}=figure(topic,'Runtime breakdown',ring?'donut':'stacked-bars',colors);
  metric(models[1]+' wall time (%)');
  const stages=['Input','Encoding','Scoring','Decoding','Output'];
  if(ring){
    let angle=0;
    const arc=(start,end,r)=>seq(45,j=>{
      const theta=(start+(end-start)*j/44)*Math.PI/50;
      return [335+Math.sin(theta)*r,380-Math.cos(theta)*r];
    });
    budget.forEach((v,i)=>c.group('Component '+stages[i],()=>{
      const next=angle+v;
      const segment=arc(angle,next,213).concat(arc(next,angle,127));
      c.path(stages[i]+' segment',points(segment)+' Z',colors[i],white,4);
      angle=next;
      const y=189+i*82;
      c.oval(stages[i]+' key',667,y+17,12,12,colors[i]);
      text(stages[i]+' label',stages[i],703,y,254,25,ink,'left',true);
      text(stages[i]+' percent',v+'%',992,y,113,25,ink,'right',true);
      c.rect(stages[i]+' rail',704,y+42,399,10,'#E8EEF1',5);
      c.rect(stages[i]+' share',704,y+42,3.99*v,10,colors[i],5);
    }));
    middle('Total','100%',335,335,224,49,ink,true);
    middle('Denominator','Wall time',335,401,216,23,muted);
  }else{
    stages.forEach((s,i)=>{
      const x=83+i*218;
      c.oval(s+' key',x,184,10,10,colors[i]);
      text(s+' label',s,x+21,171,168,22,ink,'left',true);
    });
    groups.forEach((g,i)=>c.group('Budget '+g,()=>{
      const cy=251+69*i;
      text(g+' name',g,45,cy-15,158,22,ink,'left',true);
      let x=218;
      const shift=Math.round((scores[1][i]-mean(scores[1]))/3);
      const shares=budget.slice();
      shares[1]+=shift;shares[2]-=shift;
      shares.forEach((share,j)=>{
        const w=share*9.25;
        c.rect(g+' '+stages[j],x,cy-24,w,48,colors[j],0,white,3);
        middle(g+' percent '+j,share,x+w/2,cy-13,w-4,20,[3,2].includes(j)?ink:white,true);
        x+=w;
      });
    }));
  }
  return finish(ring?'Share of total processing time across all five evaluation cohorts. Each stage is timed separately.':
    'The five stages run in sequence. Each row adds up to 100% of the processing time for that cohort.');
}

module.exports=function build(){
  const studies=[comparison,learning,robustness,speed,resources];
  return topics.flatMap(([topic,groups,first,second,a,b,budget],i)=>{
    const data={topic,groups:groups.split(' '),models:[first,second],scores:[a,b],budget,
      colors:palettes[i%palettes.length]};
    return studies.map((fn,j)=>fn(data,Boolean((i+j)%2)));
  });
};

