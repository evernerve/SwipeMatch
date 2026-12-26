#!/bin/sh
# Renders every diagram in light and dark into docs/media/diagrams. Needs Playwright (with Chromium) and ffmpeg.
cd "$(dirname "$0")" && mkdir -p ../media/diagrams
for page in architecture:1600x900 matching:1600x960 access:1600x910 screens:1600x900; do
  node still.cjs "${page%%:*}.html" "../media/diagrams/${page%%:*}" "${page##*:}"
done
cd ../media/diagrams
for picture in *.png; do
  ffmpeg -y -loglevel error -i "$picture" -c:v libwebp -quality 92 "${picture%.png}.webp" && rm "$picture"
done
