# SessionVault — Phase 1 UI (Next.js + Tailwind)

Mobile-first UI for the SessionVault class & meeting memory app, built from the
approved demo design. Demo data and `localStorage` only — no Supabase, no real
auth, no real models, no deployment.

## Run it locally

```bash
cd ~/workspace/sessionvault-nextjs
npm install   # only needed once (already installed)
npm run dev   # then open http://localhost:3000
```

Production build check:

```bash
npm run build
npm run start  # serves the production build on http://localhost:3000
```

## What is in here

- `src/app/page.tsx` — the whole app: Login gate, AI Setup popup, Recorder,
  Sessions, Merge for AI, Paper/Night themes.
- `src/app/data.ts` — the 4 sample sessions + Markdown (YAML frontmatter) builder.
- `src/app/globals.css` — Paper / Night theme tokens (warm cream vs near-black,
  orange-red accent).
- `src/app/layout.tsx` — metadata (title: SessionVault).

## Flow (as approved)

1. App starts on **Login**. Any email + password works in this demo.
2. First launch after login: **AI Setup popup** over the Recorder — Whisper
   Small ~290 MB, Qwen3.5-4B ~2.7 GB, Download models with per-model progress.
   Continue closes the popup for good; only a small **"AI ready"** chip stays.
3. Later launches (saved session in `localStorage`) go straight to the
   Recorder — no login, no popup.
4. Bottom nav is exactly **Recorder / Sessions (4) / Merge for AI (2)**.
   There is no Login tab/button on the main page and no Admin anywhere.
5. Theme toggle is icon-only and tiny: sun icon, thin divider, moon icon —
   no text label.

## Demo notes

- Recording is simulated (timer + "Simulate AI summary"); real Whisper/Qwen
  integration is Phase 2 (Flutter).
- Sessions and Merge use the 4 sample sessions; Merge defaults to the first
  two selected (2,340 + 1,760 = ~4,100 tokens).
- Reset the demo: clear `localStorage` keys `sessionvault_session`,
  `sessionvault_models_ready`, `sessionvault_theme` in the browser.
