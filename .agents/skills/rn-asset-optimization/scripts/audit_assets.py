#!/usr/bin/env python3
"""Audit asset cho ứng dụng React Native / Expo. Chỉ đọc, không sửa file.

Quét tự động:
  - assets/ (bỏ qua assets/recycle_bin/ và icon/splash hệ thống Expo khi đề xuất convert PNG)
  - src/shared/assets/
  - src/features/*/presentation/assets/

Báo cáo:
  - Cảnh báo quá khổ: SVG vector > 250KB, ảnh raster > 500KB
  - Trùng lặp 100% byte (SHA-256) và tương đồng thị giác (dHash, khi dùng --duplicates)
  - SVG giả bọc ảnh raster (data:image/...)
  - PNG ≥ 10KB: ứng viên WebP (hoặc SVG thuần vector cùng tên nếu đã có)
  - WAV/FLAC/AIFF & MP3 lớn / có cover art
  - Lottie JSON ≥ 10KB: ứng viên .lottie
  - Gợi ý asset chưa thấy tham chiếu trong src/ hoặc app.config.ts (--unused)
"""
from __future__ import annotations

import argparse
import hashlib
import json
import re
import shutil
import subprocess
from collections import defaultdict
from pathlib import Path

LOSSLESS_AUDIO = {".wav", ".flac", ".aiff", ".aif"}
RASTER_IMAGE_EXTS = {".png", ".webp", ".jpg", ".jpeg"}
ASSET_EXTS = RASTER_IMAGE_EXTS | {".svg", ".gif", ".json", ".lottie", ".mp3", ".m4a"} | LOSSLESS_AUDIO
VECTOR_TAGS = re.compile(r"<(path|rect|circle|ellipse|line|polyline|polygon|text|use)\b", re.I)
EXPO_SYSTEM_PNGS = {
    "assets/icon.png",
    "assets/splash-icon.png",
    "assets/favicon.png",
    "assets/android-icon-background.png",
    "assets/android-icon-foreground.png",
    "assets/android-icon-monochrome.png",
}


def svg_raster_note(path: Path) -> str:
    try:
        text = path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return ""
    images = re.findall(r"<image\b[^>]*>", text, flags=re.I)
    if not images and "data:image/" not in text:
        return ""
    raster_bytes = sum(len(m) for m in re.findall(r"data:image/[a-z+]+;base64,[A-Za-z0-9+/=\s]+", text, flags=re.I))
    ratio = raster_bytes * 100 // max(len(text), 1)
    if len(images) == 1 and not VECTOR_TAGS.search(text):
        return f"vỏ bọc 1 ảnh raster ({ratio}% dung lượng) → optimize_images.sh tách ra WebP"
    return f"{len(images)} ảnh nhúng + vector ({ratio}% là raster) → nhờ designer xuất lại vector thuần, hoặc xuất WebP"


def repo_root() -> Path:
    out = subprocess.run(["git", "rev-parse", "--show-toplevel"], capture_output=True, text=True, check=True)
    return Path(out.stdout.strip())


def discover_asset_dirs(root: Path) -> list[Path]:
    dirs: list[Path] = []
    for candidate in (root / "assets", root / "src/shared/assets"):
        if candidate.is_dir():
            dirs.append(candidate)
    features_dir = root / "src/features"
    if features_dir.is_dir():
        for p in sorted(features_dir.glob("*/presentation/assets")):
            if p.is_dir():
                dirs.append(p)
    return dirs


def collect_asset_files(dirs: list[Path]) -> set[Path]:
    files: set[Path] = set()
    for d in dirs:
        for p in d.rglob("*"):
            if not p.is_file() or p.name.startswith("."):
                continue
            if "recycle_bin" in p.parts:
                continue
            if p.suffix.lower() in ASSET_EXTS:
                files.add(p)
    return files


def fmt(size: int) -> str:
    return f"{size / 1048576:.1f}MB" if size >= 1048576 else f"{size / 1024:.0f}KB"


