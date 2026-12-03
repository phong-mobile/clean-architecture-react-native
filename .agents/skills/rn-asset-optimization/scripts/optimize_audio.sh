#!/usr/bin/env bash
# Tối ưu âm thanh:
#   - Bỏ ảnh bìa nhúng trong MP3 (lossless).
#   - Chuyển WAV/FLAC/AIFF (hoặc MP3 khi cho phép rõ) sang AAC/M4A.
# Mặc định chỉ kiểm tra (--check), không ghi file.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

mode="check"; action="transcode"; preset="sfx"; bitrate=""; min_saving=15
allow_lossy=false; recycle=false; force=false; min_kb=10; input_path=""

usage() {
  cat <<'EOF'
Cách dùng:
  optimize_audio.sh [tuỳ chọn] <file-hoặc-thư-mục>

Tuỳ chọn:
  --check                      Chỉ kiểm tra (mặc định).
  --write                      Thực hiện action đã chọn.
  --strip-art                  Bỏ ảnh bìa nhúng trong MP3 (lossless).
  --preset <sfx|music|speech>  Bitrate AAC: sfx=128k, music=128k, speech=80k. Mặc định sfx.
  --bitrate <vd: 96k>          Ghi đè bitrate.
  --allow-lossy-transcode      Cho phép MP3 → M4A (lossy → lossy).
  --recycle                    Chuyển bản gốc vào assets/recycle_bin/ sau khi ghi.
  --min-saving <%>             Mức tiết kiệm tối thiểu. Mặc định 15.
  --min-kb <KB>                Bỏ qua file nhỏ hơn ngưỡng. Mặc định 10.
  --force                      Cho phép ghi đè .m4a đã tồn tại.

Cần: brew install ffmpeg
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --check) mode="check"; shift ;;
    --write) mode="write"; shift ;;
    --strip-art) action="strip"; shift ;;
    --preset) preset="${2:-}"; shift 2 ;;
    --bitrate) bitrate="${2:-}"; shift 2 ;;
    --allow-lossy-transcode) allow_lossy=true; shift ;;
    --recycle) recycle=true; shift ;;
    --min-saving) min_saving="${2:-}"; shift 2 ;;
    --min-kb) min_kb="${2:-}"; shift 2 ;;
    --force) force=true; shift ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "Tuỳ chọn không hợp lệ: $1" >&2; usage; exit 1 ;;
    *) input_path="$1"; shift ;;
  esac
done

[[ -z "$input_path" ]] && { usage; exit 1; }
[[ "$min_kb" =~ ^[0-9]+$ ]] || { echo "--min-kb phải là số nguyên" >&2; exit 1; }
case "$preset" in sfx|music) default_bitrate="128k" ;; speech) default_bitrate="80k" ;; *) echo "--preset không hợp lệ" >&2; exit 1 ;; esac
bitrate="${bitrate:-$default_bitrate}"
[[ "$bitrate" =~ ^[0-9]+k$ ]] || { echo "--bitrate dạng 96k, 128k..." >&2; exit 1; }

cd_repo_root
[[ -e "$input_path" ]] || { echo "Không tìm thấy: $input_path" >&2; exit 1; }
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null || { echo "Thiếu ffmpeg. Chạy: brew install ffmpeg" >&2; exit 1; }

aac_encoder="aac"
ffmpeg -hide_banner -encoders 2>/dev/null | grep -q ' aac_at ' && aac_encoder="aac_at"

has_cover_art() {
  [[ -n "$(ffprobe -v error -select_streams v -show_entries stream=codec_name -of csv=p=0 "$1" 2>/dev/null)" ]]
}

src_bitrate() {
  ffprobe -v error -select_streams a:0 -show_entries stream=bit_rate -of csv=p=0 "$1" 2>/dev/null \
    | awk '{ if ($1 ~ /^[0-9]+$/) printf "%dk", $1/1000; else print "?" }'
}

