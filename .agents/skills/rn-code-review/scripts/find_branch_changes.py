#!/usr/bin/env python3
"""Tìm những gì dev đã code thêm trên nhánh hiện tại (hoặc --head) để review. Chỉ dùng git local.

Không cần biết nhánh gốc. Ý tưởng:
  Commit cần review = commit có trên nhánh này nhưng KHÔNG có trên bất kỳ nhánh nào khác
  (git rev-list <nhánh> --not <mọi nhánh khác>), bỏ qua chính nhánh này và bản remote của nó.

Cách dùng:
  python3 find_branch_changes.py                    # báo cáo
  python3 find_branch_changes.py --head feat/login  # nhánh khác, không cần checkout
  python3 find_branch_changes.py --exclude-shared   # bỏ commit dùng chung với nhánh ngắn hạn khác (nhánh xếp chồng)
  python3 find_branch_changes.py --print-base       # chỉ in commit gốc để diff (cho script khác)
"""
from __future__ import annotations

import argparse
import os
import re
import subprocess
import sys

LONG_LIVED = re.compile(os.environ.get(
    "AGENT_LONG_LIVED_BRANCHES",
    r"^(master|main|develop|dev|staging|release[/-].+|epic/.+|build-.+)$",
))
EMPTY_TREE = "4b825dc642cb6eb9a060e54bf8d69288fbee4904"
SHA = re.compile(r"[0-9a-f]{7,40}")


def git(*args: str) -> str | None:
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else None


def lines(*args: str) -> list[str]:
    out = git(*args)
    return out.splitlines() if out else []


def created_from(branch: str | None) -> str | None:
    """Nhánh mà `branch` được tạo ra từ đó, theo reflog (None nếu không rõ hoặc reflog đã hết hạn)."""
    if not branch:
        return None
    log = lines("reflog", "show", "--format=%gs", f"refs/heads/{branch}")
    if not log or not log[-1].startswith("branch: Created from"):
        return None
    src = log[-1].removeprefix("branch: Created from ").strip()
    if src != "HEAD" and not SHA.fullmatch(src):
        return src
    frm = None
    for line in lines("reflog", "show", "--format=%gs", "HEAD"):
        m = re.match(r"checkout: moving from (.+) to (.+)$", line)
        if m and m.group(2) == branch and m.group(1) != branch:
            frm = m.group(1)
    return frm if frm and not SHA.fullmatch(frm) else None


