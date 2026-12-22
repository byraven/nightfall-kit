#!/usr/bin/env bash
# Joins picture and sound without flattening the storm: static gain and a true-peak limiter instead of ffmpeg's
# one-pass loudnorm, which halved the loudness range (10.9 -> 5 LU). usage: audio/master.sh video.mp4 sound.wav out.mp4 [gain dB]
set -euo pipefail
[ -e "$3" ] && { echo "$3 exists; pick a new version"; exit 1; }
ffmpeg -v error -i "$1" -i "$2" -map 0:v -map 1:a -c:v copy -af "volume=${4:-0.2}dB,aresample=192000,alimiter=limit=0.76:attack=2:release=80:level=false,aresample=48000" -c:a aac -b:a 320k -shortest -movflags +faststart "$3"
ffmpeg -hide_banner -nostats -i "$3" -af ebur128=peak=true -f null - 2>&1 | grep -E "I:|Peak:|LRA:" | tail -3
