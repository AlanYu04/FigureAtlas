'use strict';
const {test}=require('node:test');
const assert=require('node:assert/strict');
const api=require('../atlas.js');
require('../src/groups.js');
const G=globalThis.AtlasGroups;
const index=rows=>new Map(rows.map(r=>[r.id,r]));

test('prior manual decisions count once by main use, including English aliases',()=>{
  const all=[' Motivation ','宣传首图','Teaser','Method','方法','定量实验','定性实验','Experiments','其他']
    .map((role,i)=>({id:String(i),role,also:'动机、方法',decision:'keep'}));
  all[0].paperId=all[1].paperId=0;
  all.push({id:'pending',role:'动机',auto:true},{id:'no',role:'方法',decision:'skip'});
  assert.deepEqual(G.summary(all),{kept:9,skipped:1,papers:8,other:1,motivation:1,teaser:2,method:2,experiment:3});
  assert.deepEqual(G.votes(G.scope(all,'motivation')), [{id:'0',choice:'keep'}]);
  assert.throws(()=>G.scope(all,'invalid'));
});

test('all four goals advance on keeps only and can extend from 50 to 75 to 100',()=>{
  const book={tracks:{}};
  for(const key of ['motivation','teaser','method','experiment']){
    const all=Array.from({length:103},(_,i)=>({id:key+i,role:key,auto:true}));
    const byId=index(all),open=()=>G.open(book,all,key);
    const {track}=open();
    assert.equal(track.goal,50);
    for(const choice of ['skip','later']){
      assert.ok(G.select(track,key,byId.get(track.queue[0]),choice));
    }
    let n=0;
    for(const goal of [50,75,100]){
      track.goal=goal;
      while(n<goal){
        assert.equal(open().done,false);
        assert.ok(G.select(track,key,byId.get(track.queue[0]),'keep'));
        n++;
      }
      assert.equal(open().done,true);
      assert.equal(G.summary(all)[key],goal);
      assert.equal(G.votes(all).length,goal+1);
    }
    assert.ok(G.undo(track,byId));
    assert.equal(open().done,false);
    assert.equal(G.summary(all)[key],99);
  }
});

test('defer stays local, switching groups persists and undo restores the right queue',()=>{
  const all=[{id:'joint',role:'方法',also:'动机'},{id:'other',role:'方法',decision:'keep'}];
  const book={tracks:{}},byId=index(all);
  const {track:a}=G.open(book,all,'motivation');
  assert.ok(G.select(a,'motivation',all[0],'later'));
  assert.equal(G.votes(all).length,1);
  const {track:b}=G.open(book,all,'method');
  assert.deepEqual(b.queue,['joint']);
  assert.ok(G.select(b,'method',all[0],'skip'));
  G.open(book,all,'motivation');
  assert.equal(G.undoIndex(a),-1);
  assert.equal(G.undo(b,byId),all[0]);
  assert.deepEqual(G.open(book,all,'motivation').track.queue,[]);
  assert.equal(G.undo(a,byId),all[0]);
  assert.equal(a.queue[0],'joint');
  assert.ok(G.select(a,'motivation',all[0],'keep'));
  assert.deepEqual(G.open(book,all,'method').track.queue,[]);
  assert.equal(all[0].role,'方法');
  assert.equal(G.summary(all).motivation,1);
  const rows=G.scope(all,'motivation');
  const pack=api.portable(rows,G.votes(rows));
  assert.equal(pack.rows.length,1);
  assert.deepEqual(pack.votes,[{id:pack.rows[0].id,choice:'keep'}]);
});

test('same-choice manual replacements cannot be undone by the old group',()=>{
  const book={tracks:{}},row={id:'m',role:'方法'};
  const {track}=G.open(book,[row],'method');
  assert.ok(G.select(track,'method',row,'keep'));
  delete row.collection;
  assert.equal(G.undo(track,index([row])),undefined);
  assert.equal(G.open(book,[row],'method').track.history.length,0);
  assert.equal(row.decision,'keep');
});

test('experiments prioritize primary evidence, then secondary uses and verified panels',()=>{
  const rows=[
    {id:'chart',role:'方法',chart:'柱状图'},
    {id:'also',role:'宣传',also:'动机；定量实验'},
    {id:'main',role:'定性实验'},
    {id:'absent',role:'方法',chart:'待核'},
    {id:'unknown'},
  ];
  assert.deepEqual(G.open({tracks:{}},rows,'experiment').track.queue,['main','also','chart']);
  assert.ok(G.scope(rows,'experiment',true).includes(rows[4]));
  assert.equal(G.open({tracks:{}},rows,'method').track.queue[0],'absent');
});

test('same-paper panels are suppressed across priority levels and after a vote',()=>{
  const rows=[
    {id:'main',role:'动机',arxiv:'2601.00001v1'},
    {id:'also',role:'方法',also:'动机',source:'https://arxiv.org/pdf/2601.00001v3.pdf#page=4'},
  ];
  const book={tracks:{}};
  const {track}=G.open(book,rows,'motivation');
  assert.deepEqual(track.queue,['main']);
  assert.ok(G.select(track,'motivation',rows[0],'skip'));
  assert.deepEqual(G.open(book,rows,'motivation').track.queue,[]);
});

