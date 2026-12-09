#!/usr/bin/env bash
# Junta as 2 partes do Canva, coloca textos RBS e cartao final.
set -euo pipefail
cd "$(dirname "$0")"
OUT=../../2026-12-faltou-luz-casa-ligada.mp4
CAPA=../../capas/2026-12-faltou-luz-casa-ligada.jpg
[ -f "$OUT" ] && { echo "ja existe"; exit 0; }
curl -fsSL -o p1.mp4 "$(sed -n 1p urls.txt)"
curl -fsSL -o p2.mp4 "$(sed -n 2p urls.txt)"
ffprobe -v error -show_entries stream=codec_type,width,height,r_frame_rate:format=duration -of compact p1.mp4 p2.mp4 || true
D1=$(ffprobe -v error -show_entries format=duration -of csv=p=0 p1.mp4)
D2=$(ffprobe -v error -show_entries format=duration -of csv=p=0 p2.mp4)
T=$(python3 -c "print($D1+$D2)")
e(){ python3 -c "print(round($1,3))"; }
S2=$D1
V='scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,fps=30,setsar=1,format=yuv420p'
A='aresample=44100,aformat=sample_fmts=fltp:channel_layouts=stereo'
ffmpeg -y -loglevel error -i p1.mp4 -i p2.mp4 -loop 1 -t 4 -i endcard.png -f lavfi -t 4 -i anullsrc=r=44100:cl=stereo \
  -i c1.png -i c2.png -i c3.png -i c4.png -i c5.png -i c6.png -i c7.png -filter_complex "\
[0:v]$V[v0];[1:v]$V[v1];[2:v]$V,fade=t=in:st=0:d=0.3[v2];\
[0:a]$A[a0];[1:a]$A[a1];[3:a]$A[a2];\
[v0][a0][v1][a1][v2][a2]concat=n=3:v=1:a=1[cv][ca];\
[cv][4:v]overlay=enable='between(t,0.2,3)'[o1];\
[o1][5:v]overlay=enable='between(t,3,8)'[o2];\
[o2][6:v]overlay=enable='between(t,8,$(e "$D1-0.2"))'[o3];\
[o3][7:v]overlay=enable='between(t,$(e "$S2+0.1"),$(e "$S2+4"))'[o4];\
[o4][8:v]overlay=enable='between(t,$(e "$S2+4"),$(e "$S2+8"))'[o5];\
[o5][9:v]overlay=enable='between(t,$(e "$S2+8"),$(e "$S2+12"))'[o6];\
[o6][10:v]overlay=enable='between(t,0,$T)'[ov];\
[ca]afade=t=out:st=$(e "$T+3"):d=1[oa]" \
  -map "[ov]" -map "[oa]" -c:v libx264 -preset veryfast -crf 20 -pix_fmt yuv420p -c:a aac -b:a 160k -movflags +faststart tmp.mp4
mkdir -p ../../capas
ffmpeg -y -loglevel error -ss 1.5 -i tmp.mp4 -frames:v 1 -q:v 3 "$CAPA"
mv tmp.mp4 "$OUT"
rm -f p1.mp4 p2.mp4
ffprobe -v error -show_entries format=duration -of csv=p=0 "$OUT"
