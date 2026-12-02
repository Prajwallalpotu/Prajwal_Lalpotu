# Prajwal Lalpotu — The Long Run

My portfolio, built as a 23 km race. Scroll and a running-watch HUD tracks distance,
pace, heart rate and time. Each section is a checkpoint:

| KM | Checkpoint | What's there |
|----|-----------|--------------|
| 00 | Start | Particle name that dodges your cursor (click the hero for a shockwave) |
| 03 | Warm‑up | Scroll-lit intro, stats, a pile of draggable polaroids |
| 07 | Day job | Persistent Systems — live replay of the enterprise AI assistant |
| 11 | Builds | Pinned horizontal run through Hishob, Promo‑Pilot, Routine, UrbanFix |
| 15 | Podium | Hackathon medals hanging on ribbons — give them a swing |
| 18 | On record | Springer ICT4SD paper + registered copyright (stamp included) |
| 21 | Off the clock | 23 km birthday run, Devils Circuit, 100×100 push-ups, a paint canvas, videos |
| 23 | Finish | Break the tape 🏁 |

Extras: `⌘K` / `Ctrl+K` / `/` opens a command menu · type `run` anywhere for a secret sprint.

## Stack

Plain HTML, CSS and JavaScript with no build step.
[GSAP + ScrollTrigger](https://gsap.com) and [Lenis](https://lenis.darkroom.engineering) load from a CDN.
The site still works as a readable static page if those fail to load, and it respects `prefers-reduced-motion`.

```
index.html          markup + content
css/style.css       all styles
js/main.js          all interactions
assets/img/         optimised WebP photos + og.jpg
assets/Prajwal_Lalpotu_Resume.pdf
```

## Run locally

```bash
python3 -m http.server 5173
```

Then open http://localhost:5173.

## Deploy (GitHub Pages)

1. Push to `main`.
2. Repo → **Settings → Pages** → Source: *Deploy from a branch* → `main` / `(root)`.
3. Live at `https://prajwallalpotu.github.io/Prajwal_Lalpotu/`.
