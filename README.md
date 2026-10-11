<div align="center">

<img src="media/banner.png" alt="prompt-to-motion" width="100%" />

<p>
  <a href="https://www.remotion.dev"><img src="https://img.shields.io/badge/Remotion-4.0-1F2328?style=flat-square&labelColor=0A0A0A" alt="Remotion" /></a>
  <a href="https://react.dev"><img src="https://img.shields.io/badge/React-19-1F2328?style=flat-square&labelColor=0A0A0A&logo=react&logoColor=61DAFB" alt="React" /></a>
  <a href="https://www.typescriptlang.org"><img src="https://img.shields.io/badge/TypeScript-5.9-1F2328?style=flat-square&labelColor=0A0A0A&logo=typescript&logoColor=3178C6" alt="TypeScript" /></a>
  <a href="https://docs.anthropic.com/en/docs/claude-code"><img src="https://img.shields.io/badge/Claude_Code-agent-1F2328?style=flat-square&labelColor=0A0A0A&logo=claude&logoColor=D97757" alt="Claude Code" /></a>
  <a href="https://elevenlabs.io"><img src="https://img.shields.io/badge/ElevenLabs-voice-1F2328?style=flat-square&labelColor=0A0A0A&logo=elevenlabs&logoColor=white" alt="ElevenLabs" /></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/License-MIT-1F2328?style=flat-square&labelColor=0A0A0A" alt="License: MIT" /></a>
</p>

<p>
  <a href="#demo">Demo</a> ·
  <a href="#how-it-works">How it works</a> ·
  <a href="#setup">Setup</a> ·
  <a href="#skills">Skills</a> ·
  <a href="#credits">Credits</a>
</p>

</div>

**prompt-to-motion** turns a one-line brief into a finished motion graphic: Claude Code writes the Remotion scenes, a voiceover is generated and synced automatically, and everything renders locally to MP4. No timeline editor, no After Effects — every frame is React and TypeScript you can read, diff and re-render.

## Demo

<div align="center">
  <img src="media/preview.gif" alt="State scene from the React explainer" width="720" />
  <p><a href="media/react-explainer.mp4"><b>Watch the full 61s React explainer (MP4, 1080p)</b></a></p>
</div>

The React explainer is the first piece made with the pipeline, not its limit. The same workflow produces product teasers, logo reveals, data stories, or documentary-style video essays.

## Features

- **Prompt-to-video pipeline** — describe the video; Claude Code plans scenes, writes the Remotion code, checks stills, and renders.
- **GlowBox component system** — a minimal design language (`src/ReactExplainerMinimal/`): line-drawn glowing boxes, mask-reveal type, ambient drift, one accent colour, and a single `SCENES` timeline that retimes the whole video from one config.
- **Voiceover auto-sync** — generate narration with ElevenLabs, then `silencedetect` finds every pause and turns it into scene start frames.
- **Creator-style skills** — learn a channel's story structure, narration voice and visual language from reference videos, then make new videos in that style on request.

## How it works

```mermaid
flowchart LR
    A[Idea / brief] --> B[Claude Code<br/>+ skills]
    B --> C[Remotion scenes<br/>React + TS]
    B -. optional .-> D[Narration script]
    D --> E[ElevenLabs TTS<br/>voiceover.mp3]
    E --> F[ffmpeg silencedetect<br/>scene timings]
    F --> C
    C --> G[Remotion Studio<br/>preview]
    G --> H[Local render<br/>MP4]
```

## Setup

**1. Prerequisites** — Node 18+, ffmpeg and git on your `PATH`.

**2. Install and open the studio**

```bash
git clone https://github.com/Manish-D12/prompt-to-motion.git
cd prompt-to-motion
npm install
npm run dev
```

Remotion Studio opens at `http://localhost:3000`.

**3. Connect Claude** — install [Claude Code](https://docs.anthropic.com/en/docs/claude-code) (CLI or Claude Desktop) and open this folder. `CLAUDE.md` and `.claude/skills/` load automatically.

**4. Render**

```bash
npx remotion render ReactExplainerMinimal out/react-explainer.mp4
```

<details>
<summary><b>Optional extras</b> — voiceover, reference videos, MCP servers</summary>

<br />

**ElevenLabs voiceover.** Add your key to `.env` (git-ignored), write one paragraph per scene, then generate and time it:

```bash
echo "ELEVENLABS_API_KEY=your_key_here" > .env
npm run voiceover -- script.txt              # → public/voiceover.mp3
npm run sync-voice -- public/voiceover.mp3   # → scene start frames
```

`ELEVENLABS_VOICE_ID` and `ELEVENLABS_MODEL_ID` override the defaults.

**Reference-video skills.** `study-reference` needs [yt-dlp](https://github.com/yt-dlp/yt-dlp):

```bash
pip install yt-dlp
```

**MCP servers.** None are required — Claude Code runs ffmpeg and Remotion directly. MCP servers (for example, video-understanding plugins) are optional extensions if you want richer analysis of reference footage.

</details>

## Skills

Skills live in `.claude/skills/` and load automatically in Claude Code.

| Skill | What it does | Example prompt |
|---|---|---|
| `study-reference` | Downloads reference videos, reads transcripts and contact sheets, and writes a new creator-style skill. | *"Learn creator 'kurzgesagt' from these three links."* |
| `fireship` | Dense, deadpan "X in 100 seconds" tech explainers on a dark code-editor canvas. | *"Make Docker in 100 seconds, Fireship style."* |
| `johnny-harris` | First-person investigative video essays with paper collage, hand-drawn charts and highlighted documents. | *"A 3-minute Johnny Harris-style piece on why rent keeps rising."* |
| `remotion-best-practices` | Remotion's official guidance on compositions, timing, fonts, audio, captions and rendering. | *"Add word-level captions synced to the voiceover."* |

## Make your own

| Kind | Prompt |
|---|---|
| Explainer | *"A 45-second explainer on how HTTPS works, GlowBox style, with an ElevenLabs voiceover synced to the scenes."* |
| Logo reveal | *"A 5-second logo reveal for 'Northwind': the mark traces itself in, glows cyan, then the wordmark mask-reveals."* |
| Creator style | *"Explain Git branching in 100 seconds using the fireship skill."* |

Iterate in plain language — *"slow the second scene down"*, *"make the accent orange"* — and re-render.

---

## Credits

- **Creative direction, prompts & art direction** — Manish ([@Manish-D12](https://github.com/Manish-D12))
- **Code & animation implementation** — Claude (Anthropic) via Claude Code
- **Voiceover** — ElevenLabs
- **Built with** — [Remotion](https://www.remotion.dev)

Logos shown in the demo belong to their respective owners and are used for illustration only.
Code is released under the [MIT License](LICENSE). Remotion itself has its own [license](https://www.remotion.dev/docs/license), which requires a company license for some organizations.
