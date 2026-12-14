# Building the rainy street

## Visual references

I studied these sources to decide which elements to put at eye level, how much sky to leave visible, and how rain and light should change from the forecourt to the covered stalls.

- [Virtual Taiwan’s rainy walk through Songshan](https://www.youtube.com/watch?v=9xP1Eb-iuXg&t=154s) informed the approach from the temple, the width of the gate, wet paving, and the change in scale as the camera enters the market.
- [The nighttime walkthrough](https://www.youtube.com/watch?v=vG0OnEEzVYA&t=126s) informed the illuminated gateway, black and gold pepper bun marquee, paired cylindrical ovens, apron colors and views along both sides of the central carts.
- [The Wufenpu to Raohe walk in the rain](https://www.youtube.com/watch?v=AxZbiwTygtI&t=1250s) informed the umbrella heights, clear covers, pools of warm light and small dining tables under rain shelters. The close pass around the 21-minute mark was especially useful.
- [Taiwan Obsessed’s photographic guide](https://www.taiwanobsessed.com/raohe-night-market-taipei/) and [Tiny Urban Kitchen’s photos](https://tinyurbankitchen.com/raohe-night-market-taipei-taiwan/) informed cooking equipment, food presentation and stall graphics. See also the [east entrance at night](https://commons.wikimedia.org/wiki/File:East_Entrance_of_Raohe_Street_Night_Market_20170530_night.jpg).

The market is a condensed reconstruction. The photographs and walking tours served as visual references. Three.js renders the street, buildings, passersby, carts and dishes as geometry. Generated artwork supplies printed menu photos, surface textures and shop back walls. The entrance crowd, clipped NT$65 card, clear umbrellas and clutter under the counter lights draw on details in the walking footage.

Two additional browser captures show [the aisle just inside the gate](captures/details/inside.jpg) and [the charcoal oven from above](captures/details/oven.jpg).

![A dining table by the first crossing](captures/dining.jpg)

## Scene layout

The world uses metres. Y is up, the street extends toward negative Z, and the gateway spans the street at Z = 0. The starting camera is 11.4 m back, and walking height settles to 1.58 m. The market includes 46 carts and 13 menu types. Two crossing areas near Z = −21.5 and −44.9 lead into darker service alleys. There are 46 cooks, 44 walkers, 6 seated diners and 57 other customers. Forty people carry umbrellas.

| Source | Responsibilities |
| --- | --- |
| [main](src/main.js), [layout](src/layout.js) | Initialization order, placement, world-space lights, shelter, heat and collision data |
| [architecture](src/architecture.js), [temple](src/temple.js), [graphics](src/archGraphics.js), [surfaces](src/archSurfaces.js), [finishes](src/archFinishes.js), [shop interiors](src/archStores.js) | Gate, temple, roof ornaments, storefronts, tile, windows, signs and elevated wiring |
| [stalls](src/stalls.js), [cooking](src/cooking.js), [kitchen](src/kitchen.js), [menu art](src/stall-art.js), [stall kit](src/stall-kit.js) | Carts, display cases, food geometry, cooking motions, price lettering, cookware, printed menus and condiment labels |
| [awnings](src/awnings.js), [sheets](src/sheets.js), [street furniture](src/service.js) | Covers, puddled tarps, service alleys, scooters, sidewalk dining and drainage |
| [crowd](src/crowd.js), [props](src/crowd-props.js) | Joint weights, walking and sitting poses, gait, detours, aprons, masks, umbrellas and purchases |
| [walk](src/walk.js), [audio](src/audio.js) | Movement, step timing, controls, spatial sound and changes under shelter |

## Lighting and water

[Lighting](src/light.js) builds a 94 × 44 × 244 grid at 40 cm intervals. The initial solver uses 639 light positions, estimates visibility through occupied cells and propagates two diffuse bounces from the street, buildings and carts. Half-float volumes store incident radiance, its direction, sky visibility and indirect light. The diffuse bounce field remains fixed while people move through it. Its coarse resolution can allow light leaks in small recesses.

[Local lighting](src/practicals.js) ranks the four strongest emitters in each cell. Nearby surfaces evaluate their individual diffuse and GGX specular contributions. Of 117 downward-facing fixtures, up to 16 near the player share a 1792 × 1792 shadow atlas. One tile refreshes per frame, so fast movement can briefly outrun a shadow. Short glossy rays on nearby metal, food and plastic use the last HDR image and its depth. The fallback for missing or offscreen reflections is a filtered environment probe captured in the market.

[The street shader](src/pavement.js) samples a mirrored camera view containing the street and animated people. The normal, roughness, pooling, runoff and impact fields vary the distortion and blur. Ankle positions and player steps drive expanding rings in the water. A top-down shelter map and a moving local map of feet and umbrellas drive contact shading and precipitation. These approximate the cover footprints and can miss narrow gaps and overhangs.

[Weather](src/weather.js) moves instanced drops, splashes and concentrated runoff on the GPU. Steam, smoke and oil mist use drifting particles with several samples through a 3D noise field per pixel. Small serving bowls emit shorter wisps.

[Optics](src/optics.js) integrates colored haze to the scene depth and applies refraction to clear covers. A 64 × 64 meter estimates log luminance and center-weighted inverse focus distance. Exposure and focus adapt independently. Subpixel samples accumulate over time, with depth comparisons and local color bounds to limit trails. A disk filter adds defocus and a short camera-motion blur. Intermediate targets are HDR. The final image is tone-mapped for an ordinary browser display.

[Batching](src/batch.js) partitions the generated world by location, material and draw distance. On the full renderer, 88,122 static parts become 802 batches before view culling. Fine parts are omitted from the reflected view. People share geometry and texture data at three detail levels. The compact mode uses a simplified material model, less frequent street reflections and no temporal accumulation or live shadow atlas.

## Asset provenance

- [Street maps](public/ground/SOURCES.md) use Poly Haven’s CC0 Worn Asphalt scan.
- [Pedestrian sources](public/cast/SOURCES.md) document the ten CC0 Mint models, mesh processing and animation data.
- [Menu art](FOOD.md) documents the original generated menu photo atlas. Sign layouts and typography are drawn at runtime.
- [Kitchen materials](COOKING.md) documents the generated food and steel atlas. The kitchen code derives height, roughness and metal coverage maps from its nine cells.
- The six [shop backdrops](public/architecture/shops.webp) were made with ImageGen for this scene. Shelving, lamps, windows, tables and foreground stock have their own geometry.
- [Voices](public/voices/SOURCES.md) lists the Taiwan Mandarin and Taiwanese Hokkien synthesis sources.
- The font subsets use Noto Sans CJK Traditional Chinese and AR PL UKai. Their [Noto](public/fonts/Noto-license.txt) and [UKai](public/fonts/UKai-license.txt) notices are included. If you add new characters, rebuild the subsets with [the font script](tools/subset.sh) on a machine with those fonts, FontTools and Brotli installed.
- [The standalone packager](tools/standalone.mjs) writes attribution and license notices to the static build and embeds them in the offline document.