strip_one() {
  local src="$1" tmp before after saving
  [[ "$(printf '%s' "${src##*.}" | tr '[:upper:]' '[:lower:]')" == "mp3" ]] || return
  has_cover_art "$src" || return

  tmp="$(mktemp "${TMPDIR:-/tmp}/rn-mp3.XXXXXX")"
  ffmpeg -hide_banner -loglevel error -y -i "$src" -map 0:a -c copy -map_metadata -1 -f mp3 "$tmp" \
    || { echo "FAIL  strip $src" >&2; rm -f "$tmp"; return; }
  before="$(file_size "$src")"; after="$(file_size "$tmp")"; saving="$(saving_percent "$before" "$after")"

  if [[ "$mode" == "write" && "$action" == "strip" ]]; then
    mv "$tmp" "$src"
    echo "STRIP $src | $(human_size "$before") → $(human_size "$after") | $(fmt_saving "$saving") (lossless)"
  else
    rm -f "$tmp"
    echo "CAND  strip-art $src | $(human_size "$before") → $(human_size "$after") | $(fmt_saving "$saving") (lossless)"
  fi
}

transcode_one() {
  local src="$1" ext dest tmp before after saving note=""
  ext="$(printf '%s' "${src##*.}" | tr '[:upper:]' '[:lower:]')"
  dest="${src%.*}.m4a"

  if [[ -e "$dest" && "$force" != true ]]; then echo "SKIP  $src: đã có $dest"; return; fi

  tmp="$(mktemp "${TMPDIR:-/tmp}/rn-m4a.XXXXXX")"
  ffmpeg -hide_banner -loglevel error -y -i "$src" -vn -map_metadata -1 -c:a "$aac_encoder" -b:a "$bitrate" -f mp4 "$tmp" \
    || { echo "FAIL  transcode $src" >&2; rm -f "$tmp"; return; }
  before="$(file_size "$src")"; after="$(file_size "$tmp")"; saving="$(saving_percent "$before" "$after")"

  if ! meets_threshold "$saving" "$min_saving"; then
    rm -f "$tmp"
    echo "KEEP  $src | $(human_size "$before") → $(human_size "$after") | $(fmt_saving "$saving") (< ${min_saving}%)"
    return
  fi

  [[ "$ext" == "mp3" ]] && note=" | nguồn MP3 $(src_bitrate "$src"): lossy→lossy, ưu tiên xin file gốc WAV"

  if [[ "$mode" == "check" || "$action" != "transcode" ]]; then
    rm -f "$tmp"
    echo "CAND  transcode $src → $dest | $(human_size "$before") → $(human_size "$after") | $(fmt_saving "$saving") | AAC $bitrate$note"
    return
  fi

  if [[ "$ext" == "mp3" && "$allow_lossy" != true ]]; then
    rm -f "$tmp"
    echo "SKIP  $src: MP3 cần --allow-lossy-transcode (hãy nghe thử bản CAND trước)"
    return
  fi

  mv "$tmp" "$dest"
  echo "WROTE $dest | $(human_size "$before") → $(human_size "$after") | $(fmt_saving "$saving") | AAC $bitrate ($aac_encoder)"
  if [[ "$recycle" == true ]]; then recycle_file "$src"; else warn_same_stem "$src" "$dest"; fi
}

process_one() {
  case "$1" in assets/recycle_bin/*) return ;; esac
  if (( $(file_size "$1") < min_kb * 1024 )); then
    [[ -f "$input_path" ]] && echo "SKIP  $1: < ${min_kb}KB"
    return
  fi
  strip_one "$1"
  transcode_one "$1"
}

if [[ -f "$input_path" ]]; then
  case "$(printf '%s' "$input_path" | tr '[:upper:]' '[:lower:]')" in
    *.wav|*.flac|*.aiff|*.aif|*.mp3) process_one "$input_path" ;;
    *) echo "Không hỗ trợ: $input_path" >&2; exit 1 ;;
  esac
else
  while IFS= read -r -d '' f; do process_one "$f"; done < <(
    find "$input_path" -type f -not -path '*/recycle_bin/*' \
      \( -iname '*.wav' -o -iname '*.flac' -o -iname '*.aiff' -o -iname '*.aif' -o -iname '*.mp3' \) -print0
  )
fi

if [[ "$mode" == "check" ]]; then
  echo
  echo "Chế độ kiểm tra: chưa ghi file nào. Hãy nghe thử trên thiết bị thật trước khi --write."
fi
