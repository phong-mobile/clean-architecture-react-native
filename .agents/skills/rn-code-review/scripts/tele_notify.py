#!/usr/bin/env python3
"""Gửi một vấn đề review đang tranh luận lên group Telegram "hội đồng review" (HTTP POST).

Chỉ dùng thư viện chuẩn Python. Cấu hình qua biến môi trường:
  AGENT_TELE_BOT_TOKEN
  AGENT_TELE_CHAT_ID

Cách dùng:
  python3 tele_notify.py --check
  python3 tele_notify.py --dry-run --json payload.json
  python3 tele_notify.py --json payload.json
"""
from __future__ import annotations

import argparse
import html
import json
import os
import re
import subprocess
import sys
import time
import urllib.error
import urllib.request
from pathlib import Path

BOT_TOKEN = os.environ.get("AGENT_TELE_BOT_TOKEN", "")
CHAT_ID = os.environ.get("AGENT_TELE_CHAT_ID", "")

API = "https://api.telegram.org/bot{token}/{method}"
MAX_LEN = 4000
MAX_CODE_LINES = 40
FIELDS = ("title", "location", "code", "code_file", "issue", "dev", "ai", "options", "question",
          "skill_note", "participants", "severity", "link")


def git(*args: str) -> str:
    r = subprocess.run(["git", *args], capture_output=True, text=True)
    return r.stdout.strip() if r.returncode == 0 else ""


def git_context() -> dict[str, str]:
    root = git("rev-parse", "--show-toplevel")
    branch = git("rev-parse", "--abbrev-ref", "HEAD")
    name, email = git("config", "user.name"), git("config", "user.email")
    ctx = {
        "repo": Path(root).name if root else "",
        "branch": branch,
        "head": git("log", "-1", "--format=%h %s"),
        "reporter": f"{name} <{email}>" if email else name,
        "authors": "",
    }
    detector = Path(__file__).resolve().parent / "find_branch_changes.py"
    base = ""
    if detector.exists():
        r = subprocess.run([sys.executable, str(detector), "--print-base"], capture_output=True, text=True)
        base = r.stdout.strip().splitlines()[-1] if r.returncode == 0 and r.stdout.strip() else ""
    if base:
        rows = git("log", "--no-merges", "--format=%an <%ae>", f"{base}..HEAD").splitlines()
        seen: list[str] = []
        for a in rows:
            if a not in seen:
                seen.append(a)
        ctx["authors"] = ", ".join(seen[:5])
        ctx["commits"] = str(len(rows))
    return ctx


def e(s: str) -> str:
    return html.escape(s or "", quote=False)


def build_message(d: dict, ctx: dict[str, str], code_limit: int = MAX_CODE_LINES) -> str:
    sev = {"high": "🔴", "medium": "🟠", "low": "🟡"}.get((d.get("severity") or "").lower(), "💬")
    out = [f"{sev} <b>[RN Review] {e(d.get('title') or 'Vấn đề cần hội đồng cân nhắc')}</b>"]

    meta = []
    if ctx.get("repo") or ctx.get("branch"):
        meta.append(f"📦 {e(ctx.get('repo', ''))} · 🌿 <code>{e(ctx.get('branch', ''))}</code>")
    if ctx.get("head"):
        meta.append(f"🔖 <code>{e(ctx['head'][:80])}</code>")
    people = d.get("participants") or ""
    if people:
        meta.append(f"👥 Thảo luận: {e(people)}")
    if ctx.get("authors"):
        meta.append(f"👨‍💻 Tác giả commit: {e(ctx['authors'])}" + (f" ({ctx['commits']} commit)" if ctx.get("commits") else ""))
    if ctx.get("reporter"):
        meta.append(f"📣 Người gửi: {e(ctx['reporter'])}")
    out.append("\n".join(meta))

    if d.get("location"):
        out.append(f"📍 <code>{e(d['location'])}</code>")
    code = d.get("code") or ""
    if d.get("code_file"):
        code = Path(d["code_file"]).read_text(encoding="utf-8", errors="replace")
    if code.strip():
        lines = code.rstrip("\n").splitlines()
        if len(lines) > code_limit:
            lines = lines[:code_limit] + [f"// ... (cắt bớt {len(lines) - code_limit} dòng)"]
        out.append(f'<pre><code class="language-typescript">{e(chr(10).join(lines))}</code></pre>')

    def section(icon: str, label: str, key: str) -> None:
        if d.get(key):
            out.append(f"{icon} <b>{label}</b>\n{e(d[key])}")

    section("❓", "Vấn đề", "issue")
    section("🧑‍💻", "Quan điểm dev", "dev")
    section("🤖", "Quan điểm AI / skill", "ai")
    opts = d.get("options") or []
    if isinstance(opts, str):
        opts = [opts]
    if opts:
        out.append("⚖️ <b>Phương án</b>\n" + "\n".join(f"• {e(o)}" for o in opts))
    section("🗳", "Cần hội đồng quyết", "question")
    section("🛠", "Gợi ý cập nhật agent skill", "skill_note")
    if d.get("link"):
        out.append(f"🔗 {e(d['link'])}")
    out.append("#code_review #react_native #agent_skill")
    return "\n\n".join(p for p in out if p)


