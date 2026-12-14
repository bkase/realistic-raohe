#!/bin/sh
# Optional asset rebuild on a host with fonttools + Noto CJK & AR PL UKai.
set -eu
glyphs=$(mktemp)
trap 'rm -f "$glyphs"' EXIT
cat src/*.js index.html > "$glyphs"
pyftsubset /usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc --font-number=3 --flavor=woff2 --text-file="$glyphs" --unicodes=U+0020-007E --output-file=public/fonts/market.woff2
pyftsubset /usr/share/fonts/truetype/arphic/ukai.ttc --font-number=0 --flavor=woff2 --text-file="$glyphs" --unicodes=U+0020-007E --output-file=public/fonts/brush.woff2
