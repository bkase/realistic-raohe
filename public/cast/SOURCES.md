# Pedestrian meshes

The source models below are [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) assets distributed by Mint. Model names are listed in the same order as the actor IDs in the file.

| ID | Source |
| --- | --- |
| 0 | [Chinese man in casual clothes](https://mint.gg/free-3d-models/chinese-man-in-casual-clothes) |
| 1 | [Chinese woman in casual clothes](https://mint.gg/free-3d-models/chinese-woman-in-casual-clothes) |
| 3 | [Korean man in casual clothes](https://mint.gg/free-3d-models/korean-man-in-casual-clothes) |
| 4 | [Korean woman in casual clothes](https://mint.gg/free-3d-models/korean-woman-in-casual-clothes) |
| 7 | [Man in raincoat](https://mint.gg/free-3d-models/man-in-raincoat) |
| 11 | [Woman in casual clothes](https://mint.gg/free-3d-models/woman-in-casual-clothes) |
| 12 | [Man in shorts](https://mint.gg/free-3d-models/man-in-shorts) |
| 16 | [Realistic middle aged woman](https://mint.gg/free-3d-models/realistic-middle-aged-woman) |
| 17 | [Realistic young woman in hoodie](https://mint.gg/free-3d-models/realistic-young-woman-in-hoodie) |
| 18 | [Woman with shopping bags](https://mint.gg/free-3d-models/woman-with-shopping-bags) |

The local GLB keeps the original albedo, normal and roughness maps at 1536, 896 and 512 pixels respectively. Each model has three meshoptimizer-compressed levels of detail. The nearest includes tapered hair strands and the full garment mesh. Sleeve and trouser seams are split for articulation, with cloth folds displaced in the bind pose and ambient occlusion baked from 80 directions. The red, green and blue vertex channels store sleeve membership, garment tint coverage and occlusion respectively.

The Three.js scene generates the skeletons, grip poses, clothing overlays, accessories and movement at runtime. Each walker uses a two-link leg solver. Moving canopies feed the same shelter field as the awnings.

Visual references include [Taipei Walk on a rainy night](https://www.youtube.com/watch?v=AxZbiwTygtI) for the clear umbrellas and crowded walking lanes, and [Tiny Urban Kitchen's photos of Raohe vendors](https://tinyurbankitchen.com/raohe-night-market-taipei-taiwan/) for apron colors, masks and clothing.
