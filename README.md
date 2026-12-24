# Raohe in the rain · 饒河街觀光夜市

**[Play live at raohe.bkase.app](https://raohe.bkase.app)** · [Start at table 06](https://raohe.bkase.app/?view=table) · [Inspect Ciyou Temple lions](https://raohe.bkase.app/?view=lions) · [Live FPS meter](https://raohe.bkase.app/?stats)

A real-time Pure Blood (WASM32 SIMD128) + WebGL 2 walk through a rainy evening in Taipei — zero Three.js. Start across the street from the east entrance. Pass the pepper bun ovens in the left aisle and turn left at the first crossing. Beneath the red umbrella, table 06 has fried tofu, cabbage pickles and a bowl of braised pork rice. Press **0** for a view across the table.

![Raohe Street Night Market entrance gateway in the rain](captures/gate.jpg)

[![Walkthrough preview of Raohe Street Night Market in the rain — click to watch the full 39-second video with sound](captures/walkthrough-preview.webp)](captures/Walkthrough.mp4)

[Watch the full recorded walkthrough with sound (MP4)](captures/Walkthrough.mp4) · [Compare 23 matched views of the temple, market and tables](captures/index.html) · [Read the rendering notes and references](SCENE.md)

![Inside the rain-soaked market lane](captures/lane.jpg)

At the temple, the lioness shelters a cub and the male holds an embroidered ball. Start beside the male with `?view=lions`, or press **7** to see the whole facade.

![The stone lions guarding Ciyou Temple](captures/guardians.jpg)

## Play

After building, open [Raohe.html](dist/Raohe.html) in a desktop browser with GPU acceleration. The standalone build embeds the compiled Pure Blood WebAssembly module (`raohe.wasm`), textures and fonts and works offline. If you have the source checkout, install [Blood](https://github.com/anomalyco/blood) (`v0.0.21`) + Clang/`wasm-ld` and Node.js 22.12 or newer, then run:

```sh
npm ci
npm run dev
```

The build finds Clang and `wasm-ld` in `~/.local/llvm-20/bin`, Homebrew's LLVM and LLD directories or `PATH`. Set `BLOOD_CC` and `BLOOD_WASM_LD` to override them.

WebGL 2 and floating-point render targets are required. Give the scene a few seconds to build the lighting and compile the shaders. The first movement, click or tap enables sound. Headphones help with locating the sources of dripping water, simmering stock and sizzling oil.

| Control | Action |
| --- | --- |
| W A S D or arrow keys | Walk and sidestep |
| Drag with the mouse | Look around |
| Q / E | Turn left / right |
| Shift / C | Hold to walk faster / crouch |
| Scroll wheel | Change the field of view |
| M / F / H | Sound / full screen / controls |
| 1 / 2 / 3 | Gate / left aisle / pepper buns |
| 4 / 5 / 6 | Puddle / overhead signs / sheltered view |
| 7 / 8 / 9 | Ciyou Temple / alley / beef noodle soup |
| 0 | Table 06 under the red umbrella |

On touchscreens, slide on the left side to walk and drag on the right to look. The controls fade while walking. Move the mouse to the bottom edge or press H to show them again.

## Phones and frame pacing

The regular link automatically selects the phone renderer on iPhone, iPad and Android. Open the page in portrait or landscape. Drag on the left to walk and on the right to aim. A first tap enables sound. The renderer targets smooth 60 Hz motion, with actual frame times depending on the device, temperature and browser.

- `?stats` shows the frame rate, the 95th percentile frame interval, the number of intervals longer than 25 ms in the last 120 frames, and the current render size. It runs locally and sends no measurements.
- `?performance&stats` starts at a lower resolution while keeping the meter visible. Remove `&stats` to hide it.
- `?mobile` previews the phone graphics settings on a desktop. Touch controls depend on the input hardware.

Automatic phone sizing also limits the render area to about 480,000 pixels so wider screens and browser toolbars stay within the texture budget.

## Build and verify

```sh
npm run build
npm run preview
```

The build produces a static site in `dist/` and the independent `dist/Raohe.html` file. To serve the static site, keep `index.html` alongside its asset directories. To share the offline walk, only `Raohe.html` is needed.

### Deploy to Cloudflare (Alchemy)

The live deployment at [raohe.bkase.app](https://raohe.bkase.app) is defined in [alchemy.run.ts](alchemy.run.ts) as an assets-only Cloudflare Worker served directly from Cloudflare's edge CDN with explicit cache headers in [public/_headers](public/_headers).

```sh
npm run plan
npm run deploy
```

```sh
npx playwright install chromium
npm test
npm test -- --capture
npm test -- --profile
npm test -- --phone
npx playwright install webkit
npm test -- --webkit
```

The browser test starts a temporary local Vite instance, visits each viewpoint, checks rendering, shadow allocation, reflections, shelter, keyboard, mouse and multi-touch input, and exercises the offline build if present. Set `CHROMIUM_PATH` to select an installed Chromium executable. The optional capture run writes 23 images at 1680 × 1050 to `captures/`. In the gallery, drag across an image to compare renders. The earlier images in `captures/previous/` show the three guardian views before the sculpting pass. The other twenty show checkpoint `37293fe` with the crowd disabled. Weather and cooking motions vary between takes. The MP4 is a live recording of the canvas and Web Audio mix.

The phone checks exercise a 440 × 956 CSS pixel viewport at a device pixel ratio of 3, audio unlock and fallback, movement, shader reuse and rotation. Before audio starts, they check that engine WASM memory stays below 65 MiB, GPU geometry below 38 MiB, textures below 45 MiB and their sum below 145 MiB. `--phone` runs in Chromium with simultaneous touch input. `--webkit` runs in Playwright WebKit with a tap and keyboard movement. Set `WEBKIT_PATH` to use a local Playwright WebKit launcher. These checks run on the host computer. Use the live meter to check performance on a physical phone.

The optional profiler walks five fixed camera paths at 1920 × 1080 with the frame limiter disabled. Use `npm test -- --profile=2880` to stress the renderer at 2880 × 1620. Each route has 38 warmup frames and 148 timed frames. A synchronous readback includes queued GPU work in the timing. Compare runs on the same device and browser. The test also simulates slow and recovered frame rates to exercise the real render targets through all four quality tiers.

The default renderer adapts detail, shading and finally resolution to frame time. For a slower device, try `?performance` to start with less expensive effects and a 1440-pixel limit on the longer side for desktop. Phones start at up to 960 pixels on the longer side by default and 820 pixels with `?performance`. Both settings keep HDR lighting. Use `?compact` to force simpler lighting, smaller reflections, fewer rain particles and shorter detail distances. Use `?scale=1` for one render pixel per CSS pixel and fixed quality, or `?view=table` to start at a named camera. See [the camera list](engine/src/world/layout.blood) for all names.

## Scope and performance

The walk covers about 66 metres of market street, the entrance forecourt and two cross streets. Its layout, adjacent temple, shops and menus are a compressed artistic interpretation. Prices are illustrative. This version leaves the market unoccupied. Rain, cooking, steam, fans and footsteps continue, with no character models or voice tracks. Some small ingredients repeat, and reflective surfaces can lose detail near the edge of the frame.

The entire engine—procedural world generation, 24-layer PBR material synthesis, SIMD128 two-bounce SH-L1 global illumination, frustum and clustered instance culling, 11-pass WebGL 2 render graph scheduling, walking/collision/shelter physics, adaptive quality, and stereo `AudioWorklet` DSP synthesis—is written in Pure Blood (`engine/`) and compiled to a zero-import `wasm32-unknown-unknown` binary paired with an ~8 KiB gzip WebGL 2 command interpreter. The desktop pipeline combines 2048² 16-slot PCSS local shadows, texel-centered GTAO + 9 cm contact shadows, universal dual-lobe wet PBR clearcoat, continuous feathered VNDF wet pavement reflections, a moving local cubemap probe with smooth crossfading, volumetric air scattering and cooking steam, Halton TAA, 6-mip Karis bloom with warm halation, and AgX Rec.2020 tone mapping. Performance varies with the GPU, driver and resolution. Software rendering can be too slow for walking even in compact mode.

## Credits

Prompt inspired by and adapted from [@norio on X](https://x.com/norio/status/2132064425373016086).
