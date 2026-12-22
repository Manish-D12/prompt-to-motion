# /// script
# requires-python = ">=3.12,<3.13"
# dependencies = ["librosa>=0.10.2", "numpy", "pillow"]
# ///
"""Beat-synced Ken Burns reel from listing photos.

  uv run scripts/listing_reel.py scripts/listings/listing_a_condo.json
  uv run scripts/listing_reel.py scripts/listings/listing_a_condo.json --dry-run-bpm 100   # silent test, no track

Each photo gets ONE slow move inside a 9:16 crop of its full height: a push-in
(zoom 1.00->1.08) or a horizontal slide. The crop is upscaled with lanczos to
4x the output before zoompan / the moving crop, so positions land on 1/4 output
pixels (no jitter). Hard cuts every N beats (librosa beat_track), one shared
grade, fade from black at the start, fade to black + audio fade at the end.
Writes the reel, a contact sheet (middle frame of every clip) and an ffprobe check.
"""
import argparse
import json
import math
import shutil
import subprocess
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
W, H, FPS = 1080, 1920, 30
UP = 4  # supersampling factor before zoompan / moving crop
ZOOM_END = 1.08
FADE_IN, FADE_OUT, AUDIO_FADE_OUT = 0.5, 1.5, 2.0
# Light, shared look: slight S-curve with lifted blacks, a touch of warmth.
GRADE = (
    "curves=master='0/0.025 0.25/0.245 0.5/0.505 0.75/0.77 1/1',"
    "colorbalance=rs=0.03:bs=-0.03:rm=0.02:bm=-0.02:rh=0.01:bh=-0.01:pl=1"
)
# Half linear, half sine in-out: eases in and out but never comes to a dead stop.
EASE = "(0.5*{p}+0.25*(1-cos(PI*{p})))"
TAGS = ["-colorspace", "bt709", "-color_primaries", "bt709", "-color_trc", "bt709", "-color_range", "tv"]
AUDIO_EXT = {".mp3", ".wav", ".m4a", ".aac", ".flac", ".ogg"}


def ffmpeg(*args):
    run = subprocess.run(["ffmpeg", "-hide_banner", "-v", "error", "-y", *map(str, args)], capture_output=True, text=True)
    if run.returncode:
        sys.exit(f"ffmpeg failed:\n{run.stderr}")


def photo_crop(iw, ih):
    """Largest exact 9:16 crop of the full photo height (height trimmed to a multiple of 16)."""
    ch = ih - ih % 16
    return ch * 9 // 16, ch, (ih - ch) // 2


def push_chain(shot, iw, ih, n):
    cw, ch, cy = photo_crop(iw, ih)
    cx = min(max(round(shot["cx"] * iw - cw / 2), 0), iw - cw)
    z = f"1+{ZOOM_END - 1:.4f}*{EASE.format(p=f'on/{n - 1}')}"
    fx, fy = shot.get("fx", 0.5), shot.get("fy", 0.5)
    return (
        f"format=rgb24,crop={cw}:{ch}:{cx}:{cy},{GRADE},"
        f"scale={W * UP}:{H * UP}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv444p,"
        f"zoompan=z='{z}':x='{fx}*(iw-iw/zoom)':y='{fy}*(ih-ih/zoom)':d={n}:s={W}x{H}:fps={FPS}"
    )


