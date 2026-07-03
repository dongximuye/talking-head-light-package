#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

function usage() {
  console.error("Usage: node scripts/create-review-workbench.mjs <input.srt> <output.html> [source-video]");
  process.exit(2);
}

const [input, output, sourceVideo = ""] = process.argv.slice(2);
if (!input || !output) usage();

function parseSrt(text) {
  return text
    .replace(/^\uFEFF/, "")
    .replace(/\r/g, "")
    .split(/\n{2,}/)
    .map((block) => block.trim())
    .filter(Boolean)
    .map((block, index) => {
      const lines = block.split("\n").map((line) => line.trim()).filter(Boolean);
      const timeIndex = lines.findIndex((line) => line.includes("-->"));
      if (timeIndex === -1) return null;
      const [start, end] = lines[timeIndex].split("-->").map((s) => s.trim());
      return { id: index + 1, start, end, original: lines.slice(timeIndex + 1).join("\n"), text: lines.slice(timeIndex + 1).join("\n"), keep: true };
    })
    .filter(Boolean);
}

const rows = parseSrt(fs.readFileSync(input, "utf8"));
if (!rows.length) throw new Error(`No captions parsed from ${input}`);

const dataJson = JSON.stringify({
  sourceSrt: path.basename(input),
  sourceVideo,
  rows,
});

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>口播字幕与气口审核台</title>
<style>
:root{--bg:#f7f4ee;--ink:#171512;--muted:#776c5e;--line:#d9cebe;--panel:#fffdfa;--soft:#eee6d8;--accent:#b87516;--danger:#b42318;--ok:#137333}
*{box-sizing:border-box}
body{margin:0;font-family:"Microsoft YaHei UI","Microsoft YaHei",sans-serif;background:var(--bg);color:var(--ink)}
header{position:sticky;top:0;z-index:5;background:var(--ink);color:#fff;padding:12px 16px;display:flex;gap:10px;align-items:center;box-shadow:0 8px 22px rgba(0,0,0,.18)}
header strong{font-size:18px;white-space:nowrap}
button{border:0;border-radius:7px;padding:9px 12px;font-weight:800;cursor:pointer;background:#eee7dc;color:#1b1712}
button:hover{filter:brightness(.96)}
button.primary{background:#f0a526;color:#16110a}
button.ghost{background:rgba(255,255,255,.14);color:#fff}
button.danger{background:#ffe5e0;color:var(--danger)}
input,textarea{font-family:inherit}
.search{width:220px;border:1px solid #5c554b;background:#fff;color:#111;border-radius:7px;padding:9px 10px}
.muted{color:#d8cfc1;font-size:13px}
.layout{display:grid;grid-template-columns:360px 1fr;gap:14px;padding:14px;align-items:start}
aside{position:sticky;top:68px;max-height:calc(100vh - 82px);overflow:auto;background:var(--panel);border:1px solid var(--line);border-radius:10px;padding:14px;box-shadow:0 8px 24px rgba(41,30,16,.06)}
.stats{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin:10px 0}
.stat{background:#f0ebe2;border-radius:8px;padding:9px}.stat b{display:block;font-size:22px}.stat span{color:var(--muted);font-size:12px}
.readbox{border:1px solid var(--line);background:#fff;border-radius:8px;padding:10px;line-height:1.7;white-space:pre-wrap;min-height:160px;max-height:260px;overflow:auto}
.deleted-text{color:#9b9286;text-decoration:line-through}
.panel-title{font-weight:900;margin:12px 0 8px}
.tools{display:flex;flex-wrap:wrap;gap:8px;margin:10px 0}
main{min-width:0}
table{width:100%;border-collapse:separate;border-spacing:0;background:#fff;border:1px solid var(--line);border-radius:10px;overflow:hidden}
th,td{border-bottom:1px solid var(--line);padding:8px;vertical-align:top}
th{position:sticky;top:68px;z-index:2;background:var(--soft);font-size:15px}
tr.deleted{background:#fff3f0;color:#8f3429}
tr.changed:not(.deleted){background:#fffaf0}
tr.hidden{display:none}
.num{width:54px;text-align:center;color:var(--muted);font-weight:800}
.time{width:170px}.time input{width:145px;margin-bottom:6px;border:1px solid #c8bba8;border-radius:6px;padding:6px}
.original{width:30%;line-height:1.6;color:#40382f}
textarea.edit{width:100%;min-height:72px;resize:vertical;border:1px solid #c8bba8;border-radius:7px;padding:9px;font-size:16px;line-height:1.5}
.actions{width:170px}.actions button{margin:0 5px 6px 0}
.badge{display:inline-block;border-radius:999px;padding:3px 8px;font-size:12px;font-weight:800;background:#eee7dc;color:#5f5549}
.badge.changed{background:#fff0c2;color:#805300}.badge.deleted{background:#ffe5e0;color:#a92d20}.badge.keep{background:#e6f4ea;color:#137333}
.hint{font-size:13px;color:var(--muted);line-height:1.6}
.focus{outline:3px solid rgba(240,165,38,.35)}
@media(max-width:1100px){.layout{grid-template-columns:1fr}aside{position:relative;top:auto;max-height:none}th{top:58px}}
</style>
</head>
<body>
<header>
  <strong>口播字幕与气口审核台</strong>
  <button class="primary" onclick="exportSrt()">导出 SRT</button>
  <button onclick="exportJson()">导出 JSON</button>
  <button onclick="exportDiff()">导出差异</button>
  <input class="search" id="search" placeholder="搜索原文或修改稿" oninput="render()">
  <button class="ghost" onclick="toggleDeleted()">显示/隐藏删除句</button>
  <span class="muted">先读左侧全文，再逐句删改；被删除的句子不会进入 SRT。导出文件会进入浏览器下载目录，通常是 Downloads。</span>
</header>
<div class="layout">
  <aside>
    <div class="panel-title">审核概览</div>
    <div class="stats">
      <div class="stat"><b id="stat-total">0</b><span>总句数</span></div>
      <div class="stat"><b id="stat-keep">0</b><span>保留</span></div>
      <div class="stat"><b id="stat-delete">0</b><span>删除</span></div>
      <div class="stat"><b id="stat-change">0</b><span>改写</span></div>
    </div>
    <div class="tools">
      <button onclick="keepAll()">全部保留</button>
      <button onclick="restoreAll()">恢复原文</button>
      <button class="danger" onclick="clearSaved()">清除本地保存</button>
    </div>
    <div class="hint">操作建议：先从全文里判断开头寒暄、废话、重复句、错字，再在右侧逐句修改。导出前看一遍“最终全文”。</div>
    <div class="panel-title">最终全文</div>
    <div class="readbox" id="final-text"></div>
    <div class="panel-title">被删除句</div>
    <div class="readbox" id="deleted-text"></div>
  </aside>
  <main>
    <table>
      <thead>
        <tr><th>#</th><th>时间</th><th>原文</th><th>修改稿</th><th>操作</th></tr>
      </thead>
      <tbody id="tbody"></tbody>
    </table>
  </main>
</div>
<script>
const WORKBENCH = ${dataJson};
const SAVE_KEY = "talking-head-review:" + WORKBENCH.sourceSrt + ":" + WORKBENCH.rows.length;
let rows = loadSaved() || WORKBENCH.rows;
let showDeleted = true;

function esc(text){
  return String(text || "").replace(/[&<>"']/g, m => ({ "&":"&amp;", "<":"&lt;", ">":"&gt;", '"':"&quot;", "'":"&#39;" }[m]));
}
function loadSaved(){
  try { return JSON.parse(localStorage.getItem(SAVE_KEY)); } catch { return null; }
}
function save(){ localStorage.setItem(SAVE_KEY, JSON.stringify(rows)); }
function isChanged(r){ return r.text.trim() !== r.original.trim(); }
function visibleRows(){
  const q = document.getElementById("search")?.value.trim();
  return rows.filter(r => {
    if (!showDeleted && !r.keep) return false;
    if (!q) return true;
    return (r.original + "\\n" + r.text).includes(q);
  });
}
function render(){
  const tbody = document.getElementById("tbody");
  tbody.innerHTML = visibleRows().map(r => {
    const cls = [!r.keep ? "deleted" : "", isChanged(r) ? "changed" : ""].join(" ");
    const badge = !r.keep ? '<span class="badge deleted">删除</span>' : isChanged(r) ? '<span class="badge changed">改写</span>' : '<span class="badge keep">保留</span>';
    return '<tr class="'+cls+'" id="row-'+r.id+'">' +
      '<td class="num">'+r.id+'</td>' +
      '<td class="time"><input value="'+esc(r.start)+'" onchange="setTime('+r.id+',\\'start\\',this.value)"><input value="'+esc(r.end)+'" onchange="setTime('+r.id+',\\'end\\',this.value)"></td>' +
      '<td class="original">'+esc(r.original).replace(/\\n/g,"<br>")+'</td>' +
      '<td><textarea class="edit" oninput="setText('+r.id+', this.value)">'+esc(r.text)+'</textarea></td>' +
      '<td class="actions">'+badge+'<br>' +
      '<button onclick="toggleKeep('+r.id+')">'+(r.keep ? "删除此句" : "恢复此句")+'</button>' +
      '<button onclick="restoreOne('+r.id+')">还原文字</button>' +
      '<button onclick="focusRow('+(r.id+1)+')">下一句</button>' +
      '</td></tr>';
  }).join("");
  document.getElementById("stat-total").textContent = rows.length;
  document.getElementById("stat-keep").textContent = rows.filter(r => r.keep).length;
  document.getElementById("stat-delete").textContent = rows.filter(r => !r.keep).length;
  document.getElementById("stat-change").textContent = rows.filter(r => isChanged(r)).length;
  document.getElementById("final-text").textContent = rows.filter(r => r.keep).map(r => r.text.trim()).filter(Boolean).join("\\n");
  const deleted = rows.filter(r => !r.keep).map(r => "#" + r.id + " " + r.original.trim()).join("\\n");
  document.getElementById("deleted-text").textContent = deleted || "暂无删除句";
}
function findRow(id){ return rows.find(r => r.id === id); }
function setText(id, value){ const r = findRow(id); r.text = value; save(); renderSideOnly(); }
function setTime(id, field, value){ const r = findRow(id); r[field] = value.trim(); save(); }
function renderSideOnly(){
  document.getElementById("stat-keep").textContent = rows.filter(r => r.keep).length;
  document.getElementById("stat-delete").textContent = rows.filter(r => !r.keep).length;
  document.getElementById("stat-change").textContent = rows.filter(r => isChanged(r)).length;
  document.getElementById("final-text").textContent = rows.filter(r => r.keep).map(r => r.text.trim()).filter(Boolean).join("\\n");
}
function toggleKeep(id){ const r = findRow(id); r.keep = !r.keep; save(); render(); focusRow(id); }
function restoreOne(id){ const r = findRow(id); r.text = r.original; r.keep = true; save(); render(); focusRow(id); }
function focusRow(id){ setTimeout(() => { const el = document.getElementById("row-"+id); if(el){ el.scrollIntoView({block:"center"}); el.classList.add("focus"); setTimeout(()=>el.classList.remove("focus"), 900); } }, 0); }
function keepAll(){ rows.forEach(r => r.keep = true); save(); render(); }
function restoreAll(){ if(!confirm("确认把所有修改稿恢复为原文？")) return; rows.forEach(r => { r.text = r.original; r.keep = true; }); save(); render(); }
function clearSaved(){ localStorage.removeItem(SAVE_KEY); alert("已清除本地保存。刷新后会回到初始稿。"); }
function toggleDeleted(){ showDeleted = !showDeleted; render(); }
function keptRows(){ return rows.filter(r => r.keep && r.text.trim()); }
function download(name, text, type){
  const blob = new Blob([text], {type:type || "text/plain;charset=utf-8"});
  const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = name; a.click(); URL.revokeObjectURL(a.href);
}
function exportSrt(){
  const srt = keptRows().map((r, i) => (i+1)+"\\n"+r.start+" --> "+r.end+"\\n"+r.text.trim()+"\\n").join("\\n");
  download("reviewed-subtitles.srt", srt);
}
function exportJson(){ download("reviewed-subtitles.json", JSON.stringify(rows, null, 2), "application/json;charset=utf-8"); }
function exportDiff(){
  const diff = rows.map(r => ({
    id: r.id, start: r.start, end: r.end, keep: r.keep,
    changed: isChanged(r), original: r.original, edited: r.text
  })).filter(r => !r.keep || r.changed);
  download("review-diff.json", JSON.stringify(diff, null, 2), "application/json;charset=utf-8");
}
window.addEventListener("beforeunload", save);
render();
</script>
</body>
</html>`;

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html, "utf8");
console.log(`Wrote review workbench with ${rows.length} rows to ${output}`);
