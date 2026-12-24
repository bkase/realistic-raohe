# Building the rainy street

## Visual references

I studied these sources to decide which elements to put at eye level, how much sky to leave visible, and how rain and light should change from the forecourt to the covered stalls.

- [Taiwan’s Ministry of the Interior photo of the Ciyou Temple lions](https://taiwangods.moi.gov.tw/imageServices/upload/Image/S2016PM00078_600_450.jpg) and [its landmark guide](https://taiwangods.moi.gov.tw/religious_culture/html/landscape/1_0011.aspx?i=2) informed the low brows, rounded eyes, contrasting mouth shapes, incised curls, ball and cub. The inscription follows the date recorded in [Longshan Temple’s publication, page 13](https://www.lungshan.org.tw/lungshan/eBooks/066.pdf#page=13).
- [Virtual Taiwan’s rainy walk through Songshan](https://www.youtube.com/watch?v=9xP1Eb-iuXg&t=154s) informed the approach from the temple, the width of the gate, wet paving, and the change in scale as the camera enters the market.
- [The nighttime walkthrough](https://www.youtube.com/watch?v=vG0OnEEzVYA&t=126s) informed the illuminated gateway, black and gold pepper bun marquee, paired cylindrical ovens, awning colors and views along both sides of the central carts.
- [The Wufenpu to Raohe walk in the rain](https://www.youtube.com/watch?v=AxZbiwTygtI&t=1250s) informed the umbrella heights, clear covers, pools of warm light and small dining tables under rain shelters. The close pass around the 21-minute mark was especially useful.
- [Taiwan Obsessed’s photographic guide](https://www.taiwanobsessed.com/raohe-night-market-taipei/) and [Tiny Urban Kitchen’s photos](https://tinyurbankitchen.com/raohe-night-market-taipei-taiwan/) informed cooking equipment, food presentation and stall graphics. See also the [east entrance at night](https://commons.wikimedia.org/wiki/File:East_Entrance_of_Raohe_Street_Night_Market_20170530_night.jpg).

The market is a condensed reconstruction. The photographs and walking tours served as visual references. Three.js renders the street, buildings, furniture, carts and dishes as geometry. Generated artwork supplies printed menu photos, surface textures and shop back walls. The clipped NT$65 card, table parasols and clutter under the counter lights draw on details in the walking footage.

Compare the [tofu and pickles](captures/plate.jpg), [beef noodles](captures/beef.jpg) and [corner table](captures/dine3.jpg) in the browser captures. The [interactive gallery](captures/index.html) uses matched cameras in both versions and omits the crowd throughout.

![A dining table by the first crossing](captures/dining.jpg)

## Scene layout

The world uses metres. Y is up, the street extends toward negative Z, and the gateway spans the street at Z = 0. The starting camera is 11.4 m back, and walking height settles to 1.58 m. The market includes 46 carts and 13 menu types. Two crossing areas near Z = −21.5 and −44.9 lead into darker service alleys. Three dining tables sit near the gate and crossings. The first two have octagonal parasols. The market is empty of people, with utensils resting on cookware and no voices in the audio mix.

| Source | Responsibilities |
| --- | --- |
| [main](src/main.js), [layout](src/layout.js) | Initialization order, placement, world-space lights, shelter, heat and collision data |
| [architecture](src/architecture.js), [temple](src/temple.js), [graphics](src/archGraphics.js), [surfaces](src/archSurfaces.js), [finishes](src/archFinishes.js), [shop interiors](src/archStores.js) | Gate, temple, roof ornaments, storefronts, tile, windows, signs and elevated wiring |
| [stalls](src/stalls.js), [cooking](src/cooking.js), [kitchen](src/kitchen.js), [menu art](src/stall-art.js), [stall kit](src/stall-kit.js) | Carts, display cases, food geometry, cooking motions, price lettering, cookware, printed menus and condiment labels |
| [awnings](src/awnings.js), [sheets](src/sheets.js), [street furniture](src/service.js) | Covers, puddled tarps, service alleys, scooters and drainage |
| [Dining](src/dining.js), [meals](src/meals.js) | Tables, moulded stools, umbrellas, ceramic dishes, plated food, drinks, order slips and condiments |
| [Street details](src/archStreetLife.js), [scooter parts](src/archScooter.js) | Wiring, utility meters, packaging, mirrors and chassis details |
| [walk](src/walk.js), [audio](src/audio.js) | Movement, step timing, controls, spatial sound and changes under shelter |

## Temple guardians

The [lion and lioness](captures/guardians.jpg) are original sculptures based on photographs. The [offline modeller](tools/guardians.py) carves a signed distance field on a 4 mm grid. Marching cubes extracts the stone surface. Each vertex stores a surface normal and a measure of how much the surrounding carving blocks light. [The runtime](src/guardians.js) adds a mottled stone material, a conforming date inscription, contact shadows and layered pedestals. Each sculpture uses 42,000 triangles nearby, 7,500 at intermediate distances and 1,280 from the street.

The [packed meshes](public/architecture/guardians.bin) ship with the site. Rebuilding them is optional. Run these commands from the project root in a Python virtual environment.

```sh
python -m pip install numpy scipy scikit-image fast-simplification
python tools/guardians.py
```

## Lighting and water

[Lighting](src/light.js) builds a 94 × 44 × 244 grid at 40 cm intervals. The initial solver uses 642 light positions, estimates visibility through occupied cells and propagates two diffuse bounces from the street, buildings and carts. Half-float volumes store incident radiance, its direction, sky visibility and indirect light. The diffuse bounce field is computed once during loading. Its coarse resolution can allow light leaks in small recesses.

[Local lighting](src/practicals.js) ranks the four strongest emitters in each cell. Nearby surfaces evaluate their individual diffuse and GGX specular contributions. Of 122 downward-facing fixtures, up to 16 near the player share a 1792 × 1792 shadow atlas. Newly visible fixtures fill one tile per frame. The cache then refreshes at most one tile every 12 to 36 frames, depending on load. Fast movement can briefly outrun a shadow. Short glossy rays on nearby metal, food and plastic use the last HDR image and its depth. A [local HDR probe](src/probe.js) captures light outside the frame. As the camera moves, the probe renders one face at a time at 192 × 192, corrects for parallax against approximate storefront bounds and blends between completed captures. The camera also samples a filtered environment captured at startup.

[The street shader](src/pavement.js) samples a mirrored camera view of the street. The renderer skips the part below the reflected horizon, with a margin for distortion. Between updates it projects street positions through the saved reflection camera. Fast turns, zooms and larger steps force a new capture. The normal, roughness, pooling, runoff and impact fields vary the distortion and blur. The player’s steps drive expanding rings in the water. A top-down texture stores contact shading and roof heights. Octagonal masks under the dining parasols agree with their sound and lens coverage. The height map can miss narrow gaps and overhangs.

[Weather](src/weather.js) moves instanced drops, splashes and concentrated runoff on the GPU. Steam, smoke and oil mist use drifting particles with several samples through a 3D noise field per pixel. Small serving bowls emit shorter wisps.

[Optics](src/optics.js) integrates colored haze to the scene depth and applies refraction to clear covers. A half-resolution pass estimates contact shadows and color bleeding from the visible depth and HDR color. A depth-aware filter restores the result at full resolution. A 64 × 64 meter estimates log luminance and center-weighted inverse focus distance. Exposure and focus adapt independently. Subpixel samples accumulate over time, with depth comparisons and local color bounds to limit trails. A disk filter adds defocus and a short camera-motion blur. Intermediate targets are HDR. The final image is tone-mapped for an ordinary browser display.

[Batching](engine/src/geometry/batches.blood) partitions the generated world by location, material and draw distance. The full renderer sorts the static geometry into 1,728 batches before view culling. It rebases indices in place and streams each batch into the final GPU buffers. This avoids a second complete copy of the scene in WASM memory.

[Adaptive quality](engine/src/simulation/quality.blood) tracks recent frame times and their 95th percentile. It can reduce secondary reflections, rain density, shadow refreshes, shader samples and detail distances. Framebuffer size changes come last. Recovery waits for stable frame times. The [browser profiler](tools/profile.mjs) exercises the entrance, aisle, a turn to the bun ovens, a dining table and the temple approach.

### Phone renderer and first movement

The phone profile solves both bounces on a 48 × 24 × 124 grid spanning the same street. It uses a 1024 × 1024 shadow atlas, a filtered 96-pixel startup cubemap and a live pavement mirror. Temporal antialiasing and exposure adaptation stay active. The opaque scene copy runs at half resolution and keeps view depth in its alpha channel for steam and clear curtains.

During [startup](engine/src/state.blood) the renderer links up to six programs at a time. Phones upload the architecture and temple before generating stall geometry. Repeated solids share meshes, and the closest view of each lion uses 7,500 triangles on phones and 42,000 on the full renderer. The five lighting volumes upload one at a time. The phone command buffer drops from 8 MiB during loading to 1 MiB while walking.

The [phone test](tools/phone.mjs) uses a 440 × 956 CSS pixel viewport at DPR 3. At 442 × 960 render pixels, Chromium measured 44.56 MiB of scene WASM linear memory, 35.31 MiB of GPU geometry and 42.52 MiB of texture storage including mipmaps and render targets. The 122.40 MiB total excludes browser and driver overhead and the separate audio instance that starts on the first gesture. If the audio worklet fails, the browser schedules audio buffers instead.

### Timing the earlier guardian and rendering update

Before the phone pass, this comparison used the unoccupied dining build and the guardian update in headless Chromium on an NVIDIA GB10. Both builds ran the same five paths at a fixed 2880 × 1620, above the default resolution cap. The order reversed for the second run. Each build contributed 296 timed frames per path after warmup. A one-pixel synchronous readback at each step includes the cost of waiting for the GPU. These measurements describe that workload. A browser with vertical sync, a different GPU or adaptive resolution will give different results.

| View | Earlier 95th percentile | Updated 95th percentile | Earlier frames over 16.67 ms | Updated frames over 16.67 ms |
| --- | ---: | ---: | ---: | ---: |
| Entrance | 16.8 ms | 12.6 ms | 19 | 2 |
| Aisle | 19.7 ms | 14.4 ms | 212 | 1 |
| Turn toward ovens | 18.4 ms | 14.2 ms | 158 | 0 |
| Dining table | 19.1 ms | 11.4 ms | 59 | 0 |
| Temple | 20.2 ms | 12.1 ms | 119 | 2 |
| All 1,480 frames | 19.3 ms | 13.6 ms | 567 | 5 |

Across all five routes the mean number of triangles submitted per frame, including auxiliary passes, fell from 2.99 million to 1.54 million. The mean number of draw calls fell from 900 to 620.

## Asset provenance

- [Street maps](public/ground/SOURCES.md) use Poly Haven’s CC0 Worn Asphalt scan.
- [Menu art](FOOD.md) documents the original generated menu photo atlas. Sign layouts and typography are drawn at runtime.
- [Kitchen materials](COOKING.md) documents the generated food, produce and dining atlases. The kitchen code derives height, roughness and metal coverage for each material.
- The six [shop backdrops](public/architecture/shops.webp) were made with ImageGen for this scene. Shelving, lamps, windows, tables and foreground stock have their own geometry.
- The font subsets use Noto Sans CJK Traditional Chinese and AR PL UKai. Their [Noto](public/fonts/Noto-license.txt) and [UKai](public/fonts/UKai-license.txt) notices are included. If you add new characters, rebuild the subsets with [the font script](tools/subset.sh) on a machine with those fonts, FontTools and Brotli installed.
- [The standalone packager](tools/standalone.mjs) writes attribution and license notices to the static build and embeds them in the offline document.