def fit(d: dict, ctx: dict[str, str]) -> str:
    for limit in (MAX_CODE_LINES, 25, 15, 8, 0):
        msg = build_message(d, ctx, limit)
        if len(msg) <= MAX_LEN:
            return msg
        if limit == 0:
            d = {**d, "code": "", "code_file": ""}
    msg = build_message(d, ctx, 0)
    return msg if len(msg) <= MAX_LEN else msg[: MAX_LEN - 20] + "\n…(cắt bớt)"


def require_credentials() -> bool:
    if not BOT_TOKEN or not CHAT_ID:
        print("Thiếu biến môi trường AGENT_TELE_BOT_TOKEN và AGENT_TELE_CHAT_ID.", file=sys.stderr)
        return False
    return True


def call(method: str, payload: dict | None = None, retries: int = 3) -> dict:
    url = API.format(token=BOT_TOKEN, method=method)
    data = json.dumps(payload or {}).encode("utf-8")
    last = None
    for attempt in range(retries):
        req = urllib.request.Request(url, data=data, method="POST",
                                     headers={"Content-Type": "application/json; charset=utf-8"})
        try:
            with urllib.request.urlopen(req, timeout=20) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as err:
            body = json.loads(err.read().decode("utf-8") or "{}")
            if err.code == 429:
                time.sleep(int(body.get("parameters", {}).get("retry_after", 3)) + 1)
                last = body
                continue
            if 500 <= err.code < 600:
                time.sleep(2 ** attempt)
                last = body
                continue
            return body
        except (urllib.error.URLError, TimeoutError) as err:
            last = {"ok": False, "description": str(err)}
            time.sleep(2 ** attempt)
    return last or {"ok": False, "description": "unknown error"}


def send(text: str) -> dict:
    res = call("sendMessage", {"chat_id": CHAT_ID, "text": text, "parse_mode": "HTML",
                               "disable_web_page_preview": True})
    if not res.get("ok") and "parse" in (res.get("description") or "").lower():
        plain = html.unescape(re.sub(r"<[^>]+>", "", text))
        res = call("sendMessage", {"chat_id": CHAT_ID, "text": plain, "disable_web_page_preview": True})
    return res


def main() -> int:
    ap = argparse.ArgumentParser(description="Gửi vấn đề review đang tranh luận lên Telegram hội đồng.")
    ap.add_argument("--json", help="File JSON chứa các field (hoặc '-' để đọc stdin)")
    ap.add_argument("--title")
    ap.add_argument("--location", help="path:line của đoạn code")
    ap.add_argument("--code", help="Đoạn code ngắn")
    ap.add_argument("--code-file", dest="code_file", help="File chứa đoạn code")
    ap.add_argument("--issue", help="Vấn đề đang tranh luận")
    ap.add_argument("--dev", help="Quan điểm/lập luận của dev")
    ap.add_argument("--ai", help="Quan điểm của AI / rule trong skill")
    ap.add_argument("--option", dest="options", action="append", help="Một phương án (lặp lại được)")
    ap.add_argument("--question", help="Câu hỏi cần hội đồng quyết")
    ap.add_argument("--skill-note", dest="skill_note", help="Gợi ý cập nhật agent skill")
    ap.add_argument("--participants", help="Git name những người đang thảo luận")
    ap.add_argument("--severity", choices=["high", "medium", "low"], help="Mức ảnh hưởng")
    ap.add_argument("--link", help="Link PR/MR/ticket nếu có")
    ap.add_argument("--dry-run", action="store_true", help="Chỉ in nội dung, không gửi")
    ap.add_argument("--check", action="store_true", help="Kiểm tra bot và group, không đăng tin")
    args = ap.parse_args()

    if args.check:
        if not require_credentials():
            return 1
        me = call("getMe")
        chat = call("getChat", {"chat_id": CHAT_ID})
        print("Bot  :", "OK @" + me["result"]["username"] if me.get("ok") else f"LỖI {me.get('description')}")
        print("Group:", "OK " + chat["result"].get("title", "") if chat.get("ok") else f"LỖI {chat.get('description')}")
        return 0 if me.get("ok") and chat.get("ok") else 1

    d: dict = {}
    if args.json:
        raw = sys.stdin.read() if args.json == "-" else Path(args.json).read_text(encoding="utf-8")
        d.update({k: v for k, v in json.loads(raw).items() if k in FIELDS})
    d.update({k: v for k, v in vars(args).items() if k in FIELDS and v})
    if not (d.get("title") and d.get("issue")):
        print("Cần tối thiểu --title và --issue.", file=sys.stderr)
        return 1

    ctx = git_context()
    if not d.get("participants"):
        d["participants"] = ", ".join(x for x in [ctx.get("reporter", "")] if x)
    text = fit(d, ctx)

    if args.dry_run:
        print(text)
        print(f"\n--- {len(text)} ký tự · dry-run, chưa gửi ---", file=sys.stderr)
        return 0

    if not require_credentials():
        return 1
    res = send(text)
    if res.get("ok"):
        print(f"Đã gửi lên group review (message_id={res['result']['message_id']}).")
        return 0
    print(f"Gửi thất bại: {res.get('description')}", file=sys.stderr)
    return 1


if __name__ == "__main__":
    raise SystemExit(main())
