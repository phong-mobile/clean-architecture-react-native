#!/usr/bin/env bash
# Liệt kê phạm vi review và các "gợi ý cần xem" cho nhánh React Native / TypeScript hiện tại.
# Kết quả chỉ là heuristic (grep), KHÔNG phải kết luận. Người review phải tự xác minh.
#
# Cách dùng:
#   bash .agents/skills/rn-code-review/scripts/review_scope.sh [base_ref|auto] [--no-analyze]

set -uo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BASE="auto"
ANALYZE=1
for arg in "$@"; do
  case "$arg" in
    --no-analyze) ANALYZE=0 ;;
    -*) echo "Tuỳ chọn không hợp lệ: $arg"; exit 1 ;;
    *) BASE="$arg" ;;
  esac
done

ROOT="$(git rev-parse --show-toplevel 2>/dev/null)" || { echo "Không phải git repo"; exit 1; }
cd "$ROOT" || exit 1

if [ "$BASE" = "auto" ]; then
  BASE="$(python3 "$SCRIPT_DIR/find_branch_changes.py" --print-base)"
  rc=$?
  [ $rc -eq 3 ] && exit 0
  [ $rc -ne 0 ] && { echo "Không xác định được thay đổi của nhánh. Truyền nhánh đích bằng tay."; exit 1; }
fi

if ! git rev-parse --verify --quiet "$BASE" >/dev/null; then
  echo "Không tìm thấy ref '$BASE'. Thử: git fetch origin"
  exit 1
fi

MERGE_BASE="$(git merge-base "$BASE" HEAD)"
GENERATED_RE='\.gen\.ts$|^ios/|^android/|^dist/|^\.expo/'

echo "== Phạm vi: $BASE...HEAD (merge-base ${MERGE_BASE:0:9}) =="
echo "Commit:"
git log --oneline "$MERGE_BASE"..HEAD | head -30
echo
echo "== Commit message =="
python3 "$SCRIPT_DIR/check_commit_messages.py" --base "$MERGE_BASE" 2>/dev/null | sed -n '2,$p' || true
echo

ALL_CHANGED="$( { git diff --name-only --diff-filter=ACMR "$MERGE_BASE"; git ls-files --others --exclude-standard; } | sort -u)"

echo "== File thay đổi (không tính generated) =="
echo "$ALL_CHANGED" | grep -Ev "$GENERATED_RE" | sed '/^$/d'
echo

TS_FILES="$(echo "$ALL_CHANGED" | grep -E '^src/.*\.tsx?$' | grep -Ev "$GENERATED_RE" | while read -r f; do [ -f "$f" ] && echo "$f"; done)"

NATIVE_GEN="$(echo "$ALL_CHANGED" | grep -E '^(ios|android)/')"
if [ -n "$NATIVE_GEN" ]; then
  echo "== [BLOCKER?] Thư mục native ios/ hoặc android/ nằm trong diff (CNG: cấu hình qua app.config.ts & plugins/) =="
  echo "$NATIVE_GEN"
  echo
fi

if [ -z "$TS_FILES" ]; then
  echo "Không có file TypeScript trong src/ cần review."
  exit 0
fi

added_lines() {
  if [ -z "$(git ls-files "$1")" ]; then
    grep -n '' "$1"
    return
  fi
  git diff -U0 "$MERGE_BASE" -- "$1" | awk '
    /^@@/ { split($3, a, ","); ln = substr(a[1], 2) + 0; next }
    /^\+\+\+/ { next }
    /^\+/ { print ln ":" substr($0, 2); ln++ }
  '
}

hint() {
  local label="$1" pattern="$2" skip_re="${3:-^$}" f hits out=""
  for f in $TS_FILES; do
    echo "$f" | grep -Eq "$skip_re" && continue
    hits="$(added_lines "$f" | grep -E "^[0-9]+:.*($pattern)" | head -5)"
    [ -n "$hits" ] && out="${out}  ${f}\n$(echo "$hits" | sed 's/^/      /')\n"
  done
  if [ -n "$out" ]; then
    echo "-- $label"
    printf '%b' "$out"
  fi
}

echo "== Gợi ý cần xem (heuristic trên dòng thêm mới) =="
hint "Màu hardcode (dùng AppColors / useFigma().colors)" "#[0-9A-Fa-f]{3,8}\b|rgba?\(" '^src/shared/theme/'
hint "console.log/warn/error (dùng logger từ @/core/monitoring/logger)" '\bconsole\.(log|warn|error|debug)\(' '__tests__'
hint "Kiểu any (dùng unknown + type guard hoặc Zod)" '(:\s*any\b|\bas\s+any\b|<any>)' '__tests__'
hint "Non-null assertion (!.) cần kiểm tra null/undefined" '[A-Za-z0-9_\)\]]!\.' '__tests__'
hint "catch rỗng / nuốt lỗi" 'catch\s*(\([^)]*\))?\s*\{\s*\}'
hint ".then()/.catch() (ưu tiên async/await + try/catch)" '\.(then|catch)\('
hint "Timer / Listener mới (đã cleanup trong useEffect return?)" '\b(setInterval|setTimeout|addEventListener|addListener)\('
hint "Import sâu sang feature khác (chỉ import qua @/features/<name>)" "from ['\"]@/features/[^/'\"]+/"
hint "Chuỗi tiếng Việt hardcode (dùng AppText tx / useL10n)" "['\"][^'\"]*[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ][^'\"]*['\"]" '__tests__|locales'
hint "Lưu token bằng MMKV/AsyncStorage (phải dùng tokenStorage / SecureStore)" '(appStorage|AsyncStorage|mmkv).*(token|secret|password)'
echo

if echo "$ALL_CHANGED" | grep -Eq '^(package\.json|app\.config\.ts|eas\.json|plugins/|modules/)'; then
  echo "== Lưu ý: có thay đổi package.json / app.config.ts / plugins / modules. Xem mục Dependency & Platform =="
  echo "$ALL_CHANGED" | grep -E '^(package\.json|app\.config\.ts|eas\.json|plugins/|modules/)'
  echo
fi

if [ $ANALYZE -eq 1 ]; then
  echo "== Typecheck (tsc --noEmit) =="
  yarn typecheck || true
  echo
  echo "== ESLint trên file thay đổi =="
  # shellcheck disable=SC2086
  yarn eslint $TS_FILES || true
fi
