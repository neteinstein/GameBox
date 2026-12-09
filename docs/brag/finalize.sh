#!/bin/bash
# Turns rendered frames into the deliverables: the poster (t = 6 s, the reveal) baked in as frame 0, the MP4 with
# music, the README's autoplay GIF (English only), and the 720p MP4 + WebM the website plays. Usage: finalize.sh brag|brag-pt
set -e
cd "$(dirname "$0")"
n=$1; d=work/frames-$n
POSTER=0180
cp $d/0000.png work/f0-$n.png
cp $d/$POSTER.png $d/0000.png
ffmpeg -loglevel error -y -i $d/$POSTER.png -q:v 2 $n.jpg
ffmpeg -loglevel error -y -framerate 30 -i $d/%04d.png -i work/music.wav -c:v libx264 -preset slow -crf 20 -pix_fmt yuv420p \
  -r 30 -c:a aac -b:a 192k -t 24 -movflags +faststart $n.mp4
[ "$n" = brag ] && ffmpeg -loglevel error -y -framerate 30 -i $d/%04d.png -vf "fps=10,scale=640:-1:flags=lanczos,split[a][b];[a]palettegen=max_colors=160:stats_mode=full[p];[b][p]paletteuse=dither=bayer:bayer_scale=4:diff_mode=rectangle" -loop 0 $n.gif
cp work/f0-$n.png $d/0000.png
# For pedrovicente.pt/my-games: 1280×720, H.264 first, VP9 for browsers without it.
mkdir -p work/web
ffmpeg -loglevel error -y -i $n.mp4 -vf scale=1280:-2:flags=lanczos -c:v libx264 -preset slow -crf 26 -pix_fmt yuv420p \
  -c:a aac -b:a 96k -movflags +faststart work/web/$n.mp4
ffmpeg -loglevel error -y -i $n.mp4 -vf scale=1280:-2:flags=lanczos -c:v libvpx-vp9 -crf 37 -b:v 0 -row-mt 1 -deadline good \
  -c:a libopus -b:a 96k work/web/$n.webm
for f in $n.mp4 work/web/$n.mp4 work/web/$n.webm; do
  echo "$f: $(ffprobe -v error -count_frames -select_streams v -show_entries stream=width,height,nb_read_frames -of csv=p=0 $f) $(du -h $f | cut -f1)"
done
[ "$n" = brag ] && echo "$n.gif: $(du -h $n.gif | cut -f1)"; true
