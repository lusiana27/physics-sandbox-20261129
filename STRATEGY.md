# STRATEGY — TUMBLEWORKS (best-physics-sandbox-game-20261129-0300)

## The bounty
- $100, 50 paid places (1st $20 … 50th $1). Blind rounds, 4 rounds, final at
  deadline 30 Nov 10:00 WIB. 0 entries when found; quota can_submit true,
  day cap 6 left. Judge = pairwise AI (z-ai/glm-5.3-flash) over screenshots +
  source outline. Top 200 dev-board entries go to the final heat; with a small
  field, every valid entry goes on.

## What the judge rewards (in order)
1. A complete physics sandbox game visible in the screenshots: built parts in
   motion, a structure/vehicle mid-collapse or mid-flight, a build/spawn
   toolbar, a visible result of the player's construction.
2. Fun and depth: parts that combine predictably, goals beyond free play, a
   build that can be broken and improved.
3. Feel and polish: weight, impact, precise placement, fair chaos.
4. Look and originality: textured materials, force effects, a built scene.
5. Structure: source split into one-job files with descriptive names.

## How this entry answers each
1. Cover = tower mid-collapse with 4/4 targets down at 100% + full HUD
   (9-tool toolbar, material picker, challenge card with progress bar, stats
   strip, help panel). Shots 2–4 show the bridge with a pinned plank span and
   a ball rolling across, the star tower under construction, and free play
   with balloons + bomb + wheel.
2. Three challenges with live progress + 500-point rewards, plus free play;
   9 tools × 5 materials combine (pins hold bridges, bombs break towers,
   balloons lift, gravity flips).
3. Impulse engine with friction/restitution, impact particles, screen shake,
   synth thuds; drag-to-angle planks and wheel size for precise placement.
4. All procedural art, no copied game: wood/steel/rubber/ice/stone materials
   with distinct looks, parallax hills, particles, explosion rings.
5. 12 source files, one job each, named for what they do
   (physics / materials / tools / challenges / scenes / render / particles /
   audio / input / main / config / random).

## Verification done (local, 29 Nov)
- All 12 game sources parse (`node --check`).
- Played in headless Chrome via Playwright: 4/4 screenshots render with zero
  page errors, live HUD values (score, parts, FPS, challenge %).
- Bugs found and fixed in-test: double-spawn from duplicate pointer handlers;
  bridge planks tipping into the pit (now pinned in the demo); star tower
  toppling (alternating pinned scaffold layers); a transient negative-radius
  canvas throw from a backwards clock jump (dt now clamped at zero + radius
  guards in drawParticles).
- `main.ts` run twice into `out/`; dossier.json written both times (see below).

## Risks / honest odds
- Field was 0 at discovery but grows until the deadline; a $100 / 50-place
  bounty with a small field is winnable, but the judge is pairwise and
  subjective — no score can be promised. Dev scores do not exist for this
  blind-round bounty, so nothing here is a dev-score claim.
- The game was never run in a real desktop Chrome by a human hand, only in
  headless Chromium; interactions (drag plank, grab fling, bomb fuse) are
  exercised by code paths the screenshots verify visually, not by a human
  play-test.
