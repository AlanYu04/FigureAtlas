(() => {
  'use strict';
  // Aggregate downsampled pixels, never store pixel buffers in preference records.
  function describe(pixels) {
    if (pixels.length !== 48*48*4) throw Error('需要 48 × 48 RGBA 像素');
    const visual=Array(32).fill(0), bins=new Map();
    for(let n=0;n<48*48;n++){
      const i=n*4, a=pixels[i+3]/255;
      const r=Math.round(pixels[i]*a+255*(1-a)),g=Math.round(pixels[i+1]*a+255*(1-a)),
        b=Math.round(pixels[i+2]*a+255*(1-a));
      const pos=Math.floor(n/576)*4+Math.floor(n%48/12);
      const tint=Math.max(r,g,b)-Math.min(r,g,b);
      visual[pos]+=(1-(r*.299+g*.587+b*.114)/255)/144;
      visual[pos+16]+=tint/255/144;
      if(tint<23)continue;
      const key=(r>>5)*64+(g>>5)*8+(b>>5),v=bins.get(key)||[0,0,0,0];
      v[0]++;v[1]+=r;v[2]+=g;v[3]+=b;
      bins.set(key,v);
    }
    const paint=[];
    for(const [count,...sums] of [...bins.values()].sort((a,b)=>b[0]-a[0])){
      const c=sums.map(v=>Math.round(v/count));
      if(paint.every(other=>Math.hypot(...other.map((v,i)=>v-c[i]))>64))paint.push(c);
      if(paint.length===4)break;
    }
    const colors=paint.map(rgb=>'#'+rgb.map(n=>n.toString(16).padStart(2,'0')).join('')).join(' ');
    return {visual:visual.map(v=>Number(v.toFixed(4))),colors};
  }
  async function inspect(src,thumbnail=false){
    const im=new Image();
    im.src=src;await im.decode();
    if(im.naturalWidth*im.naturalHeight>40000000)throw Error('图片尺寸过大');
    const canvas=document.createElement('canvas');
    const draw=(w,h)=>{
      canvas.width=w;canvas.height=h;
      const g=canvas.getContext('2d',{willReadFrequently:true});
      g.fillStyle='white';g.fillRect(0,0,w,h);
      g.drawImage(im,0,0,w,h);
      return g;
    };
    const pixels=draw(48,48).getImageData(0,0,48,48).data;
    const info=describe(pixels);
    info.width=im.naturalWidth;
    info.height=im.naturalHeight;
    let white=0;
    for(let i=0;i<pixels.length;i+=4)if(Math.min(pixels[i],pixels[i+1],pixels[i+2])>235)white++;
    info.whitespace=+(white/(48*48)).toFixed(3);
    if(thumbnail){
      const scale=Math.min(1,1280/Math.max(im.naturalWidth,im.naturalHeight));
      draw(Math.max(1,Math.round(im.naturalWidth*scale)),Math.max(1,Math.round(im.naturalHeight*scale)));
      info.image=canvas.toDataURL('image/webp',.87);
    }
    return info;
  }
  async function fromFile(file){
    if(!/^(image\/(png|webp|jpeg))$/.test(file.type)||file.size>12*1024*1024)throw Error('单图限 12 MB');
    const buffer=await file.arrayBuffer();
    const digest=await crypto.subtle.digest('SHA-256',buffer);
    const id='upload-'+Array.from(new Uint8Array(digest),v=>v.toString(16).padStart(2,'0')).join('');
    const url=URL.createObjectURL(file);
    try{
      return {id,title:file.name,source:'',batch:'本地导入',decision:'',parts:[],auto:false,
        ...await inspect(url,true)};
    }finally{URL.revokeObjectURL(url);}
  }
  globalThis.AtlasVisual={describe,inspect,fromFile};
})();
