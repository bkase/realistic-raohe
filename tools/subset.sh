#!/bin/sh
# Optional asset rebuild on a host with fonttools + Noto CJK & AR PL UKai.
# Every sign, menu and ticket is a string in the Blood engine, so its sources
# decide which glyphs ship. Pass a directory to write the subsets elsewhere.
set -eu
cd "$(dirname "$0")/.."
out=${1:-public/fonts}
glyphs=$(mktemp)
trap 'rm -f "$glyphs"' EXIT
find engine/src -type f -name '*.blood' -exec cat {} + > "$glyphs"
cat index.html >> "$glyphs"
pyftsubset /usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc --font-number=3 --flavor=woff2 --text-file="$glyphs" --unicodes=U+0020-007E --output-file="$out/market.woff2"
pyftsubset /usr/share/fonts/truetype/arphic/ukai.ttc --font-number=0 --flavor=woff2 --text-file="$glyphs" --unicodes=U+0020-007E --output-file="$out/brush.woff2"
