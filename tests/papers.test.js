'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const {search}=require('../src/papers.js');
const request={query:'scientific figure',year:2026,limit:3};
const atom=(id,year=2026)=>`<entry><id>http://arxiv.org/abs/${id}</id>
<title> Figure &amp; table
  layout </title><published>${year}-04-01T00:00:00Z</published>
<author><name>Ada</name></author><author><name>Bo</name></author></entry>`;
const feed=rows=>new Response('<feed xmlns="http://www.w3.org/2005/Atom">'+rows.join('')+'</feed>');

test('arXiv uses the submitted year, collapses versions and preserves a versioned link',async()=>{
  assert.equal(globalThis.AtlasPapers.search,search);
  let sent;
  const rows=await search({...request,privateNote:'never send'}, {fetch:async(url,init)=>{
    sent={url:new URL(url),init};
    return feed([atom('2604.08211v2'),atom('2604.08211v1'),atom('2501.12345',2025)]);
  }});
  assert.equal(sent.url.origin,'https://export.arxiv.org');
  assert.equal(sent.url.searchParams.get('search_query'),'all:"scientific figure" AND submittedDate:[202601010000 TO 202612312359]');
  assert.equal(sent.url.searchParams.get('max_results'),'3');
  assert.ok(!sent.url.href.includes('never'));
  assert.equal(sent.init.credentials,'omit');
  assert.equal(sent.init.redirect,'error');
  assert.deepEqual(rows,[{source:'arxiv',id:'arxiv:2604.08211',title:'Figure & table layout',year:2026,
    authors:['Ada','Bo'],url:'https://arxiv.org/abs/2604.08211v2',pdf:'https://arxiv.org/pdf/2604.08211v2'}]);
});

test('Crossref uses publication dates, validates DOIs and does not infer a PDF',async()=>{
  const row={DOI:'10.12345/A#B',published:{'date-parts':[[2026]]},title:['Data &amp; charts'],author:[{given:'A',family:'B'},{name:'Team'}]};
  let sent;
  const rows=await search({...request,source:'crossref'},{fetch:async url=>{
    sent=new URL(url);
    return Response.json({status:'ok',message:{items:[row,{...row,DOI:row.DOI.toLowerCase()},{...row,DOI:'https://bad.test'}]}});
  }});
  assert.equal(sent.origin,'https://api.crossref.org');
  assert.match(sent.searchParams.get('filter'),/from-pub-date:2026-01-01,until-pub-date:2026-12-31/);
  assert.deepEqual(rows,[{source:'crossref',id:'doi:10.12345/a#b',year:2026,title:'Data & charts',authors:['A B','Team'],url:'https://doi.org/10.12345/A%23B'}]);
});

test('empty feed is distinct from upstream errors and malformed responses',async()=>{
  assert.deepEqual(await search(request,{fetch:async()=>feed([])}),[]);
  for(const body of ['<html>Blocked</html>','<feed><entry></feed>','<feed><entry><title>Error</title></entry></feed>']){
    await assert.rejects(search(request,{fetch:async()=>new Response(body)}),/arXiv/);
  }
  let calls=0;
  await assert.rejects(search(request,{fetch:async()=>{calls++;return new Response('',{status:429});}}),/429/);
  assert.equal(calls,1);
  await assert.rejects(search({...request,source:'crossref'},{fetch:async()=>Response.json({error:true})}),/Crossref/);
});

test('invalid queries and cancelled tasks do not contact a provider',async()=>{
  let calls=0;
  const fetch=async()=>{calls++;return feed([]);};
  for(const bad of [{source:'https://other.invalid'}, {query:' '},{limit:-1},{limit:51},{year:'2025'},{year:1800}]){
    await assert.rejects(search({...request,...bad},{fetch}));
  }
  await assert.rejects(search(request,{fetch,signal:AbortSignal.abort()}));
  assert.equal(calls,0);
});

test('overlapping and immediate duplicate lookups are rate limited',async()=>{
  const options={fetch:async()=>feed([])};
  const first=search(request,options);
  await assert.rejects(search(request,options),/稍后/);
  await first;
  await assert.rejects(search(request,options),/稍后/);
});

test('oversized responses are stopped and malformed sources are never followed',async()=>{
  const large=()=>new Response('X'.repeat(4*1024*1024+1));
  await assert.rejects(search(request,{fetch:large}),/过大/);
  await assert.rejects(search(request,{fetch:async()=>feed([atom('other.site/secret')])}),/无效/);
});

test('a browser defaults to Crossref with no server proxy',async()=>{
  const vm=require('node:vm'),fs=require('node:fs');
  const context={window:{},AbortSignal,URLSearchParams,TextDecoder};
  vm.runInNewContext(fs.readFileSync(require.resolve('../src/papers.js'),'utf8'),context);
  const rows=await context.AtlasPapers.search(request,{fetch:async url=>{
    assert.equal(new URL(url).origin,'https://api.crossref.org');
    return Response.json({status:'ok',message:{items:[]}});
  }});
  assert.equal(rows.length,0);
});
