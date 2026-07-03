#!/usr/bin/env node
import fs from "node:fs";
import vm from "node:vm";

function usage() {
  console.error("Usage: node scripts/compare-caption-source.mjs <reviewed.srt> <captions.js>");
  process.exit(2);
}

const [srtPath, jsPath] = process.argv.slice(2);
if (!srtPath || !jsPath) usage();

function normalize(text) {
  return text
    .replace(/\r/g, "")
    .replace(/\d+\n(?=\d\d:\d\d:\d\d)/g, "")
    .replace(/\d\d:\d\d:\d\d[,.]\d+\s*-->\s*\d\d:\d\d:\d\d[,.]\d+.*\n/g, "")
    .replace(/[，。！？、,.!?\s]/g, "")
    .trim();
}

function loadCaptionsJs(file) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file });
  const captions = sandbox.window.CAPTIONS;
  if (!Array.isArray(captions)) throw new Error("captions.js must set window.CAPTIONS to an array");
  return captions.map((item) => item.text || (Array.isArray(item.lines) ? item.lines.join("") : "")).join("");
}

const srtText = fs.readFileSync(srtPath, "utf8");
const captionText = loadCaptionsJs(jsPath);
const left = normalize(srtText);
const right = normalize(captionText);

if (left !== right) {
  console.error("Caption source mismatch.");
  console.error(`Reviewed SRT chars: ${left.length}`);
  console.error(`captions.js chars: ${right.length}`);
  const max = Math.min(left.length, right.length);
  let i = 0;
  while (i < max && left[i] === right[i]) i += 1;
  console.error(`First difference near char ${i}:`);
  console.error(`SRT: ${left.slice(Math.max(0, i - 20), i + 40)}`);
  console.error(`JS : ${right.slice(Math.max(0, i - 20), i + 40)}`);
  process.exit(1);
}

console.log("Caption source matches reviewed SRT.");
