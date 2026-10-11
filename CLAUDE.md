# prompt-to-motion

Remotion (React + TypeScript) project for building motion graphics and explainer videos from prompts.

## Layout

- `src/Root.tsx` — every composition is registered here (Remotion Studio sidebar).
- `src/ReactExplainerMinimal/` — the reference design system: `theme.ts` (tokens, easing, `SCENES` timeline), `GlowBox.tsx`, `Layout.tsx` (`SceneFrame`, `MaskReveal`, `SceneTitle`), `AmbientBoxes.tsx`. Reuse these for new minimal-style work instead of re-inventing them.
- `src/Branding/` — repo banner, social preview and logo mark stills.
- `scripts/voiceover.mjs` — ElevenLabs TTS (`ELEVENLABS_API_KEY` in `.env`). `scripts/sync-voice.mjs` — ffmpeg silencedetect → scene start frames.
- `public/` — static assets (`staticFile()`); `public/voiceover.mp3` plays under ReactExplainerMinimal.
- `out/` — renders (git-ignored). `media/` — committed README assets.
- `.claude/skills/` — `remotion-best-practices` plus creator-style skills (`fireship`, `johnny-harris`) and `study-reference` for learning new ones.

## Conventions

- All motion is frame-driven (`useCurrentFrame`, `interpolate`, `spring`); no CSS animations or transitions.
- Tokens live in a `theme.ts` next to the composition; one accent colour, used only for the thing that matters.
- Timeline: scene lengths are slots in a single `SCENES` config; beats are local frames. When there is a voiceover, derive slots from `node scripts/sync-voice.mjs` (scene starts at the end of the pause before its first line) and note the source timings in a comment.
- 1920×1080 @ 30fps unless asked otherwise.
- Check with `npx tsc --noEmit` and `npm run lint`; verify visually with `npx remotion still <Id> --frame=<n>` before full renders.
- Users edit code between turns: don't overwrite surprising changes; ask.

## Commands

```bash
npm run dev                                         # Remotion Studio
npx remotion render <CompositionId> out/<name>.mp4  # render a video
npx remotion still <CompositionId> out/<name>.png --frame=<n>
node scripts/voiceover.mjs script.txt               # ElevenLabs voiceover → public/voiceover.mp3
node scripts/sync-voice.mjs public/voiceover.mp3    # scene timings from pauses
```
