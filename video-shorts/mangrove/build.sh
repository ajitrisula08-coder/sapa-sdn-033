#!/bin/sh
# One command: Kok Bisa? #16 — Mangrove Pak Latif (3D illustrated, vertical 1080×1920, 24 fps)
#   sh build.sh               events, picture, mix (+ narration if narasi_bagas.mp3 and voice.json exist), master, subtitles, poster
#   WORKERS=3 sh build.sh     render workers (default 2)
# Needs the Lemo-Opuscar library (LIB) with its core tier, ffmpeg 7+ on PATH, and LEMO_ANGLE=swiftshader on a machine without a GPU.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB PATH="$HOME/bin:$PATH"
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
WORKERS=${WORKERS:-2}
NAME=mangrove_shorts
[ -f "$HERE/narasi_bagas.mp3" ] && [ -f "$HERE/voice.json" ] && NAME=mangrove_shorts_narasi
cd "$LIB"
mkdir -p "$HERE/out"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --size 1080x1920 --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1
ffmpeg -v error -y -ss 0.5 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 3 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
