# Game captures

`npm run build && npm run test:e2e` creates:

1. `01-title.png`
2. `02-meadow.png`
3. `03-glide.png`
4. `04-pond.png`
5. `05-waterfall.png`
6. `06-grotto.png`
7. `07-rootwall.png`
8. `08-summit.png`
9. `09-mobile-title.png`
10. `10-mobile-play.png`
11. `11-cinnamoroll-closeup.png` — Cinnamoroll from the front three-quarter angle in Café Meadow, with the full silhouette and facial detail visible.
12. `12-shake-dry.png` — Cinnamoroll during a real swimming-to-shore transition, with the animated shake and live droplets.
13. `13-friends-mocha.png` — Cinnamoroll and Mocha at the café, framed together with both faces and feet clear.

All thirteen PNGs are naturally rendered in-engine and captured from the production build using Playwright with installed Chrome. No screenshot retouching, compositing, image generation or downloaded assets are used. The cinematic lighting and post-processing run inside the game. The mobile screenshots use touch viewport emulation.

The original ten captures and gameplay checks remain. Desktop detail captures use high quality to retain real shadows. Loopback-only `?debug=1` hooks position and orient Cinnamoroll and frame the camera; they do not complete quests, change physics, spawn droplets or force a shake. Projected mesh bounds check framing, character separation and mobile title clearance.

For `12-shake-dry.png`, Playwright holds movement from inside Milk Pond until normal gameplay exits the water. It verifies swimming ends, drying starts, the body shake changes between animation frames and more than ten live particles are inside the camera frustum and unoccluded by Cinnamoroll. Playwright's clock advances the actual game loop, samples a visible shake beat after droplets disperse, and holds that frame for the screenshot, then verifies that drying ends normally. The screenshot contains the original particle effect; its moving particles are exempt from stale geometry-bounds culling.

Visual review should check the white fur, long floppy ears, sky-blue eyes, pink cheeks and curly tail in meadow and shade; the title's airborne silhouette and readable introduction; droplets around Cinnamoroll; and both friends unobstructed by café furniture. `09-mobile-title.png` also keeps the hero between the introductory copy and Start button.

## CINN-10 cinematic captures

`npm run capture:cinematic` captures eleven production-engine views under `screenshots/cinematic/`: 1600×1000 title, café friends, pond glide, swimming, underwater camera, waterfall/stream, grotto, root wall, festival; then 390×844 touch-emulated title and play. Real interactions complete the quests. Existing 1440×900 and touch journey captures above are refreshed by `npm run test:e2e`.

Three review iterations are retained locally in ignored `tmp-llm/cinn10/pass-1`, `pass-2`, and `pass-3`; original screenshots were copied to `tmp-llm/cinn10/original` before overwriting. Each pass was opened with the image viewer.

- Pass 1: identified pale midtones, overlapping café friends, opaque underwater surface, and a waterfall curtain hiding the hero.
- Pass 2: reduced ambient light, deepened foliage/water, added feathery ferns, separated the café pair, and moved the waterfall camera in front of the curtain. Underwater transparency worked, but its camera cropped the head.
- Pass 3: widened underwater framing, added bed clearance, reduced grotto glare, added cloud wisps, improved antialiasing, and expanded summit garlands/planting. Final review moved the grotto lamp away from the face and put the festival hero ahead of the group.

The result remains stylized low-poly scenery, with higher-detail characters. Some distant clouds/peaks show facets; caustics and light shafts are approximations. No actual phone GPU was tested.

## Sustained performance evidence

Measured on 2026-12-21 with installed headless Chrome 159, ANGLE Metal Apple M1 Max, fresh profiles, normal RAF timestamps, eight seconds warmup and at least eight seconds sampling per scene. Original revision `3f5fb47` and the final production build were alternated per scene. Other applications remained running; these are shared-host observations. Touch emulation uses the Mac GPU, not phone hardware.

| Auto scene | Original FPS | Final FPS | Final mean / p95 frame time | Original / final mean triangles |
| --- | ---: | ---: | ---: | ---: |
| Desktop meadow | 12.3 | 13.0 | 77.0 / 133.4 ms | 494,304 / 138,638 |
| Desktop pond | 12.3 | 12.8 | 78.2 / 133.4 ms | 457,460 / 122,763 |
| Touch meadow | 12.0 | 13.0 | 76.8 / 133.4 ms | 438,800 / 125,634 |
| Touch pond | 12.8 | 11.3 | 88.2 / 150.0 ms | 443,119 / 98,850 |

**The 60 FPS desktop and 30 FPS mobile targets are not demonstrated by these measurements.** Auto resolved to low. Geometry work fell approximately 71–78%, but the FPS change was small and inconsistent, including a slower touch pond sample. Earlier runs varied substantially; they are retained, not substituted for these final samples. A separate blank animated HTML control also delivered **11.95 FPS** (p95 150 ms). The game RAF callback averaged **2.68 ms**, p95 7 ms; that measures JavaScript/submission wall time, not completed GPU work. The current frame-delivery limit is therefore not specific to this scene, but these controls do not prove either target on an unconstrained system.

Desktop viewport was 1440×900, touch viewport 390×844, DPR 1. Low internal buffers were 1224×765 and 331×717; high used the full viewport. The final all-tier run measured desktop 11.3–13.5 FPS and touch 11.9–14.8 FPS across auto/high/low. Counters include shadow, reflection/refraction and compositor draws, reset once per complete frame. High retains more geometry and water captures, so low-tier savings should not be generalized to high/ultra.

`npm run format:check`, all **43 unit tests**, `npm run build`, unchanged `npm run test:e2e`, and `npm run test:cinematic` passed. Browser checks cover actual buffer/MSAA/shadow/reflection changes, all seven tuner controls, keyboard operation, low/high switching and underwater mode without console/page errors. The original E2E covers both viewports, real quest progression, saves, controls and offline reload. An exact fixture preserves all 137 original colliders.

Production JavaScript is 707.43 kB, 190.11 kB gzip. Vite emits its existing large-chunk advisory. The complete local evidence, all-tier measurements, negative runs, Markdown report and self-contained HTML report are under ignored `tmp-llm/cinn10/`. Reproduce with the commands in the root README. Bunting remains static; shafts and caustics are stylized approximations. Actual mobile hardware remains untested.
