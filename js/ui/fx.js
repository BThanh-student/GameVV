/**
 * js/ui/fx.js
 * Chuyển động có chủ đích (Web Animations API) + render DOM không gây nháy.
 *
 * - Chỉ animate transform/opacity.
 * - Mọi hiệu ứng trang trí đều tắt khi người dùng bật prefers-reduced-motion.
 * - Thông tin quan trọng (điểm, trạng thái) không bao giờ phụ thuộc vào animation.
 */

export const EASE_OUT = 'cubic-bezier(0.2, 0.8, 0.2, 1)';

export function prefersReducedMotion() {
  return typeof window.matchMedia === 'function'
    && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** Chạy animation nếu được phép; trả về null khi bị tắt/không hỗ trợ. */
export function motion(el, keyframes, options) {
  if (!el || prefersReducedMotion() || typeof el.animate !== 'function') return null;
  return el.animate(keyframes, options);
}

/* ---------- Render không nháy ---------- */

const lastHTML = new WeakMap();

/** Chỉ ghi innerHTML khi nội dung thật sự đổi → không mất focus/hover, không chạy lại animation. */
export function setHTMLIfChanged(el, html) {
  if (!el || lastHTML.get(el) === html) return false;
  lastHTML.set(el, html);
  el.innerHTML = html;
  return true;
}

export function setTextIfChanged(el, text) {
  if (el && el.textContent !== text) el.textContent = text;
}

export function setImgIfChanged(el, src) {
  if (el && el.getAttribute('src') !== src) el.setAttribute('src', src);
}

/* ---------- Danh sách có key + FLIP (bảng xếp hạng) ---------- */

/**
 * items: [{ key, html, className }]
 * - Hàng mới: trượt vào nhẹ.
 * - Hàng đổi vị trí: FLIP (transform) để người chơi thấy ai vượt ai.
 */
export function reconcileList(container, items, { tag = 'div', role = 'listitem' } = {}) {
  if (!container) return;

  const existing = new Map();
  const before = new Map();
  Array.from(container.children).forEach((child) => {
    const key = child.dataset ? child.dataset.key : undefined;
    if (key === undefined) {
      child.remove();
      return;
    }
    existing.set(key, child);
    before.set(key, child.getBoundingClientRect().top);
  });

  const wanted = new Set(items.map((item) => item.key));
  existing.forEach((node, key) => {
    if (!wanted.has(key)) {
      node.remove();
      existing.delete(key);
    }
  });

  const created = new Set();
  items.forEach((item, index) => {
    let node = existing.get(item.key);
    if (!node) {
      node = document.createElement(tag);
      node.dataset.key = item.key;
      node.setAttribute('role', role);
      created.add(node);
    }
    if (node.dataset.sig !== item.html) {
      node.innerHTML = item.html;
      node.dataset.sig = item.html;
    }
    if (node.className !== item.className) node.className = item.className;
    const current = container.children[index];
    if (current !== node) container.insertBefore(node, current || null);
  });

  if (prefersReducedMotion() || typeof container.animate !== 'function') return;

  const nodes = Array.from(container.children);
  const after = nodes.map((node) => node.getBoundingClientRect().top);
  nodes.forEach((node, i) => {
    if (created.has(node)) {
      node.animate(
        [{ opacity: 0, transform: 'translateX(-8px)' }, { opacity: 1, transform: 'none' }],
        { duration: 220, easing: EASE_OUT, fill: 'backwards' }
      );
      return;
    }
    const oldTop = before.get(node.dataset.key);
    const delta = oldTop === undefined ? 0 : oldTop - after[i];
    if (Math.abs(delta) >= 1) {
      node.animate(
        [{ transform: `translateY(${delta}px)` }, { transform: 'none' }],
        { duration: 380, easing: EASE_OUT }
      );
    }
  });
}

/* ---------- Chỉ số: số nhảy + chip +/- ---------- */

export function popValue(el) {
  motion(el, [{ transform: 'scale(1)' }, { transform: 'scale(1.3)' }, { transform: 'scale(1)' }],
    { duration: 360, easing: EASE_OUT });
}

/** Chip +15 / -20 nổi lên từ thanh chỉ số rồi mờ dần (chỉ transform + opacity). */
export function showDelta(host, amount) {
  if (!host || !amount) return;
  const chip = document.createElement('span');
  chip.className = 'stat-delta ' + (amount > 0 ? 'is-up' : 'is-down');
  chip.textContent = (amount > 0 ? '+' : '') + amount;
  chip.setAttribute('aria-hidden', 'true');
  host.appendChild(chip);

  const anim = motion(chip,
    [{ opacity: 0, transform: 'translateY(6px)' },
      { opacity: 1, transform: 'translateY(-4px)', offset: 0.25 },
      { opacity: 1, transform: 'translateY(-12px)', offset: 0.75 },
      { opacity: 0, transform: 'translateY(-18px)' }],
    { duration: 1100, easing: 'ease-out', fill: 'forwards' });
  if (anim) anim.onfinish = () => chip.remove();
  else setTimeout(() => chip.remove(), 1400);
}

/** Hiện lần lượt các hàng bảng tổng kết (chạy 1 lần khi mở màn tổng kết). */
export function revealRows(rows) {
  Array.from(rows).forEach((row, i) => {
    motion(row,
      [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }],
      { duration: 320, delay: Math.min(i, 10) * 70, easing: EASE_OUT, fill: 'backwards' });
  });
}
