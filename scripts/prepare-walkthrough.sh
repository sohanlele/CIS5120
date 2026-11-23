#!/usr/bin/env bash
# Rebuilds public/media/video/tour-a-walkthrough.mp4 and the wt-*.jpg frames from the team's
# original walkthrough ("My Movie 10.mp4", 1280×720, 34.52 s, no audio).
#   bash scripts/prepare-walkthrough.sh "/path/to/My Movie 10.mp4"
# The original has the portrait picture in a 607 px strip (x 340–946) between black bars.
# crop=608:720:340:0 keeps every picture column (the extra column is the bar's edge) and drops the bars.
set -euo pipefail
SRC="${1:?path to the original walkthrough video}"
OUT=public/media
ffmpeg -v error -y -i "$SRC" -vf "crop=608:720:340:0" -an -c:v libx264 -preset veryfast -crf 20 \
  -pix_fmt yuv420p -movflags +faststart "$OUT/video/tour-a-walkthrough.mp4"
# name → video time (s); keep in sync with FRAMES in src/data/media.ts
for p in "wt-hallway 2.0" "wt-entering 6.5" "wt-sink 9.5" "wt-dining 11.5" "wt-living-wide 13.0" "wt-laundry 15.0" \
         "wt-living 16.5" "wt-microwave 18.25" "wt-windows 20.5" "wt-to-bedroom 22.5" "wt-bedroom 27.5" "wt-bedroom-desk 29.0"; do
  set -- $p
  ffmpeg -v error -y -ss "$2" -i "$OUT/video/tour-a-walkthrough.mp4" -frames:v 1 -q:v 3 "$OUT/photos/$1.jpg"
done
ffprobe -v error -show_entries format=duration:stream=width,height,codec_type -of default=nw=1 "$OUT/video/tour-a-walkthrough.mp4"
