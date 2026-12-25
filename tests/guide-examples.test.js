'use strict';
const test=require('node:test'),assert=require('node:assert/strict');
const {examples}=require('../src/picker/guide-examples');

test('offline guide has distinct, self-contained diagrams with visible palette colors',()=>{
  const {rows,image}=examples('动机');
  assert.ok(rows.length>=20);
  for(const field of ['id','title','colors'])assert.equal(new Set(rows.map(row=>row[field])).size,rows.length);
  assert.ok(new Set(rows.map(row=>row.operation)).size>=5);
  assert.ok(new Set(rows.map(row=>row.layout)).size>=6);
  const drawings=new Set();
  for(const row of rows){
    assert.match(row.id,/^guide-[a-z-]+$/);
    assert.equal(row.role,'动机');
    assert.ok(row.caption&&row.operation&&row.topics.length);
    assert.match(row.layout,/^(分阶段|矩阵|并行分支|层级|对照|循环)$/);
    const url=image(row.id);
    assert.match(url,/^data:image\/svg\+xml;base64,/);
    const svg=Buffer.from(url.split(',')[1],'base64').toString();
    assert.match(svg,/^<svg [\s\S]+<\/svg>$/);
    assert.doesNotMatch(svg,/NaN|undefined|Infinity|<script|<image|href=|foreignObject/i);
    for(const color of row.colors.split(' ')){
      assert.match(color,/^#[A-F0-9]{6}$/);
      assert.ok(svg.includes(color));
    }
    drawings.add(svg.replace(/<title>.*?<\/title>|#[A-F0-9]{6}|>[^<>]+<\/text>/g,''));
  }
  assert.equal(drawings.size,rows.length);
});

test('only exact catalogue IDs resolve and role text cannot enter SVG',()=>{
  const {rows,image}=examples();
  const other=examples('<script/>');
  for(const {id} of rows)assert.equal(other.image(id),image(id));
  for(const id of ['toString','../'+rows[0].id,'guide-'])assert.throws(()=>image(id),/未知参考图/);
});
