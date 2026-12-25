'use strict';
// Five counterexamples grounded in the same delivery jobs. All measurements
// below describe constructed scenarios, not measurements of a deployed system.
const S=require('../scene');
const {fromIcon}=require('../template');

// Site, cargo, icon, origin, destination, obstruction, case width (cm),
// obstruction's position and span (floor grid), scan interval (ms).
const jobs=[
  ['Library','Book set','books','Returns','Stacks','Book cart',26,3,2,120],
  ['Art studio','Brush kit','paintbrush','Wash bay','Easel','Screen',12,4,3,170],
  ['Gift shop','Gift box','wrapped-gift','Packing','Pickup','Display',33,5,4,270],
  ['Playroom','Teddy bear','teddy-bear','Toy rack','Story rug','Toy bin',29,6,5,280],
  ['Photo lab','Camera','camera','Locker','Studio','Backdrop',22,7,6,110],
  ['Mail room','Letter tray','envelope','Sorter','Dispatch','Mailbag',36,3,3,190],
  ['Sports hall','Basketball','basketball','Gym store','Court','Ball cart',28,4,4,140],
  ['Archive','File box','card-file-box','Intake','Vault','Drawer',40,5,5,330],
  ['Greenhouse','Plant pot','potted-plant','Nursery','Sun deck','Planter',21,6,6,250],
  ['Sound booth','Headphones','headphone','Mixer','Booth','Amp rack',24,7,2,130],
  ['Lunch hall','Lunch box','bento-box','Kitchen','Table','Trolley',20,3,4,200],
  ['Print room','Printer','printer','Service','Desk','Paper bin',48,4,5,340],
  ['Bakery','Bread tin','bread','Cooling','Counter','Tray rack',17,5,6,150],
  ['Rental desk','Tool case','toolbox','Store','Checkout','Cabinet',44,6,2,210],
  ['Costume shop','Hat box','top-hat','Backstage','Fitting','Mirror',38,7,3,320],
  ['Skate rink','Skates','ice-skate','Hire desk','Bench','Lockers',35,3,5,240],
  ['Newsroom','Press bundle','newspaper','Press','News desk','Pallet',32,4,6,160],
  ['Dance school','Ballet shoes','ballet-shoes','Wardrobe','Stage','Partition',16,5,2,230],
  ['Media vault','Tape case','videocassette','Ingest','Shelf','Tape rack',14,6,3,300],
  ['Electronics','Mouse kit','computer-mouse','Parts','Assembly','Worktop',11,7,4,100],
  ['Film set','Video camera','video-camera','Prop van','Set','Tripod',41,3,6,310],
  ['Game cafe','Puzzle box','puzzle-piece','Game wall','Table','Bench',31,4,2,260],
  ['School','Crayons','crayon','Supply','Classroom','Cubby',18,5,3,220],
  ['Stationery','Notebook','notebook','Stock','Till','Stand',23,6,4,180],
  ['Market','Fruit crate','pineapple','Loading','Stall','Crates',52,7,5,290]
];

const ink='#1D3146',muted='#495E73',red='#B33D2E',green='#087163',blue='#295995';
const mint='#DCF3E9',peach='#FFE1CF',paper='#F2F6FA';
const families=[
  ['path obstruction','Can the shortest route be blocked?',route],
  ['line of sight','How much does one view miss?',sight],
  ['sensor delay','Which parcel triggered the scan?',timing],
  ['context loss','What did the robot forget?',recall],
  ['clearance constraint','Will the closest slot fit?',clearance]
];

function draw(row,[family,question,paint]){
  const [site,item,icon,origin,dest,block,width,col,span,interval]=row;
  const title=site+'  /  '+question;
  const c=S.canvas(title,1200,700);
  const notices=new Set();
  function symbol(id,x,y,size,name){
    const s=fromIcon('fluent-'+id,ink,x,y,size);
    for(const n of s.notices||[])notices.add(n);
    c.scene.nodes.push({type:'group',name,children:s.nodes});
  }
  function label(name,value,x,y,w,size=22,color=ink,align='left',bold=true){
    c.text(name,value,x,y,w,size,color,bold,align);
  }
  function arrow(name,x,y,end,color){
    c.line(name+' shaft',x,y,end-12,y,color,5);
    c.path(name+' tip','M '+(end-15)+' '+(y-9)+' L '+end+' '+y+' L '+(end-15)+' '+(y+9)+' Z',color);
  }
  function cross(x,y){
    c.line('Cross down',x-8,y-8,x+8,y+8,red,5);
    c.line('Cross up',x-8,y+8,x+8,y-8,red,5);
  }
  c.rect('Page',0,0,1200,700,'#FFFFFF');
  c.group('Delivery context',()=>{
    label('Context',site.toUpperCase()+'   /   '+item.toUpperCase(),52,30,720,19,green);
    label('Source','Illustrative scenario',865,30,280,19,muted,'right',false);
    label('Question',question,50,70,1090,43);
  });
  const brief=paint({...c,label,arrow,cross,symbol},{site,item,icon,origin,dest,block,width,col,span,interval});
  c.group('Takeaway',()=>{
    c.rect('Accent',50,601,9,62,green,4);
    label('Lesson',brief,80,614,1080,24,ink);
  });
  c.scene.notices=[...notices];
  const seen=new Map();
  S.walk(c.scene.nodes,n=>{
    const count=(seen.get(n.name)||0)+1;
    seen.set(n.name,count);
    if(count>1)n.name+=' '+count;
  });
  return {title,topic:site+' / '+item,family,brief,scene:S.validate(c.scene)};
}

