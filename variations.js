// Paint and translate the editable scene, never a rasterized preview.
(() => {
  'use strict';
  const S=typeof module!=='undefined'?require('./scene.js'):globalThis.AtlasScene;
  const names=['原色','鸢紫与琥珀','深蓝与铜橙','青松与玫瑰','炭黑与朱砂'];
  // Ink, cool accent, warm accent, light, secondary cool, warm label, cool label.
  const palettes=[
    ['#122F42','#007568','#D94732','#FFBE39','#245AC3','#A23D3D','#115F64'],
    ['#251C46','#7151BC','#D86513','#FFBE28','#246099','#974100','#59309C'],
    ['#0A2445','#1768C3','#BC4E25','#F79049','#128899','#87350E','#064C95'],
    ['#12372E','#107961','#C12656','#FF8F9E','#3E58A2','#981D45','#005B47'],
    ['#17191E','#475059','#CF3023','#F9683E','#17191E','#AB1714','#25252C']
  ];
  const swatches=palettes.map(([ink,cool,warm])=>[ink,cool,warm]);
  const rgb=hex=>hex.slice(1).match(/../g).map(channel=>parseInt(channel,16));
  function tint(color,amount){
    return '#'+rgb(color).map(v=>Math.round(255+(v-255)*amount).toString(16).padStart(2,'0')).join('').toUpperCase();
  }
  function paint(color,p,text){
    const [ink,cool,warm,light,secondary,warmText,coolText]=p;
    const key=color.toUpperCase();
    const [r,g,b]=rgb(key),hi=Math.max(r,g,b),lo=Math.min(r,g,b);
    // White highlights and the fruit in the red-apple task carry literal meaning.
    if(['#FFFFFF','#F65A47','#D43E38','#73B281'].includes(key))return color;
    if(key==='#FFFCF5'||key==='#FFFDF7')return '#FFFFFF';
    if(hi<=76||key==='#163740')return ink;
    if(key==="#E7F6F4")return tint(cool,.105);
    if(key==="#DFEEED")return tint(cool,.145);
    if(key==="#F8FDF9")return tint(cool,.04);
    const muted=hi-lo<22||['#456071','#415F66','#617883','#80959E'].includes(key);
    if(muted)return tint(ink,Math.min(1,(255-lo)/201));
    const hot=r===hi;
    if(text)return hot?warmText:coolText;
    if(key==='#A23D3D')return warmText;
    if(key==='#115F64')return coolText;
    if(key==='#FFDCDC')return tint(warm,.31);
    if(key==='#B4DCDC')return tint(cool,.40);
    if(key==='#FFDCB4')return tint(light,.53);
    if(key==='#FFBE39'||key==='#F6B63C')return light;
    // Retain distinct roles for grids, sea, vegetation and hulls.
    const base=hot?warm:b>g+14?secondary:g>r+30&&r>b?secondary:cool;
    if(lo>=115)return tint(base,Math.min(.84,(255-lo)/207));
    if(hot&&g>b+45)return tint(warm,.73);
    return base;
  }
  // The templates encode at most four categories. Zero values omit marks but
  // retain the original index in bar/slice names and the complete legend.
  function chartColors(nodes,[,cool,warm,light,secondary]){
    const colors=[cool,warm,secondary,light];
    const content=nodes.find(n=>n.type==='group'&&n.name==='content');
    if(!content)return;
    const groups=content.children.filter(n=>n.type==='group');
    const hasSeries=groups.some(n=>/^series-[12]$/.test(n.name));
    for(const group of groups){
      const bar=group.name.match(/^bar-([0-3])$/);
      if(bar){
        const mark=group.children.find(n=>n.type==='rect');
        if(mark)mark.fill=colors[bar[1]];
      }else if(/^series-[12]$/.test(group.name)){
        for(const mark of group.children){
          const slice=mark.name.match(/^slice-[12]-([0-3])$/);
          if(!slice||!['path','ellipse'].includes(mark.type))continue;
          // A complete annulus is a stroked circle, unlike a filled sector.
          const key=mark.fill==='none'?'stroke':'fill';
          mark[key]=colors[slice[1]];
        }
      }else if(hasSeries&&group.name==='legend'){
        const keys=group.children.filter(n=>n.type==='rect');
        keys.slice(0,colors.length).forEach((n,i)=>{n.fill=colors[i];});
      }
    }
  }
  function apply(scene,index){
    if(!Number.isInteger(index)||index<0||index>=names.length)throw Error('未知配色');
    return index?recolor(scene,palettes[index]):structuredClone(S.validate(scene));
  }
  // Keep the hue of a selected reference while fitting its range to each role.
  // Reserve two contrasting hues for annotations and a lighter highlight.
  const hex=c=>typeof c==='string'&&/^#[0-9a-f]{6}$/i.test(c);
  function personal(colors){
    const candidates=colors.filter(hex).map(rgb).filter(c=>Math.max(...c)-Math.min(...c)>=22);
    if(!candidates.length)return null;
    function scale(c,lo,hi){
      const min=Math.min(...c),span=Math.max(...c)-min;
      return '#'+c.map(v=>Math.round(lo+(hi-lo)*(v-min)/span).toString(16).padStart(2,'0')).join('').toUpperCase();
    }
    // Prefer chromatic accents to very faint backgrounds of equal hue.
    function select(match,fallback){
      const hits=candidates.filter(match);
      return hits.find(c=>Math.max(...c)-Math.min(...c)>=65)||hits[0]||rgb(fallback);
    }
    const cool=select(([r,g,b])=>Math.max(g,b)>r+12,'#007568');
    const warm=select(([r,g,b])=>r>=Math.max(g,b)-12,'#D94732');
    const secondary=cool[1]>=cool[2]?'#4256B4':'#16877C';
    return [scale(cool,21,57),scale(cool,24,147),scale(warm,48,212),
      scale(warm,123,250),secondary,scale(warm,24,131),scale(cool,14,96)];
  }
  function recolor(scene,palette){
    if(!Array.isArray(palette)||palette.length!==7||!palette.every(hex))throw Error('无效的配色');
    const next=structuredClone(S.validate(scene));
    S.walk(next.nodes,node=>{
      for(const key of ['fill','stroke']){
        if(node[key]&&node[key]!=='none')node[key]=paint(node[key],palette,node.type==='text');
      }
    });
    chartColors(next.nodes,palette);
    return S.validate(next);
  }

  function move(scene,index,dx,dy){
    const next=structuredClone(S.validate(scene));
    const group=next.nodes[index];
    if(!Number.isInteger(index)||group?.type!=='group')throw Error('请选择顶层分组');
    if(!Number.isFinite(dx)||!Number.isFinite(dy))throw Error('无效的位移');
    if(!dx&&!dy)return next;
    const deltas=[dx,dy],bounds=[scene.width,scene.height];
    // Absolute path coordinates alternate x/y, including every Q and C control.
    // Checking the complete control hull also bounds the rendered curve.
    S.walk([group],n=>{
      if(n.type==='group')return;
      const pad=n.stroke&&n.stroke!=='none'?(n.sw??1)/2:0;
      function translate(value,axis,extent=0){
        const shifted=value+deltas[axis];
        if(shifted<0||shifted+extent>bounds[axis]||
            (deltas[axis]<0&&shifted<pad)||(deltas[axis]>0&&shifted+extent+pad>bounds[axis]))throw Error('移动会超出画布，请减小位移');
        return shifted;
      }
      if(n.type==='path'){
        let i=0;
        n.d=n.d.match(/[MLCQZ]|-?\d+(?:\.\d+)?/g).map(token=>{
          if(/[MLCQZ]/.test(token))return token;
          const value=translate(Number(token),i++%2);
          return String(value).includes('e')?value.toFixed(12):String(value);
        }).join(' ');
      }else{
        n.x=translate(n.x,0,n.w);
        n.y=translate(n.y,1,n.h);
      }
    });
    return S.validate(next);
  }

  globalThis.AtlasVariants={names,swatches,apply,move,personal,recolor};
  if(typeof module!=='undefined')module.exports=globalThis.AtlasVariants;
})();
