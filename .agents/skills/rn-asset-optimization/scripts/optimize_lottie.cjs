#!/usr/bin/env node
'use strict';
// Chuyển Lottie JSON → dotLottie (.lottie) khi tiết kiệm đủ nhiều.
// Mặc định chỉ kiểm tra (--check), không ghi file.
//
// Cài thư viện 1 lần vào cache ngoài repo:
//   npm i --prefix ~/.cache/rn-agents @lottiefiles/dotlottie-io@0.0.4

const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { createRequire } = require('node:module');
const { execSync } = require('node:child_process');

const CACHE_PREFIX = process.env.RN_AGENTS_NODE_PREFIX || path.join(os.homedir(), '.cache', 'rn-agents');
const INSTALL_HINT = `npm i --prefix ${CACHE_PREFIX} @lottiefiles/dotlottie-io@0.0.4`;

let mode = 'check';
let minSaving = 15;
let minKb = 10;
let recycle = false;
let force = false;
let inputPath = null;

function usage() {
  console.log(`Cách dùng:
  optimize_lottie.cjs [tuỳ chọn] <file-hoặc-thư-mục>

Tuỳ chọn:
  --check              Chỉ kiểm tra (mặc định).
  --write              Ghi file .lottie được chấp nhận.
  --recycle            Sau khi ghi, chuyển JSON gốc vào assets/recycle_bin/ (khuyến nghị).
  --min-saving <%>     Mức tiết kiệm tối thiểu. Mặc định 15.
  --min-kb <KB>        Bỏ qua file nhỏ hơn ngưỡng. Mặc định 10.
  --force              Cho phép ghi đè .lottie đã tồn tại.

Cần: ${INSTALL_HINT}`);
}

const args = process.argv.slice(2);
for (let i = 0; i < args.length; i += 1) {
  const a = args[i];
  if (a === '--check') mode = 'check';
  else if (a === '--write') mode = 'write';
  else if (a === '--recycle') recycle = true;
  else if (a === '--force') force = true;
  else if (a === '--min-saving') minSaving = Number(args[++i]);
  else if (a === '--min-kb') minKb = Number(args[++i]);
  else if (a === '-h' || a === '--help') { usage(); process.exit(0); }
  else if (a.startsWith('-')) { console.error(`Tuỳ chọn không hợp lệ: ${a}`); usage(); process.exit(1); }
  else inputPath = a;
}
if (!inputPath) { usage(); process.exit(1); }
if (!Number.isFinite(minSaving) || minSaving < 0 || minSaving > 100) {
  console.error('--min-saving phải trong khoảng 0-100');
  process.exit(1);
}

try {
  process.chdir(execSync('git rev-parse --show-toplevel', { encoding: 'utf8' }).trim());
} catch {
  console.error('Không phải git repo');
  process.exit(1);
}
if (!fs.existsSync(inputPath)) { console.error(`Không tìm thấy: ${inputPath}`); process.exit(1); }

let DotLottieBuilder;
function loadDotLottie() {
  if (DotLottieBuilder) return;
  const candidates = [
    () => require('@lottiefiles/dotlottie-io'),
    () => createRequire(path.join(CACHE_PREFIX, 'package.json'))('@lottiefiles/dotlottie-io'),
  ];
  for (const load of candidates) {
    try { ({ DotLottieBuilder } = load()); return; } catch { /* thử cách tiếp theo */ }
  }
  console.error(`Thiếu @lottiefiles/dotlottie-io. Chạy: ${INSTALL_HINT}`);
  process.exit(2);
}

const looksLikeLottie = (v) => v && typeof v === 'object' && typeof v.v === 'string'
  && typeof v.fr === 'number' && typeof v.ip === 'number' && typeof v.op === 'number'
  && Array.isArray(v.layers);

const hasExternalAssets = (v) => Array.isArray(v.assets) && v.assets.some(
  (a) => a && typeof a.p === 'string' && a.p.length > 0 && !a.p.startsWith('data:'),
);

