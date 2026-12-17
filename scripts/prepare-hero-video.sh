#!/usr/bin/env bash
# Compress a vertical reel for the home-page phone and make its poster frame.
# Usage: scripts/prepare-hero-video.sh path/to/reel.mp4 [poster-second]
# Output: public/videos/hero.mp4 (720x1280 H.264, web-optimized) + public/images/hero-poster.webp
set -euo pipefail
in="$1"; at="${2:-1}"
root="$(cd "$(dirname "$0")/.." && pwd)"
mkdir -p "$root/public/videos"
ffmpeg -hide_banner -loglevel error -y -i "$in" \
  -vf "scale=720:1280:force_original_aspect_ratio=increase,crop=720:1280,fps=30" \
  -c:v libx264 -profile:v high -pix_fmt yuv420p -crf 27 -preset slow -maxrate 2.5M -bufsize 5M \
  -c:a aac -b:a 96k -ac 2 -movflags +faststart "$root/public/videos/hero.mp4"
ffmpeg -hide_banner -loglevel error -y -ss "$at" -i "$root/public/videos/hero.mp4" -frames:v 1 \
  -vf "scale=540:960" -c:v libwebp -quality 78 "$root/public/images/hero-poster.webp"
ls -lh "$root/public/videos/hero.mp4" "$root/public/images/hero-poster.webp"
