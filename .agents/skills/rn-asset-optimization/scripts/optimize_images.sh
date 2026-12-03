#!/usr/bin/env bash
# Tối ưu ảnh cho React Native / Expo:
#   1. SVG thuần vector → giữ nguyên (ưu tiên số 1).
#   2. PNG ≥ 10KB → WebP (bỏ qua icon/splash hệ thống của Expo).
#   3. SVG vỏ bọc đúng 1 ảnh raster nhúng → tách ảnh ra WebP.
# Mặc định chỉ kiểm tra (--check), không ghi file.
set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
# shellcheck source=_common.sh
source "$SCRIPT_DIR/_common.sh"

mode="check"; quality=85; min_saving=15; min_kb=10; recycle=false; force=false; input_path=""

usage() {
  cat <<'EOF'
Cách dùng:
  optimize_images.sh [tuỳ chọn] <file-hoặc-thư-mục>

Tuỳ chọn:
  --check              Chỉ kiểm tra (mặc định).
  --write              Ghi file .webp được chấp nhận.
  --recycle            Sau khi ghi, chuyển bản gốc vào assets/recycle_bin/ (khuyến nghị).
  --quality <0-100>    Chất lượng WebP. Mặc định 85.
  --min-saving <%>     Mức tiết kiệm tối thiểu. Mặc định 15.
  --min-kb <KB>        Bỏ qua file nhỏ hơn ngưỡng. Mặc định 10.
  --force              Cho phép ghi đè .webp đã tồn tại.

Cần: brew install webp
EOF
}

while [[ $# -gt 0 ]]; do
  case "$1" in
    --check) mode="check"; shift ;;
    --write) mode="write"; shift ;;
    --recycle) recycle=true; shift ;;
    --quality) quality="${2:-}"; shift 2 ;;
    --min-saving) min_saving="${2:-}"; shift 2 ;;
    --min-kb) min_kb="${2:-}"; shift 2 ;;
    --force) force=true; shift ;;
    -h|--help) usage; exit 0 ;;
    -*) echo "Tuỳ chọn không hợp lệ: $1" >&2; usage; exit 1 ;;
    *) input_path="$1"; shift ;;
  esac
done

[[ -z "$input_path" ]] && { usage; exit 1; }
[[ "$quality" =~ ^[0-9]+$ ]] && (( quality <= 100 )) || { echo "--quality phải là số 0-100" >&2; exit 1; }
[[ "$min_saving" =~ ^[0-9]+([.][0-9]+)?$ ]] || { echo "--min-saving phải là số" >&2; exit 1; }
[[ "$min_kb" =~ ^[0-9]+$ ]] || { echo "--min-kb phải là số nguyên" >&2; exit 1; }

cd_repo_root
[[ -e "$input_path" ]] || { echo "Không tìm thấy: $input_path" >&2; exit 1; }
command -v cwebp >/dev/null || { echo "Thiếu cwebp. Chạy: brew install webp" >&2; exit 1; }
command -v python3 >/dev/null || { echo "Thiếu python3" >&2; exit 1; }

is_expo_system_png() {
  case "$1" in
    assets/icon.png|assets/splash-icon.png|assets/favicon.png|assets/android-icon-*.png) return 0 ;;
    *) return 1 ;;
  esac
}

is_pure_vector_svg() {
  [[ -f "$1" ]] && ! grep -qiE '<image[[:space:]>]|data:image/' "$1"
}

extract_svg_raster() {
  python3 - "$1" "$2" <<'PY'
import base64, re, sys
src, out = sys.argv[1], sys.argv[2]
text = open(src, encoding="utf-8").read()
images = re.findall(r"<image\b[^>]*>", text, flags=re.I)
vector = re.search(r"<(path|rect|circle|ellipse|line|polyline|polygon|text|use)\b", text, flags=re.I)
if len(images) != 1:
    print(f"có {len(images)} ảnh nhúng"); sys.exit(0)
if vector:
    print("có cả phần vector, cần designer xuất lại"); sys.exit(0)
m = re.search(r"data:image/(png|jpe?g|webp);base64,([A-Za-z0-9+/=\s]+)", images[0], flags=re.I)
if not m:
    print("ảnh nhúng không phải base64 png/jpg/webp"); sys.exit(0)
open(out, "wb").write(base64.b64decode(re.sub(r"\s", "", m.group(2))))
print("ok")
PY
}

