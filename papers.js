(() => {
  'use strict';
  const nextRequest=new WeakMap();
  const clean=value=>typeof value==='string'?value.replace(/\s+/g,' ').trim():'';
  const thisYear=()=>new Date().getUTCFullYear();

  function endpoint({query,limit,year,source}){
    if(source==='arxiv'){
      const phrase=clean(query.replace(/["\\]/g,' '));
      if(!phrase)throw Error('请输入检索关键词');
      const dates=year?' AND submittedDate:['+year+'01010000 TO '+year+'12312359]':'';
      return 'https://export.arxiv.org/api/query?'+new URLSearchParams({
        search_query:'all:"'+phrase+'"'+dates,start:0,max_results:limit
      });
    }
    const types='type:journal-article,type:proceedings-article,type:posted-content';
    const dates=year?',from-pub-date:'+year+'-01-01,until-pub-date:'+year+'-12-31':'';
    return 'https://api.crossref.org/works?'+new URLSearchParams({
      'query.title':query,filter:types+dates,rows:limit,select:'title,DOI,published,author,type'
    });
  }

  // Decode the flat text fields of arXiv's Atom feed, never HTML or arbitrary link targets.
  function decode(value){
    const entities={amp:'&',apos:"'",lt:'<',gt:'>',quot:'"'};
    return clean(value.replace(/&(amp|apos|lt|gt|quot|#\d{1,7}|#x[\da-fA-F]{1,6});/g,(raw,key)=>{
      if(key[0]!=='#')return entities[key];
      const code=key[1]==='x'?parseInt(key.slice(2),16):Number(key.slice(1));
      return code<=0x10ffff?String.fromCodePoint(code):raw;
    }));
  }

  function arxiv(text){
    if(!/<feed\b/.test(text)||!/<\/feed>\s*$/.test(text)||/<!DOCTYPE/i.test(text)){
      throw Error('arXiv 响应无效');
    }
    const rows=[];
    for(const entry of text.split(/<entry\b[^>]*>/).slice(1)){
      const end=entry.indexOf('</entry>');
      const body=entry.slice(0,end);
      const ref=body.match(/<id>\s*https?:\/\/arxiv\.org\/abs\/((?:\d{4}\.\d{4,5}|[a-z.-]+\/\d{7})(?:v\d+)?)\s*<\/id>/i)?.[1];
      const title=decode(body.match(/<title(?:\s[^>]*)?>([^<]*)<\/title>/)?.[1]||'');
      const year=Number(body.match(/<published>(\d{4})-/)?.[1]);
      if(end<0||!ref||!title||!year)throw Error('arXiv 记录无效，请核对关键词或稍后再试');
      const authors=Array.from(body.matchAll(/<name>([^<]+)<\/name>/g),m=>decode(m[1]));
      rows.push({source:'arxiv',id:'arxiv:'+ref.replace(/v\d+$/i,''),title,year,authors,
        url:'https://arxiv.org/abs/'+ref,pdf:'https://arxiv.org/pdf/'+ref});
    }
    return rows;
  }

  function crossref(text){
    let json;
    try{json=JSON.parse(text);}catch{throw Error('Crossref 未返回 JSON');}
    const items=json?.message?.items;
    if(json?.status!=='ok'||!Array.isArray(items))throw Error('Crossref 响应无效');
    const rows=[];
    for(const item of items){
      const doi=clean(item?.DOI),title=decode(clean(item?.title?.[0]));
      const year=item?.published?.['date-parts']?.[0]?.[0];
      if(!title||!Number.isInteger(year)||!/^10\.\d{4,9}\/\S+$/.test(doi)||/(?:^|\/)\.{1,2}(?:\/|$)/.test(doi))continue;
      const authors=(Array.isArray(item.author)?item.author:[]).map(a=>
        clean(a?.name)||[clean(a?.given),clean(a?.family)].filter(Boolean).join(' ')).filter(Boolean);
      rows.push({source:'crossref',id:'doi:'+doi.toLowerCase(),title,year,authors,
        url:'https://doi.org/'+doi.split('/').map(encodeURIComponent).join('/')});
    }
    if(items.length&&!rows.length)throw Error('Crossref 未返回可用的论文元数据');
    return rows;
  }

  async function read(response){
    if(!response.body)throw Error('空响应');
    const reader=response.body.getReader(),decoder=new TextDecoder();
    let size=0,text='';
    for(;;){
      const {done,value}=await reader.read();
      if(done)return text+decoder.decode();
      size+=value.length;
      if(size>4*1024*1024){
        await reader.cancel();
        throw Error('响应过大，请减少检索数量');
      }
      text+=decoder.decode(value,{stream:true});
    }
  }

  async function search(request,options={}){
    const {query,year,limit=10,source=typeof window==='undefined'?'arxiv':'crossref'}=request||{};
    if(!clean(query)||query.length>200)throw Error('请输入 1 至 200 字的公开关键词');
    if(!Number.isInteger(limit)||limit<1||limit>50)throw Error('limit 需为 1 至 50 的整数');
    if(year!==undefined&&(!Number.isInteger(year)||year<1900||year>thisYear()))throw Error('year 需为 1900 至今年的整数');
    if(source!=='arxiv'&&source!=='crossref')throw Error('source 仅支持 arxiv 或 crossref');
    const url=endpoint({query:clean(query),limit,year,source});
    const label=source==='arxiv'?'arXiv':'Crossref';
    const send=options.fetch||globalThis.fetch;
    const signal=AbortSignal.timeout(20000);
    const combined=options.signal?AbortSignal.any([signal,options.signal]):signal;
    combined.throwIfAborted();
    const next=nextRequest.get(send)||{};
    if(Date.now()<next[source])throw Error(label+' 请求过密，请稍后再试');
    nextRequest.set(send,next);
    next[source]=Infinity;
    try{
      const response=await send(url,{signal:combined,credentials:'omit',redirect:'error',referrerPolicy:'no-referrer'});
      if(!response.ok){
        await response.body?.cancel();
        throw Error(label+' HTTP '+response.status+(response.status===429?'，请稍后再试':''));
      }
      const text=await read(response);
      const rows=source==='arxiv'?arxiv(text):crossref(text);
      const seen=new Set(),results=[];
      for(const paper of rows){
        if((year&&year!==paper.year)||seen.has(paper.id))continue;
        results.push(paper);
        seen.add(paper.id);
        if(results.length===limit)break;
      }
      return results;
    }catch(error){
      if(options.signal?.aborted)throw options.signal.reason;
      if(signal.aborted)throw Error(label+' 请求超时，请稍后再试');
      if(error instanceof TypeError)throw Error(label+' 请求失败，请检查网络或浏览器跨域限制，可改用命令行');
      throw error;
    }finally{
      next[source]=Date.now()+(source==='arxiv'?3000:1000);
    }
  }
  globalThis.AtlasPapers={search};
  if(typeof module!=='undefined'&&module.exports)module.exports=globalThis.AtlasPapers;
})();