def main() -> int:
    ap = argparse.ArgumentParser(description="Tìm commit/thay đổi dev thêm vào nhánh để review (git local).")
    ap.add_argument("--head", default="HEAD", help="Nhánh/commit cần review (mặc định HEAD)")
    ap.add_argument("--exclude-shared", action="store_true",
                    help="Bỏ commit dùng chung với nhánh ngắn hạn khác (khi nhánh này xếp chồng lên nhánh đó)")
    ap.add_argument("--print-base", action="store_true", help="Chỉ in commit gốc để diff, thông tin ra stderr")
    ap.add_argument("--limit", type=int, default=30, help="Số commit hiển thị (mặc định 30)")
    args = ap.parse_args()
    say = (lambda m: print(f"[find_branch_changes] {m}", file=sys.stderr)) if args.print_base else print

    if git("rev-parse", "--git-dir") is None:
        print("Không phải git repo", file=sys.stderr)
        return 1
    head = git("rev-parse", "--verify", f"{args.head}^{{commit}}")
    if not head:
        print(f"Không tìm thấy '{args.head}'", file=sys.stderr)
        return 1
    branch = git("rev-parse", "--abbrev-ref", args.head) if args.head == "HEAD" else args.head
    branch = None if branch in (None, "HEAD") else branch
    remotes = set(lines("remote"))
    upstream = git("rev-parse", "--abbrev-ref", f"{branch}@{{upstream}}") if branch else None
    own = {branch, upstream} | ({f"{r}/{branch}" for r in remotes} if branch else set())

    def short(ref_short: str) -> str:
        first, _, rest = ref_short.partition("/")
        return rest if first in remotes and rest else ref_short

    others: list[tuple[str, str]] = []
    for row in lines("for-each-ref", "--format=%(refname)\t%(refname:short)", "refs/heads", "refs/remotes"):
        full, name = row.split("\t")
        if name.endswith("/HEAD") or name in remotes or name in own:
            continue
        others.append((full, name))
    long_refs = [f for f, n in others if LONG_LIVED.match(short(n))]
    all_refs = [f for f, _ in others]

    if branch and LONG_LIVED.match(short(branch)):
        say(f"⚠️  Đang đứng trên nhánh sống lâu `{branch}`. Thường cần checkout nhánh của dev trước khi review.")

    parent = created_from(branch)
    parent_refs = [f for f, n in others if parent and not LONG_LIVED.match(short(parent))
                   and short(n) == short(parent)]
    exclude = all_refs if args.exclude_shared else long_refs + parent_refs

    if not lines("rev-list", "-n1", head, "--not", *long_refs):
        say(f"Mọi commit của `{branch or head[:9]}` đã nằm trên nhánh sống lâu (đã merge). Không còn thay đổi để review.")
        return 3

    ordered = lines("rev-list", "--topo-order", head, "--not", *exclude)
    review = set(ordered)
    unique = set(lines("rev-list", head, "--not", *all_refs))
    shared = review - unique

    shared_refs: list[str] = []
    for c in ([next(c for c in ordered if c in shared), next(c for c in reversed(ordered) if c in shared)]
              if shared else []):
        for n in lines("for-each-ref", "--contains", c, "--format=%(refname:short)", "refs/heads", "refs/remotes"):
            if n not in own and not n.endswith("/HEAD") and not LONG_LIVED.match(short(n)) and n not in shared_refs:
                shared_refs.append(n)

    if not review:
        why = (f"nhánh được tạo từ `{parent}` (reflog) và chưa có commit nào thêm" if parent_refs
               else "mọi commit cũng có trên nhánh ngắn hạn khác")
        say(f"Không có commit mới để review: {why}.")
        return 3

    boundaries: set[str] = set()
    for row in lines("rev-list", "--parents", head, "--not", *exclude):
        _, *parents = row.split()
        boundaries.update(p for p in parents if p not in review)
    warn_base = None
    if not boundaries:
        base = EMPTY_TREE
    else:
        tips = lines("merge-base", "--independent", *boundaries) if len(boundaries) > 1 else list(boundaries)
        if len(tips) == 1:
            base = tips[0]
        else:
            fp = lines("rev-list", "--first-parent", head)
            base = next((c for c in fp if c in boundaries), tips[0])
            warn_base = (f"Nhánh đã merge {len(tips)} nhánh không cùng lịch sử. Diff tính từ điểm tách trên "
                         "chuỗi first-parent, có thể lẫn thay đổi từ nhánh được merge vào.")

    if args.print_base:
        own_commits = [c for c in ordered if c in review]
        n_merge = sum(1 for c in own_commits if len((git("rev-list", "--parents", "-n1", c) or "").split()) > 2)
        say(f"{len(own_commits) - n_merge} commit cần review (+{n_merge} merge) trên `{branch or head[:9]}`, "
            f"diff từ {git('log', '-1', '--format=%h %s', base) or 'empty tree'}")
        if parent_refs:
            say(f"Đã bỏ commit của nhánh cha `{parent}` (reflog: nhánh này được tạo từ đó).")
        if shared:
            say(f"⚠️  {len(shared)} commit đang review cũng có trên {', '.join(shared_refs[:3])}. Nếu nhánh này "
                "xếp chồng lên nhánh đó và chỉ cần review phần mới, chạy lại với --exclude-shared.")
        if warn_base:
            say(warn_base)
        print(base)
        return 0

    rev = [c for c in ordered if c in review]
    no_merge = lines("rev-list", "--no-merges", "--topo-order", head, "--not", *exclude)
    authors = sorted(set(lines("log", "--format=%an", "--no-merges", *no_merge[:200], "--no-walk"))) if no_merge else []
    dates = lines("log", "--format=%ad", "--date=short", "--no-walk", *rev) if rev else []

    print(f"Nhánh           : {branch or '(detached)'} @ {head[:9]}")
    print(f"Commit cần review: {len(no_merge)} (+{len(rev) - len(no_merge)} merge commit)"
          + (f" · {min(dates)} → {max(dates)}" if dates else ""))
    if authors:
        print(f"Tác giả         : {', '.join(authors)}")
    print(f"Diff tính từ    : {git('log', '-1', '--format=%h %ad %s', '--date=short', base) or 'empty tree'}")
    print("                  (commit cuối cùng không thuộc tập review; không cần biết tên nhánh gốc)")
    if warn_base:
        print(f"⚠️  {warn_base}")
    if parent_refs:
        print(f"Đã bỏ           : commit của nhánh cha `{parent}` (reflog: nhánh này được tạo từ đó, xếp chồng)")
    if shared:
        print(f"⚠️  {len(shared)} commit đang review cũng có trên nhánh ngắn hạn khác: "
              + ", ".join(shared_refs[:5]) + (f" (+{len(shared_refs) - 5})" if len(shared_refs) > 5 else ""))
        print("    Thường là nhánh con/backup tách ra từ nhánh này (giữ nguyên là đúng).")
        print("    Nếu ngược lại, nhánh này xếp chồng lên nhánh đó và chỉ cần review phần mới: chạy lại với --exclude-shared.")

    print("\nCommit:")
    for line in lines("log", "--format=%h %ad %an: %s", "--date=short", "--no-walk=sorted", *no_merge[: args.limit]):
        print(f"  {line}")
    if len(no_merge) > args.limit:
        print(f"  ... còn {len(no_merge) - args.limit} commit")
    stat = git("diff", "--shortstat", base, head)
    names = lines("diff", "--name-only", base, head)
    print(f"\nThay đổi: {len(names)} file{' · ' + stat if stat else ''}")
    for n in names[:20]:
        print(f"  {n}")
    if len(names) > 20:
        print(f"  ... còn {len(names) - 20} file")
    if args.head == "HEAD" and git("status", "--porcelain"):
        print("\nℹ️  Có thay đổi chưa commit: review_scope.sh / find_code_smells.py tính cả phần này.")

    print("\nLệnh gợi ý:")
    print(f"  git log --oneline --no-merges {base[:9]}..{args.head}")
    print(f"  git diff {base[:9]} {args.head}")
    print(f"  bash .agents/skills/rn-code-review/scripts/review_scope.sh {base[:9]}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
