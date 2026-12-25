'use strict';

const { test } = require('node:test');
const assert = require('node:assert/strict');
require('../src/picker/csv.js');
const { parse, serialize } = globalThis.AtlasCSV;

const catalog = '\uFEFF序号,批次（非审美排名）,会议目录 2026,论文题名,arXiv 编号,首次提交日期,主分类,arXiv 链接,会议页面,会议版图注线索（自动初标）,看图状态\r\n';
const candidate = '1,小样本试筛,CVPR,"Example, ""paper""",arXiv:2604.12345,2026-01-01,cs.CV,https://arxiv.org/abs/2604.12345,https://example.org/p,图2（第4页）方法,待看原图';
const record = {
  id: 'arxiv:2604.12345', title: 'Example, "paper"', venue: 'CVPR', year: '2026',
  source: 'https://example.org/p', number: '', page: '', role: '', layout: '',
  caption: '图2（第4页）方法', batch: '小样本试筛', arxiv: '2604.12345',
  decision: '', parts: [], note: '', scope: '', auto: false,
};

test('publication status and machine captions survive CSV round trips', () => {
  const row = {...record, publicationStatus:'preprint-unconfirmed', captionSource:'machine summary'};
  assert.deepEqual(parse(serialize([row])), [row]);
  assert.deepEqual(parse('论文题名,发表状态,图注来源\n样例,accepted,pdf')[0].publicationStatus, 'accepted');
});

test('body experiment attribution survives export without changing the original role', () => {
  const row={...record,section:'5',sectionTitle:'Ablations, Results',role:'定量实验',number:'6',page:'9',collection:'实验'};
  assert.deepEqual(parse(serialize([row])),[row]);
});

test('section evidence and catalogue highlights are independent of a decision', () => {
  const row={...record,section:'5.2.1',sectionVerified:true,roleConfidenceBand:'medium',featured:false};
  assert.deepEqual(parse(serialize([row])),[row]);
  const [item]=parse('论文题名,章节已核,图库精选\n样例,否,是');
  assert.equal(item.featured,true);
  assert.equal(item.sectionVerified,false);
  assert.equal(item.decision,'');
  assert.throws(()=>parse('title,featured\nexample,maybe'),/图库精选/);
  assert.throws(()=>parse('title,roleConfidenceBand\nexample,unknown'),/置信/);
});

test('paper catalog preserves hints without inventing a role or decision', () => {
  assert.deepEqual(parse(catalog + candidate + '\r\n\r\n'), [record]);
  const changed = candidate.replace('1,', '77,').replace('https://example.org/p', '');
  assert.deepEqual(parse(catalog + changed), [{ ...record, source: 'https://arxiv.org/abs/2604.12345' }]);
});

test('figure identities are stable across sorting and distinguish figures in a paper', () => {
  const first = parse('论文题名,来源链接,图号,用途\n同文,https://example.org,2,方法\n同文,https://example.org,1,实验');
  const second = parse('title,source,number,role\n同文,https://example.org,1,实验\n同文,https://example.org,2,方法');
  assert.deepEqual(first, second.reverse());
  assert.equal(first[0].id, 'source:https://example.org#fig:2');
  const rows = parse('id,title,number,arxiv\na,测试,1,2601.01234\nb,测试,1,2601.01234');
  assert.deepEqual(rows.map(row => row.id), ['a', 'b']);
});

test('CSV export is readable and round-trips manual decisions, suggestions, lists and newlines', () => {
  const rows = [
    { ...record, id: 'a', decision: 'keep', parts: ['布局','配色'], role: '动机', scope: '本篇', note: '  冷暖,改为"对比"\r\n另起一行  ' },
    { ...record, id: 'b', decision: 'skip', auto: true, parts: ['布局、配色', '标注'] },
    { ...record, id: 'c', decision: 'later', page: '12', number: '3', layout: '环形' },
    record,
  ];
  const text = serialize(rows);
  assert.equal(text[0], '\uFEFF');
  assert.match(text, /精选/);
  assert.match(serialize([{ ...record, arxiv: '2601.12300' }]), /"arXiv:2601\.12300"/);
  assert.match(text, /布局、配色/);
  assert.deepEqual(parse(text), rows);
});

test('spreadsheet formula prefixes are protected and reversible', () => {
  for (const note of ['=1+1', '+2', '-2', '@T', '\tcopy', '\rformula', '\nstart', '  =1', "'=1", "'text", '＝1']) {
    const text = serialize([{ ...record, note }]);
    assert.ok(text.includes("'" + note), JSON.stringify(note));
    assert.equal(parse(text)[0].note, note);
  }
});

test('CSV errors explain row, shape and invalid inputs', () => {
  assert.throws(() => parse(''), /表头|为空/);
  assert.throws(() => parse('名称\nHi'), /题名/);
  assert.throws(() => parse('title,title\nA,B'), /重复/);
  assert.throws(() => parse('id,title\nx,A\nx,B'), /3.*重复/);
  assert.throws(() => parse('title\nA\nA'), /3.*重复/);
  assert.throws(() => parse('title,role\nA'), /2.*列/);
  assert.throws(() => parse('title\n"未闭合'), /引号/);
  assert.throws(() => parse('title\n"错"漏'), /引号/);
  assert.throws(() => parse('title,id\n ,1'), /2.*题名/);
  assert.throws(() => parse('title,decision\nA,nope'), /选择/);
  assert.throws(() => parse('title,auto\nA,nope'), /代选/);
  for (const source of ['javascript:alert(1)', 'data:text/html', 'file:///etc', 'http://', '/bad', 'https://example.com@elsewhere.org/']) {
    assert.throws(() => parse('title,source\nA,' + source), /链接/);
  }
});

test('optional classification and style fields preserve exact strings and remain absent when blank', () => {
  const rich = {...record, also:'动机、方法', chart:'柱状图、多层环形图', tone:'冷暖对照',
    colors:'#073f66 #d25c10', confidence:'中', basis:'=示例\n待核', font:'Arial, Helvetica', rank:'12'};
  const text = serialize([rich]);
  assert.match(text, /副用途,图形,配色,色调,置信度,分类依据,字体,风格序号/);
  assert.ok(text.includes("'=示例"));
  assert.deepEqual(parse(text),[rich]);
  assert.deepEqual(parse(serialize([record])),[record]);
  assert.equal(parse('title,chart,rank\nTest,饼图,003')[0].rank,'003');
});
