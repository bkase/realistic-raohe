# Raohe in the rain · 饒河街觀光夜市

A real-time Three.js walk through a rainy evening in Taipei. Start across the street from the east entrance. Take the left aisle to the black pepper bun ovens, look back across the sausage grill from under the awnings, then turn right at the first crossing into the scooter alley.

[Compare fifteen views before and after the realism pass](captures/index.html) · [Watch the recorded walk with sound](captures/Walkthrough.mp4) · [Read the rendering notes and references](SCENE.md)

![The entrance reflected in the wet street](captures/gate.jpg)

## Play

Open **dist/Raohe.html** in a desktop browser with GPU acceleration. The standalone build embeds the modules, textures, fonts, voices and crowd model and works offline. If you have the source checkout, run the following commands with Node.js 22.12 or newer and open the local address printed by Vite.

```sh
npm ci
npm run dev
```

WebGL 2 and floating-point render targets are required. Give the scene a few seconds to build the lighting and compile the shaders. The first movement, click or tap enables sound. Headphones help with positioning the rain, voices and cooking sounds.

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

On touchscreens, slide on the left side to walk and drag on the right to look. The controls fade while walking. Move the mouse to the bottom edge or press H to show them again.

## Build and verify

```sh
npm run build
npm run preview
```

The build produces a static site in `dist/` and the independent `dist/Raohe.html` file. To serve the static site, keep `index.html` alongside its asset directories. To share the offline walk, only `Raohe.html` is needed.

```sh
npx playwright install chromium
npm test
npm test -- --capture
```

The browser test starts a temporary local Vite instance, visits each viewpoint, checks rendering, shadow allocation, reflections, shelter, keyboard, mouse and multi-touch input, and exercises the offline build if present. Set `CHROMIUM_PATH` to select an installed Chromium executable. The optional capture run writes fifteen 1680 × 1050 JPEGs to `captures/`. In the gallery, drag across an image to compare renders. The earlier images in `captures/previous/` use the same camera positions. Pedestrians, weather and cooking motions vary between takes. The MP4 is a live recording of the canvas and Web Audio mix.

The default renderer scales resolution with frame time. Use `?compact` to force simpler lighting, smaller reflections, fewer rain particles and shorter detail distances. Use `?scale=1` for one render pixel per CSS pixel, or `?view=temple` to start at a named camera. See [the camera list](src/walk.js) for all names.

## Scope and performance

The walk covers about 66 metres of market street, the entrance forecourt and two cross streets. Its layout, adjacent temple, shops and menus are a compressed artistic interpretation. Prices are illustrative. Recurring faces, food shapes and imperfect contact between hands, umbrellas and props remain visible at close range.

The desktop renderer combines a precomputed two-bounce lighting volume with live local shadows, glossy screen-space reflections and a mirrored street view. It also uses temporal antialiasing, exposure and focus adaptation. The updated walk recorded at 1440 × 900 on an NVIDIA GB10 sampled 44–52 fps at the stalls and crossing, with video encoding active. The finished video plays at 30 fps. Performance varies with the GPU, driver and resolution. Software rendering can be too slow for walking, even in compact mode.