function route(c,{origin,dest,item,icon,block,col,span}){
  const x=175+col*67,w=94+span*26,h=58+span*11;
  const top=355-h/2;
  c.group('Floor plan',()=>{
    c.rect('Tiles',52,164,1096,396,paper,18);
    for(let i=0;i<19;i++)for(let j=0;j<6;j++)c.oval('Grid point',96+i*56,219+j*57,1.9,1.9,'#BCCDD8');
    c.label('Start',origin,68,442,180,22,ink,'center');
    c.label('Finish',dest,935,442,194,22,ink,'center');
  });
  c.group('Blocked shortcut',()=>{
    c.line('Direct route',210,355,990,355,red,5,true);
    c.rect('Obstacle',x,top,w,h,'#FCD8BD',8,red,3);
    for(let i=0;i<span;i++)c.rect('Stripe',x+15+i*(w-28)/span,top+10,13,8,red,2);
    c.label('Obstacle label',block,x+2,340,w-4,21,red,'center');
    c.cross(x-18,355);
  });
  c.group('Detour',()=>{
    c.path('Open path','M 207 337 L '+(x-70)+' 236 L '+(x+w+70)+' 236 L 975 337','none',green,7);
    for(const a of [x-70,x+w+70])c.oval('Turn',a,236,9,9,'#FFFFFF',green,5);
    c.arrow('Route direction',x+w/2-30,236,x+w/2+30,green);
    c.label('Passable','Open route',x-40,181,w+80,21,green,'center');
    c.label('Attempt','Blocked shortcut',x+w/2-110,439,220,20,red,'center');
    c.label('Cargo','Carry the '+item.toLowerCase()+' from '+origin+' to '+dest,95,501,1010,23,ink,'center');
  });
  c.symbol(icon,99,297,117,'Cargo');
  c.symbol('inbox-tray',973,295,118,'Destination');
  return 'A straight line to '+dest+' would cross the '+block.toLowerCase()+'. Check free space before routing.';
}

function sight(c,{block,icon,col,span,site}){
  const x=335+col*38,r=31+span*2;
  const left=152,far=1040,cy=352;
  const extent=r*(far-left)/(x-left);
  const hidden=span-1;
  c.group('Overhead view',()=>{
    c.rect('Floor',50,161,1100,403,paper,19);
    c.path('Field of view','M 152 352 L 1040 167 L 1040 537 Z','#D3ECE7');
    c.path('Blind wedge','M '+x+' '+(cy-r)+' L '+far+' '+(cy-extent)+' L '+far+' '+(cy+extent)+' L '+x+' '+(cy+r)+' Z',peach);
    for(const dir of [-1,1])c.line('Sight limit',left,cy,far,cy+dir*extent,red,2.5,true);
    c.rect('Occluder',x-14,cy-r,28,2*r,ink,6);
    c.label('Blocker',block,x-95,cy-r-50,190,20,ink,'center');
    c.label('View','Camera',70,428,143,20,ink,'center');
    c.label('Overhead','Top view',79,185,175,20,muted);
    c.label('Hidden count',hidden+' hidden',650,490,250,23,red,'center');
    c.label('Visible count','2 visible',652,186,224,23,green,'center');
  });
  c.symbol('camera',85,298,110,'Camera body');
  const positions=[[975,200],[978,501]];
  for(let i=0;i<hidden;i++)positions.push([670+i*(341/hidden),cy+((i%2)*2-1)*Math.min(13,3+i*4)]);
  positions.forEach(([cx,y],i)=>{
    c.oval('Item outline',cx,y,31,31,'#FFFFFF',i<2?green:red,3);
    c.symbol(icon,cx-26,y-26,52,'Item');
  });
  return site+' needs another viewpoint. Only 2 of '+(hidden+2)+' items are visible.';
}

