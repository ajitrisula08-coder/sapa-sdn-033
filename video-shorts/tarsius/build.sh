#!/bin/sh
# One command: Kok Bisa? #13 — Tarsius (Colored-Pencil Science Illustration, vertical 1080×1920, 24 fps)
#   sh build.sh                  events, picture, mix (+ narration if narasi_bagas.mp3 and voice.json exist), master, subtitles, poster
#   WORKERS=4 sh build.sh        more render workers (default 3)
# Needs the Lemo-Opuscar library (LIB) with its core tier, ffmpeg 7+ on PATH, and LEMO_ANGLE=swiftshader on a machine without a GPU.
set -e
HERE=$(cd "$(dirname "$0")" && pwd)
LIB=${LIB:-$HOME/lemo-opuscar}
export LIB PATH="$HOME/bin:$PATH"
[ -f "$LIB/core/render/video.mjs" ] || { echo "set LIB to the Lemo-Opuscar library folder"; exit 1; }
PY="$LIB/.venv/bin/python"
WORKERS=${WORKERS:-3}
NAME=tarsius_shorts
[ -f "$HERE/narasi_bagas.mp3" ] && [ -f "$HERE/voice.json" ] && NAME=tarsius_shorts_narasi
cd "$LIB"
mkdir -p "$HERE/out"
"$PY" core/audio/sampler.py --need "$HERE/mix.py"
node core/render/events.mjs "$HERE" --size 1080x1920
node core/render/video.mjs "$HERE" --fps 24 --workers "$WORKERS" --size 1080x1920 --out "$HERE/out/video.mp4"
"$PY" "$HERE/mix.py"
sh core/render/mux.sh "$HERE/out/video.mp4" "$HERE/out/mix.wav" "$HERE/$NAME.mp4" 24 1
"$PY" - "$HERE" <<'PYEOF'
import json, sys, os
H = sys.argv[1]; D = json.load(open(os.path.join(H, 'events.json')))
cues = [{'t0': e['t'], 't1': e['t1'], 'text': e['text']} for e in D['ev'] if e['type'] == 'sub']
json.dump(cues, open(os.path.join(H, 'out', 'cues.json'), 'w'))
PYEOF
"$PY" core/render/srt.py "$HERE/out/cues.json" "$HERE/subtitles_id.srt"
ffmpeg -v error -y -ss 0 -i "$HERE/$NAME.mp4" -frames:v 1 -q:v 3 "$HERE/poster.jpg"
echo "done: $HERE/$NAME.mp4"