const safeId = (f) => path.basename(f, path.extname(f)).replace(/[^A-Za-z0-9_-]+/g, '_') || 'animation';
const kb = (b) => (b >= 1048576 ? `${(b / 1048576).toFixed(1)}MB` : `${Math.round(b / 1024)}KB`);

function recycleFile(src) {
  const norm = path.normalize(src);
  if (norm.startsWith('..') || norm.startsWith(path.join('assets', 'recycle_bin'))) {
    console.log(`  ! Không recycle được ${src}`);
    return;
  }
  const rel = norm.startsWith(`assets${path.sep}`) ? norm.slice(`assets${path.sep}`.length) : norm;
  const dest = path.join('assets', 'recycle_bin', rel);
  fs.mkdirSync(path.dirname(dest), { recursive: true });
  try {
    execSync(`git ls-files --error-unmatch ${JSON.stringify(src)}`, { stdio: 'ignore' });
    execSync(`git mv -f ${JSON.stringify(src)} ${JSON.stringify(dest)}`);
  } catch {
    fs.renameSync(src, dest);
  }
  console.log(`  → đã chuyển bản gốc vào ${dest}`);
}

function findJsonFiles(target) {
  const st = fs.statSync(target);
  if (st.isFile()) return target.toLowerCase().endsWith('.json') ? [target] : [];
  const out = [];
  for (const e of fs.readdirSync(target, { withFileTypes: true })) {
    const child = path.join(target, e.name);
    if (e.isDirectory() && e.name !== 'recycle_bin') out.push(...findJsonFiles(child));
    else if (e.isFile() && e.name.toLowerCase().endsWith('.json')) out.push(child);
  }
  return out;
}

function processFile(file) {
  if (fs.statSync(file).size < minKb * 1024) return;
  let raw; let json;
  try { raw = fs.readFileSync(file, 'utf8'); json = JSON.parse(raw); } catch { return; }
  if (!looksLikeLottie(json)) return;
  if (hasExternalAssets(json)) {
    console.log(`SKIP  ${file}: có ảnh tham chiếu file ngoài, cần đóng gói thủ công`);
    return;
  }

  loadDotLottie();
  const id = safeId(file);
  const builder = new DotLottieBuilder();
  builder.initialAnimation(id);
  builder.addAnimation(id, raw);
  const bytes = Buffer.from(builder.build().toBytes());

  const before = Buffer.byteLength(raw);
  const after = bytes.length;
  const saving = before > 0 ? ((before - after) * 100) / before : 0;
  const dest = file.replace(/\.json$/i, '.lottie');
  const pct = saving >= 0 ? `giảm ${saving.toFixed(1)}%` : `TĂNG ${(-saving).toFixed(1)}%`;
  const summary = `${kb(before)} → ${kb(after)} | ${pct}`;

  if (saving < minSaving) { console.log(`KEEP  ${file} | ${summary} (< ${minSaving}%)`); return; }
  if (mode === 'check') { console.log(`CAND  ${file} → ${dest} | ${summary}`); return; }
  if (fs.existsSync(dest) && !force) { console.log(`SKIP  ${file}: đã có ${dest}`); return; }

  fs.writeFileSync(dest, bytes);
  console.log(`WROTE ${dest} | ${summary}`);
  if (recycle) recycleFile(file);
  else console.log(`  ! JSON gốc vẫn còn cạnh ${dest}. Cập nhật assets/index.ts và dùng --recycle hoặc xoá bản gốc.`);
}

for (const f of findJsonFiles(inputPath)) {
  if (!f.split(path.sep).includes('recycle_bin')) processFile(f);
}

if (mode === 'check') {
  console.log('\nChế độ kiểm tra: chưa ghi file nào. Sau khi --write, xem animation chạy trên thiết bị thật.');
}
