#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

function usage() {
  console.error("Usage: node scripts/create-review-workbench.mjs <input.srt> <output.html>");
  process.exit(2);
}

const [input, output] = process.argv.slice(2);
if (!input || !output) usage();

function escapeHtml(text) {
  return text.replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
}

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
      return { index: index + 1, start, end, text: lines.slice(timeIndex + 1).join("\n") };
    })
    .filter(Boolean);
}

const rows = parseSrt(fs.readFileSync(input, "utf8"));
if (!rows.length) throw new Error(`No captions parsed from ${input}`);

const rowHtml = rows.map((row) => `
  <tr data-row>
    <td class="num">${row.index}</td>
    <td class="time"><input value="${escapeHtml(row.start)}" data-start><input value="${escapeHtml(row.end)}" data-end></td>
    <td><textarea data-original readonly>${escapeHtml(row.text)}</textarea></td>
    <td><textarea data-edit>${escapeHtml(row.text)}</textarea></td>
    <td class="keep"><label><input type="checkbox" data-keep checked> 保留</label></td>
  </tr>`).join("\n");

const html = `<!doctype html>
<html lang="zh-CN">
<head>
<meta charset="utf-8">
<title>口播字幕与气口审核台</title>
<style>
body{margin:0;font-family:"Microsoft YaHei UI",sans-serif;background:#f6f3ed;color:#191713}
header{position:sticky;top:0;z-index:2;background:#191713;color:#fff;padding:14px 18px;display:flex;gap:12px;align-items:center}
button{border:0;border-radius:6px;padding:10px 14px;font-weight:700;cursor:pointer}
main{padding:16px}
table{width:100%;border-collapse:collapse;background:#fff}
th,td{border:1px solid #ddd6ca;padding:8px;vertical-align:top}
th{background:#eee6d8;position:sticky;top:58px;z-index:1}
.num{width:52px;text-align:center;color:#6c6256}.time{width:210px}.keep{width:84px;text-align:center}
input{width:92px;margin:0 4px 6px 0;padding:6px;border:1px solid #c8bba8;border-radius:4px}
textarea{width:100%;min-height:62px;resize:vertical;border:1px solid #c8bba8;border-radius:4px;padding:8px;font-size:15px;line-height:1.45}
[data-keep]:not(:checked)~span{color:#999}.muted{color:#d8cfc1}
</style>
</head>
<body>
<header>
  <strong>口播字幕与气口审核台</strong>
  <button onclick="exportSrt()">导出 SRT</button>
  <button onclick="exportJson()">导出 JSON</button>
  <span class="muted">取消“保留”表示删除该句；直接改右侧文本。</span>
</header>
<main>
<table>
<thead><tr><th>#</th><th>时间</th><th>原文</th><th>修改稿</th><th>保留</th></tr></thead>
<tbody>${rowHtml}</tbody>
</table>
</main>
<script>
function rows(){
  return Array.from(document.querySelectorAll("[data-row]")).map((tr, i) => ({
    index:i+1,
    start:tr.querySelector("[data-start]").value.trim(),
    end:tr.querySelector("[data-end]").value.trim(),
    original:tr.querySelector("[data-original]").value,
    text:tr.querySelector("[data-edit]").value.trim(),
    keep:tr.querySelector("[data-keep]").checked
  })).filter(r => r.keep && r.text);
}
function download(name, text, type){
  const blob = new Blob([text], {type:type || "text/plain;charset=utf-8"});
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = name; a.click();
  URL.revokeObjectURL(a.href);
}
function exportSrt(){
  const srt = rows().map((r, i) => (i+1)+"\\n"+r.start+" --> "+r.end+"\\n"+r.text+"\\n").join("\\n");
  download("reviewed-subtitles.srt", srt);
}
function exportJson(){
  download("reviewed-subtitles.json", JSON.stringify(rows(), null, 2), "application/json;charset=utf-8");
}
</script>
</body>
</html>`;

fs.mkdirSync(path.dirname(output), { recursive: true });
fs.writeFileSync(output, html, "utf8");
console.log(`Wrote review workbench with ${rows.length} rows to ${output}`);
