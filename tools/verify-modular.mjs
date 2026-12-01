#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const read = (relativePath) => fs.readFileSync(path.join(root, relativePath), 'utf8');
let failures = 0;
let warnings = 0;

function report(ok, label, detail = '') {
  console.log(`${ok ? '[ĐẠT]' : '[LỖI]'} ${label}`);
  if (!ok) {
    failures += 1;
    if (detail) console.log(`      ${detail}`);
  }
}

function warn(label, detail = '') {
  warnings += 1;
  console.log(`[LƯU Ý] ${label}${detail ? ` — ${detail}` : ''}`);
}

const requiredFiles = [
  'index.html',
  'js/bootstrap.js',
  'js/legacy.js',
  'js/features/celebration.js',
  'views/auth.html',
  'views/admin.html',
  'views/guest.html',
  'views/leaderboard.html',
  'css/variables.css',
  'css/base.css',
  'css/layout.css',
  'css/components.css',
  'css/features.css',
  'css/animations.css',
  'css/polish.css',
  'css/celebration.css',
];

for (const file of requiredFiles) {
  report(fs.existsSync(path.join(root, file)), `Tồn tại ${file}`);
}

const index = read('index.html');
const bootstrap = read('js/bootstrap.js');
const legacy = read('js/legacy.js');

report(
  /<script\b[^>]*type=["']module["'][^>]*src=["']js\/bootstrap\.js["']/.test(index) ||
    /<script\b[^>]*src=["']js\/bootstrap\.js["'][^>]*type=["']module["']/.test(index),
  'index.html nạp bootstrap.js dạng ES Module'
);

const expectedViews = [
  ['auth', 'views/auth.html', 'authScreen'],
  ['admin', 'views/admin.html', 'adminScreen'],
  ['guest', 'views/guest.html', 'guestScreen'],
  ['leaderboard', 'views/leaderboard.html', 'leaderboardScreen'],
];

for (const [slot, file, rootId] of expectedViews) {
  report(index.includes(`data-view-slot="${slot}"`), `Có slot ${slot} trong index.html`);
  const html = read(file).trim();
  const firstTag = html.match(/^<([a-z][a-z0-9-]*)\b([^>]*)>/i);
  const hasExpectedRoot = firstTag && new RegExp(`\\bid=["']${rootId}["']`).test(firstTag[2]);
  report(Boolean(hasExpectedRoot), `${file} có phần tử gốc id="${rootId}"`);
}

report(
  expectedViews.every(([, file]) => bootstrap.includes(file)) &&
    bootstrap.includes('import("./legacy.js")') &&
    bootstrap.includes('import("./features/celebration.js")'),
  'bootstrap tải đủ 4 view trước khi import gameplay và celebration'
);

// Verify referenced local CSS/JS/favicon resources in the shell.
const localRefs = [...index.matchAll(/\b(?:href|src)=["']([^"']+)["']/g)]
  .map((match) => match[1])
  .filter((value) => !/^(?:https?:|data:|#|mailto:|javascript:)/i.test(value));
const missingRefs = localRefs.filter((ref) => !fs.existsSync(path.join(root, ref)));
report(missingRefs.length === 0, 'Các tài nguyên cục bộ được index.html tham chiếu đều tồn tại', missingRefs.join(', '));

// Collect IDs from shell and view fragments and check uniqueness.
const markupFiles = ['index.html', ...expectedViews.map(([, file]) => file)];
const idOwners = new Map();
for (const file of markupFiles) {
  const html = read(file);
  for (const match of html.matchAll(/\bid=["']([^"']+)["']/g)) {
    const id = match[1];
    const owners = idOwners.get(id) || [];
    owners.push(file);
    idOwners.set(id, owners);
  }
}
const duplicateIds = [...idOwners.entries()].filter(([, owners]) => owners.length > 1);
report(
  duplicateIds.length === 0,
  'Không có ID HTML bị trùng giữa shell và các view',
  duplicateIds.map(([id, owners]) => `${id}: ${owners.join(', ')}`).join('; ')
);

// Confirm static getElementById lookups in the legacy game module have markup.
const legacyIds = [...legacy.matchAll(/getElementById\(['"]([^'"]+)['"]\)/g)].map((match) => match[1]);
const missingIds = [...new Set(legacyIds)].filter((id) => !idOwners.has(id));
report(
  missingIds.length === 0,
  'Các ID tĩnh mà legacy.js truy cập đều có trong HTML',
  missingIds.join(', ')
);

report(
  legacy.includes('Object.assign(window, {') && legacy.includes('[3.0:BRIDGE] BEGIN'),
  'Cầu nối window cho onclick/onsubmit/onchange vẫn tồn tại'
);

if (!fs.existsSync(path.join(root, 'assets/emojis'))) {
  warn('Chưa có assets/emojis', 'Emoji sẽ dùng ký tự Unicode dự phòng cho đến khi chép ảnh .webp vào');
}

console.log(`\nKết quả: ${failures} lỗi, ${warnings} lưu ý.`);
process.exit(failures ? 1 : 0);
