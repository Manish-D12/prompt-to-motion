#!/usr/bin/env node
// Usage: node vtt2txt.mjs <in.vtt> <out.txt> [bucketSeconds=10]
// Collapses rolling YouTube auto-captions and writes "[mm:ss] text" lines bucketed by time.
import { readFileSync, writeFileSync } from "node:fs";

const [, , input, output, bucketArg] = process.argv;
if (!input || !output) {
  console.error("Usage: node vtt2txt.mjs <in.vtt> <out.txt> [bucketSeconds]");
  process.exit(1);
}
const bucket = Number(bucketArg ?? 10);
const toSec = (t) => {
  const p = t.split(":").map(Number);
  return p.length === 3 ? p[0] * 3600 + p[1] * 60 + p[2] : p[0] * 60 + p[1];
};
const clean = (l) =>
  l
    .replace(/<[^>]+>/g, "")
    .replace(/&gt;/g, ">")
    .replace(/&lt;/g, "<")
    .replace(/&amp;/g, "&")
    .replace(/&nbsp;/g, " ")
    .trim();

const lines = [];
for (const block of readFileSync(input, "utf8").replace(/\r/g, "").split(/\n\n+/)) {
  const rows = block.split("\n");
  const at = rows.findIndex((r) => r.includes("-->"));
  if (at < 0) continue;
  const start = toSec(rows[at].split(" --> ")[0].trim());
  for (const text of rows.slice(at + 1).map(clean).filter(Boolean)) {
    // Auto-captions repeat the previous line as the first line of the next cue
    if (lines.slice(-3).some((l) => l.text === text)) continue;
    lines.push({ start, text });
  }
}

const fmt = (s) => `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(Math.floor(s % 60)).padStart(2, "0")}`;
const buckets = [];
for (const l of lines) {
  const k = Math.floor(l.start / bucket);
  if (buckets.at(-1)?.k !== k) buckets.push({ k, start: l.start, text: [] });
  buckets.at(-1).text.push(l.text);
}
writeFileSync(output, buckets.map((b) => `[${fmt(b.start)}] ${b.text.join(" ")}`).join("\n") + "\n");
const words = lines.reduce((n, l) => n + l.text.split(/\s+/).length, 0);
console.log(`${output}: ${words} words, last cue ${fmt(lines.at(-1)?.start ?? 0)}`);
