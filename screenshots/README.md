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

## CINN-10 second art-direction pass

`npm run capture:cinematic` writes thirteen production-engine views under `screenshots/cinematic/`: 1600×1000 title, café friends, pond glide, surface swimming, underwater camera, waterfall/stream, grotto, root wall, festival; 390×844 touch-emulated title and play; then matching daylight pond views on Auto and Low. Auto waits through the adaptive-quality window; capture metadata records the effective tier. Real interactions still complete the quests, and the original thirteen E2E captures are refreshed separately.

The second pass replaces the gray monolith horizon with broad layered islands and a cyan sky with localized apricot sun glow. Lower directional light, a neutral front fill and cool shadows preserve white fur. Dense path-side flower/fern/grass banks keep the plaza and routes open. The pond has a distinct teal surface, submerged body pose and surface ripples; its underside has animated blue-green light, plants, pebbles, bubbles and caustics. Waterfall ribbons and spray replace regular white stripes, and the grotto uses faceted crystal clusters. The summit blends into lavender/rose dusk with glimmering lights and a cast arrangement facing the player.

Two intermediate contact sheets were reviewed before final capture. The first exposed a beige horizon, cyan fur, a head hidden behind the underwater ceiling, rectangular butterfly wings and excessive flower geometry. The second confirmed improved daylight and festival framing but still hid the underwater face. Corrections neutralized the fill, retuned sky colors and underside transmission, rounded and raised butterfly wings, simplified cupped petals and added a low-detail horizon. Final evidence is rendered by the same runtime on Auto, High and Low, with no screenshot-only shaders or composited scenery.

### Geometry and render budget

A deterministic whole-world geometry census compares the starting revision `1fdf992` with this pass. These are all allocated world meshes/triangles at each tier, before camera culling and shadow/reflection multiplicity; they are **not frame-time or FPS measurements**. Characters and compositor passes are outside this world-only census.

| World budget | Starting revision | Second pass |
| --- | ---: | ---: |
| Mesh objects | 139 | 100 |
| High triangles | 396,758 | 391,205 |
| Low triangles | 132,607 | 131,859 |
| Grass spatial tiles | 51 | 32 |
| High grass blades | 7,044 | 7,525 |
| Low grass blades | 3,251 | 3,479 |

The underwater habitat uses four draws and 3,360 triangles; the waterfall uses two draws and 822 triangles. They add no render passes. Petals use cupped five-triangle fans, static summit scenery joins the existing color batches, transparent ground decals no longer cast shadows, and grass has fewer spatial tiles. Shadow updates scheduled for the main view survive offscreen water captures, including capture failures. Renderer counters continue to reset once per complete frame, including water captures, shadows and compositor submissions. Shader sheets explicitly keep single-pass rendering; this was already the default for `ShaderMaterial` in the installed Three.js version and is not claimed as a new draw saving.

Capture and benchmark JSON writes create missing parents and accept a filename without a directory. The benchmark's device label no longer assumes a particular GPU; diagnostics report the actual renderer. No sustained benchmark was rerun for this pass. The first pass's shared-host measurements did not demonstrate 60 FPS desktop or 30 FPS mobile, and no new FPS claim is made here.

### Verification and remaining limits

`npm run format:check`, **54 unit tests**, `npm run build`, `npm run test:e2e`, `npm run test:cinematic`, and `npm run capture:cinematic` pass. The original E2E assertions and quality standards are retained. Coverage includes the exact 137-collider fixture, connected platforms, the full real journey, save/continue, touch controls, offline reload, all seven G-tuner controls, quality buffers/shadows and underwater switching without browser errors. Added tests cover pose-only submersion/reset, ripple height, terrain-route planting, dusk blending, output-parent creation and shadow-state restoration.

The result is still stylized geometry: tree crowns, hills and rocks remain visibly faceted, underwater transmission is an artistic approximation that favors seeing the swimmer, and the waterfall uses an animated sheet rather than simulated fluid volume. The warm sky rays are subtle procedural shading, not volumetric scattering. Actual phone hardware and mobile Safari remain untested. Vite retains its existing large-chunk advisory.

Local intermediate captures, contact sheets, a Markdown/HTML report, geometry census and test logs are in ignored `tmp-llm/cinn10/second-pass/`. They are not included in the commit. All final gameplay PNGs are committed with the implementation.
