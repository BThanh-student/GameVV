/**
 * js/features/celebration.js
 * Hiệu ứng UI độc lập cho GameVV:
 * - Toast (xếp chồng, đọc được bằng trình đọc màn hình)
 * - Confetti nhẹ (tự tắt khi người dùng bật giảm chuyển động)
 * - Thẻ chúc mừng
 * - Màn tổng kết: nút "Nhận phần thưởng" + một sự kiện bất ngờ chỉ chạy 1 lần
 *
 * An toàn với GameVV:
 * - Không đổi room state, không gửi/nhận dữ liệu PeerJS, không đổi điểm/xếp hạng.
 * - Chỉ thêm/xoá node tạm thời.
 * - Mọi truy cập storage đều có try/catch (Safari private mode).
 */

import { storeGet, storeSet } from '../ui/safe.js';
import { prefersReducedMotion } from '../ui/fx.js';

const CELEBRATION_LAYER_ID = 'gv-celebration-layer';
const TOAST_REGION_ID = 'gv-toast-region';
const CONFETTI_LIMIT = 36;

const PRIZE_URL = ['https://www.youtube.com/watch?v=', 'dQw4w9WgXcQ'].join('');
const PRIZE_BUTTON_ID = 'gvRewardButton';
const PRIZE_FLAG = 'gvPrizeSeen';

/* =========================================================
   LAYER CHUNG
   ========================================================= */

function ensureCelebrationLayer() {
  let layer = document.getElementById(CELEBRATION_LAYER_ID);
  if (!layer) {
    layer = document.createElement('div');
    layer.id = CELEBRATION_LAYER_ID;
    layer.className = 'gv-celebration-layer';
    layer.setAttribute('aria-hidden', 'true');
    document.body.appendChild(layer);
  }
  return layer;
}

/* =========================================================
   TOAST
   ========================================================= */

function ensureToastRegion() {
  let region = document.getElementById(TOAST_REGION_ID);
  if (!region) {
    region = document.createElement('div');
    region.id = TOAST_REGION_ID;
    region.className = 'gv-toast-region';
    region.setAttribute('role', 'status');
    region.setAttribute('aria-live', 'polite');
    document.body.appendChild(region);
  }
  return region;
}

export function showToast(message, type = 'info', duration = 2600) {
  if (!message) return;
  const region = ensureToastRegion();
  while (region.childElementCount >= 4) region.firstElementChild.remove();

  const toast = document.createElement('div');
  toast.className = `gv-toast gv-toast--${type}`;
  toast.textContent = message;
  region.appendChild(toast);

  window.setTimeout(() => {
    toast.classList.add('is-leaving');
    window.setTimeout(() => toast.remove(), 220);
  }, duration);
}

/* =========================================================
   REWARD CARD
   ========================================================= */

export function showRewardCard({ title = '', text = '', duration = 3400 } = {}) {
  const layer = ensureCelebrationLayer();

  const card = document.createElement('div');
  card.className = 'gv-reward-card';

  const iconElement = document.createElement('i');
  iconElement.className = 'fa-solid fa-trophy gv-reward-trophy';
  iconElement.setAttribute('aria-hidden', 'true');

  const titleElement = document.createElement('h3');
  titleElement.className = 'gv-reward-title';
  titleElement.textContent = title;

  const textElement = document.createElement('p');
  textElement.className = 'gv-reward-text';
  textElement.textContent = text;

  card.append(iconElement, titleElement, textElement);
  layer.appendChild(card);

  window.setTimeout(() => {
    card.remove();
    if (!layer.childElementCount) layer.remove();
  }, duration);
}

/* =========================================================
   CONFETTI
   ========================================================= */

