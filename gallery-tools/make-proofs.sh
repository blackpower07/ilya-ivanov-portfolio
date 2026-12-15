#!/bin/bash
# Копии для клиента до оплаты: фото 2000px и видео 720p со знаком «ILYA IVANOV · PREVIEW».
# Оригиналы не трогает. Структура подпапок сохраняется.
#
#   make-proofs.sh "/путь/к/папке с оригиналами"            → рядом папка «<имя> — превью»
#   make-proofs.sh "/путь/к/оригиналам" "/куда/положить"
#
# Потом: загрузить папку-превью на Яндекс Диск, «Поделиться», и в генераторе ссылок
# отметить «Водяной знак» и «Без скачивания».
set -u
HERE="$(cd "$(dirname "$0")" && pwd)"
WM="$HERE/watermark.png"
SRC="${1:?Укажи папку с оригиналами}"
SRC="${SRC%/}"
OUT="${2:-${SRC} — превью}"
PHOTO_LONG=2000          # длинная сторона фото
VIDEO_SHORT=720          # короткая сторона видео
command -v ffmpeg >/dev/null || { echo "Нужен ffmpeg: brew install ffmpeg"; exit 1; }
[ -f "$WM" ] || { echo "Нет $WM"; exit 1; }
mkdir -p "$OUT"
TMP="$(mktemp -d)"; trap 'rm -rf "$TMP"' EXIT

lc() { echo "$1" | tr '[:upper:]' '[:lower:]'; }
even() { echo $(( ($1 + 1) / 2 * 2 )); }

n_ok=0; n_skip=0; n_fail=0
while IFS= read -r -d '' f; do
  rel="${f#$SRC/}"
  base="$(basename "$f")"
  case "$base" in ._*|.*) continue;; esac
  ext="$(lc "${base##*.}")"
  dst_dir="$OUT/$(dirname "$rel")"; mkdir -p "$dst_dir"
  name="${base%.*}"

  case "$ext" in
    jpg|jpeg|png|heic|heif|tif|tiff|webp)
      dst="$dst_dir/$name.jpg"
      [ -f "$dst" ] && { n_skip=$((n_skip+1)); continue; }
      in="$f"
      # HEIC/TIFF → временный JPEG через sips (ffmpeg их читает плохо)
      if [[ "$ext" =~ ^(heic|heif|tif|tiff)$ ]]; then in="$TMP/in.jpg"; sips -s format jpeg "$f" --out "$in" >/dev/null 2>&1; fi
      # ffmpeg сам поворачивает фото по EXIF; размеры из ffprobe — до поворота
      o="$(exiftool -n -s3 -Orientation "$f" 2>/dev/null)"
      IFS=x read -r w h < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height -of csv=p=0:s=x "$in")
      [[ "$o" == 5 || "$o" == 6 || "$o" == 7 || "$o" == 8 ]] && { t=$w; w=$h; h=$t; }
      L=$(( w > h ? w : h )); [ $L -gt $PHOTO_LONG ] && L=$PHOTO_LONG
      if [ $w -ge $h ]; then sw=$L; sh=$(even $(( h * L / w ))); else sh=$L; sw=$(even $(( w * L / h ))); fi
      S=$(( sw > sh ? sw : sh ))
      if ffmpeg -nostdin -v error -y -i "$in" -i "$WM" -filter_complex \
          "[0:v]scale=${sw}:${sh}:flags=lanczos[b];[1:v]scale=${S}:${S}[w];[b][w]overlay=(W-w)/2:(H-h)/2" \
          -frames:v 1 -q:v 3 "$dst"; then
        echo "фото   $rel"; n_ok=$((n_ok+1))
      else echo "ОШИБКА $rel"; n_fail=$((n_fail+1)); fi
      ;;
    mov|mp4|m4v|avi|mts|mkv)
      dst="$dst_dir/$name.mp4"
      [ -f "$dst" ] && { n_skip=$((n_skip+1)); continue; }
      IFS=x read -r w h rotv < <(ffprobe -v error -select_streams v:0 -show_entries stream=width,height:stream_side_data=rotation -of csv=p=0:s=x "$f" | head -1)
      rotv="${rotv:-0}"
      [[ "${rotv#-}" == 90 || "${rotv#-}" == 270 ]] && { t=$w; w=$h; h=$t; }
      if [ $w -ge $h ]; then sh=$VIDEO_SHORT; sw=$(even $(( w * VIDEO_SHORT / h ))); else sw=$VIDEO_SHORT; sh=$(even $(( h * VIDEO_SHORT / w ))); fi
      S=$(( sw > sh ? sw : sh ))
      if ffmpeg -nostdin -v error -stats -y -i "$f" -i "$WM" -filter_complex \
          "[0:v]scale=${sw}:${sh}[b];[1:v]scale=${S}:${S}[w];[b][w]overlay=(W-w)/2:(H-h)/2,format=yuv420p[v]" \
          -map "[v]" -map 0:a? -c:v h264_videotoolbox -b:v 3500k -c:a aac -b:a 160k -ac 2 -movflags +faststart "$dst"; then
        echo "видео  $rel"; n_ok=$((n_ok+1))
      else echo "ОШИБКА $rel"; n_fail=$((n_fail+1)); fi
      ;;
    *)
      echo "пропуск $rel (не фото и не видео)"; n_skip=$((n_skip+1))
      ;;
  esac
done < <(find "$SRC" -type f -print0 | sort -z)

echo
echo "Готово: $n_ok, пропущено: $n_skip, ошибок: $n_fail"
echo "Папка: $OUT"
