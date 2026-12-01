#!/usr/bin/env node
/**
 * tools/verify-lift.mjs — đối chiếu Bước 3.0 (lift-and-shift) với file gốc.
 *
 * Cách dùng:
 *   node tools/verify-lift.mjs
 *   node tools/verify-lift.mjs legacy/index.original.html
 *
 * Kiểm tra:
 *   1. <head>: giống gốc, trừ <style> được thay bằng CSS links.
 *   2. CSS gốc: các khối CSS gốc phải còn nguyên trong css/base|layout|components|features.
 *   3. Markup <body>: giống bản gốc.
 *   4. JavaScript: js/legacy.js phải khớp script gốc, trừ 3 vùng [3.0].
 *
 * File nâng cấp UI được phép tồn tại:
 *   - css/polish.css
 *   - css/celebration.css
 *   - js/features/celebration.js
 *
 * Tool không kiểm tra các file nâng cấp này khớp bản gốc,
 * vì chúng là lớp UI additive, không được thay đổi logic gốc.
 */

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  '..'
);

const originalPath = path.resolve(
  process.argv[2] ||
  path.join(root, 'legacy', 'index.original.html')
);

const read = (p) =>
  fs.readFileSync(p, 'utf8').replace(/\r\n/g, '\n');

if (!fs.existsSync(originalPath)) {
  console.error(`Không thấy file gốc: ${originalPath}`);
  console.error(
    'Hãy chép file index.html cũ vào legacy/index.original.html rồi chạy lại.'
  );
  process.exit(2);
}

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

const coreCssFiles = ['base', 'layout', 'components', 'features']
  .map((name) => read(path.join(root, 'css', `${name}.css`)));

const upgradeCssFiles = ['polish', 'celebration']
  .filter((name) =>
    fs.existsSync(path.join(root, 'css', `${name}.css`))
  )
  .map((name) => read(path.join(root, 'css', `${name}.css`)));

const legacyJs = read(path.join(root, 'js', 'legacy.js'));

const styleMatch = orig.match(/<style>([\s\S]*?)<\/style>/);
const scriptMatch = orig.match(/<script>([\s\S]*?)<\/script>/);

if (!styleMatch || !scriptMatch || !orig.includes('<body>')) {
  console.error(
    'File gốc không có đủ <style>, <script> nội tuyến và <body>.'
  );
  process.exit(2);
}

let failed = 0;

const report = (ok, label, detail = '') => {
  console.log(`${ok ? '[ĐẠT]' : '[LỆCH]'} ${label}`);

  if (!ok) {
    failed += 1;

    if (detail) {
      console.log(detail);
    }
  }
};

const ws = (value) =>
  value
    .replace(/\s+/g, ' ')
    .trim();

function firstDiff(original, current) {
  const length = Math.min(original.length, current.length);
  let index = 0;

  while (index < length && original[index] === current[index]) {
    index += 1;
  }

  const slice = (value) =>
    value.slice(Math.max(0, index - 40), index + 60);

  return [
    `    vị trí ${index}`,
    `    gốc: …${slice(original)}`,
    `    mới: …${slice(current)}`
  ].join('\n');
}

/* ---------------------------------------------------------
   1. HEAD
   --------------------------------------------------------- */

{
  const originalHead = orig
    .slice(0, orig.indexOf('<body>'))
    .replace(styleMatch[0], '');

  const nextHead = next
    .slice(0, next.indexOf('<body>'))
    .replace(
      /<link rel="stylesheet" href="css\/[a-z]+\.css"\s*\/?>/g,
      ''
    );

  report(
    ws(originalHead) === ws(nextHead),
    '<head> giống bản gốc (trừ <style> → các thẻ <link> CSS)',
    firstDiff(ws(originalHead), ws(nextHead))
  );

  const coreLinks = (
    next.match(
      /<link rel="stylesheet" href="css\/(?:base|layout|components|features)\.css"/g
    ) || []
  ).length;

  report(
    coreLinks === 4,
    'index.html nạp đủ 4 file CSS lift-and-shift',
    `    tìm thấy ${coreLinks}/4: base, layout, components, features`
  );

  const upgradeLinks = (
    next.match(
      /<link rel="stylesheet" href="css\/(?:polish|celebration)\.css"/g
    ) || []
  ).length;

  console.log(
    `[INFO] CSS nâng cấp UI: ${upgradeLinks} file (polish/celebration).`
  );
}

