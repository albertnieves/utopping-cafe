#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/../.."
work=$(mktemp -d)
trap 'rm -f "$work/render" "$work/maps.raw" "$work/splash.mp4"; rmdir "$work"' EXIT

# Keep the existing web asset intact if the sources change or encoding fails.
g++ -std=c++17 -O3 -ffast-math scripts/coffee/splash.cpp -o "$work/render"
{
  ffmpeg -loglevel error -i web/espresso.webp -frames:v 1 -f rawvideo -pix_fmt rgb24 -
  ffmpeg -loglevel error -i web/bits.webp -frames:v 1 -f rawvideo -pix_fmt rgba -
} > "$work/maps.raw"

if [[ $(wc -c < "$work/maps.raw") -ne $((1536*1024*3 + 1448*1086*4)) ]]; then
  echo 'Revisa las dimensiones de espresso.webp y bits.webp antes de renderizar.' >&2
  exit 1
fi

"$work/render" 2 0 96 < "$work/maps.raw" |
  ffmpeg -loglevel error -f rawvideo -pix_fmt rgb24 -s 480x384 -r 60 -i - \
    -c:v libx264 -preset slow -crf 18 -g 48 -pix_fmt yuv420p \
    -movflags +faststart -an "$work/splash.mp4"
mv "$work/splash.mp4" web/splash.mp4