export function playConfetti(count = 24) {
  if (prefersReducedMotion()) return; // chỉ là trang trí

  const layer = ensureCelebrationLayer();
  const total = Math.min(count, CONFETTI_LIMIT);
  const colors = ['#38bdf8', '#a78bfa', '#fbbf24', '#34d399'];

  for (let index = 0; index < total; index += 1) {
    const piece = document.createElement('span');
    piece.className = 'gv-confetti';
    piece.style.left = `${Math.random() * 100}%`;
    piece.style.setProperty('--gv-x', `${(Math.random() - 0.5) * 180}px`);
    piece.style.setProperty('--gv-rotate', `${360 + Math.random() * 540}deg`);
    piece.style.animationDelay = `${Math.random() * 450}ms`;
    piece.style.background = colors[Math.floor(Math.random() * colors.length)];
    layer.appendChild(piece);
    window.setTimeout(() => piece.remove(), 3400);
  }

  window.setTimeout(() => {
    if (!layer.childElementCount) layer.remove();
  }, 3800);
}

/* =========================================================
   WIN CELEBRATION
   ========================================================= */

export function celebrateWin({
  title = 'Chiến thắng!',
  text = 'Hành trình tuổi 30 đã kết thúc.'
} = {}) {
  playConfetti(28);
  showRewardCard({ title, text });
}

/* =========================================================
   PHẦN THƯỞNG CUỐI GAME
   - Nút "Nhận phần thưởng" hiện ở màn tổng kết cho cả Admin và Guest.
   - Ngoài ra, lần chạm/nhấn đầu tiên sau khi tổng kết sẽ tự mở liên kết đúng 1 lần.
   - Không có dòng chữ nào báo trước nội dung bên trong.
   ========================================================= */

function prizeSeen() {
  return storeGet('session', PRIZE_FLAG) === '1';
}

function openPrize() {
  // window.open phải chạy trực tiếp trong thao tác của người dùng (chạm/nhấn) để khỏi bị chặn popup.
  // Không dùng "noopener" trong tham số vì khi đó trình duyệt luôn trả về null → không biết có mở được không.
  const win = window.open(PRIZE_URL, '_blank');
  if (!win) return false;
  try { win.opener = null; } catch (err) { /* bỏ qua */ }
  storeSet('session', PRIZE_FLAG, '1');
  return true;
}

let prizeArmed = false;

export function armEndSurprise() {
  if (prizeArmed || prizeSeen()) return;
  prizeArmed = true;

  const onGesture = (ev) => {
    const screen = document.getElementById('leaderboardScreen');
    if (!screen || screen.classList.contains('hidden')) return;
    if (ev.type === 'keydown' && ev.key !== 'Enter' && ev.key !== ' ') return;
    // Không cướp thao tác của nút điều khiển Admin ("Quay lại điều khiển") và nút nhận thưởng (tự xử lý click)
    if (ev.target && ev.target.closest && ev.target.closest('#adminLeaderboardActions, #' + PRIZE_BUTTON_ID)) return;
    if (!openPrize()) return; // bị chặn → giữ nguyên, lần chạm sau thử lại
    document.removeEventListener('pointerup', onGesture, true);
    document.removeEventListener('keydown', onGesture, true);
    prizeArmed = false;
  };

  // Chờ bảng xếp hạng hiện xong rồi mới "bắt" thao tác đầu tiên.
  window.setTimeout(() => {
    document.addEventListener('pointerup', onGesture, true);
    document.addEventListener('keydown', onGesture, true);
  }, 1200);
}

function initPrizeButton() {
  const button = document.getElementById(PRIZE_BUTTON_ID);
  if (!button) return;

  button.addEventListener('click', () => {
    if (prizeSeen()) {
      showToast('Phần thưởng đã được nhận rồi.', 'info');
      return;
    }
    if (!openPrize()) {
      showToast('Không mở được cửa sổ mới. Hãy cho phép cửa sổ bật lên cho trang này rồi thử lại.', 'warning', 5000);
    }
  });
}

/* =========================================================
   PUBLIC API
   ========================================================= */

window.GVCelebrate = {
  toast: showToast,
  reward: showRewardCard,
  confetti: playConfetti,
  celebrateWin
};

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initPrizeButton, { once: true });
} else {
  initPrizeButton();
}
