#!/usr/bin/env node
import fs from "node:fs";
import vm from "node:vm";

function usage() {
  console.error("Usage: node scripts/audit-packaging-readiness.mjs <reviewed.srt> <captions.js> <index.html>");
  process.exit(2);
}

const [srtPath, captionsPath, indexPath] = process.argv.slice(2);
if (!srtPath || !captionsPath || !indexPath) usage();

function normalize(text) {
  return text
    .replace(/\r/g, "")
    .replace(/\d+\n(?=\d\d:\d\d:\d\d)/g, "")
    .replace(/\d\d:\d\d:\d\d[,.]\d+\s*-->\s*\d\d:\d\d:\d\d[,.]\d+.*\n/g, "")
    .replace(/[，。！？、,.!?\s]/g, "")
    .trim();
}

function loadCaptions(file) {
  const sandbox = { window: {} };
  vm.createContext(sandbox);
  vm.runInContext(fs.readFileSync(file, "utf8"), sandbox, { filename: file });
  if (!Array.isArray(sandbox.window.CAPTIONS)) {
    throw new Error("captions.js must set window.CAPTIONS to an array");
  }
  return sandbox.window.CAPTIONS;
}

function plainText(text) {
  return String(text || "").replace(/<[^>]+>/g, "");
}

const srtText = fs.readFileSync(srtPath, "utf8");
const captions = loadCaptions(captionsPath);
const html = fs.readFileSync(indexPath, "utf8");
const failures = [];
const warnings = [];

const captionText = captions.map((item) => plainText(item.text || "")).join("\n");
if (normalize(srtText) !== normalize(captionText)) {
  failures.push("captions.js does not match the reviewed SRT. Regenerate captions from the reviewed subtitle.");
}

if (/fontForText|style\.fontSize\s*=/.test(html)) {
  failures.push("Template still uses dynamic subtitle font sizing. Use one fixed subtitle size per layout unless the user approves a specific exception.");
}

captions.forEach((caption, index) => {
  const text = plainText(caption.text || "").trim();
  const lines = text.split(/\n+/).map((line) => line.trim()).filter(Boolean);
  const compact = text.replace(/\s+/g, "");
  if (compact.length > 20 && lines.length < 2) {
    failures.push(`Caption ${index + 1} is too long without a manual line break: ${compact}`);
  }
  if (lines.length > 2) {
    failures.push(`Caption ${index + 1} has more than two lines. Split timing or shorten the subtitle.`);
  }
  lines.forEach((line) => {
    const len = line.replace(/\s+/g, "").length;
    if (len > 18) failures.push(`Caption ${index + 1} line is too long for phone viewing: ${line}`);
    else if (len > 15) warnings.push(`Caption ${index + 1} line is borderline long: ${line}`);
  });
});

const traditionalChars = "學習媽這個裡嗎麼為與還說聽課後點讓開關問題優專視頻號導師";
const traditionalPattern = new RegExp(`[${traditionalChars}]`);
captions.forEach((caption, index) => {
  const text = plainText(caption.text || "");
  if (traditionalPattern.test(text)) {
    failures.push(`Caption ${index + 1} may contain traditional Chinese: ${text}`);
  }
});

if (warnings.length) {
  console.warn("Warnings:");
  warnings.forEach((item) => console.warn(`- ${item}`));
}

if (failures.length) {
  console.error("Packaging readiness audit failed:");
  failures.forEach((item) => console.error(`- ${item}`));
  process.exit(1);
}

console.log("Packaging readiness audit passed.");
