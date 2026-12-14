# Food and menu art

[The menu atlas](public/food.webp) is an original ImageGen texture. [The canvas renderer](src/stall-art.js) crops one photo per dish, then draws the Traditional Chinese names, price cards, variant shop signs and menu boards. The food on counters and inside ovens is generated separately by [the cooking module](src/cooking.js).

The atlas was generated as a square four-by-four grid of adjacent food photographs with warm lighting and no baked-in lettering. The arrangement makes it possible to change prices and typography independently of the imagery. The first thirteen cells correspond to the cart types in layout order. The last three are alternate dishes.

| Row | First | Second | Third | Fourth |
| --- | --- | --- | --- | --- |
| 1 | 胡椒餅 | 蚵仔煎 | 臭豆腐 | 炭烤魷魚 |
| 2 | 烤香腸 | 滷肉飯 | 牛肉麵 | 蔥油餅 |
| 3 | 地瓜球 | 現切水果 | 糖葫蘆 | 珍珠奶茶 |
| 4 | 芒果雪花冰 | 小籠包 | 烤肉串 | 加蛋蔥油餅 |

The stall designs draw on the [Taiwan Obsessed guide to Raohe](https://www.taiwanobsessed.com/raohe-night-market-taipei/). Menu variations and prices are examples for the scene.