def is_lottie_json(path: Path) -> bool:
    try:
        v = json.loads(path.read_text(encoding="utf-8"))
    except (OSError, UnicodeDecodeError, json.JSONDecodeError):
        return False
    return isinstance(v, dict) and isinstance(v.get("v"), str) and isinstance(v.get("layers"), list)


def mp3_info(path: Path) -> tuple[str, bool]:
    if not shutil.which("ffprobe"):
        return "", False

    def probe(sel: str, entries: str) -> str:
        r = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", sel, "-show_entries", entries, "-of", "csv=p=0", str(path)],
            capture_output=True, text=True,
        )
        return r.stdout.strip()

    br = probe("a:0", "stream=bit_rate")
    bitrate = f"{int(br) // 1000}kbps" if br.isdigit() else ""
    return bitrate, bool(probe("v", "stream=codec_name"))


def unused_assets(root: Path, files: set[Path]) -> list[str]:
    corpus_parts: list[str] = []
    for p in [*(root / "src").rglob("*.ts"), *(root / "src").rglob("*.tsx"), root / "app.config.ts"]:
        if not p.is_file():
            continue
        try:
            corpus_parts.append(p.read_text(encoding="utf-8"))
        except (OSError, UnicodeDecodeError):
            pass
    corpus = "\n".join(corpus_parts)
    unused: list[str] = []
    for f in sorted(files):
        rel = f.relative_to(root).as_posix()
        if f.name not in corpus and f.stem not in corpus:
            unused.append(rel)
    return unused


def file_sha256(path: Path) -> str:
    try:
        return hashlib.sha256(path.read_bytes()).hexdigest()
    except OSError:
        return ""


def compute_dhash(path: Path) -> int | None:
    try:
        from PIL import Image

        with Image.open(path) as img:
            resample = getattr(getattr(Image, "Resampling", Image), "LANCZOS", 1)
            img_gray = img.convert("RGBA").convert("L").resize((9, 8), resample)
            raw = img_gray.tobytes()
            diff = [raw[r * 9 + c] > raw[r * 9 + c + 1] for r in range(8) for c in range(8)]
            return sum(1 << i for i, val in enumerate(diff) if val)
    except Exception:
        return None


