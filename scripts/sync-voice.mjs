#!/usr/bin/env node
// Find where each spoken paragraph starts in a voiceover, so scenes can be timed to it.
//
//   node scripts/sync-voice.mjs [public/voiceover.mp3] [--fps 30] [--noise -35dB] [--min 0.6] [--json timings.json]
//
// Runs ffmpeg silencedetect: every pause longer than --min seconds is a scene
// boundary, and a scene starts where its pause ends. Prints start times in
// seconds and frames — paste the frame deltas into a composition's SCENES slots.
import { spawnSync } from "node:child_process";
import { writeFileSync } from "node:fs";

const args = { _: [] };
const argv = process.argv.slice(2);
for (let i = 0; i < argv.length; i++) {
  if (argv[i].startsWith("--")) args[argv[i].slice(2)] = argv[++i];
  else args._.push(argv[i]);
}

const file = args._[0] ?? "public/voiceover.mp3";
const fps = Number(args.fps ?? 30);
const noise = args.noise ?? "-35dB";
const min = Number(args.min ?? 0.6);

const run = spawnSync("ffmpeg", ["-hide_banner", "-nostats", "-i", file, "-af", `silencedetect=noise=${noise}:d=${min}`, "-f", "null", "-"], {
  encoding: "utf8",
});
if (run.error || run.status !== 0) {
  console.error(run.error?.message ?? run.stderr);
  process.exit(1);
}
const log = run.stderr;
const duration = (() => {
  const m = log.match(/Duration: (\d+):(\d+):([\d.]+)/);
  return m ? Number(m[1]) * 3600 + Number(m[2]) * 60 + Number(m[3]) : NaN;
})();
const starts = [...log.matchAll(/silence_start: ([\d.]+)/g)].map((m) => Number(m[1]));
const ends = [...log.matchAll(/silence_end: ([\d.]+)/g)].map((m) => Number(m[1]));

// Speech segments: from the end of one silence to the start of the next.
// A leading silence that starts at 0 just shifts the first segment's start.
const segments = [];
let cursor = starts[0] !== undefined && starts[0] < 0.05 ? ends.shift() ?? 0 : 0;
if (starts[0] !== undefined && starts[0] < 0.05) starts.shift();
for (let i = 0; i <= starts.length; i++) {
  const end = starts[i] ?? duration;
  if (end - cursor > 0.05) segments.push({ start: cursor, end });
  if (ends[i] === undefined) break;
  cursor = ends[i];
}

const frame = (s) => Math.round(s * fps);
console.log(`${file}: ${duration.toFixed(2)}s, ${segments.length} spoken segments (noise=${noise}, min pause=${min}s, ${fps}fps)\n`);
console.log(" #   start(s)  end(s)   start(f)  slot(f)");
segments.forEach((s, i) => {
  const next = segments[i + 1]?.start ?? duration;
  console.log(
    `${String(i + 1).padStart(2)}   ${s.start.toFixed(2).padStart(7)}  ${s.end.toFixed(2).padStart(6)}   ${String(frame(s.start)).padStart(7)}  ${String(frame(next) - frame(s.start)).padStart(6)}`,
  );
});

if (args.json) {
  const data = { file, fps, duration, segments: segments.map((s) => ({ ...s, startFrame: frame(s.start), endFrame: frame(s.end) })) };
  writeFileSync(args.json, JSON.stringify(data, null, 2) + "\n");
  console.log(`\nWrote ${args.json}`);
}
