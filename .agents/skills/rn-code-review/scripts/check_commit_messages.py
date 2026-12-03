#!/usr/bin/env python3
"""Kiểm tra commit message của các commit cần review. Chỉ đọc, không sửa history.

Chỉ kiểm các thứ đo được bằng pattern:
  - Định dạng: `[MÃ-JIRA] Nội dung` (khuyến nghị) hoặc `[TênNgười] Nội dung`
  - Nội dung trống, quá ngắn, chung chung (Fix, Update, Fix comment, WIP, Apply suggestion...)
  - Message lặp lại trong cùng nhánh
  - fixup!/squash! chưa được gộp
  - Tỉ lệ commit "rác" cao → khuyến cáo squash, gợi ý nhóm theo ticket

Cách dùng:
  python3 check_commit_messages.py                   # commit dev thêm trên nhánh hiện tại (auto)
  python3 check_commit_messages.py --head feat/x     # nhánh khác
  python3 check_commit_messages.py --base origin/main
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from collections import Counter, defaultdict
from pathlib import Path

JIRA = re.compile(r"^[A-Z][A-Z0-9]+-\d+$")
SCOPE_TAGS = {"MB", "APP", "RN", "IOS", "ANDROID", "WEB", "BE", "FE", "UI", "API", "CI", "HOTFIX"}
TAGS = re.compile(r"^((?:\s*\[[^\]\n]+\])+)\s*(.*)$")
GENERIC = re.compile(
    r"^(fix|fixed|fixes|update|updated|updates|change|changes|edit|sửa|cập nhật|chỉnh sửa|wip|temp|tmp|test|testing|"
    r"done|ok|oke|xong|commit|save|misc|minor|refactor|clean|cleanup|format|lint|revert|merge|"
    r"fix bug|fix bugs|fix lỗi|sửa lỗi|fix comment|fix comments|fix review|fix conflict|fix lint|fix ui|fix code|"
    r"update code|update ui|resolve comment|resolve comments|resolve conflict|address comment|address review|"
    r"thêm comment|sửa comment|fix lỗi rebase|revert code|fix typo|typo|small fix|quick fix|"
    r"self[- ]?review|self[- ]?review code|fix review code|review code|update code review)[\s.!:]*$",
    re.I,
)
AUTO_SUGGESTION = re.compile(r"^Apply \d+ suggestion\(s\) to \d+ file\(s\)$")


def git(*args: str) -> str | None:
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def resolve_base(head: str) -> str | None:
    detector = Path(__file__).resolve().parent / "find_branch_changes.py"
    r = subprocess.run([sys.executable, str(detector), "--print-base", "--head", head], capture_output=True, text=True)
    sys.stderr.write(r.stderr)
    return r.stdout.strip().splitlines()[-1] if r.returncode == 0 and r.stdout.strip() else None


def analyse(subject: str) -> tuple[list[str], list[str], str, list[str]]:
    issues: list[str] = []
    m = TAGS.match(subject)
    tags = re.findall(r"\[([^\]\n]+)\]", m.group(1)) if m else []
    body = (m.group(2) if m else subject).strip()
    body = re.sub(r"^(feat|fix|chore|refactor|test|docs|style|perf|build|ci|update|hotfix)(\([^)]*\))?!?:\s*",
                  "", body, flags=re.I)
    if not tags:
        m2 = TAGS.match(body)
        if m2:
            body = m2.group(2).strip()
    keys = [k for t in tags for k in re.split(r"[\s,/]+", t.strip()) if JIRA.match(k)]
    names = [t.strip() for t in tags if not JIRA.match(t.strip()) and t.strip().upper() not in SCOPE_TAGS]

    if subject.startswith(("fixup!", "squash!", "amend!")):
        issues.append("fixup!/squash! chưa gộp: chạy rebase --autosquash trước khi tạo PR/MR")
    if AUTO_SUGGESTION.match(subject):
        issues.append("commit tự sinh khi Apply suggestion: nên gộp vào commit liên quan")
    elif not tags:
        inline = re.findall(r"\[([A-Z][A-Z0-9]+-\d+)\]", subject)
        issues.append("không có tag ở đầu" + (f" (ticket {', '.join(inline)} nằm giữa message, đưa lên đầu)" if inline
                                             else ": cần `[MÃ-JIRA] Nội dung` hoặc tối thiểu `[TênNgười] Nội dung`"))
        keys = keys or inline
    elif not keys:
        issues.append("không có mã Jira" + (f" (chỉ có `[{names[0]}]`)" if names else "")
                      + ": khuyến nghị gắn ticket để sau này truy lại được context")

    if not body:
        issues.append("nội dung trống sau tag")
    elif GENERIC.match(body):
        issues.append(f"nội dung chung chung `{body}`: không biết đã làm gì, vì sao")
    elif len(body) < 12 or len(body.split()) < 3:
        issues.append(f"nội dung quá ngắn `{body}`: mô tả rõ việc đã làm")
    if len(subject) > 120:
        issues.append(f"dòng tiêu đề dài {len(subject)} ký tự: giữ tiêu đề ngắn, chi tiết/lý do viết ở body")
    return keys, names, body, issues


def main() -> int:
    ap = argparse.ArgumentParser(description="Kiểm tra commit message (chỉ đọc).")
    ap.add_argument("--head", default="HEAD")
    ap.add_argument("--base", default="auto", help="Commit/nhánh gốc. Mặc định auto (find_branch_changes.py)")
    ap.add_argument("--squash-ratio", type=float, default=0.3,
                    help="Tỉ lệ commit có vấn đề về nội dung/lặp để khuyến cáo squash (mặc định 0.3)")
    args = ap.parse_args()

    base = resolve_base(args.head) if args.base == "auto" else args.base
    if not base:
        print("Không xác định được commit của nhánh. Truyền --base.", file=sys.stderr)
        return 1
    rng = args.head if base == "4b825dc642cb6eb9a060e54bf8d69288fbee4904" else f"{base}..{args.head}"
    rows = (git("log", "--no-merges", "--reverse", "--format=%h%x09%an%x09%s", rng) or "").splitlines()
    if not rows:
        print("Không có commit để kiểm tra.")
        return 0

    commits = [r.split("\t", 2) for r in rows]
    norm = lambda s: re.sub(r"\s+", " ", s.strip().lower())
    counts = Counter(norm(s) for _, _, s in commits)
    per_key: dict[str, list[str]] = defaultdict(list)
    results = []
    for h, author, subject in commits:
        keys, names, body, issues = analyse(subject)
        if counts[norm(subject)] > 1:
            issues.append(f"lặp lại {counts[norm(subject)]} lần trong nhánh")
        for k in keys or ["(không ticket)"]:
            per_key[k].append(h)
        results.append((h, author, subject, keys, issues))

    content_bad = [r for r in results if any(("chung chung" in i or "quá ngắn" in i or "trống" in i or "lặp lại" in i
                                              or "fixup" in i or "Apply suggestion" in i) for i in r[4])]
    no_jira = [r for r in results if not r[3]]
    n = len(results)

    print(f"Commit message: {n} commit ({rng})\n")
    print("| # | Commit | Tác giả | Message | Ticket | Vấn đề |")
    print("| --- | --- | --- | --- | --- | --- |")
    for i, (h, author, subject, keys, issues) in enumerate(results, 1):
        mark = "✅" if not issues else ("⚠️" if all("mã Jira" in x or "dài" in x for x in issues) else "❌")
        msg = subject.replace("|", "\\|")
        print(f"| {i} | `{h}` | {author} | {msg} | {', '.join(keys) or '—'} | {mark} {'; '.join(issues) or ''} |")

    print(f"\nTổng: {n - len([r for r in results if r[4]])}/{n} đạt · {len(no_jira)} không có mã Jira · "
          f"{len(content_bad)} chung chung/ngắn/lặp/fixup")
    if n >= 3 and len(content_bad) / n >= args.squash_ratio:
        print(f"\n⚠️  Khuyến cáo squash: {len(content_bad)}/{n} commit không mang context riêng.")
        print("   Gợi ý nhóm theo ticket (mỗi nhóm nghiệp vụ nên còn 1 hoặc vài commit tách rời được):")
        for k, hs in per_key.items():
            print(f"   - {k}: {len(hs)} commit ({', '.join(hs[:8])}{'…' if len(hs) > 8 else ''})")
        print(f"   Tác giả tự chạy: git rebase -i {base[:9]}  (chỉ trên nhánh của mình, "
              "chưa ai code tiếp trên đó, rồi git push --force-with-lease)")
    print("\nChỉ là kiểm tra theo pattern. Nội dung có đủ context (làm gì, vì sao) hay không: người review tự đánh giá.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