function timing(c,{interval,item,icon}){
  const delay=interval+Math.round(interval*.26);
  const gap=114+interval*.23,anchor=242;
  const event=anchor+gap*1.5,arrival=event+gap*delay/interval;
  c.group('Conveyor',()=>{
    c.label('Input','Parcel order',48,209,180,22);
    for(let i=0;i<4;i++){
      const x=anchor+i*gap;
      c.rect('Parcel window',x,158,gap-5,111,i===1?mint:i===2?peach:paper,13);
      c.label('Identifier','P'+(i+1),x+5,237,gap-15,19,ink,'center');
    }
    c.arrow('Belt direction',anchor+4*gap+13,213,1125,ink);
  });
  for(let i=0;i<4;i++)c.symbol(i===1?icon:'wrapped-gift',anchor+(i+.5)*gap-34,165,66,'Parcel');
  c.group('Scan alignment',()=>{
    c.label('Physical event','Scanner',48,330,170,22);
    c.label('Observed event','Event log',48,457,170,22);
    const end=anchor+4*gap;
    for(const [x,y,color] of [[event,356,green],[arrival,483,red]]){
      c.path('Detector pulse','M '+anchor+' '+y+' L '+(x-15)+' '+y+' L '+x+' '+(y-49)+' L '+(x+15)+' '+y+' L '+end+' '+y,'none',color,5);
      c.line('Parcel link',x,273,x,y-48,color,2,true);
    }
    c.arrow('Delay',event,402,arrival,blue);
    c.label('Latency',delay+' ms lag',arrival+15,386,235,22,blue);
    c.label('Acquisition','P2',end+20,325,95,22,green);
    c.label('Incorrect match','P3',end+20,454,95,22,red);
    c.label('Spacing','One parcel every '+interval+' ms',238,525,450,22,muted);
    c.label('Cargo detail','P2 carries the '+item.toLowerCase(),706,525,439,22,ink,'right');
  });
  return 'Match by capture time. A '+delay+' ms delay puts the P2 scan in the P3 window.';
}

function recall(c,{item,icon,origin,dest,col,span}){
  const count=col+span+2,limit=span,step=1010/count;
  const boundary=93+(count-limit)*step;
  c.group('Event history',()=>{
    c.label('First event','Dispatch at '+origin,65,153,515,23,blue);
    c.label('Buffer size','Recent memory holds '+limit+' events',610,153,525,23,green,'right');
    c.rect('Recent window',boundary-5,222,step*limit+13,109,mint,13);
    for(let i=0;i<count;i++){
      const x=93+i*step;
      c.rect('Event',x,233,step-9,86,i===0?peach:i<count-limit?paper:'#B3E0D2',11);
      c.label('Order',String(i+1),x,264,step-9,21,i===0?red:ink,'center');
    }
    c.line('Window edge',boundary-12,203,boundary-12,342,green,3,true);
    c.line('Lost record',93+step/2,320,93+step/2,369,red,3,true);
    c.label('Old event','First record fell out',67,381,360,22,red);
    c.label('Query','Where does it go?',733,381,399,22,ink,'right');
  });
  c.symbol(icon,68,443,102,'Item');
  c.group('Original instruction',()=>{
    c.label('Item name',item,196,474,210,24);
    c.arrow('Assignment',412,491,485,blue);
    c.label('Location',dest,508,474,235,24,blue);
    c.rect('Missing field',847,452,265,76,peach,19);
    c.label('Uncertain','Unknown',851,473,256,25,red,'center');
  });
  return 'Keep the assignment from '+origin+' in memory until delivery to '+dest+'.';
}

function clearance(c,{width,icon,item,dest,span}){
  const gap=span,slots=[width-gap,width+gap,width+gap+4];
  const scale=4;
  c.group('Object size',()=>{
    const x=182,w=width*scale;
    c.rect('Case',x-w/2,241,w,142,'#F2DEB1',8,'#795635',3);
    c.line('Dimension',x-w/2,411,x+w/2,411,ink,3);
    for(const side of [-1,1])c.line('Tick',x+side*w/2,403,x+side*w/2,419,ink,3);
    c.label('Case label',item,40,173,285,23,ink,'center');
    c.label('Case width',width+' cm',42,429,280,23,ink,'center');
    c.label('Context','Drop at '+dest,42,511,280,20,muted,'center');
  });
  const size=Math.min(98,width*scale-5);
  c.symbol(icon,182-size/2,312-size/2,size,'Cargo');
  c.group('Openings by proximity',()=>{
    c.label('Rank','Closest',360,173,185,21,blue);
    c.arrow('Distance increases',506,186,977,blue);
    c.label('Far','Farthest',989,173,160,21,blue,'right');
    slots.forEach((s,i)=>{
      const x=477+i*272,w=s*scale;
      c.group('Slot '+(i+1),()=>{
        c.rect('Void',x-w/2,245,w,140,i?mint:peach);
        c.path('Frame','M '+(x-w/2)+' 385 L '+(x-w/2)+' 240 L '+(x+w/2)+' 240 L '+(x+w/2)+' 385','none',ink,8);
        if(i===0)c.cross(x,312);
        else c.path('Pass','M '+(x-11)+' 311 L '+(x-2)+' 320 L '+(x+12)+' 303','none',green,5);
        c.label('Size',s+' cm',x-112,429,224,23,ink,'center');
        c.label('Choice',['Too narrow','First fit','Also fits'][i],x-125,509,250,21,i===0?red:green,'center');
      });
    });
  });
  return 'The '+width+' cm case misses by '+gap+' cm. Check width before ranking slots by distance.';
}

module.exports=function build(){return families.flatMap(f=>jobs.map(job=>draw(job,f)));};