def check_single_file(target: Path, root: Path, files: set[Path], max_svg_kb: int, max_image_kb: int, threshold: int) -> int:
    if not target.exists():
        print(f"Lỗi: Không tìm thấy file {target}")
        return 1

    size = target.stat().st_size
    ext = target.suffix.lower()
    target_rel = target.relative_to(root).as_posix() if target.is_relative_to(root) else str(target)
    print(f"=== Kiểm tra asset: {target_rel} ({fmt(size)}) ===")

    has_warning = False
    if ext == ".svg":
        raster_note = svg_raster_note(target)
        if raster_note:
            print(f"🔴 [LỖI] SVG chứa raster nhúng: {raster_note}")
            has_warning = True
        elif size >= max_svg_kb * 1024:
            print(f"🟡 [CẢNH BÁO] SVG vector quá nặng ({fmt(size)} > {max_svg_kb}KB): cân nhắc svgo hoặc WebP")
            has_warning = True
        else:
            print("🟢 [OK] SVG thuần vector, kích thước hợp lệ.")
    elif ext in RASTER_IMAGE_EXTS:
        if size >= max_image_kb * 1024:
            print(f"🟡 [CẢNH BÁO] Ảnh raster quá lớn ({fmt(size)} > {max_image_kb}KB): kiểm tra resolution (≤ 3x) hoặc nén WebP")
            has_warning = True
        elif ext == ".png" and target_rel not in EXPO_SYSTEM_PNGS:
            print(f"ℹ️  [GỢI Ý] File PNG ({fmt(size)}): cân nhắc chuyển sang WebP qua optimize_images.sh")
        else:
            print(f"🟢 [OK] Ảnh raster định dạng {ext}, kích thước hợp lệ.")
    elif ext == ".json" and is_lottie_json(target):
        if size >= 300 * 1024:
            print(f"🟡 [CẢNH BÁO] Lottie JSON nặng ({fmt(size)}): nên tối ưu sang .lottie bằng optimize_lottie.cjs")
            has_warning = True
        else:
            print("🟢 [OK] File Lottie JSON.")

    target_sha = file_sha256(target)
    exact_matches = [f for f in files if f.resolve() != target.resolve() and file_sha256(f) == target_sha]
    if exact_matches:
        print("\n🔴 [TRÙNG 100% BYTE] Đã tồn tại file y hệt (cùng SHA-256):")
        for m in exact_matches:
            print(f"     → {m.relative_to(root).as_posix()} ({fmt(m.stat().st_size)})")
        return 1

    if ext in RASTER_IMAGE_EXTS:
        target_dhash = compute_dhash(target)
        if target_dhash is not None:
            similar_list = []
            for f in files:
                if f.resolve() == target.resolve() or f.suffix.lower() not in RASTER_IMAGE_EXTS:
                    continue
                fdh = compute_dhash(f)
                if fdh is None:
                    continue
                dist = bin(target_dhash ^ fdh).count("1")
                if dist <= threshold:
                    similar_list.append((dist, 100 - (dist * 100 // 64), f))
            if similar_list:
                print(f"\n🟠 [TƯƠNG ĐỒNG THỊ GIÁC] Phát hiện {len(similar_list)} ảnh tương tự:")
                for dist, sim, sf in sorted(similar_list, key=lambda x: (x[0], -x[2].stat().st_size)):
                    print(f"     → {sf.relative_to(root).as_posix()} ({fmt(sf.stat().st_size)}) - giống {sim}% (dist={dist})")
                has_warning = True

    if not has_warning:
        print("\n✅ Không phát hiện trùng lặp hoặc vi phạm kích thước.")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description="Audit asset React Native / Expo (chỉ đọc).")
    ap.add_argument("--min-kb", type=int, default=10)
    ap.add_argument("--audio-kb", type=int, default=100)
    ap.add_argument("--max-svg-kb", type=int, default=250)
    ap.add_argument("--max-image-kb", type=int, default=500)
    ap.add_argument("--duplicates", action="store_true")
    ap.add_argument("--similarity-threshold", type=int, default=2)
    ap.add_argument("--check-file", metavar="FILE")
    ap.add_argument("--unused", action="store_true")
    args = ap.parse_args()

    root = repo_root()
    dirs = discover_asset_dirs(root)
    files = collect_asset_files(dirs)

    if args.check_file:
        target = Path(args.check_file)
        if not target.is_absolute():
            target = root / target
        return check_single_file(target, root, files, args.max_svg_kb, args.max_image_kb, args.similarity_threshold)

    rows: dict[str, list[tuple[int, str, str]]] = defaultdict(list)
    sha_map: dict[str, list[Path]] = defaultdict(list)
    dhash_map: dict[Path, int] = {}
    total = 0

    for f in sorted(files):
        size = f.stat().st_size
        total += size
        rel = f.relative_to(root).as_posix()
        ext = f.suffix.lower()

        if args.duplicates:
            f_hash = file_sha256(f)
            if f_hash:
                sha_map[f_hash].append(f)
            if ext in RASTER_IMAGE_EXTS:
                dh = compute_dhash(f)
                if dh is not None:
                    dhash_map[f] = dh

        if ext in RASTER_IMAGE_EXTS and size >= args.max_image_kb * 1024 and rel not in EXPO_SYSTEM_PNGS:
            rows[f"CẢNH BÁO: Ảnh raster quá lớn (> {args.max_image_kb}KB)"].append(
                (size, rel, f"dung lượng {fmt(size)} → kiểm tra resolution (≤ 3x) hoặc nén WebP")
            )

        if size < args.min_kb * 1024:
            continue

        if ext == ".svg":
            note = svg_raster_note(f)
            if note:
                rows["SVG có ảnh raster nhúng"].append((size, rel, note))
            elif size >= args.max_svg_kb * 1024:
                rows[f"CẢNH BÁO: SVG vector quá nặng (> {args.max_svg_kb}KB)"].append(
                    (size, rel, f"vector phức tạp ({fmt(size)}) → thử svgo hoặc chuyển sang WebP")
                )
        elif ext == ".png" and rel not in EXPO_SYSTEM_PNGS:
            svg = f.with_suffix(".svg")
            if svg.exists() and not svg_raster_note(svg):
                rows["PNG"].append((size, rel, f"đã có {svg.name} thuần vector → dùng SVG, bỏ PNG"))
            else:
                rows["PNG"].append((size, rel, "chạy optimize_images.sh để so sánh WebP"))
        elif ext in LOSSLESS_AUDIO:
            rows["Audio"].append((size, rel, "nguồn lossless → M4A"))
        elif ext == ".mp3":
            bitrate, art = mp3_info(f)
            notes = []
            if art:
                notes.append("có ảnh bìa nhúng → --strip-art (lossless)")
            if size >= args.audio_kb * 1024:
                notes.append(f"MP3 {bitrate} lớn → cân nhắc M4A")
            if notes:
                rows["Audio"].append((size, rel, "; ".join(notes)))
        elif ext == ".json" and is_lottie_json(f):
            note = "chạy optimize_lottie.cjs"
            if size >= 300 * 1024:
                note = f"JSON {fmt(size)} rất nặng → {note}"
            rows["Lottie JSON → .lottie"].append((size, rel, note))

    print(f"Quét {len(files)} file trong {len(dirs)} thư mục asset, tổng {fmt(total)}")
    print(f"Bỏ qua file < {args.min_kb}KB và icon/splash hệ thống Expo (app.config.ts).")

    for title in (
        f"CẢNH BÁO: SVG vector quá nặng (> {args.max_svg_kb}KB)",
        f"CẢNH BÁO: Ảnh raster quá lớn (> {args.max_image_kb}KB)",
        "SVG có ảnh raster nhúng",
        "PNG",
        "Audio",
        "Lottie JSON → .lottie",
    ):
        items = rows.get(title)
        if not items:
            continue
        print(f"\n## {title}")
        for size, rel, note in sorted(items, reverse=True):
            print(f"{fmt(size):>8}  {rel}  → {note}")

    if args.duplicates:
        exact_dups = [ps for ps in sha_map.values() if len(ps) > 1]
        print(f"\n## Trùng lặp nội dung 100% (SHA-256) ({len(exact_dups)} nhóm)")
        if not exact_dups:
            print("   Không có asset nào bị trùng byte.")
        for group in sorted(exact_dups, key=lambda g: g[0].stat().st_size, reverse=True):
            print(f"   [{fmt(group[0].stat().st_size)}] Trùng 100%:")
            for p in group:
                print(f"     - {p.relative_to(root).as_posix()}")

        raster_files = list(dhash_map.keys())
        exact_pairs = {(a, b) for g in exact_dups for a in g for b in g if a != b}
        similar_pairs = []
        for i in range(len(raster_files)):
            for j in range(i + 1, len(raster_files)):
                f1, f2 = raster_files[i], raster_files[j]
                if (f1, f2) in exact_pairs:
                    continue
                dist = bin(dhash_map[f1] ^ dhash_map[f2]).count("1")
                if dist <= args.similarity_threshold:
                    similar_pairs.append((dist, 100 - (dist * 100 // 64), f1, f2))
        print(f"\n## Tương đồng thị giác ảnh raster (dHash) ({len(similar_pairs)} cặp)")
        if not similar_pairs:
            print("   Không phát hiện ảnh tương đồng vượt ngưỡng.")
        for dist, sim, f1, f2 in sorted(similar_pairs, key=lambda x: (x[0], -x[2].stat().st_size)):
            print(f"   - {sim}% (dist={dist}): {f1.relative_to(root).as_posix()} ↔ {f2.relative_to(root).as_posix()}")

    if args.unused:
        unused = unused_assets(root, files)
        print(f"\n## Asset chưa thấy tham chiếu trong src/ hoặc app.config.ts ({len(unused)})")
        print("   (Heuristic: kiểm tra kỹ trước khi xóa.)")
        for rel in unused:
            print(f"   - {rel}")

    print("\nChỉ là gợi ý. Kiểm tra chất lượng trực tiếp trên thiết bị thật trước khi commit.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
