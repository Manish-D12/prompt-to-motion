#!/usr/bin/env node
// Generate a voiceover with the ElevenLabs text-to-speech API.
//
//   node scripts/voiceover.mjs <script.txt> [--out public/voiceover.mp3] [--voice <voice_id>] [--pause 0.8]
//
// The script is plain text: one paragraph per scene, separated by blank lines.
// Lines starting with "#" are ignored. Paragraphs are joined with an explicit
// <break> so scene boundaries become clean silences that sync-voice.mjs can find.
//
// Reads ELEVENLABS_API_KEY (and optionally ELEVENLABS_VOICE_ID / ELEVENLABS_MODEL_ID)
// from the environment or from .env in the project root.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from "node:fs";
import { dirname, resolve } from "node:path";

const DEFAULT_VOICE = "21m00Tcm4TlvDq8ikWAM"; // "Rachel", a stock ElevenLabs voice
const DEFAULT_MODEL = "eleven_multilingual_v2";

const loadEnv = () => {
  const file = resolve(".env");
  if (!existsSync(file)) return;
  for (const line of readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
    if (m && process.env[m[1]] === undefined) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
};

const parseArgs = (argv) => {
  const args = { _: [] };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i].startsWith("--")) args[argv[i].slice(2)] = argv[++i];
    else args._.push(argv[i]);
  }
  return args;
};

const main = async () => {
  loadEnv();
  const args = parseArgs(process.argv.slice(2));
  const [input] = args._;
  if (!input) {
    console.error("Usage: node scripts/voiceover.mjs <script.txt> [--out public/voiceover.mp3] [--voice id] [--pause 0.8]");
    process.exit(1);
  }
  const key = process.env.ELEVENLABS_API_KEY;
  if (!key) {
    console.error("ELEVENLABS_API_KEY is not set (add it to .env).");
    process.exit(1);
  }

  const pause = Number(args.pause ?? 0.8);
  const paragraphs = readFileSync(input, "utf8")
    .split(/\r?\n/)
    .filter((line) => !line.trim().startsWith("#"))
    .join("\n")
    .split(/\n\s*\n/)
    .map((p) => p.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  const text = paragraphs.join(` <break time="${pause}s" /> `);

  const voice = args.voice ?? process.env.ELEVENLABS_VOICE_ID ?? DEFAULT_VOICE;
  const out = resolve(args.out ?? "public/voiceover.mp3");
  console.log(`${paragraphs.length} paragraphs, ${text.split(/\s+/).length} words → ${out}`);

  const res = await fetch(`https://api.elevenlabs.io/v1/text-to-speech/${voice}?output_format=mp3_44100_128`, {
    method: "POST",
    headers: { "xi-api-key": key, "Content-Type": "application/json", Accept: "audio/mpeg" },
    body: JSON.stringify({
      text,
      model_id: process.env.ELEVENLABS_MODEL_ID ?? DEFAULT_MODEL,
      voice_settings: { stability: 0.5, similarity_boost: 0.75 },
    }),
  });
  if (!res.ok) {
    console.error(`ElevenLabs request failed: ${res.status} ${res.statusText}\n${await res.text()}`);
    process.exit(1);
  }
  mkdirSync(dirname(out), { recursive: true });
  writeFileSync(out, Buffer.from(await res.arrayBuffer()));
  console.log(`Saved ${out}. Next: node scripts/sync-voice.mjs ${args.out ?? "public/voiceover.mp3"}`);
};

main();
