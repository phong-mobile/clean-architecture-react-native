#!/usr/bin/env python3
"""Quét code smell heuristic trên file TypeScript/React Native (.ts/.tsx). Chỉ đọc, không sửa file.

Mặc định chỉ báo các dòng MỚI THÊM trong MR hiện tại (auto từ find_branch_changes.py) để không bị ngập code cũ.

Cách dùng:
  python3 find_code_smells.py                          # chỉ các dòng mới của nhánh hiện tại
  python3 find_code_smells.py --base origin/main       # đổi nhánh gốc
  python3 find_code_smells.py --path src/features/auth # quét toàn bộ 1 thư mục
  python3 find_code_smells.py --all --summary          # thống kê toàn bộ src/
  python3 find_code_smells.py --only duplicate         # chỉ chạy 1 nhóm
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from collections import defaultdict
from dataclasses import dataclass
from pathlib import Path

VIETNAMESE = re.compile(r"['\"][^'\"\n]*[àáạảãâầấậẩẫăằắặẳẵèéẹẻẽêềếệểễìíịỉĩòóọỏõôồốộổỗơờớợởỡùúụủũưừứựửữỳýỵỷỹđĐ][^'\"\n]*['\"]")
HEX_COLOR = re.compile(r"['\"]#[0-9A-Fa-f]{3,8}['\"]|rgba?\s*\(")
ANY_TYPE = re.compile(r"(:\s*any\b|\bas\s+any\b|<any>)")
CONSOLE_LOG = re.compile(r"\bconsole\.(log|warn|error|debug)\(")
THEN_CATCH = re.compile(r"\.(then|catch)\s*\(")
ELSE_AFTER_RETURN = re.compile(r"^\s*\}\s*else\b")
INLINE_STYLE_OBJ = re.compile(r"style=\{\{([^}]{45,})\}\}")
CROSS_FEATURE = re.compile(r"""from\s+['"]@/features/([^/'"]+)/([^'"]+)['"]""")
ZOD_OBJECT = re.compile(r"export\s+const\s+(\w+Schema)\s*=\s*z\.object\s*\(\{")
LISTENER_OR_TIMER = re.compile(r"\b(setInterval|addEventListener|addListener)\s*\(")


@dataclass
class Finding:
    group: str
    path: str
    line: int
    message: str


def git(*args: str) -> str | None:
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def repo_root() -> Path:
    out = git("rev-parse", "--show-toplevel")
    if not out:
        raise SystemExit("Không phải git repo")
    return Path(out)


def resolve_base() -> str | None:
    detector = Path(__file__).resolve().parent / "find_branch_changes.py"
    r = subprocess.run([sys.executable, str(detector), "--print-base"], capture_output=True, text=True)
    sys.stderr.write(r.stderr)
    return r.stdout.strip().splitlines()[-1] if r.returncode == 0 and r.stdout.strip() else None


def added_lines_map(root: Path, base: str) -> dict[Path, set[int]]:
    result: dict[Path, set[int]] = defaultdict(set)
    diff = subprocess.run(["git", "diff", "-U0", base, "--", "src"], cwd=root, capture_output=True, text=True).stdout
    cur_file: Path | None = None
    ln = 0
    for row in diff.splitlines():
        if row.startswith("+++ b/"):
            cur_file = root / row[6:]
        elif row.startswith("@@"):
            m = re.search(r"\+(\d+)", row)
            ln = int(m.group(1)) if m else 0
        elif row.startswith("+") and not row.startswith("+++") and cur_file:
            result[cur_file].add(ln)
            ln += 1
    untracked = subprocess.run(
        ["git", "ls-files", "--others", "--exclude-standard", "src"], cwd=root, capture_output=True, text=True
    ).stdout.splitlines()
    for rel in untracked:
        p = root / rel
        if p.is_file() and p.suffix in {".ts", ".tsx"}:
            count = len(p.read_text(encoding="utf-8", errors="ignore").splitlines())
            result[p].update(range(1, count + 1))
    return result


def is_ignored_ts(p: Path) -> bool:
    s = p.as_posix()
    return p.suffix not in {".ts", ".tsx"} or s.endswith(".gen.ts") or "__tests__" in s or ".test." in s


def strip_comment(line: str) -> str:
    s = line.strip()
    if s.startswith("//") or s.startswith("*") or s.startswith("/*"):
        return ""
    return line


def scan_file(path: Path, root: Path, focus_lines: set[int] | None) -> list[Finding]:
    rel = path.relative_to(root).as_posix()
    lines = path.read_text(encoding="utf-8", errors="ignore").splitlines()
    findings: list[Finding] = []
    in_theme = rel.startswith("src/shared/theme/")

    def want(ln: int) -> bool:
        return focus_lines is None or ln in focus_lines

    if len(lines) > 300 and (focus_lines is None or len(focus_lines) >= 20):
        findings.append(Finding("file-dai", rel, 1, f"File dài {len(lines)} dòng (> 300): cân nhắc tách component/styles/hook"))

    prev_trimmed = ""
    for idx, raw in enumerate(lines, 1):
        code = strip_comment(raw)
        trimmed = code.strip()
        if want(idx) and code:
            if ANY_TYPE.search(code):
                findings.append(Finding("any-type", rel, idx, "Dùng kiểu `any`: thay bằng `unknown` + type guard hoặc Zod schema"))
            if CONSOLE_LOG.search(code):
                findings.append(Finding("console-log", rel, idx, "Dùng `console.*`: chuyển sang `logger` trong `@/core/monitoring/logger`"))
            if THEN_CATCH.search(code):
                findings.append(Finding("then-catch", rel, idx, "Dùng `.then()/.catch()`: ưu tiên `async/await` + `try/catch`"))
            if not in_theme and HEX_COLOR.search(code):
                findings.append(Finding("hardcode-color", rel, idx, "Màu hardcode: dùng `AppColors` hoặc `useFigma().colors`"))
            if VIETNAMESE.search(code) and "/locales/" not in rel:
                findings.append(Finding("hardcode-text", rel, idx, "Chuỗi tiếng Việt hardcode: dùng `AppText tx=\"...\"` hoặc `useL10n()`"))
            if INLINE_STYLE_OBJ.search(code) and code.count(",") >= 2:
                findings.append(Finding("style-inline", rel, idx, "Inline `style={{ ... }}` dài: tách sang `StyleSheet.create` hoặc `useAppStyle()`"))
            m_cross = CROSS_FEATURE.search(code)
            if m_cross:
                findings.append(Finding("cross-feature-import", rel, idx, f"Import sâu vào feature `{m_cross.group(1)}`: chỉ import qua `@/features/{m_cross.group(1)}`"))
            if ELSE_AFTER_RETURN.match(code) and re.search(r"\b(return|throw)\b", prev_trimmed):
                findings.append(Finding("else-sau-return", rel, idx, "`else` thừa ngay sau `return`/`throw`: bỏ `else` để luồng phẳng hơn"))
            indent = len(raw) - len(raw.lstrip(" "))
            if indent >= 16 and re.match(r"^(if|for|while|switch|try)\b", trimmed):
                findings.append(Finding("long-sau", rel, idx, "Control flow lồng sâu (≥ 4 cấp): cân nhắc guard clause hoặc tách hàm"))
            if LISTENER_OR_TIMER.search(code):
                window = "\n".join(lines[idx - 1 : min(len(lines), idx + 25)])
                if not re.search(r"\b(clearInterval|removeEventListener|\.remove\(\)|return\s*\(\)\s*=>)", window):
                    findings.append(Finding("cleanup-thieu", rel, idx, "Timer/Listener mới không thấy cleanup gần đó: nhớ dọn trong `return () => ...` của `useEffect`"))
        if trimmed:
            prev_trimmed = trimmed

    # Quét hàm logic dài > 80 dòng (bỏ qua component trả về JSX)
    fn_re = re.compile(r"^\s*(?:export\s+)?(?:async\s+)?function\s+(\w+)\s*\(")
    for idx, raw in enumerate(lines, 1):
        m = fn_re.match(raw)
        if not m:
            continue
        name = m.group(1)
        if name[0].isupper():
            continue  # React component UI
        depth = 0
        end = idx
        for j in range(idx, len(lines) + 1):
            depth += lines[j - 1].count("{") - lines[j - 1].count("}")
            if depth <= 0 and j > idx:
                end = j
                break
        length = end - idx + 1
        if length > 80 and (focus_lines is None or any(idx <= l <= end for l in focus_lines)):
            findings.append(Finding("logic-dai", rel, idx, f"Hàm logic `{name}` dài {length} dòng (> 80): cân nhắc tách hàm nhỏ hơn"))

    return findings


def scan_duplicates(all_files: list[Path], root: Path, focus_map: dict[Path, set[int]] | None, min_lines: int) -> list[Finding]:
    seen: dict[tuple[str, ...], list[tuple[Path, int]]] = defaultdict(list)
    for p in all_files:
        raw_lines = p.read_text(encoding="utf-8", errors="ignore").splitlines()
        norm = [(i + 1, re.sub(r"\s+", " ", strip_comment(l)).strip()) for i, l in enumerate(raw_lines)]
        norm = [(ln, s) for ln, s in norm if len(s) >= 8 and not s.startswith("import ")]
        for i in range(0, max(0, len(norm) - min_lines + 1)):
            block = tuple(s for _, s in norm[i : i + min_lines])
            seen[block].append((p, norm[i][0]))

    findings: list[Finding] = []
    reported: set[tuple[str, int]] = set()
    for _, occs in seen.items():
        if len(occs) < 2:
            continue
        for p, ln in occs:
            if focus_map is not None and (p not in focus_map or not any(ln <= f <= ln + min_lines for f in focus_map[p])):
                continue
            rel = p.relative_to(root).as_posix()
            if (rel, ln) in reported:
                continue
            other = next((o for o in occs if o != (p, ln)), None)
            if other:
                reported.add((rel, ln))
                other_rel = other[0].relative_to(root).as_posix()
                findings.append(Finding("duplicate", rel, ln, f"Khối ≥ {min_lines} dòng trùng với `{other_rel}:{other[1]}`"))
    return findings


def scan_duplicate_dtos(all_files: list[Path], root: Path, focus_map: dict[Path, set[int]] | None) -> list[Finding]:
    generic = {"id", "created_at", "updated_at", "createdAt", "updatedAt", "name", "title", "status"}
    schemas: list[tuple[str, Path, int, set[str]]] = []
    for p in all_files:
        text = p.read_text(encoding="utf-8", errors="ignore")
        for m in ZOD_OBJECT.finditer(text):
            ln = text[: m.start()].count("\n") + 1
            body = text[m.end() : m.end() + 800]
            end_brace = body.find("})")
            body = body[:end_brace] if end_brace != -1 else body
            fields = set(re.findall(r"^\s*([a-zA-Z_]\w*)\s*:", body, flags=re.M)) - generic
            if len(fields) >= 3:
                schemas.append((m.group(1), p, ln, fields))

    findings: list[Finding] = []
    for i in range(len(schemas)):
        n1, p1, l1, f1 = schemas[i]
        if focus_map is not None and p1 not in focus_map:
            continue
        for j in range(len(schemas)):
            if i == j:
                continue
            n2, p2, l2, f2 = schemas[j]
            overlap = len(f1 & f2) / max(1, min(len(f1), len(f2)))
            if overlap >= 0.7:
                rel1 = p1.relative_to(root).as_posix()
                rel2 = p2.relative_to(root).as_posix()
                findings.append(Finding("dto-trung", rel1, l1, f"`{n1}` trùng {int(overlap * 100)}% field với `{n2}` ({rel2}:{l2})"))
                break
    return findings


def main() -> int:
    ap = argparse.ArgumentParser(description="Quét code smell heuristic trên mã TypeScript/React Native.")
    ap.add_argument("--base", default="auto", help="Commit/nhánh gốc (mặc định auto)")
    ap.add_argument("--path", help="Quét toàn bộ file trong thư mục chỉ định")
    ap.add_argument("--all", action="store_true", help="Quét toàn bộ src/")
    ap.add_argument("--only", help="Chỉ chạy 1 nhóm (vd: duplicate, any-type, cleanup-thieu)")
    ap.add_argument("--dup-lines", type=int, default=8, help="Ngưỡng dòng cho nhóm duplicate (mặc định 8)")
    ap.add_argument("--summary", action="store_true", help="Chỉ in thống kê theo nhóm")
    args = ap.parse_args()

    root = repo_root()
    src_dir = root / "src"
    all_ts = sorted(p for p in src_dir.rglob("*") if p.is_file() and not is_ignored_ts(p))

    focus_map: dict[Path, set[int]] | None = None
    target_files = all_ts
    if args.path:
        target_root = root / args.path
        target_files = sorted(p for p in target_root.rglob("*") if p.is_file() and not is_ignored_ts(p)) if target_root.is_dir() else [target_root]
    elif not args.all:
        base = resolve_base() if args.base == "auto" else args.base
        if not base:
            print("Không xác định được commit của nhánh (dùng --all hoặc --path).", file=sys.stderr)
            return 0
        focus_map = {p: lns for p, lns in added_lines_map(root, base).items() if not is_ignored_ts(p) and p.exists()}
        target_files = sorted(focus_map.keys())

    findings: list[Finding] = []
    for p in target_files:
        findings.extend(scan_file(p, root, focus_map[p] if focus_map is not None else None))
    findings.extend(scan_duplicates(all_ts, root, focus_map, args.dup_lines))
    findings.extend(scan_duplicate_dtos(all_ts, root, focus_map))

    if args.only:
        findings = [f for f in findings if f.group == args.only]

    by_group: dict[str, list[Finding]] = defaultdict(list)
    for f in findings:
        by_group[f.group].append(f)

    if not findings:
        print("Không phát hiện code smell heuristic nào trong phạm vi quét.")
        return 0

    print(f"Tổng gợi ý heuristic: {len(findings)} ({len(by_group)} nhóm)\n")
    for grp in sorted(by_group):
        items = by_group[grp]
        print(f"## {grp} ({len(items)})")
        if not args.summary:
            for item in items[:30]:
                print(f"  - `{item.path}:{item.line}` — {item.message}")
            if len(items) > 30:
                print(f"  ... còn {len(items) - 30} mục")
    print("\nKết quả chỉ là heuristic. AI/reviewer phải tự đọc từng chỗ và loại bỏ false positive trước khi đưa vào REVIEW.md.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
