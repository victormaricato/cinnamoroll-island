# Cinnamoroll: Cloudberry Island

A fan-made 3D storybook adventure starring Cinnamoroll: a little white puppy with very long floppy ears, big sky-blue eyes, rosy cheeks and a curly cinnamon-roll tail. Mocha, Milk, Chiffon, Espresso and Cappuccino help him bring the Star Festival lantern back to life. Not affiliated with or endorsed by Sanrio.

Everything visual and audible is made locally: Three.js geometry, canvas signs and portraits, illustrated PNGs generated with `pngjs`, shader water and grass, and a WebAudio music-box waltz. No remote assets, analytics, accounts, or runtime third-party requests.

## Run

Requires Node 20.19+ or 22.12+ and npm. Dependencies are installed inside this project.

```sh
npm ci
npm run dev
```

Production:

```sh
npm run build
npm run preview -- --host 127.0.0.1
```

Open the localhost URL printed by Vite. The build uses `base: './'`, so the `dist/` directory can also be served from a subdirectory. No deployment is performed by any script.

## Play

| Desktop | Action |
| --- | --- |
| WASD / arrows | Move relative to the camera |
| Space | Jump; press once more in the air to flutter |
| Hold Shift | Spread your long ears and glide after meeting Milk |
| E | Talk, advance dialogue, gather a star, or light the lantern |
| Drag mouse | Orbit the camera |
| Mouse wheel | Zoom |
| Esc | Pause, audio levels, quality, reset, and trail recovery |

On touch screens, use the left joystick, swipe the scene to orbit, pinch to zoom, and use Jump, Glide (hold), and Talk/Take/Place. Tap dialogue or Continue to reveal and advance text. Portrait and landscape layouts account for safe areas and disable page scrolling.

Follow the star compass. Mocha starts the adventure at the café. Each recovered star leads to the next friend:

1. **Mocha / Café Meadow:** explore the garden maze.
2. **Milk / Milk Pond:** spread your ears, ride the marked updraft, and glide to the cloud. Swimming is safe.
3. **Chiffon / Whisper Waterfall:** jump and flutter up the peach stepping stones behind the curtain.
4. **Espresso / Crystal Grotto:** follow the glowing crystal trail.
5. **Cappuccino / Cinnamon Root Wall:** climb the spiral ledges, then cross to the last golden cloud.

Bring five stars to the summit lantern. Friends gather, the lights glow, confetti falls, and the ending offers free roaming. Progress, position, and settings save automatically. If stuck, use **Pause → Return to the trail**. Reset requires a second tap.

## Structure

| Module | Responsibility |
| --- | --- |
| `src/main.js` | Game loop and integration of gameplay systems |
| `src/world.js`, `terrain.js` | Landmarks, collision proxies, solid platforms, terrain, static geometry batching |
| `src/water.js`, `stream.js`, `grass.js` | Depth-colored reflective water, shallow rapids, tiled wind/player-bending grass |
| `src/graphics.js`, `quality.js`, `atmosphere.js`, `trails.js` | Cinematic compositor, adaptive budgets, procedural clouds, movement effects |
| `src/art.js`, `character.js` | Procedural geometry, Cinnamoroll animations, five island friends |
| `src/physics.js`, `camera.js` | Movement, jump/flutter/glide, camera orbit and obstacle clearance |
| `src/quests.js` | Data-driven story, progression rules, versioned defensive save/load |
| `src/dialogue.js`, `ui.js`, `input.js` | Typewriter dialogue, canvas portraits, HUD, keyboard and touch |
| `src/audio.js` | Procedural music, chords and effects; silent fallback |
| `scripts/icons.mjs` | Original 180, 512, and 1024 px illustrated icons |
| `scripts/cache.mjs` | Versioned offline service worker generated from production assets |

The service worker runs only for normal play, after a successful first load. It caches the local shell and generated assets, uses relative scope, removes older game caches, and supports offline revisits. The PWA manifest includes standalone display and an Apple touch icon. Save data remains on the device. Private browsing or blocked storage falls back to a playable unsaved session.

## Tests

```sh
npm test
npm run format:check
npm run build
npm run test:e2e
```

The E2E script starts the **production preview on `127.0.0.1:4173`**, launches installed Google Chrome with Playwright's `channel: 'chrome'` in a fresh ephemeral headless context, and closes the browser and preview in `finally`. Chrome must already be installed; no browser download or personal browser profile is used.

It covers desktop 1440×900 and touch mobile 390×844: real Start, movement, jump/flutter, dialogue advancement, unlocked airborne gliding, swimming, five genuine collection triggers, visible finale, save/continue, touch joystick/buttons, landscape layout, offline reload, nonblank canvas pixels, and no console/page errors or remote requests. It also checks the airborne title and mobile clearance, front three-quarter detail, a real pond-exit shake with visible droplets, and clear café framing for Cinnamoroll and Mocha. It writes thirteen PNGs to `screenshots/`; see [capture details](screenshots/README.md).

