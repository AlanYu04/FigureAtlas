// Editable SVG templates. Only named, validated fields may affect the output.
(() => {
  'use strict';
  const types={teaser:'宣传首图',why:'动机对照',style:'样式对照',evidence:'问题与证据',failure:'失败路径',
    method:'三阶段方法',rules:'三线表',matrix:'色块表',bar:'柱状图',pie:'饼图',ring:'环形图',nested:'双层环形图'};
  const isDiagram=type=>['method','why','teaser','style','evidence','failure'].includes(type);
  const isTable=type=>type==='rules'||type==='matrix';
  const fonts={
    plain:'Arial, Helvetica, PingFang SC, Microsoft YaHei, sans-serif',
    yahei:'Microsoft YaHei, Microsoft YaHei UI, PingFang SC, Arial, sans-serif',
    glow:'Glow Sans SC, Source Han Sans SC, Noto Sans CJK SC, PingFang SC, sans-serif',
    hand:'Segoe Print, Bradley Hand, LXGW WenKai, Kaiti SC, STKaiti, KaiTi, cursive'
  };
  const fontNames={plain:'Arial / Helvetica',yahei:'微软雅黑',glow:'未来荧黑',hand:'手写批注'};
  const schemes={
    '海湾':['#164576','#0b8271','#e3a442','#a7c9de'],
    '紫藤':['#574490','#be552a','#358498','#d9b7dc'],
    '松林':['#124c43','#4b9272','#cd913e','#c4d9bc'],
    '蓝阶':['#0b365f','#216997','#5899bc','#a8ccde'],
    '石墨':['#26374b','#62728a','#989fb1','#cdd5df'],
    '秋日':['#82402e','#c6743c','#755994','#e6b84b']
  };
  // All paths are authored here on a 32 × 32 grid.
  const glyphs={
    search:['检索','<circle cx="13" cy="13" r="8.5"/><path d="m19 19 9 9M9 13h8m-4-4v8"/>'],
    robot:['智能体','<rect x="4" y="9" width="24" height="18" rx="5"/><path d="M16 9V5m-7 7h0m1 5v2m12-2v2m-9 4h6M1 16v5m30-5v5"/><circle cx="16" cy="4" r="2"/>'],
    guide:['导师','<path d="M3 28c1-10 18-10 19 0M2 8l10-5 11 5-11 4zM22 9v6m2 5 2 2 4-5"/><path d="M7 11v3a5 5 0 0 0 10 0v-3"/>'],
    paper:['论文','<path d="M6 3h13l7 7v19H6zM19 3v8h7M10 15h12m-12 5h12m-12 5h8"/>'],
    data:['数据库','<ellipse cx="16" cy="7" rx="11" ry="4"/><path d="M5 7v18c0 5 22 5 22 0V7M5 16c0 5 22 5 22 0"/>'],
    train:['训练','<path d="M17 3c4 9-4 10 2 15 2-2 3-4 3-7 10 10 3 18-6 18C3 29 4 16 11 12c-1 4 1 6 2 6-2-7 4-8 4-15z"/>'],
    snow:['冻结','<path d="M16 2v28M4 9l24 14M4 23 28 9M12 5l4 4 4-4m-8 22 4-4 4 4M4 14l5-2-1-5M4 18l5 2-1 5m20-11-5-2 1-5m4 11-5 2 1 5"/>'],
    branch:['路由','<path d="M3 16h8c6 0 5-10 10-10h8m-4-4 4 4-4 4M11 16c6 0 5 10 10 10h8m-4-4 4 4-4 4"/>'],
    loop:['反馈','<path d="M26 12A11 11 0 0 0 6 10l-3 4m0-7v7h7m-4 6a11 11 0 0 0 20 2l3-4m0 7v-7h-7"/>'],
    ok:['审核','<circle cx="16" cy="16" r="12"/><path d="m9 16 5 5 9-10"/>'],
    lock:['锁定','<rect x="6" y="13" width="20" height="16" rx="3"/><path d="M10 13V9a6 6 0 0 1 12 0v4m-6 6v4"/>'],
    chart:['评测','<path d="M4 3v25h25M10 22v-8h3v8zm7 0V6h3v16zm7 0V10h3v12z"/>']
  };
  const initial=()=>({type:'method',title:'从问题到可验证的答案',note:'每一步都保留可核对的证据',
    stages:['输入问题','检索证据','核对答案'],icon:'search',colors:[...schemes['海湾']],font:'yahei',
    table:'准确,46,36\n遗漏,27,32\n误判,16,19\n待核,11,13',series:['方案 A','方案 B']});
  const esc=v=>String(v).toWellFormed().replace(/[\x00-\x1f\ufffe\uffff]/g,' ')
    .replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
  const color=v=>typeof v==='string' && /^#[\da-f]{6}$/i.test(v);
  const named=(list,v)=>typeof v==='string' && Object.hasOwn(list,v);
  // Only IDs from the bundled collection are accepted. Designs never supply SVG markup.
  const vector=key=>typeof key==='string' && globalThis.AtlasVectors?.get(key);
  function style(s) {
    if (!Array.isArray(s?.colors)||s.colors.length!==4||!s.colors.every(color)||
      !named(fonts,s.font)||(!named(glyphs,s.icon)&&!vector(s.icon))) throw Error('请选择有效的四色、字体和图标');
    return {colors:[...s.colors],font:s.font,icon:s.icon};
  }
  const group=(id,body)=>'<g id="'+id+'">'+body+'</g>';
  function glyph(key,paint,x,y,size){
    if (!color(paint)) throw Error('未知颜色');
    if (!named(glyphs,key)){
      const asset=vector(key);
      if(!asset)throw Error('未知图标');
      return asset.svg.replace(/^<svg\b([^>]*)>/,(_,attrs)=>{
        const kept=attrs.replace(/\s(?:x|y|width|height)\s*=\s*(?:"[^"]*"|'[^']*')/g,'');
        return '<svg x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'"'+kept+'>';
      }).replaceAll('currentColor',paint);
    }
    return '<g transform="translate('+x+' '+y+') scale('+size/32+')" fill="none" stroke="'+paint+
      '" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+glyphs[key][1]+'</g>';
  }
  const iconSVG=(key,paint)=>'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40" width="80" height="80">'+
    group('icon-'+esc(key),glyph(key,paint,4,4,32))+'</svg>';
  function parseTable(table,nested){
    const rows=table.trim().split(/\r?\n/).map(s=>s.split(/[,，\t]/).map(v=>v.trim()));
    if(rows.length<2||rows.length>4)throw Error('请填写 2 至 4 行数据');
    return rows.map((parts,i)=>{
      const [label,...nums]=parts;
      if(!label||Array.from(label).length>10||nums.length<1||nums.length>2||(nested&&nums.length!==2)||
        nums.some(n=>!/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(n)||n.length>9||!Number.isFinite(Number(n))))
        throw Error('第 '+(i+1)+' 行应为短名称和非负数值，双层图需要两列数值');
      return [label,...nums.map(Number)];
    });
  }
  function parseGrid(table){
    const rows=table.trim().split(/\r?\n/).map(s=>s.split(/[,，\t]/).map(v=>v.trim()));
    if(rows.length<2||rows.length>6)throw Error('表格需有一行表头和 1 至 5 行内容');
    rows.forEach((cells,i)=>{
      if(cells.length!==3||cells.some(v=>!v||Array.from(v).length>12))
        throw Error('第 '+(i+1)+' 行应有三列，每格 1 至 12 个字符，空值请写 —');
    });
    return rows;
  }
  // The browser and CLI accept the same raw design and versioned revision log.
  // Select only editable fields, leaving history and unknown properties behind.
  function readDesign(input) {
    if(!input || typeof input!=='object' || Array.isArray(input))throw Error('无效的图稿');
    let spec=input;
    if(Object.hasOwn(input,'frames') || Object.hasOwn(input,'version')){
      if(input.version!==1 || !Array.isArray(input.frames) || !Number.isInteger(input.index) ||
         input.index<0 || input.index>=input.frames.length)throw Error('无效的版本记录');
      spec=input.frames[input.index]?.spec;
    }
    const singleLine=x=>typeof x==='string'&&!/[\r\n]/.test(x);
    const labels=(items,count,length)=>Array.isArray(items)&&items.length===count&&
      items.every(x=>singleLine(x)&&x.length<=length);
    if(!spec || !named(types,spec.type) ||
       !singleLine(spec.title) || !singleLine(spec.note) || typeof spec.table!=='string' ||
       spec.title.length>32 || spec.note.length>45 || spec.table.length>250 ||
       !labels(spec.stages,3,14) || !labels(spec.series,2,7))throw Error('请检查图稿字段');
    const {type,title,note,table,stages,series}=spec;
    return {type,title,note,table,stages:[...stages],series:[...series],...style(spec)};
  }
  // A standalone design can be shared without data entered in a different template.
  // The opt-in revisions download still preserves complete editing state.
  function forExport(input) {
    const spec=readDesign(input);
    if(isDiagram(spec.type)) spec.table='';
    else spec.stages=['','',''];
    if(spec.type!=='nested'){
      spec.series=['',''];
      if(!isTable(spec.type))spec.table=spec.table.trim().split(/\r?\n/).map(row=>row.split(/[,，\t]/,2).join(',')).join('\n');
    }
    return spec;
  }
  function draw(s){
    const {colors:c,font,icon}=style(s);
    if(!named(types,s.type))throw Error('未知模板');
    const ink='#173149', muted='#4e6277', noteFont=fonts[font];
    const text=(x,y,value,size=18,align='middle',paint=ink,bold=500,maxWidth=690,face='')=>{
      const len=Array.from(String(value)).length;
      return '<text x="'+x+'" y="'+y+'" font-size="'+Math.min(size,maxWidth/Math.max(len,1))+
        '" text-anchor="'+align+'" fill="'+paint+'" font-weight="'+bold+'"'+(face?' font-family="'+face+'"':'')+'>'+esc(value)+'</text>';
    };
    const rect=(x,y,w,h,fill,r=0,alpha=1)=>'<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'" rx="'+r+'" fill="'+fill+'" fill-opacity="'+alpha+'"/>';
    const line=(d,stroke='#ccd8e1',width=2)=>'<path d="'+d+'" fill="none" stroke="'+stroke+'" stroke-width="'+width+'" stroke-linejoin="round" stroke-linecap="round"/>';
    const arrow=(x,y,width)=>line('M'+x+' '+y+'h'+width+'m-7-6 7 6-7 6',muted,2.5);
    let main='';
    if(isDiagram(s.type)){
      if(!Array.isArray(s.stages)||s.stages.length!==3)throw Error('需要三个模块名称');
      const block=(i,x,y,w,h)=>{
        const k=['paper',icon,'ok'][i];
        return group('stage-'+(i+1),rect(x,y,w,h,c[i],12,.11)+rect(x+10,y+10,29,4,c[i],2)+
          glyph(k,c[i],x+w/2-17,y+h/2-34,34)+text(x+w/2,y+h/2+29,s.stages[i],21,'middle',ink,640,w-20));
      };
      if(s.type==='method'){
        for(let i=0;i<3;i++)main+=block(i,26+i*258,118,210,158);
        main+=group('links',arrow(244,197,31)+arrow(502,197,31));
      }else if(s.type==='why'){
        main=block(0,40,128,240,142)+block(1,417,74,330,108)+block(2,417,216,330,108)+
          group('links',line('M280 199H343V128H407m-7-6 7 6-7 6M343 199V270H407m-7-6 7 6-7 6',muted));
      }else if(s.type==='style'){
        main=group('subject',glyph(icon,c[0],240,75,34)+text(422,100,s.stages[0],22,'middle',ink,650,272));
        for(let i=1;i<=2;i++){
          const x=i===1?34:414;
          const swatches=(i===1?[0,1,2,3]:[2,0,3,1]).map((j,k)=>
            rect(x+81+k*51,189,41,36,c[j],i===1?0:14)).join('');
          main+=group('variant-'+i,rect(x,133,352,174,c[i-1],i===1?0:24,.08)+
            text(x+176,166,i===1?'A':'B',17,'middle',muted,700)+group('swatches-'+i,swatches)+
            text(x+176,273,s.stages[i],22,'middle',ink,660,316));
        }
      }else if(s.type==='evidence'){
        ['问题','证据','需求'].forEach((caption,i)=>{
          const x=30+i*251;
          main+=group('column-'+(i+1),rect(x,94,235,211,c[i],8,.075)+rect(x,94,235,5,c[i],2)+
            text(x+117,137,caption,17,'middle',muted,600)+
            glyph(['paper',icon,'ok'][i],c[i],x+95,168,44)+
            text(x+117,266,s.stages[i],21,'middle',ink,640,207));
        });
      }else if(s.type==='failure'){
        main=group('path',line('M99 101V294','#bbcbd7',3));
        ['输入','失效','修正'].forEach((caption,i)=>{
          const y=105+i*91;
          const symbol=i===1?line('M89 186l20 20m0-20-20 20',c[i],4):glyph(i===0?icon:'ok',c[i],82,y-17,34);
          main+=group('step-'+(i+1),rect(65,y-31,68,62,'#fff',30)+symbol+
            rect(158,y-34,569,68,c[i],9,.09)+text(207,y+7,caption,18,'middle',muted,660)+
            line('M253 '+(y-15)+'v30','#b9c8d9',1.5)+text(283,y+8,s.stages[i],22,'start',ink,630,424));
        });
      }else{
        main=group('lead',rect(28,91,374,216,c[0],14,.09)+glyph(icon,c[0],180,127,68)+
          text(215,254,s.stages[0],26,'middle',ink,680,335));
        for(const i of [1,2])main+=group('highlight-'+i,rect(429,91+115*(i-1),341,101,c[i],12,.14)+
          rect(457,125+115*(i-1),8,32,c[i],3)+text(481,149+115*(i-1),s.stages[i],21,'start',ink,640,270));
      }
    }else if(isTable(s.type)){
      const rows=parseGrid(s.table),rules=s.type==='rules';
      const h=Math.min(64,240/rows.length),top=201-h*rows.length/2;
      if(rules)main=group('rules',line('M46 '+top+'h708M46 '+(top+h*rows.length)+'h708',ink,2.5)+
        line('M46 '+(top+h)+'h708',muted,1.3));
      rows.forEach((row,i)=>{
        const y=top+i*h;
        const cells=row.map((v,j)=>{
          const x=46+236*j;
          const fill=rules?'':rect(x+2,y+2,232,h-4,c[j],5,i===0 ? .28 : .09);
          return group('cell-'+i+'-'+j,fill+
            text(j===0?x+15:x+118,y+h/2+7,v,19,j===0?'start':'middle',ink,i===0?700:500,206));
        });
        main+=group(i===0?'header':'row-'+i,cells.join(''));
      });
    }else{
      const nested=s.type==='nested', rows=parseTable(s.table,nested);
      const total=j=>rows.reduce((sum,r)=>sum+r[j],0);
      if(!total(1)||(nested&&!total(2)))throw Error('每组数据的总和必须大于零');
      if(s.type==='bar'){
        const max=Math.max(...rows.map(r=>r[1])),w=650/rows.length;
        main=group('axes',line('M75 84V282H739')+text(61,288,'0',15,'end',muted));
        rows.forEach(([label,v],i)=>{
          const x=85+w*(i+.5),height=v/max*166;
          main+=group('bar-'+i,rect(x-39,282-height,78,height,c[i],1)+
            text(x,271-height,v,18,'middle',ink,650)+text(x,315,label,17,'middle',ink,500,w-9));
        });
      }else{
        const pct=(v,j)=>Math.round(1000*v/total(j))/10+'%';
        const circle=(j,inner,outer)=>{
          let start=-Math.PI/2;
          const pt=(r,t)=>[197+r*Math.cos(t),199+r*Math.sin(t)].join(' ');
          return group('series-'+j,rows.map((r,i)=>{
            if(!r[j])return '';
            // An SVG arc whose endpoints coincide is empty. Draw the full ring explicitly.
            if(r[j]===total(j)){
              const circle='<circle id="slice-'+j+'-'+i+'" cx="197" cy="199" r="';
              return inner ? circle+(outer+inner)/2+'" fill="none" stroke="'+c[i]+'" stroke-width="'+(outer-inner)+'"/>' :
                circle+outer+'" fill="'+c[i]+'"/>';
            }
            const end=start+(r[j]/total(j))*2*Math.PI;
            // Split large arcs to avoid coincident endpoints at browser precision.
            const arc=(r,forward)=>{
              const part=t=>' A'+r+' '+r+' 0 0 '+(forward?1:0)+' '+pt(r,t);
              return (end-start>Math.PI?part((start+end)/2):'')+part(forward?end:start);
            };
            const d='M'+pt(outer,start)+arc(outer,true)+
              (inner?' L'+pt(inner,end)+arc(inner,false):' L197 199')+'Z';
            start=end;
            return '<path id="slice-'+j+'-'+i+'" d="'+d+'" fill="'+c[i]+'" stroke="white" stroke-width="1.8"/>';
          }).join(''));
        };
        main=circle(1,s.type==='pie'?0:nested?89:67,125);
        if(nested)main+=circle(2,46,85);
        let legend=text(585,110,nested?'外圈 · '+s.series[0]:'占比',16,'middle',muted,600,115);
        if(nested)legend+=text(708,110,'内圈 · '+s.series[1],16,'middle',muted,600,115);
        rows.forEach((r,i)=>{
          const y=154+42*i;
          legend+=rect(352,y-14,16,16,c[i],3)+text(380,y,r[0],17,'start',ink,550,140)+text(585,y,pct(r[1],1),18);
          if(nested)legend+=text(708,y,pct(r[2],2),18);
        });
        main+=group('legend',legend);
      }
    }
    return '<svg xmlns="http://www.w3.org/2000/svg" width="800" height="400" viewBox="0 0 800 400" font-family="'+
      (font==='hand'?fonts.plain:fonts[font])+'">'+group('background',rect(0,0,800,400,'#ffffff'))+
      group('heading',rect(26,22,6,24,c[0],2)+text(44,43,s.title,24,'start',ink,700,722))+
      group('content',main)+group('annotation',line('M26 344H774','#d9e3ea',1.5)+text(28,378,s.note,18,'start',muted,500,740,noteFont))+'</svg>';
  }
  globalThis.AtlasDesign={types,isDiagram,isTable,fonts,fontNames,schemes,glyphs,initial,style,readDesign,forExport,draw,color,iconSVG};
})();
