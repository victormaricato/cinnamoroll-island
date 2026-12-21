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
13. `13-friends-bramble.png` — Cinnamoroll and Bramble at the café, framed together with both faces and feet clear.

All thirteen PNGs are naturally rendered in-engine and captured from the production build using Playwright with installed Chrome. No compositing, image generation, downloaded assets or post-processing is used. The mobile screenshots use touch viewport emulation.

The original ten captures and gameplay checks remain. Desktop detail captures use high quality to retain real shadows. Loopback-only `?debug=1` hooks position and orient Cinnamoroll and frame the camera; they do not complete quests, change physics, spawn droplets or force a shake. Projected mesh bounds check framing, character separation and mobile title clearance.

For `12-shake-dry.png`, Playwright holds movement from inside Milk Pond until normal gameplay exits the water. It verifies swimming ends, drying starts, the body shake changes between animation frames and more than ten live particles are inside the camera frustum and unoccluded by Cinnamoroll. Playwright's clock advances the actual game loop, samples a visible shake beat after droplets disperse, and holds that frame for the screenshot, then verifies that drying ends normally. The screenshot contains the original particle effect; its moving particles are exempt from stale geometry-bounds culling.

Visual review should check the white fur, long floppy ears, sky-blue eyes, pink cheeks and curly tail in meadow and shade; the title's airborne silhouette and readable introduction; droplets around Cinnamoroll; and both friends unobstructed by café furniture. `09-mobile-title.png` also keeps the hero between the introductory copy and Start button.