stem_has_webp_or_raster() {
  local stem="$1" e
  for e in webp png jpg jpeg gif; do
    [[ -e "$stem.$e" ]] && { echo "$stem.$e"; return 0; }
  done
  return 1
}

encode_and_report() {
  local src="$1" raster="$2" dest="$3" before="$4" note="${5:-}" tmp after saving
  tmp="$(mktemp "${TMPDIR:-/tmp}/rn-webp.XXXXXX")"
  cwebp -quiet -metadata icc -m 6 -mt -q "$quality" "$raster" -o "$tmp" || { echo "FAIL  $src" >&2; rm -f "$tmp"; return; }
  after="$(file_size "$tmp")"; saving="$(saving_percent "$before" "$after")"

  if ! meets_threshold "$saving" "$min_saving"; then
    rm -f "$tmp"
    echo "KEEP  $src | $(human_size "$before") → $(human_size "$after") | $(fmt_saving "$saving") (< ${min_saving}%)"
    return
  fi
  if [[ "$mode" == "check" ]]; then
    rm -f "$tmp"
    echo "CAND  $src → $dest | $(human_size "$before") → $(human_size "$after") | $(fmt_saving "$saving")$note"
    return
  fi
  mv "$tmp" "$dest"
  echo "WROTE $dest | $(human_size "$before") → $(human_size "$after") | $(fmt_saving "$saving")$note"
  if [[ "$recycle" == true ]]; then recycle_file "$src"; else warn_same_stem "$src" "$dest"; fi
}

process_png() {
  local src="$1" stem="${1%.*}" dest="${1%.*}.webp"
  if is_expo_system_png "$src"; then
    [[ -f "$input_path" ]] && echo "SKIP  $src: icon/splash hệ thống Expo bắt buộc dùng PNG"
    return
  fi
  if is_pure_vector_svg "$stem.svg"; then
    echo "SKIP  $src: đã có $stem.svg thuần vector, nên dùng SVG và bỏ PNG"
    return
  fi
  if [[ -e "$dest" && "$force" != true ]]; then echo "SKIP  $src: đã có $dest"; return; fi
  encode_and_report "$src" "$src" "$dest" "$(file_size "$src")"
}

process_svg() {
  local src="$1" stem="${1%.*}" dest="${1%.*}.webp" tmp_raster result other
  is_pure_vector_svg "$src" && return
  if other="$(stem_has_webp_or_raster "$stem")"; then
    echo "SKIP  $src: đã có $other cùng tên"
    return
  fi
  tmp_raster="$(mktemp "${TMPDIR:-/tmp}/rn-svgraster.XXXXXX")"
  result="$(extract_svg_raster "$src" "$tmp_raster")"
  if [[ "$result" != "ok" ]]; then
    rm -f "$tmp_raster"
    echo "REVIEW $src: SVG có ảnh raster nhúng ($result). Cần xử lý thủ công"
    return
  fi
  encode_and_report "$src" "$tmp_raster" "$dest" "$(file_size "$src")" \
    " | SVG bọc raster: cập nhật assets/index.ts sang .webp và render bằng AppImage"
  rm -f "$tmp_raster"
}

process_one() {
  local f="$1" ext size
  case "$f" in assets/recycle_bin/*) return ;; esac
  ext="$(printf '%s' "${f##*.}" | tr '[:upper:]' '[:lower:]')"
  size="$(file_size "$f")"
  if (( size < min_kb * 1024 )); then
    [[ -f "$input_path" ]] && echo "SKIP  $f: $(human_size "$size") < ${min_kb}KB"
    return
  fi
  case "$ext" in
    png) process_png "$f" ;;
    svg) process_svg "$f" ;;
    gif|jpg|jpeg|webp) [[ -f "$input_path" ]] && echo "SKIP  $f: không convert định dạng .$ext" ;;
  esac
}

if [[ -f "$input_path" ]]; then
  process_one "$input_path"
else
  while IFS= read -r -d '' f; do process_one "$f"; done < <(
    find "$input_path" -type f -not -path '*/recycle_bin/*' \( -iname '*.png' -o -iname '*.svg' \) -print0
  )
fi

if [[ "$mode" == "check" ]]; then
  echo
  echo "Chế độ kiểm tra: chưa ghi file nào. Kiểm tra chất lượng ảnh trên thiết bị thật trước khi --write."
fi
