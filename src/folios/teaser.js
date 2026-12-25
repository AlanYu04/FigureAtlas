'use strict';
// Each six-digit string gives three vertical blocked intervals. The final number is the survey row.
const S=require('../scene');
const worlds=[
 ['Library courier','Returns desk','Reading room','shelves','124534',1],
 ['Orchard scout','Tool shed','Pear grove','tree rows','245612',4],
 ['Lunar traverse','Lander','Survey ridge','craters','362513',2],
 ['Parcel sorting','Inbound dock','Parcel chute','conveyors','142645',5],
 ['Museum guide','Atrium','Fossil hall','exhibits','451424',3],
 ['Coral mapping','Float','Lagoon','reef walls','251436',5],
 ['Rail inspection','Station','Service bay','platforms','131526',4],
 ['Garden mapping','Glasshouse','Rose beds','hedges','351245',2],
 ['Indoor delivery','Lobby','Studio','partitions','152635',3],
 ['Cave survey','Entrance','East chamber','rock pillars','361425',5],
 ['Workshop rover','Assembly','Tool rack','workbenches','243613',4],
 ['Campus shuttle','Main gate','Observatory','buildings','132435',3],
 ['Harbor survey','Buoy','Marina','breakwaters','352514',1],
 ['Archive retrieval','Desk','Map cases','filing units','142512',2],
 ['Snowfield survey','Base camp','Glacier','ice ridges','162534',4],
 ['Forest inventory','Trailhead','Oak stand','thickets','253614',2],
 ['Airport baggage','Check-in','Belt loader','carousels','341526',5],
 ['Subsea imaging','Mooring','Shelf edge','outcrops','162345',3],
 ['Stage lighting','Wings','Control booth','scenery','342613',2],
 ['Wetland survey','Field hut','Bird hide','reed beds','152436',4],
 ['Station cleaning','Lift','Ticket hall','benches','143612',1],
 ['Recycling line','Intake','Sorting bay','containers','261435',3],
 ['Aquarium tour','Entrance','Kelp tank','display tanks','162435',5],
 ['Volcanic terrain','Shelter','Lava field','boulders','142356',1],
 ['Urban mapping','Quad','Plaza','city blocks','351426',4]
];
const W=9,H=7,cells=Array.from({length:W*H},(_,i)=>i);
const families=['Detour','Range','Territory','Encoding','Cross section'];
const ink='#122E46',blue='#0F5680',mint='#007568',rust='#AF431F',gold='#F6B452',paper='#FFFFFF';
function world([name,start,end,blocks,spec,row]){
  const walls=new Set();
  for(let i=0;i<3;i++)for(let y=Number(spec[2*i]);y<=Number(spec[2*i+1]);y++)walls.add(y*W+2+i*2);
  // The two stations lie on the same horizontal transect.
  const a=row*W,b=a+8,open=cells.filter(i=>!walls.has(i));
  function travel(origin){
    const queue=[origin],dist=new Map([[origin,0]]),prev=new Map();
    for(const i of queue){
      const x=i%W;
      for(const j of [x<8?i+1:-1,i-W,i+W,x?i-1:-1]){
        if(j<0||j>=cells.length||dist.has(j)||walls.has(j))continue;
        dist.set(j,dist.get(i)+1);prev.set(j,i);queue.push(j);
      }
    }
    return {dist,prev};
  }
  const {dist,prev}=travel(a),reverse=travel(b).dist;
  const path=[b];
  while(path[0]!==a)path.unshift(prev.get(path[0]));
  if(dist.size!==open.length||path.length<=9)throw Error('Unusable map '+name);
  const n=path.length-1;
  const front=open.filter(i=>dist.get(i)<=6);
  const owner=open.map(i=>Math.sign(dist.get(i)-reverse.get(i)));
  const counts=[-1,0,1].map(sign=>owner.filter(v=>v===sign).length);
  const line=cells.slice(a,b+1),hits=line.filter(i=>walls.has(i));
  const runs=[];
  for(const i of cells){
    const last=runs.at(-1),wall=walls.has(i);
    if(last?.wall===wall)last.length++;
    else runs.push({wall,length:1});
  }
  return {name,start,end,blocks,row,walls,dist,reverse,a,b,open,path,n,front,counts,line,hits,runs};
}
function figure(w,k){
  const {name,start,end,blocks,row,walls,dist,reverse,a,b,open,path,n,front,counts,line,hits,runs}=w;
  const titles=['A route around the '+blocks,'How far can six moves take us?',
    'Which station is closer?','One map in two representations','What can a single scan miss?'];
  const briefs=[
    'Compare the blocked direct crossing with a shortest four-neighbor route.',
    'Show the expanding set of reachable cells from '+start+' over six moves.',
    'Allocate free cells by walking distance from '+start+' and '+end+'.',
    'Explain the row-major run lengths of the occupancy map for '+name+'.',
    'Compare the row through '+start+' with all blocked cells in the survey.'
  ];
  const title=name+' / '+families[k];
  const c=S.canvas(title,1200,700),{group,rect,oval,text,line:rule}=c;
  const label=(key,t,x,y,width,sz=22,color=ink,align='left',bold=true)=>
    text(key,String(t),x,y,width,sz,color,bold,align);
  const center=(key,t,x,y,width,sz,color)=>label(key,t,x,y,width,sz,color,'center');
  const xy=(i,L,T,s)=>[L+(i%W+.5)*s,T+(Math.floor(i/W)+.5)*s];
  function map(L,T,s,style,markers=[],route=false){
    const pt=i=>xy(i,L,T,s);
    group('Map / '+L,()=>{
      rect('Map backing',L-3,T-3,W*s+6,H*s+6,paper,6);
      for(const i of cells){
        const [x,y]=pt(i),wall=walls.has(i),f=style(i);
        const tag='Tile '+(i%W+1)+'-'+(1+Math.floor(i/W));
        rect(tag,x-s/2+1.3,y-s/2+1.3,s-2.6,s-2.6,wall?'#324E61':f,s*.105);
        if(wall){
          const t=s*.23;
          rule(tag+' ridge',x-t,y+t,x+t,y-t,'#8296A0',s*.065);
          rule(tag+' edge',x-t,y-t*.12,x-t*.12,y-t,'#8296A0',s*.065);
        }
      }
      if(route)group('Traversable route',()=>{
        const d=path.map((i,j)=>(j?'L ':'M ')+pt(i).join(' ')).join(' ');
        c.path('Route casing',d,'none',paper,s*.29);
        c.path('Route center',d,'none',mint,s*.155);
        for(const i of path.slice(1,-1))oval('Waypoint '+i,...pt(i),s*.10,s*.10,paper,mint,2);
      });
      for(const [i,letter,color] of markers){
        const [x,y]=pt(i);
        rect('Station '+letter,x-s*.42,y-s*.42,s*.84,s*.84,color,s*.42,paper,2);
        center('Point '+letter,letter,x-s/2,y-s*.28,s,s*.46,paper);
      }
    });
  }
  const pins=[[a,'A',blue],[b,'B',rust]];
  const ground=()=>'#E5EEF0';
  rect('Paper',0,0,1200,700,paper);
  group('Opening',()=>{
    label('Study',name.toUpperCase(),46,27,720,20,mint);
    label('Provenance','ILLUSTRATIVE GRID',823,27,330,17,'#50677B','right');
    label('Question',titles[k],44,61,1112,41);
  });
  if(k===0){
    map(76,159,48,ground);
    for(const i of line.slice(1,-1)){
      const [x,y]=xy(i,76,159,48);
      if(walls.has(i)){
        oval('Collision '+i,x,y,18,18,rust,paper,2);
        for(const d of [-1,1])rule('Cross '+i+' '+d,x-7,y-7*d,x+7,y+7*d,paper,4);
      }else oval('Direct step '+i,x,y,5,5,rust);
    }
    for(const [i,t,f] of pins){
      const [x,y]=xy(i,76,159,48);
      rect('Direct station '+t,x-20,y-20,40,40,f,20,paper,2);center('Start or end '+t,t,x-22,y-13,44,22,paper);
    }
    c.path('Reroute','M 568 317 L 603 317 L 603 300 L 637 327 L 603 354 L 603 337 L 568 337 Z',gold);
    map(692,159,48,ground,pins,true);
    center('Direct legend',hits.length+' blocked cells on the direct line',30,519,524,24,rust);
    center('Path legend',n+' moves on a shortest route',639,519,538,24,mint);
  }else if(k===1){
    for(const [j,limit] of [2,4,6].entries()){
      const l=40+390*j;
      const around=open.filter(i=>dist.get(i)<=limit);
      map(l,177,38,i=>dist.get(i)>limit?'#E9EFF2':dist.get(i)===limit?'#F3BD62':'#83C6B8',[pins[0]]);
      center('Range '+limit,limit+' moves',l,125,342,24);
      center('Coverage '+limit,around.length+' reachable cells',l,462,342,23,mint);
      rect('Free cells '+limit,l,514,342,16,'#DFEAED',8);
      rect('Reached '+limit,l,514,342*around.length/open.length,16,mint,8);
    }
  }else if(k===2){
    const colors=['#9AC9E3','#F6D478','#F0A888'];
    map(54,145,57,i=>colors[1+Math.sign(dist.get(i)-reverse.get(i))],pins);
    label('Key','Distance by open paths',636,170,543,31);
    let x=636;
    for(const [j,q] of counts.entries()){
      const len=487*q/open.length,y=317+j*62;
      if(q)rect('Share '+j,x,247,len,32,colors[j]);
      x+=len;
      oval('Key '+j,651,y+15,13,13,colors[j],ink,1.5);
      label('Owner '+j,[start,'Same distance',end][j],683,y,290,23);
      label('Count '+j,q+' cells',975,y,148,23,ink,'right');
    }
  }else if(k===3){
    map(48,153,52,ground);
    label('Row order','Read left to right, then down',558,154,596,28);
    let x=560;
    for(const [j,r] of runs.entries()){
      const len=9*r.length;
      rect('Run '+j,x,240,len,65,r.wall?'#324E61':'#C4DDD9');
      x+=len;
    }
    label('Codebook','Lengths of alternating free and blocked runs',558,337,603,22,blue);
    runs.forEach((r,j)=>{
      const cx=559+(j%11)*52,cy=388+Math.floor(j/11)*51;
      rect('Token '+j,cx,cy,45,43,r.wall?'#324E61':'#DCECE9',6);
      center('Run length '+j,r.length,cx,cy+9,45,20,r.wall?paper:ink);
    });
  }else{
    map(48,150,55,i=>line.includes(i)?'#FFD283':'#E5EEF0');
    rect('Transect',47,150+row*55,497,55,'none',5,rust,4);
    label('Scan row','Scan across row '+(row+1),601,164,548,28);
    for(const [j,i] of line.entries()){
      const x=605+59*j;
      rect('Observation '+i,x,244,53,53,walls.has(i)?ink:'#FFD283',6);
      center('Status '+i,walls.has(i)?'1':'0',x,257,53,22,walls.has(i)?paper:ink);
    }
    label('Code legend','0   open         1   blocked',605,318,536,21);
    label('Missed count',(walls.size-hits.length)+' of '+walls.size,600,385,550,48,rust);
    label('Blind region','blocked cells lie outside the scan',601,458,569,25);
  }
  group('Reading guide',()=>{
    const lines=[
      'A   '+start+'      /      B   '+end+'      /      Each step follows a grid edge.',
      'From '+start+', '+front.length+' of '+open.length+' open cells are within reach. Gold marks the advancing edge.',
      'A   '+start+'      /      B   '+end+'      /      Gold marks cells with a tie.',
      'The '+name.toLowerCase()+' map has 63 cells. Its occupancy sequence has '+runs.length+' runs.',
      'Row '+(row+1)+' from '+start+' to '+end+' intersects '+hits.length+' cells occupied by '+blocks+'.'
    ];
    rect('Caption field',42,589,1116,76,'#EBF3F3',10);
    label('Caption',lines[k],65,613,1070,21,ink,'center',false);
  });
  for(const group of c.scene.nodes.filter(n=>n.name.startsWith('Map / '))){
    S.walk(group.children,n=>{n.name=group.name+' / '+n.name;});
  }
  return {title,topic:name,family:families[k],brief:briefs[k],scene:c.scene};
}
module.exports=()=>worlds.flatMap(spec=>families.map((_,i)=>figure(world(spec),i)));