To inspect locally, `?debug=1` on a loopback host exposes:

```js
window.__game.getState();
window.__game.teleport(window.__game.waypoint('npc', 0));
window.__game.teleport(window.__game.waypoint('star', 0));
window.__game.waypoint('pond'); // also updraft, root, lantern
window.__game.setView(0.5, 0.35, 12);
window.__game.setView(0, 0.2, 9, { x: 1.5, y: 0, z: -0.75 }); // optional focus offset
window.__game.face(0.1); // visual heading only
window.__game.getPresentation(); // projected bounds, pose and visible particle count
window.__game.getGraphics(); // effective tier, buffers, GPU, live controls and actual instance counts
window.__game.pixels(); // redraw and read scene pixels on demand
```

Teleporting moves Cinnamoroll; it does not complete quests or inject progress. The tests still use real interaction input. The debug API is absent without the explicit loopback flag.

## Cinematic graphics

Pause → Detail selects **Cinematic (ultra)**, **Lush (high)**, **Gentle on battery (low)** or **Automatic**. Automatic starts low for touch/known weak GPUs and high otherwise; sustained slow frames lower its real render budget. Saved games retain the original `pip-cloudberry-v1` key. Pause → Swimming camera enables the underwater view without changing swimming or shake-dry behavior.

On loopback `?debug=1`, press **G** for the hidden HTML graphics tuner: sun, exposure, bloom, fog, waves, grass density and ultra-only depth of field. Arrow keys operate focused sliders; Escape still pauses/resumes. No tuner or debug API is exposed in normal play.

| Budget | Low | High | Ultra |
| --- | --- | --- | --- |
| DPR cap, desktop / touch | 1 / 1 | 1.5 / 1.5 | 2 / 1.5 |
| Internal resolution scale | 85% | 100% | 100% |
| Scene MSAA samples | 0 | 2 | 4 |
| PCF shadow map | 1024² | 2048² | 2048² |
| Shadow refresh cap | 10 Hz | 20 Hz | 30 Hz |
| Bloom | off | subtle | subtle |
| Planar reflection/refraction | off | 384², up to 5 Hz | 512², up to 7 Hz |
| Character-focused depth of field | off | off | very subtle |

The WebGLRenderer feeds RenderPass, optional BokehPass, UnrealBloomPass (threshold 0.8), a restrained grade/vignette/grain/edge-aberration pass, then OutputPass. Intermediate buffers stay linear; ACES and sRGB output happen once. A 128px procedural PMREM environment supplies PBR reflections. A single procedural sky supplies cyan-to-apricot atmosphere and a localized low sun; summit elevation and the festival state blend the same scene into lavender/rose dusk. Shared flower/fern buffers and tiled bent grass concentrate detail along clear walking routes. Broad cloud shade drifts over terrain using the same elapsed wind time, without an extra render pass. No runtime texture or model downloads are used.

Repeatable checks and captures, with a production preview running on loopback:

```sh
npm run build
npm run preview -- --host 127.0.0.1 --port 4176 --strictPort
# In another terminal:
npm run test:cinematic
npm run capture:cinematic
npm run benchmark
```

`GAME_URL` overrides the loopback URL; `CAPTURE_DIR` and `BENCHMARK_OUTPUT` override evidence locations. Output parents are created automatically, including on a clean checkout; `BENCHMARK_OUTPUT=benchmark.json` also works. Cinematic captures include the eleven scene/device views plus matching daylight Auto and Low pond captures. The benchmark uses normal browser RAF timestamps, eight seconds of warmup and eight seconds of measurement per scene. Touch emulation uses the Mac GPU; it is not phone hardware. See [capture and performance evidence](screenshots/README.md) for measured results and visual review notes.

Water is deliberately stylized: reflections update at 5–7 Hz, caustics use procedural surface shading and a small pond-floor mesh rather than ray-traced illumination, and the shallow stream does not alter traversal. Swimming lowers only the visual body and hides its contact decal, preserving physics and saves. The underwater ceiling uses stylized translucency to retain the swimmer silhouette. Cloud shapes and cave shafts are geometric/procedural rather than volumetric ray marching. Collision proxies remain simplified. Ultra adds considerable GPU cost. Actual mobile Safari performance remains unmeasured. Vite retains its advisory for the bundled Three.js chunk above 500 kB.

## Original credits

Cinnamoroll is a Sanrio character. This fan adaptation uses procedural Three.js geometry, canvas-drawn portraits and generated icons — no Sanrio artwork, models, fonts or audio are included. The island, story, code, procedural artwork and synthesized music are original to this project. Not affiliated with, sponsored by or endorsed by Sanrio.

Runtime library: Three.js (MIT). Build/test tools: Vite, Playwright, pngjs, and Prettier, under their respective open-source licenses.