/* ---------------------------------------------------------
   2. CSS GỐC
   --------------------------------------------------------- */

{
  const normalizeCss = (value) =>
    value
      .replace(/\s+/g, ' ')
      .replace(/\s*([{};:,])\s*/g, '$1')
      .replace(/;}/g, '}')
      .trim();

  const extractBlocks = (css) => {
    const noComments = css.replace(/\/\*[\s\S]*?\*\//g, '');
    const blocks = [];

    let depth = 0;
    let start = 0;

    for (let index = 0; index < noComments.length; index += 1) {
      const character = noComments[index];

      if (character === '{') {
        depth += 1;
      } else if (character === '}') {
        depth -= 1;

        if (depth === 0) {
          blocks.push(
            normalizeCss(noComments.slice(start, index + 1))
          );

          start = index + 1;
        }
      }
    }

    return blocks;
  };

  const countBlocks = (blocks) =>
    blocks.reduce((map, block) => {
      map.set(block, (map.get(block) || 0) + 1);
      return map;
    }, new Map());

  const originalBlocks = countBlocks(
    extractBlocks(styleMatch[1])
  );

  const currentCoreBlocks = countBlocks(
    extractBlocks(coreCssFiles.join('\n'))
  );

  const missing = [];
  const extra = [];

  for (const [block, count] of originalBlocks) {
    if ((currentCoreBlocks.get(block) || 0) < count) {
      missing.push(block);
    }
  }

  for (const [block, count] of currentCoreBlocks) {
    if ((originalBlocks.get(block) || 0) < count) {
      extra.push(block);
    }
  }

  const total = [...originalBlocks.values()]
    .reduce((sum, count) => sum + count, 0);

  report(
    missing.length === 0 && extra.length === 0,
    `CSS gốc: ${total} khối luật trùng khớp giữa <style> gốc và 4 file CSS lift-and-shift`,
    [
      ...missing.map(
        (block) => `    THIẾU trong css/: ${block.slice(0, 110)}`
      ),
      ...extra.map(
        (block) => `    THỪA trong css/: ${block.slice(0, 110)}`
      )
    ].join('\n')
  );

  if (upgradeCssFiles.length) {
    console.log(
      `[INFO] Đã bỏ qua ${upgradeCssFiles.length} file CSS nâng cấp UI khỏi phép so sánh khớp 1:1.`
    );
  }
}

/* ---------------------------------------------------------
   3. BODY
   --------------------------------------------------------- */

{
  const moduleTag =
    '<script type="module" src="js/legacy.js"></script>';

  const originalBody = orig.slice(
    orig.indexOf('<body>'),
    orig.indexOf(scriptMatch[0])
  );

  const nextBody = next.slice(
    next.indexOf('<body>'),
    next.indexOf(moduleTag)
  );

  report(
    next.includes(moduleTag),
    'index.html nạp js/legacy.js dạng module',
    '    thiếu <script type="module" src="js/legacy.js">'
  );

  report(
    ws(originalBody) === ws(nextBody),
    'Markup <body> giống bản gốc',
    firstDiff(ws(originalBody), ws(nextBody))
  );
}

/* ---------------------------------------------------------
   4. JAVASCRIPT GỐC
   --------------------------------------------------------- */

