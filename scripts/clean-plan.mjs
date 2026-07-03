#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";

function usage() {
  console.error("Usage: node scripts/clean-plan.mjs <video-folder> <final-mp4-name>");
  process.exit(2);
}

const [folder, finalName] = process.argv.slice(2);
if (!folder || !finalName) usage();

const root = path.resolve(folder);
const keepNames = new Set([finalName]);
const keepPatterns = [
  /优化版\.(mp4|mov)$/i,
  /美颜.*\.(mp4|mov)$/i,
  /底版\.(mp4|mov)$/i,
  /字幕\.(srt|vtt|json)$/i,
  /reviewed.*\.(srt|vtt|json)$/i,
];
const deletePatterns = [
  /hyperframes/i,
  /preview/i,
  /work/i,
  /工作台/i,
  /草稿/i,
  /v\d+\.(mp4|mov)$/i,
  /旧|失败|临时/,
];

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? [full, ...walk(full)] : [full];
  });
}

const items = walk(root).map((full) => {
  const rel = path.relative(root, full);
  const name = path.basename(full);
  const isFinal = name === finalName;
  const keep = isFinal || keepPatterns.some((re) => re.test(name));
  const candidateDelete = !keep && deletePatterns.some((re) => re.test(rel));
  return { path: full, relative: rel, keep, candidateDelete };
});

const plan = {
  root,
  finalName,
  keep: items.filter((i) => i.keep).map((i) => i.relative),
  candidateDelete: items.filter((i) => i.candidateDelete).map((i) => i.relative),
  reviewRequired: items.filter((i) => !i.keep && !i.candidateDelete).map((i) => i.relative),
};

console.log(JSON.stringify(plan, null, 2));
