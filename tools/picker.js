'use strict';
// Only static, trusted code is inlined. Papers and draft labels arrive through /pick.
const fs=require('node:fs'),path=require('node:path');
const read=file=>fs.readFileSync(path.join(__dirname,'..','src',file),'utf8');
module.exports=function page(){
  const script=file=>'<script>'+read(file).replace(/<\/script/gi,'<\\/script')+'</script>';
  return `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>FigureAtlas · 选图</title>
<style>${read('picker/picker.css')}</style>
</head>
<body>
<header>
  <div class="brand" aria-label="FigureAtlas">
    <svg viewBox="0 0 34 36" width="28" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M2 22l15 9 15-9M2 16l15 9 15-9M2 10l15 9 15-9L17 2Z"/><circle fill="#c25e37" stroke="none" cx="17" cy="10" r="4"/></svg>
    <span>FigureAtlas</span><small id="recording" hidden>本地记录中</small>
  </div>
  <div class="controls">
    <button id="undo" aria-keyshortcuts="Z" title="撤销上一次选择 (Z)" hidden>↶ 撤销</button>
    <button id="zoom" aria-keyshortcuts="Space" title="放大当前图 (空格)" hidden>⤢ 放大</button>
    <button id="finish" hidden>结束筛选</button>
  </div>
</header>
<main>
  <div class="heading" aria-live="polite" aria-atomic="true">
    <select id="sections" aria-label="切换筛选类别" title="换类不计票，保留各类进度" hidden></select>
    <h1 id="heading">正在连接…</h1><span id="index"></span>
    <progress id="progress" aria-label="本轮进度" hidden></progress>
    <span id="kept"></span>
  </div>
  <div id="surface">
    <img id="art" draggable="false" alt="" hidden>
    <div id="icon-proof" hidden><img id="icon-small" alt="" draggable="false">24 px</div>
    <div id="blank" hidden></div>
    <div id="palette" aria-label="这张图的配色" hidden></div>
    <div id="left" aria-hidden="true">← 选入</div><div id="right" aria-hidden="true">跳过 →</div>
  </div>
  <div id="caption"><strong id="title"></strong><span id="reason"></span></div>
</main>
<footer>
  <div id="info"><span id="status" role="status"></span><button id="reload" hidden>刷新</button></div>
  <div id="actions" hidden>
    <button id="keep" aria-keyshortcuts="ArrowLeft">← <span id="keep-label"></span></button>
    <button id="more" hidden>换一批</button>
    <button id="skip" aria-keyshortcuts="ArrowRight">跳过 →</button>
  </div>
</footer>
<dialog id="viewer" aria-labelledby="zoom-title">
  <div class="heading"><strong id="zoom-title"></strong><button id="close">收起 ×</button></div>
  <div id="scroll"><img id="detail" alt=""></div>
</dialog>
${script('picker/board-gestures.js')}
${script('picker/picker.js')}
</body></html>`;
};
