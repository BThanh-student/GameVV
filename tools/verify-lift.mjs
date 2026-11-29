#!/usr/bin/env node
/**
 * tools/verify-lift.mjs — đối chiếu Bước 3.0 (lift-and-shift) với file gốc.
 *
 * Cách dùng (từ thư mục gốc dự án, cần Node 18+):
 *     node tools/verify-lift.mjs                      # đọc legacy/index.original.html
 *     node tools/verify-lift.mjs đường/dẫn/file.html  # hoặc chỉ định file gốc
 *
 * Kiểm tra 4 thứ, in [ĐẠT] / [LỆCH] cho từng mục:
 *   1. <head>      : giống bản gốc (trừ <style> được thay bằng 4 thẻ <link>).
 *   2. CSS         : tập hợp các khối luật CSS của 4 file css/ trùng khớp với <style> gốc
 *                    (không phụ thuộc thứ tự, bỏ qua comment và khoảng trắng).
 *   3. Markup <body>: giống bản gốc đến từng ký tự (bỏ qua khoảng trắng thừa).
 *   4. JavaScript  : js/legacy.js sau khi gỡ 3 vùng "[3.0:HEADER|L5|BRIDGE]" và đặt lại đoạn
 *                    switchAuthTab nguyên bản thì phải trùng khớp với <script> gốc
 *                    (bỏ qua thụt lề và dòng trống). Nếu lệch, in các dòng khác nhau.
 *
 * Thoát với mã 0 nếu cả 4 đạt, 1 nếu có lệch, 2 nếu thiếu file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const originalPath = path.resolve(process.argv[2] || path.join(root, 'legacy', 'index.original.html'));

const read = (p) => fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

if (!fs.existsSync(originalPath)) {
  console.error(`Không thấy file gốc: ${originalPath}`);
  console.error('Hãy chép file index.html cũ của bạn vào legacy/index.original.html (không sửa gì) rồi chạy lại.');
  process.exit(2);
}

// Đoạn switchAuthTab NGUYÊN BẢN của bản gốc (vùng [3.0:L5] được gỡ và thay bằng đoạn này trước khi so sánh).
const ORIGINAL_SWITCH_AUTH_TAB = `
function switchAuthTab(tab) {
  document.getElementById('tabLogin').classList.toggle('active', tab === 'login');
  document.getElementById('tabRegister').classList.toggle('active', tab === 'register');
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('registerForm').classList.toggle('hidden', tab !== 'register');
  if (tab === 'register') renderAvatarPicker('regAvatarPicker', selectedRegAvatar, (url) => {
    selectedRegAvatar = url;
    renderAvatarPicker('regAvatarPicker', selectedRegAvatar, arguments.callee);
  });
}
`;

const orig = read(originalPath);
const next = read(path.join(root, 'index.html'));
const cssFiles = ['base', 'layout', 'components', 'features'].map((n) => read(path.join(root, 'css', `${n}.css`)));
const legacyJs = read(path.join(root, 'js', 'legacy.js'));

const styleMatch = orig.match(/<style>([\s\S]*?)<\/style>/);
const scriptMatch = orig.match(/<script>([\s\S]*?)<\/script>/);
if (!styleMatch || !scriptMatch || orig.indexOf('<body>') < 0) {
  console.error('File gốc không có đủ <style>, <script> nội tuyến và <body> như dự kiến.');
  process.exit(2);
}

let failed = 0;
const report = (ok, label, detail) => {
  console.log(`${ok ? '[ĐẠT] ' : '[LỆCH]'} ${label}`);
  if (!ok) {
    failed++;
    if (detail) console.log(detail);
  }
};

const ws = (s) => s.replace(/\s+/g, ' ').trim();

function firstDiff(a, b) {
  const n = Math.min(a.length, b.length);
  let i = 0;
  while (i < n && a[i] === b[i]) i++;
  const cut = (s) => s.slice(Math.max(0, i - 40), i + 60);
  return `    vị trí ${i}\n    gốc: …${cut(a)}\n    mới: …${cut(b)}`;
}

// 1. HEAD ------------------------------------------------------------------------------------------
{
  const origHead = orig.slice(0, orig.indexOf('<body>')).replace(styleMatch[0], '');
  const nextHead = next
    .slice(0, next.indexOf('<body>'))
    .replace(/<link rel="stylesheet" href="css\/[a-z]+\.css"\s*\/?>/g, '');
  const a = ws(origHead);
  const b = ws(nextHead);
  report(a === b, '<head> giống bản gốc (trừ <style> → 4 thẻ <link>)', firstDiff(a, b));
  const links = (next.match(/<link rel="stylesheet" href="css\/[a-z]+\.css"/g) || []).length;
  report(links === 4, 'index.html nạp đủ 4 file CSS', `    tìm thấy ${links} thẻ <link>, cần 4`);
}

// 2. CSS -------------------------------------------------------------------------------------------
{
  const normCss = (s) => s
    .replace(/\s+/g, ' ')
    .replace(/\s*([{};:,])\s*/g, '$1')
    .replace(/;}/g, '}')
    .trim();
  const blocks = (css) => {
    css = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const out = [];
    let depth = 0;
    let start = 0;
    for (let i = 0; i < css.length; i++) {
      if (css[i] === '{') depth++;
      else if (css[i] === '}') {
        depth--;
        if (depth === 0) {
          out.push(normCss(css.slice(start, i + 1)));
          start = i + 1;
        }
      }
    }
    return out;
  };
  const count = (arr) => arr.reduce((m, x) => m.set(x, (m.get(x) || 0) + 1), new Map());
  const A = count(blocks(styleMatch[1]));
  const B = count(blocks(cssFiles.join('\n')));
  const missing = [];
  const extra = [];
  for (const [k, v] of A) if ((B.get(k) || 0) < v) missing.push(k);
  for (const [k, v] of B) if ((A.get(k) || 0) < v) extra.push(k);
  const total = [...A.values()].reduce((x, y) => x + y, 0);
  report(
    !missing.length && !extra.length,
    `CSS: ${total} khối luật trùng khớp giữa <style> gốc và 4 file css/`,
    [
      ...missing.map((k) => `    THIẾU trong css/: ${k.slice(0, 110)}`),
      ...extra.map((k) => `    THỪA trong css/: ${k.slice(0, 110)}`)
    ].join('\n')
  );
}

