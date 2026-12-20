// Convert only the local template renderer's output, never user-supplied SVG.
(() => {
  'use strict';
  if(typeof module!=='undefined'){
    require('./vectors.js');
    require('./design.js');
    require('./scene.js');require('./starter-icons');
  }
  const D=globalThis.AtlasDesign,S=globalThis.AtlasScene;
  const unsupported=()=>{throw Error('此图标或图形暂不支持原生导出，请换用内置图标或导出 SVG');};
  const plain=s=>s.replaceAll('&quot;','"').replaceAll('&gt;','>').replaceAll('&lt;','<').replaceAll('&amp;','&');
  function paint(color,opacity=1){
    if(color==='none')return color;
    if(color==='white')color='#ffffff';
    if(/^#[a-f\d]{3}$/i.test(color))color=color.replace(/[^#]/g,c=>c+c);
    // Tinted regions in the 12 templates all sit on a white canvas.
    return color.replace(/[\da-f]{2}/gi,v=>Math.round(255+(parseInt(v,16)-255)*opacity).toString(16).padStart(2,'0'));
  }

  // SVG endpoint arc to center parameterization, then cubic segments of at most 90°.
  function arc(emit,x,y,rx,ry,angle,large,sweep,u,v){
    if(x===u&&y===v)return;
    if(!rx||!ry)return emit('L',u,v);
    const phi=angle*Math.PI/180,c=Math.cos(phi),s=Math.sin(phi);
    const X=((x-u)*c+(y-v)*s)/2,Y=((y-v)*c-(x-u)*s)/2;
    const scale=Math.max(1,Math.hypot(X/rx,Y/ry));
    rx*=scale;ry*=scale;
    const a=X/rx,b=Y/ry,k=(large===sweep?-1:1)*Math.sqrt(Math.max(0,1/(a*a+b*b)-1));
    const cx=k*b,cy=-k*a;
    const map=(i,j)=>[(x+u)/2+c*rx*(cx+i)-s*ry*(cy+j),(y+v)/2+s*rx*(cx+i)+c*ry*(cy+j)];
    let t=Math.atan2(b-cy,a-cx);
    let span=Math.atan2(-b-cy,-a-cx)-t;
    if(sweep&&span<0)span+=2*Math.PI;
    if(!sweep&&span>0)span-=2*Math.PI;
    const count=Math.max(1,Math.ceil(Math.abs(span)/(Math.PI/2))),step=span/count,f=4/3*Math.tan(step/4);
    for(let n=1;n<=count;n++){
      const first=map(Math.cos(t)-f*Math.sin(t),Math.sin(t)+f*Math.cos(t));
      t+=step;
      const second=map(Math.cos(t)+f*Math.sin(t),Math.sin(t)-f*Math.cos(t));
      emit('C',...first,...second,...(n===count?[u,v]:map(Math.cos(t),Math.sin(t))));
    }
  }

  function path(d,{x:tx,y:ty,k}){
    const out=[];
    const emit=(cmd,...pts)=>out.push(cmd,...pts.map((v,i)=>Math.round((v*k+(i%2?ty:tx))*10000)/10000));
    const number=/[+-]?(?:\d+\.?\d*|\.\d+)(?:[Ee][+-]?\d+)?/y,flag=/[01]/y;
    let i=0,x=0,y=0,x0,y0,control,command;
    function skip(){while(i<d.length&&/[\s,]/.test(d[i]))i++;}
    function read(rx=number){
      skip();rx.lastIndex=i;
      const m=rx.exec(d);
      if(!m)unsupported();
      i=rx.lastIndex;
      return Number(m[0]);
    }
    for(;;){
      skip();
      if(i===d.length)break;
      if(/[A-Za-z]/.test(d[i]))command=d[i++];
      if(!command)unsupported();
      const op=command.toUpperCase(),relative=op!==command;
      const pair=()=>[read()+(relative?x:0),read()+(relative?y:0)];
      let last;
      if(op==='Z'){
        emit('Z');x=x0;y=y0;command=null;
      }else if(op==='A'){
        const params=[read(),read(),read(),read(flag),read(flag)],end=pair();
        arc(emit,x,y,...params,...end);
        [x,y]=end;
      }else if(op==='C'||op==='S'||op==='Q'||op==='T'){
        const curve=op==='C'||op==='S'?'C':'Q';
        const first=op===curve?pair():control?.curve===curve?[2*x-control.x,2*y-control.y]:[x,y];
        const second=curve==='C'?pair():first;
        [x,y]=pair();
        emit(curve,...first,...(curve==='C'?second:[]),x,y);
        last={curve,x:second[0],y:second[1]};
      }else{
        if(op==='H')x=read()+(relative?x:0);
        else if(op==='V')y=read()+(relative?y:0);
        else if(op==='M'||op==='L')[x,y]=pair();
        else unsupported();
        emit(op==='M'?'M':'L',x,y);
        if(op==='M'){x0=x;y0=y;command=relative?'l':'L';}
      }
      control=last;
    }
    return out.join(' ');
  }

  function fromDesign(input){
    const spec=D.readDesign(input);
    return convert(D.draw(spec),spec.title.toWellFormed().replace(/[\x00-\x1f\ufffe\uffff]/g,' ')||D.types[spec.type],800,400);
  }
  // iconSVG wraps a 32-unit glyph with four units of padding on each side.
  function fromIcon(id,paint,x,y,size,starter){
    if(![x,y,size].every(Number.isFinite)||size<=0)unsupported();
    const kit=globalThis.AtlasStarterIcons;
    if(kit?.has(id))return convert(kit.svg(id,starter),id,Math.max(16,x+size),Math.max(16,y+size),x,y,size/100);
    if(!globalThis.AtlasVectors.get(id)?.nativeReady)unsupported();
    const k=size/32;
    return convert(D.iconSVG(id,paint),id,Math.max(16,x+size),Math.max(16,y+size),x-4*k,y-4*k,k);
  }
  function convert(markup,name,width,height,tx=0,ty=0,k=1){
    const notices=[];
    const svg=markup.replace(/<metadata>([\s\S]*?)<\/metadata>/g,(_,notice)=>{
      notices.push(plain(notice));return '';
    });
    const root={children:[],x:tx,y:ty,k,fill:'#000000',stroke:'none',sw:1};
    const stack=[root];
    // The renderer escapes all label text. Only trusted bundled shapes can introduce tags.
    for(const [,end,tag,attrs,body] of svg.matchAll(/<(\/?)(\w+)\b([^>]*)>([^<]*)/g)){
      if(end){
        if(tag==='text')continue;
        const group=stack.pop();
        if(group.tag!==tag)unsupported();
        if(group.children.length)stack.at(-1).children.push({type:'group',name:group.name,children:group.children});
        continue;
      }
      const p=stack.at(-1),a=Object.fromEntries(Array.from(attrs.matchAll(/([\w-]+)="([^"]*)"/g),m=>[m[1],m[2]]));
      const outer=tag==='svg'&&p===root;
      const name=a.id||(outer?'canvas':tag==='svg'||a.transform?'icon':tag+'-'+(p.children.length+1));
      const fill=paint(a.fill??p.fill,a['fill-opacity']),stroke=paint(a.stroke??p.stroke),sw=Number(a['stroke-width']??p.sw);
      if(a['fill-rule']==='evenodd'||a.opacity||a.style||a['clip-path'])unsupported();
      if(tag==='g'||tag==='svg'){
        const frame={name,tag,fill,stroke,sw,x:p.x,y:p.y,k:p.k,children:[]};
        if(a.transform){
          const m=a.transform.match(/^translate\(([\d.]+) ([\d.]+)\) scale\(([\d.]+)\)$/);
          if(!m)unsupported();
          frame.x+=+m[1]*p.k;frame.y+=+m[2]*p.k;frame.k*=+m[3];
        }
        if(tag==='svg'&&!outer){
          const [x,y,w,h]=a.viewBox.split(/\s+/).map(Number);
          if(x||y||!(w>0&&h>0))unsupported();
          const scale=Math.min(a.width/w,a.height/h);
          frame.x+=(+a.x+(a.width-w*scale)/2)*p.k;
          frame.y+=(+a.y+(a.height-h*scale)/2)*p.k;
          frame.k*=scale;
        }
        stack.push(frame);
        continue;
      }
      if(a.transform)unsupported();
      const shape={name,type:tag,fill,stroke,sw:sw*p.k};
      const x=p.x+(a.x||0)*p.k,y=p.y+(a.y||0)*p.k;
      if(tag==='text'){
        const text=plain(body);
        if(!text)continue;
        const size=+a['font-size'],h=size*1.22,anchor=a['text-anchor'];
        const w=Math.max(size,Array.from(text).reduce((n,ch)=>n+(/[ -~]/.test(ch)?.7:1),0)*size);
        const offset=anchor==='end'?1:anchor==='middle'?.5:0;
        Object.assign(shape,{name:'label · '+text,text,size,bold:+a['font-weight']>=600,
          x:x-w*offset,y:y-h/2-size*.34,w,h,align:offset===1?'right':offset?'center':'left'});
      }else if(tag==='rect'){
        const w=a.width*p.k,h=a.height*p.k;
        if(!w||!h)continue;
        Object.assign(shape,{x,y,w,h,r:(a.rx||0)*p.k});
      }else if(tag==='circle'||tag==='ellipse'){
        const rx=(a.rx||a.r)*p.k,ry=(a.ry||a.r)*p.k;
        Object.assign(shape,{type:'ellipse',x:p.x+a.cx*p.k-rx,y:p.y+a.cy*p.k-ry,w:2*rx,h:2*ry});
      }else{
        let d=a.d;
        if(tag==='line')d='M'+[a.x1,a.y1,a.x2,a.y2].join(' ');
        else if(tag==='polyline'||tag==='polygon')d='M'+a.points+(tag==='polygon'?'Z':'');
        else if(tag!=='path')unsupported();
        Object.assign(shape,{type:'path',d:path(d,p)});
      }
      p.children.push(shape);
    }
    if(stack.length!==1||root.children.length!==1)unsupported();
    const scene={version:1,name,width,height,nodes:root.children[0].children};
    if(notices.length)scene.notices=notices;
    return S.validate(scene);
  }
  globalThis.AtlasTemplate={fromDesign,fromIcon};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasTemplate;
})();
