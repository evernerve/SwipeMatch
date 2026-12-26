#!/usr/bin/env bash
# Turns the rendered film and stills in .film/ into the small files the README shows.
#   scripts/demo/film/publish.sh .film/film.mp4
set -euo pipefail
cd "$(dirname "$0")/../../.."
film=$1 out=docs/media
ff() { ffmpeg -y -loglevel error "$@"; }

ff -i "$film" -vf scale=1920:-2:flags=lanczos -c:v libx264 -preset slow -crf 23 -pix_fmt yuv420p \
  -color_primaries bt709 -color_trc bt709 -colorspace bt709 -movflags +faststart -an $out/film.mp4 &

# The loop: start swiping, four kinds, the match. 50 fps is the fastest rate browsers play as written.
# Plain libwebp stores every frame whole: libwebp_anim leaves blocky patches in soft backgrounds.
ff -i "$film" -filter_complex "
  [0]trim=5.6:7.2,setpts=PTS-STARTPTS[a];
  [0]trim=12.6:16.1,setpts=PTS-STARTPTS[b];
  [0]trim=18.7:21.2,setpts=PTS-STARTPTS[c];
  [a][b][c]concat=n=3,fps=50,scale=900:-2:flags=lanczos:in_color_matrix=bt709:out_color_matrix=bt601" \
  -c:v libwebp -quality 64 -compression_level 5 -loop 0 -an $out/loop.webp &

mkdir -p $out/store
for name in hero-light hero-dark; do
  ff -i .film/stills/$name.png -c:v libwebp -quality 90 $out/$name.webp
done
for n in 1 2 3 4 5 6; do
  ff -i .film/stills/store/$n.png -vf scale=860:-2:flags=lanczos -c:v libwebp -quality 88 $out/store/$n.webp
done
ff -i .film/stills/social-preview.png -q:v 2 $out/social-preview.jpg # GitHub's preview upload takes no WebP
wait