{
  const region = (name) =>
    new RegExp(
      `^[ \\t]*// \\[3\\.0:${name}\\] BEGIN[\\s\\S]*?// \\[3\\.0:${name}\\] END[ \\t]*\\n?`,
      'm'
    );

  let js = legacyJs;
  const problems = [];

  for (const name of ['HEADER', 'L5', 'BRIDGE']) {
    if (!region(name).test(js)) {
      problems.push(`    thiếu vùng [3.0:${name}] trong js/legacy.js`);
      continue;
    }

    js = js.replace(
      region(name),
      () => (name === 'L5' ? `${ORIGINAL_SWITCH_AUTH_TAB}\n` : '')
    );
  }

  const toLines = (value) =>
    value
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

  const originalLines = toLines(scriptMatch[1]);
  const currentLines = toLines(js);

  const n = originalLines.length;
  const m = currentLines.length;
  const width = m + 1;

  const dp = new Uint16Array((n + 1) * width);

  for (let i = n - 1; i >= 0; i -= 1) {
    for (let j = m - 1; j >= 0; j -= 1) {
      dp[i * width + j] =
        originalLines[i] === currentLines[j]
          ? dp[(i + 1) * width + j + 1] + 1
          : Math.max(
              dp[(i + 1) * width + j],
              dp[i * width + j + 1]
            );
    }
  }

  const hunks = [];
  let i = 0;
  let j = 0;
  let currentHunk = null;

  const flush = () => {
    if (currentHunk) {
      hunks.push(currentHunk);
      currentHunk = null;
    }
  };

  while (i < n || j < m) {
    if (
      i < n &&
      j < m &&
      originalLines[i] === currentLines[j]
    ) {
      flush();
      i += 1;
      j += 1;
      continue;
    }

    currentHunk = currentHunk || {
      originalLine: i + 1,
      currentLine: j + 1,
      removed: [],
      added: []
    };

    if (
      j >= m ||
      (i < n &&
        dp[(i + 1) * width + j] >=
          dp[i * width + j + 1])
    ) {
      currentHunk.removed.push(originalLines[i]);
      i += 1;
    } else {
      currentHunk.added.push(currentLines[j]);
      j += 1;
    }
  }

  flush();

  const detail = [
    ...problems,
    ...hunks.slice(0, 8).map((hunk) =>
      [
        `    @@ dòng gốc ~${hunk.originalLine} / dòng mới ~${hunk.currentLine} @@`,
        hunk.removed
          .slice(0, 6)
          .map((line) => `    - ${line.slice(0, 110)}`)
          .join('\n'),
        hunk.added
          .slice(0, 6)
          .map((line) => `    + ${line.slice(0, 110)}`)
          .join('\n')
      ]
        .filter(Boolean)
        .join('\n')
    ),
    hunks.length > 8
      ? `    … còn ${hunks.length - 8} vùng lệch khác`
      : ''
  ]
    .filter(Boolean)
    .join('\n');

  report(
    problems.length === 0 && hunks.length === 0,
    `JavaScript gốc: ${originalLines.length} dòng mã trùng khớp, ngoài 3 vùng [3.0]`,
    detail
  );
}

/* ---------------------------------------------------------
   5. FILE NÂNG CẤP UI
   --------------------------------------------------------- */

{
  const upgradeFiles = [
    'css/polish.css',
    'css/celebration.css',
    'js/features/celebration.js'
  ];

  const present = upgradeFiles.filter((file) =>
    fs.existsSync(path.join(root, file))
  );

  console.log(
    `[INFO] File nâng cấp UI phát hiện: ${
      present.length ? present.join(', ') : 'chưa có'
    }`
  );
}

console.log(
  failed
    ? `\nCó ${failed} mục lệch — gửi phần [LỆCH] ở trên để xử lý.`
    : '\nBước 3.0 đạt: logic/markup/CSS gốc được bảo toàn; các file UI nâng cấp chỉ là lớp additive.'
);

process.exit(failed ? 1 : 0);
