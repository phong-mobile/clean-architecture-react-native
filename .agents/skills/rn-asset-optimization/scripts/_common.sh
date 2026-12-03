#!/usr/bin/env bash
# Hàm dùng chung cho optimize_images.sh / optimize_audio.sh. Không chạy trực tiếp.

file_size() {
  if stat -f%z "$1" >/dev/null 2>&1; then stat -f%z "$1"; else stat -c%s "$1"; fi
}

saving_percent() {
  awk -v b="$1" -v a="$2" 'BEGIN { if (b <= 0) { print "0.00"; exit } printf "%.2f", ((b - a) * 100) / b }'
}

meets_threshold() {
  awk -v s="$1" -v m="$2" 'BEGIN { exit !(s >= m) }'
}

fmt_saving() {
  awk -v s="$1" 'BEGIN { if (s >= 0) printf "giảm %.1f%%", s; else printf "TĂNG %.1f%%", -s }'
}

human_size() {
  awk -v b="$1" 'BEGIN { if (b >= 1048576) printf "%.1fMB", b/1048576; else printf "%.0fKB", b/1024 }'
}

# Chuyển bản gốc vào assets/recycle_bin/<đường dẫn tương đối> (không import vào code nên Metro không đóng gói).
recycle_file() {
  local src="$1" rel dest
  case "$src" in
    assets/recycle_bin/*) echo "  ! $src đã nằm trong recycle_bin"; return 1 ;;
    assets/*) rel="${src#assets/}" ;;
    /*) echo "  ! Dùng đường dẫn tương đối trong repo thay vì: $src"; return 1 ;;
    *) rel="$src" ;;
  esac
  dest="assets/recycle_bin/$rel"
  mkdir -p "$(dirname "$dest")"
  if git ls-files --error-unmatch "$src" >/dev/null 2>&1; then
    git mv -f "$src" "$dest"
  else
    mv -f "$src" "$dest"
  fi
  echo "  → đã chuyển bản gốc vào $dest"
}

warn_same_stem() {
  echo "  ! Bản gốc $1 vẫn còn cạnh $2. Hãy cập nhật require(...) trong assets/index.ts và dùng --recycle hoặc xoá bản gốc."
}

cd_repo_root() {
  local root
  root="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "Không phải git repo" >&2; exit 1; }
  cd "$root" || exit 1
}