// 3. BODY ------------------------------------------------------------------------------------------
{
  const moduleTag = '<script type="module" src="js/legacy.js"></script>';
  const origBody = orig.slice(orig.indexOf('<body>'), orig.indexOf(scriptMatch[0]));
  const nextBody = next.slice(next.indexOf('<body>'), next.indexOf(moduleTag));
  const a = ws(origBody);
  const b = ws(nextBody);
  report(next.includes(moduleTag), 'index.html nạp js/legacy.js dạng module', '    thiếu thẻ <script type="module" src="js/legacy.js">');
  report(a === b, 'Markup <body> giống bản gốc', firstDiff(a, b));
}

// 4. JAVASCRIPT ------------------------------------------------------------------------------------
{
  const region = (name) => new RegExp(`^[ \\t]*// \\[3\\.0:${name}\\] BEGIN[\\s\\S]*?// \\[3\\.0:${name}\\] END[ \\t]*\\n?`, 'm');
  let js = legacyJs;
  const problems = [];
  for (const name of ['HEADER', 'L5', 'BRIDGE']) {
    if (!region(name).test(js)) {
      problems.push(`    thiếu vùng [3.0:${name}] trong js/legacy.js`);
      continue;
    }
    js = js.replace(region(name), () => (name === 'L5' ? `${ORIGINAL_SWITCH_AUTH_TAB}\n` : ''));
  }
  const lines = (s) => s.split('\n').map((l) => l.trim()).filter(Boolean);
  const A = lines(scriptMatch[1]);
  const B = lines(js);

  // So sánh theo LCS để chỉ ra đúng các dòng lệch
  const n = A.length;
  const m = B.length;
  const W = m + 1;
  const dp = new Uint16Array((n + 1) * W);
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      dp[i * W + j] = A[i] === B[j] ? dp[(i + 1) * W + j + 1] + 1 : Math.max(dp[(i + 1) * W + j], dp[i * W + j + 1]);
    }
  }
  const hunks = [];
  let i = 0;
  let j = 0;
  let cur = null;
  const flush = () => { if (cur) { hunks.push(cur); cur = null; } };
  while (i < n || j < m) {
    if (i < n && j < m && A[i] === B[j]) { flush(); i++; j++; continue; }
    cur = cur || { aLine: i + 1, bLine: j + 1, minus: [], plus: [] };
    if (j >= m || (i < n && dp[(i + 1) * W + j] >= dp[i * W + j + 1])) cur.minus.push(A[i++]);
    else cur.plus.push(B[j++]);
  }
  flush();

  const detail = [
    ...problems,
    ...hunks.slice(0, 8).map((h) =>
      `    @@ dòng gốc ~${h.aLine} / dòng mới ~${h.bLine} @@\n` +
      h.minus.slice(0, 6).map((l) => `    - ${l.slice(0, 110)}`).join('\n') +
      (h.minus.length ? '\n' : '') +
      h.plus.slice(0, 6).map((l) => `    + ${l.slice(0, 110)}`).join('\n')
    ),
    hunks.length > 8 ? `    … còn ${hunks.length - 8} vùng lệch khác` : ''
  ].filter(Boolean).join('\n');
  report(!problems.length && !hunks.length, `JavaScript: ${A.length} dòng mã trùng khớp (ngoài 3 vùng [3.0])`, detail);
}

console.log(failed ? `\nCó ${failed} mục lệch — gửi mình phần [LỆCH] ở trên để xử lý.` : '\nTất cả đạt: Bước 3.0 chỉ khác bản gốc đúng 3 vùng đã đánh dấu.');
process.exit(failed ? 1 : 0);