const result=(id,section='5',number='3',paperId=id)=>({
  id,section,number,page:'7',paperId,role:'定量实验'
});

test('only explicit chapter, page, figure number and main use qualify for body experiments',()=>{
  const row=result('main');
  assert.equal(G.bodySection(row),'5');
  assert.equal(G.bodySection({...row,sectionVerified:false}),'');
  for(const section of ['5.1','5.2.1']){
    const item={...row,section,sectionVerified:true};
    assert.equal(G.bodySection(item),'5');
    assert.deepEqual(G.scope([item],'experiment',false,'five'),[item]);
  }
  for(const section of ['5.','5..1','5.a','5.1x','2.4']){
    assert.equal(G.bodySection({...row,sectionVerified:true,section}),'');
  }
  assert.equal(G.bodySection({...row,section:3,page:4,number:2,role:'定性实验'}),'3');
  for(const invalid of [{role:'宣传首图',also:'实验',chart:'柱状图'},{number:'1'},{page:'3'},
      {section:'2'},{section:'5.1'},{section:'5e0'},{section:true},{section:''},{number:'2a'},{page:null}]){
    assert.equal(G.bodySection({...row,...invalid}),'');
  }
});

test('experiment mode filters candidates only, replacing old queues and preserving votes and deferrals',()=>{
  const prior={id:'old',role:'宣传首图',collection:'实验',decision:'keep',chart:'柱状图'};
  const promo={id:'promo',role:'宣传首图',chart:'雷达图'};
  const fourth=result('fourth','4'),fifth=result('fifth');
  const rows=[prior,promo,fourth,fifth],byId=index(rows);
  const book={tracks:{experiment:{goal:50,history:[{id:'old',choice:'keep'}],queue:['promo','fourth'],later:[]}}};
  const open=mode=>G.open(book,rows,'experiment',false,mode);
  const {track}=open('body');
  assert.equal(track.queue[0],'fifth');
  assert.deepEqual(G.votes(open('five').rows),[{id:'old',choice:'keep'}]);
  assert.ok(G.select(track,'experiment',fifth,'later'));
  assert.deepEqual(open('legacy').track.queue,['promo']);
  assert.deepEqual(track.later,[]);
  assert.deepEqual(open('body').track.queue,['fourth']);
  assert.deepEqual(track.later,['fifth']);
  assert.ok(G.select(track,'experiment',fourth,'skip'));
  assert.equal(G.votes(open('five').rows).length,2);
  assert.deepEqual(track.queue,[]);
  assert.equal(G.undo(track,byId),fourth);
  assert.deepEqual(open('five').track.queue,[]);
  assert.equal(G.undo(track,byId),fifth);
  assert.deepEqual(open('body').track.queue[0],'fifth');
  assert.equal(G.undo(track,byId),prior);
  assert.equal(G.summary(open('body').rows).kept,0);
  assert.ok(!track.queue.includes('old'));
  assert.equal(G.scope(rows,'experiment',false,'legacy').length,2);
});

test('body prioritizes chapter five and new papers, then different figures of the same work',()=>{
  const rows=[result('a','5','2','A'),result('copy','5','2','A'),result('b','5','3','A'),
    result('c','5','3','B'),result('d','4','4','C'),result('e','5','4','D')];
  rows[0].decision='skip';
  rows[5].decision='keep';
  const book={tracks:{}},byId=index(rows);
  const open=()=>G.open(book,rows,'experiment',false,'body');
  for(const id of ['c','b','d']){
    const {track}=open();
    assert.equal(track.queue[0],id);
    assert.ok(G.select(track,'experiment',byId.get(id),'keep'));
  }
  assert.deepEqual(open().track.queue,[]);
  assert.equal(G.summary(open().rows).kept,4);
});

test('cross-mode undo honors a deferred figure outside the active candidate filter',()=>{
  const rows=[result('keep'),result('hold','4'),result('copy','4','03','hold')];
  const book={tracks:{}},byId=index(rows);
  const {track}=G.open(book,rows,'experiment',false,'body');
  assert.equal(G.bodyCandidates(rows,[]).length,2);
  assert.ok(G.select(track,'experiment',rows[0],'keep'));
  G.open(book,rows,'experiment',false,'body');
  const id=track.queue[0];
  assert.ok(G.select(track,'experiment',byId.get(id),'later'));
  assert.equal(G.bodyCandidates(rows,track.later).length,0);
  G.open(book,rows,'experiment',false,'five');
  assert.equal(G.undo(track,byId).id,id);
  assert.equal(rows[0].decision,'keep');
});

test('deferring a chapter figure does not reoffer copies of that figure',()=>{
  const rows=[result('first'),result('copy','5','03','first'),result('other','4','4','first')];
  const book={tracks:{}};
  const open=()=>G.open(book,rows,'experiment',false,'body').track;
  const track=open(),byId=index(rows),first=byId.get(track.queue[0]);
  assert.ok(G.select(track,'experiment',first,'later'));
  assert.ok(G.select(open(),'experiment',byId.get(track.queue[0]),'keep'));
  assert.deepEqual(open().queue,[]);
});
