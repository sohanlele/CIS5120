#!/usr/bin/env bash
# Builds the STAND-IN tour clip from the Figma design stills.
# This is NOT real tour footage. It exists only so playback, seeking, room mapping and
# timestamped notes can be exercised until the team supplies a real recorded walkthrough.
# Shot list must stay in sync with src/data/media.ts (TOUR_A_VIDEO.shots).
set -euo pipefail
P=public/media/photos
OUT=public/media/video/tour-a-standin.mp4
mkdir -p public/media/video
FONT=/usr/share/fonts/opentype/inter/Inter-SemiBold.otf
[ -f "$FONT" ] || FONT=/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf
W=960; H=540
shot(){ # img crop seconds
  echo "-loop 1 -t $3 -i $1"
}
ffmpeg -y -loglevel error \
  -loop 1 -t 10 -i $P/a-exterior.jpg \
  -loop 1 -t 45 -i $P/a-living-room.jpg \
  -loop 1 -t 7  -i $P/a-bedroom.jpg \
  -loop 1 -t 20 -i $P/a-bedroom.jpg \
  -loop 1 -t 18 -i $P/ev-bedroom-outlets.jpg \
  -loop 1 -t 5  -i $P/a-bedroom.jpg \
  -loop 1 -t 35 -i $P/a-kitchen.jpg \
  -loop 1 -t 10 -i $P/a-living-room.jpg \
  -filter_complex "\
[0]scale=${W}:${H},setsar=1,fps=24[v0];\
[1]scale=${W}:${H},setsar=1,fps=24[v1];\
[2]scale=${W}:${H},setsar=1,fps=24[v2];\
[3]crop=288:162:192:0,scale=${W}:${H}:flags=lanczos,setsar=1,fps=24[v3];\
[4]crop=480:270:0:45,scale=${W}:${H}:flags=lanczos,setsar=1,fps=24[v4];\
[5]scale=${W}:${H},setsar=1,fps=24[v5];\
[6]scale=${W}:${H},setsar=1,fps=24[v6];\
[7]scale=${W}:${H},setsar=1,fps=24[v7];\
[v0][v1][v2][v3][v4][v5][v6][v7]concat=n=8:v=1:a=0,format=yuv420p,\
drawtext=fontfile=${FONT}:text='STAND-IN CLIP · built from design stills · not real tour footage':fontsize=15:fontcolor=white@0.9:box=1:boxcolor=black@0.45:boxborderw=6:x=w-tw-14:y=h-th-40,\
drawtext=fontfile=${FONT}:text='%{pts\:hms}':fontsize=15:fontcolor=white@0.9:box=1:boxcolor=black@0.45:boxborderw=6:x=w-tw-14:y=h-th-14[out]" \
  -map "[out]" -c:v libx264 -preset veryfast -crf 24 -movflags +faststart -r 24 "$OUT"
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"