def slide_chain(shot, iw, ih, n):
    cw, ch, cy = photo_crop(iw, ih)
    x0, x1 = (min(max(round(shot[k] * iw - cw / 2), 0), iw - cw) for k in ("from", "to"))
    # Upscale only the strip the window travels over; widen it until the upscale is an exact integer width.
    ux, uw = min(x0, x1), abs(x1 - x0) + cw
    step = ch // math.gcd(H * UP, ch)
    uw = min(-(-uw // step) * step, iw)
    ux = min(ux, iw - uw)
    k = H * UP / ch
    s0, s1 = (x0 - ux) * k, (x1 - ux) * k
    x = f"{s0:.3f}+({s1 - s0:.3f})*{EASE.format(p=f'n/{n - 1}')}"
    return (
        f"format=rgb24,crop={uw}:{ch}:{ux}:{cy},{GRADE},"
        f"scale={round(uw * k)}:{H * UP}:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv444p,"
        f"loop=loop={n - 1}:size=1:start=0,setpts=N/{FPS}/TB,"
        f"crop={W * UP}:{H * UP}:x='{x}':y=0:exact=1,scale={W}:{H}:flags=lanczos"
    )


def render_clip(i, shot, src, n, work):
    from PIL import Image

    iw, ih = Image.open(src).size
    chain = (push_chain if shot["move"] == "push" else slide_chain)(shot, iw, ih, n)
    out = work / f"clip_{i:02d}.mkv"
    ffmpeg("-i", src, "-filter_complex", f"[0:v]{chain},setsar=1[v]", "-map", "[v]", "-frames:v", n, "-r", FPS,
           "-c:v", "libx264", "-preset", "medium", "-crf", 10, "-pix_fmt", "yuv444p", *TAGS, out)
    return out


def find_track(spec):
    p = ROOT / spec
    if p.is_file():
        return p
    tracks = [f for f in p.glob("*") if f.suffix.lower() in AUDIO_EXT] if p.is_dir() else []
    if len(tracks) != 1:
        sys.exit(f"Expected exactly one audio file in {p}, found {len(tracks)}.")
    return tracks[0]


def detect_beats(track, work):
    import librosa

    wav = work / "track.wav"
    ffmpeg("-i", track, "-ac", 1, "-ar", 22050, wav)
    y, sr = librosa.load(wav, sr=22050)
    env = librosa.onset.onset_strength(y=y, sr=sr)
    tempo, frames = librosa.beat.beat_track(onset_envelope=env, sr=sr)
    return float(np.atleast_1d(tempo)[0]), librosa.frames_to_time(frames, sr=sr), env[frames], len(y) / sr


def plan(shots, beats, strength, tempo, beats_per_clip):
    """Cut on every Nth beat, starting on the beat phase with the strongest onsets (≈ the downbeat)."""
    if beats_per_clip is None:
        beats_per_clip = 8 if tempo > 140 else 2 if tempo < 70 else 4
    phases = [strength[p::beats_per_clip].mean() for p in range(beats_per_clip)] if strength is not None else [0]
    first = int(np.argmax(phases))
    need = first + beats_per_clip * len(shots)
    if need >= len(beats):
        sys.exit(f"Track has {len(beats)} beats; {len(shots)} clips x {beats_per_clip} beats needs {need + 1}.")
    cut_beats = beats[first : need + 1 : beats_per_clip]
    audio_start = float(cut_beats[0]) if cut_beats[0] > 0.15 else 0.0
    frames = [round((t - audio_start) * FPS) for t in cut_beats]
    frames[0] = 0
    return beats_per_clip, first, audio_start, cut_beats, frames


def contact_sheet(video, picks, labels, out):
    from PIL import Image, ImageDraw, ImageFont

    tmp = out.parent / f".{out.stem}_frames"
    shutil.rmtree(tmp, ignore_errors=True)
    tmp.mkdir()
    sel = "+".join(f"eq(n,{f})" for f in picks)
    ffmpeg("-i", video, "-vf", f"select='{sel}'", "-fps_mode", "passthrough", tmp / "f_%02d.png")
    tw, th, cols, pad, bar = 360, 640, 4, 12, 34
    rows = -(-len(picks) // cols)
    sheet = Image.new("RGB", (cols * (tw + pad) + pad, rows * (th + bar + pad) + pad), (24, 24, 24))
    try:
        font = ImageFont.truetype("arial.ttf", 18)
    except OSError:
        font = ImageFont.load_default(size=18)
    draw = ImageDraw.Draw(sheet)
    for i, label in enumerate(labels):
        frame = Image.open(tmp / f"f_{i + 1:02d}.png").convert("RGB").resize((tw, th), Image.LANCZOS)
        x, y = pad + (i % cols) * (tw + pad), pad + (i // cols) * (th + bar + pad)
        sheet.paste(frame, (x, y + bar))
        draw.text((x + 2, y + 6), label, fill=(235, 235, 235), font=font)
    sheet.save(out, quality=92)
    shutil.rmtree(tmp)


def probe(video):
    run = subprocess.run(["ffprobe", "-v", "error", "-show_format", "-show_streams", "-of", "json", str(video)],
                         capture_output=True, text=True, check=True)
    return json.loads(run.stdout)


def main():
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("shots", type=Path)
    ap.add_argument("--dry-run-bpm", type=float, help="skip the track: silent render on a fixed beat grid")
    ap.add_argument("--beats-per-clip", type=int, choices=(2, 4, 8))
    ap.add_argument("--out", type=Path)
    ap.add_argument("--jobs", type=int, default=3)
    args = ap.parse_args()

    cfg = json.loads(args.shots.read_text(encoding="utf-8"))
    shots = cfg["shots"]
    for a, b in zip(shots, shots[1:]):
        if a["move"] == b["move"]:
            sys.exit(f"Consecutive clips share a move ({a['move']}): {a['photo']} -> {b['photo']}")
    photos = ROOT / cfg["photos"]
    srcs = [photos / s["photo"] for s in shots]
    missing = [s.name for s in srcs if not s.is_file()]
    if missing:
        sys.exit(f"Missing photos in {photos}: {missing}")

    out = args.out or ROOT / cfg["out"]
    if args.dry_run_bpm:
        out = args.out or out.with_name(f"{out.stem}_preview_noaudio.mp4")
    out.parent.mkdir(parents=True, exist_ok=True)
    work = ROOT / "out" / f".{out.stem}_work"
    work.mkdir(parents=True, exist_ok=True)

    if args.dry_run_bpm:
        track, tempo, strength, track_len = None, args.dry_run_bpm, None, None
        beats = np.arange(400) * 60 / tempo
    else:
        track = find_track(cfg["music"])
        tempo, beats, strength, track_len = detect_beats(track, work)
        print(f"Track: {track.name}  {track_len:.1f}s  tempo {tempo:.1f} BPM  {len(beats)} beats")
    bpc, first, audio_start, cut_beats, frames = plan(shots, beats, strength, tempo, args.beats_per_clip)
    counts = [b - a for a, b in zip(frames, frames[1:])]
    total = frames[-1] / FPS
    print(f"{bpc} beats per clip, first cut on beat {first}, audio starts at {audio_start:.3f}s, runtime {total:.2f}s")
    print(f"{'#':>2}  {'cut @ s':>8}  {'beat @ s':>8}  {'err ms':>6}  {'frames':>6}  {'move':5}  photo")
    for i, (shot, n) in enumerate(zip(shots, counts)):
        beat_t = cut_beats[i] - audio_start
        err = (frames[i] / FPS - beat_t) * 1000
        print(f"{i + 1:>2}  {frames[i] / FPS:8.3f}  {beat_t:8.3f}  {err:6.1f}  {n:>6}  {shot['move']:5}  {shot['photo']}")

    timeline = [{"start": f, "frames": n, "move": s["move"], "photo": s["photo"]} for f, n, s in zip(frames, counts, shots)]
    (work / "timeline.json").write_text(json.dumps(timeline, indent=1))

    with ThreadPoolExecutor(args.jobs) as pool:
        clips = list(pool.map(lambda a: render_clip(*a, work), [(i, s, src, n) for i, (s, src, n) in enumerate(zip(shots, srcs, counts))]))
    concat = work / "concat.txt"
    concat.write_text("".join(f"file '{c.as_posix()}'\n" for c in clips))

    vf = f"fade=t=in:st=0:d={FADE_IN},fade=t=out:st={total - FADE_OUT:.3f}:d={FADE_OUT},format=yuv420p"
    enc = ["-c:v", "libx264", "-preset", "slow", "-profile:v", "high", "-pix_fmt", "yuv420p", "-r", FPS,
           "-b:v", "12M", "-maxrate", "14M", "-bufsize", "20M", *TAGS]
    if track:
        af = (f"atrim=0:{total:.3f},asetpts=PTS-STARTPTS,"
              f"{'afade=t=in:d=0.02,' if audio_start else ''}afade=t=out:st={total - AUDIO_FADE_OUT:.3f}:d={AUDIO_FADE_OUT}")
        ffmpeg("-f", "concat", "-safe", 0, "-i", concat, "-ss", f"{audio_start:.3f}", "-i", track,
               "-filter_complex", f"[0:v]{vf}[v];[1:a]{af}[a]", "-map", "[v]", "-map", "[a]", *enc,
               "-c:a", "aac", "-b:a", "320k", "-ar", 48000, "-t", f"{total:.3f}", "-movflags", "+faststart", out)
    else:
        ffmpeg("-f", "concat", "-safe", 0, "-i", concat, "-vf", vf, *enc, "-an", "-movflags", "+faststart", out)

    sheet = out.with_name(f"{out.stem}_contact.jpg")
    labels = [f"{i + 1:02d} {s['move']:<5} {Path(s['photo']).stem.split('Hi-Res-')[-1]}" for i, s in enumerate(shots)]
    contact_sheet(out, [f + n // 2 for f, n in zip(frames, counts)], labels, sheet)

    info = probe(out)
    v = next(s for s in info["streams"] if s["codec_type"] == "video")
    a = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
    dur, vbr = float(info["format"]["duration"]), int(v.get("bit_rate", 0))
    checks = [
        ("resolution 1080x1920", (v["width"], v["height"]) == (W, H), f"{v['width']}x{v['height']}"),
        ("30 fps", v["r_frame_rate"] == "30/1", v["r_frame_rate"]),
        ("H.264 yuv420p", (v["codec_name"], v["pix_fmt"]) == ("h264", "yuv420p"), f"{v['codec_name']} {v['pix_fmt']}"),
        ("duration 30-60 s", 30 <= dur <= 60, f"{dur:.2f}s"),
        ("video bitrate >= 8 Mbps", vbr >= 8e6, f"{vbr / 1e6:.2f} Mbps (container {int(info['format']['bit_rate']) / 1e6:.2f})"),
        ("AAC audio", a is not None and a["codec_name"] == "aac",
         f"{a['codec_name']} {int(a.get('bit_rate', 0)) // 1000}k {a['sample_rate']}Hz" if a else "none"),
    ]
    print(f"\n{out.relative_to(ROOT)}")
    for name, ok, got in checks:
        print(f"  {'PASS' if ok else 'FAIL'}  {name:24} {got}")
    print(f"Contact sheet: {sheet.relative_to(ROOT)}")


if __name__ == "__main__":
    main()
