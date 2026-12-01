/**
 * js/ui/emoji.js
 * Emoji phản ứng ("Cà khịa"): thư viện, thanh nút, bong bóng bay và giới hạn tần suất.
 *
 * Mặc định dùng ký tự emoji gốc, không cần file ảnh.
 * Giới hạn áp dụng riêng cho từng người chơi; người này gửi không khóa người khác.
 */

import { prefersReducedMotion } from './fx.js';

export const USE_EMOJI_IMAGES = false;

// Cấu hình gửi Emoji
export const EMOJI_COOLDOWN_MS = 800;       // Khoảng cách tối thiểu giữa hai lần gửi của cùng một người
export const EMOJI_WINDOW_MS = 10000;       // Cửa sổ trượt 10 giây
export const EMOJI_MAX_PER_WINDOW = 8;      // Tối đa 8 Emoji trong cửa sổ
export const EMOJI_HOST_GAP_MS = 800;       // Host kiểm tra khoảng cách tối thiểu

export const EMOJI_LIBRARY = [
  { id: 'haha', glyph: '😂', label: 'Haha', src: 'assets/emojis/haha.webp' },
  { id: 'fire', glyph: '🔥', label: 'Gắt', src: 'assets/emojis/fire.webp' },
  { id: 'skull', glyph: '💀', label: 'Toang', src: 'assets/emojis/skull.webp' },
  { id: 'cry', glyph: '😭', label: 'Khóc', src: 'assets/emojis/cry.webp' },
  { id: 'clap', glyph: '👏', label: 'Đỉnh', src: 'assets/emojis/clap.webp' },
  { id: 'clown', glyph: '🤡', label: 'Hề', src: 'assets/emojis/clown.webp' }
];

const BY_ID = new Map(EMOJI_LIBRARY.map((item) => [item.id, item]));
const MAX_BUBBLES = 10;

export function isEmojiId(id) {
  return typeof id === 'string' && BY_ID.has(id);
}

/**
 * Bộ giới hạn độc lập cho từng người gửi.
 * tryConsume() trả false nếu vi phạm gap hoặc giới hạn trong cửa sổ trượt.
 */
export function createEmojiLimiter({
  gapMs = EMOJI_COOLDOWN_MS,
  windowMs = EMOJI_WINDOW_MS,
  maxPerWindow = EMOJI_MAX_PER_WINDOW
} = {}) {
  const safeGap = Math.max(0, Number(gapMs) || 0);
  const safeWindow = Math.max(1, Number(windowMs) || EMOJI_WINDOW_MS);
  const safeMax = Math.max(1, Math.floor(Number(maxPerWindow) || EMOJI_MAX_PER_WINDOW));

  let timestamps = [];
  let lastSentAt = 0;

  return {
    tryConsume(now = Date.now()) {
      const currentTime = Number.isFinite(now) ? now : Date.now();

      // Giữ lại các lần gửi còn nằm trong cửa sổ trượt.
      timestamps = timestamps.filter((time) => currentTime - time < safeWindow);

      if (lastSentAt && currentTime - lastSentAt < safeGap) return false;
      if (timestamps.length >= safeMax) return false;

      timestamps.push(currentTime);
      lastSentAt = currentTime;
      return true;
    },

    reset() {
      timestamps = [];
      lastSentAt = 0;
    }
  };
}

function glyphNode(item) {
  const span = document.createElement('span');
  span.className = 'gv-emoji gv-emoji--lg';
  span.textContent = item.glyph;
  return span;
}

function emojiNode(item) {
  if (!USE_EMOJI_IMAGES) return glyphNode(item);

  const img = new Image();
  img.className = 'gv-emoji-img';
  img.alt = '';
  img.decoding = 'async';
  img.addEventListener('error', () => img.replaceWith(glyphNode(item)), { once: true });
  img.src = item.src;
  return img;
}

/* ---------- Thanh nút ---------- */
export function renderEmojiDock(container, onPick) {
  if (!container || container.dataset.ready === '1') return;

  container.dataset.ready = '1';
  container.setAttribute('role', 'group');
  container.setAttribute('aria-label', 'Gửi cảm xúc');

  EMOJI_LIBRARY.forEach((item) => {
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'emoji-btn';
    btn.title = item.label;
    btn.setAttribute('aria-label', 'Gửi cảm xúc ' + item.label);
    btn.appendChild(emojiNode(item));
    btn.addEventListener('click', () => onPick(item.id));
    container.appendChild(btn);
  });
}

/** Thanh chờ hồi chiêu: người chơi thấy rõ vì sao bấm chưa gửi được. */
export function startEmojiCooldown(container, ms = EMOJI_COOLDOWN_MS) {
  const dock = container && container.closest('.emoji-dock');
  if (!dock) return;

  dock.classList.remove('is-cooling');
  void dock.offsetWidth;
  dock.style.setProperty('--cool-ms', ms + 'ms');
  dock.classList.add('is-cooling');

  clearTimeout(dock._coolTimer);
  dock._coolTimer = setTimeout(() => dock.classList.remove('is-cooling'), ms);
}

/* ---------- Bong bóng bay ---------- */
export function spawnEmojiBubble(stage, emojiId, senderName) {
  const item = BY_ID.get(emojiId);
  if (!stage || !item) return;

  while (stage.childElementCount >= MAX_BUBBLES) {
    stage.firstElementChild?.remove();
  }

  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';

  const name = document.createElement('span');
  name.className = 'msg-name';
  name.textContent = String(senderName ?? '').slice(0, 24);
  bubble.append(emojiNode(item), name);

  const canAnimate = typeof bubble.animate === 'function';
  const reduce = prefersReducedMotion();

  if (reduce) {
    bubble.style.bottom = (stage.childElementCount % 7) * 46 + 'px';
  } else {
    bubble.style.right = 8 + Math.floor(Math.random() * 80) + 'px';
  }

  stage.appendChild(bubble);

  if (!canAnimate) {
    setTimeout(() => bubble.remove(), 2600);
    return;
  }

  if (reduce) {
    bubble.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 120, fill: 'both' });
    setTimeout(() => {
      const out = bubble.animate(
        [{ opacity: 1 }, { opacity: 0 }],
        { duration: 200, fill: 'forwards' }
      );
      out.onfinish = () => bubble.remove();
    }, 2200);
    return;
  }

  const rise = Math.max(120, Math.min(260, (stage.clientHeight || 320) - 70));
  const anim = bubble.animate([
    { opacity: 0, transform: 'translateY(10px) scale(0.8)' },
    { opacity: 1, transform: 'translateY(-20px) scale(1)', offset: 0.15 },
    { opacity: 1, transform: `translateY(-${rise}px) scale(1)`, offset: 0.85 },
    { opacity: 0, transform: `translateY(-${rise + 50}px) scale(0.9)` }
  ], { duration: 3200, easing: 'ease-out', fill: 'forwards' });

  anim.onfinish = () => bubble.remove();
}
