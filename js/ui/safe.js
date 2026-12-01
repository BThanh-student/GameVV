/**
 * js/ui/safe.js
 * Tiện ích an toàn dùng chung: escape HTML, kiểm tra ảnh avatar,
 * storage có fallback (Safari private mode có thể ném lỗi), validate dữ liệu mạng.
 */

const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

export function escapeHTML(value) {
  return String(value ?? '').replace(/[&<>"']/g, (ch) => ESC[ch]);
}

/* ---------- Ảnh avatar: chỉ nhận data:image/... ---------- */

const SAFE_IMG = /^data:image\/(?:png|jpe?g|webp|gif|svg\+xml)[;,]/i;
const MAX_IMG_LEN = 120000;

export function safeImgSrc(src, fallback = '') {
  if (typeof src !== 'string' || src.length > MAX_IMG_LEN || !SAFE_IMG.test(src)) return fallback;
  return src;
}

/** Dùng khi chèn vào thuộc tính HTML: vừa kiểm tra vừa escape. */
export function imgAttr(src, fallback = '') {
  return escapeHTML(safeImgSrc(src, fallback));
}

/* ---------- Chuỗi & số ---------- */

export function cleanText(value, max = 40) {
  return String(value ?? '').replace(/[\u0000-\u001F\u007F]/g, '').trim().slice(0, max);
}

const RESERVED_KEYS = new Set(['__proto__', 'constructor', 'prototype', 'hasOwnProperty', 'toString', 'valueOf']);

export function isValidUsername(value) {
  return typeof value === 'string'
    && value.length >= 1
    && value.length <= 32
    && !/[\u0000-\u001F\u007F]/.test(value)
    && !RESERVED_KEYS.has(value);
}

export function clampInt(value, min, max, fallback) {
  const n = parseInt(value, 10);
  if (!Number.isFinite(n)) return fallback;
  return Math.min(max, Math.max(min, n));
}

/* ---------- Storage: luôn có fallback trong RAM ---------- */

const memory = new Map();

function area(kind) {
  try {
    return kind === 'session' ? window.sessionStorage : window.localStorage;
  } catch (err) {
    return null;
  }
}

export function storeGet(kind, key) {
  try {
    const a = area(kind);
    const value = a ? a.getItem(key) : null;
    if (value !== null) return value;
  } catch (err) { /* dùng bộ nhớ tạm */ }
  return memory.has(kind + ':' + key) ? memory.get(kind + ':' + key) : null;
}

export function storeSet(kind, key, value) {
  memory.set(kind + ':' + key, value);
  try {
    const a = area(kind);
    if (a) a.setItem(key, value);
  } catch (err) { /* đã lưu ở bộ nhớ tạm */ }
}

export function storeRemove(kind, key) {
  memory.delete(kind + ':' + key);
  try {
    const a = area(kind);
    if (a) a.removeItem(key);
  } catch (err) { /* bỏ qua */ }
}

export function safeParse(raw, fallback) {
  if (!raw) return fallback;
  try {
    const value = JSON.parse(raw);
    return value ?? fallback;
  } catch (err) {
    return fallback;
  }
}
