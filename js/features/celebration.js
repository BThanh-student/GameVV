/**
 * js/features/celebration.js
 * Hiệu ứng UI độc lập cho GameVV:
 * - Toast notification
 * - Confetti nhẹ
 * - Reward card
 * - Rickroll Easter Egg
 *
 * An toàn với GameVV:
 * - Không thay đổi room state.
 * - Không gửi/nhận dữ liệu PeerJS.
 * - Không thay đổi scoring hay luật chơi.
 * - Không thay đổi bảng xếp hạng.
 * - Chỉ thêm/xoá node tạm thời.
 * - Rickroll chỉ mở khi Admin bấm nút trực tiếp.
 */

const CELEBRATION_LAYER_ID = "gv-celebration-layer";
const CONFETTI_LIMIT = 36;

const RICKROLL_URL = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
const RICKROLL_BUTTON_ID = "gvRewardButton";
const RICKROLL_OPENED_FLAG = "gvRickrollOpened";


/* =========================================================
   LAYER CHUNG
   ========================================================= */

function ensureCelebrationLayer() {
  let layer = document.getElementById(CELEBRATION_LAYER_ID);

  if (!layer) {
    layer = document.createElement("div");
    layer.id = CELEBRATION_LAYER_ID;
    layer.className = "gv-celebration-layer";
    layer.setAttribute("aria-hidden", "true");

    document.body.appendChild(layer);
  }

  return layer;
}


/* =========================================================
   TOAST
   ========================================================= */

export function showToast(message, type = "info", duration = 2600) {
  if (!message) return;

  const toast = document.createElement("div");
  toast.className = `gv-toast gv-toast-${type}`;
  toast.textContent = message;

  document.body.appendChild(toast);

  window.setTimeout(() => {
    toast.classList.add("gv-toast-out");

    window.setTimeout(() => {
      toast.remove();
    }, 220);
  }, duration);
}


/* =========================================================
   REWARD CARD
   ========================================================= */

export function showRewardCard({
  title = "",
  text = "",
  duration = 3400
} = {}) {
  const layer = ensureCelebrationLayer();

  const card = document.createElement("div");
  card.className = "gv-reward-card";

  const titleElement = document.createElement("h3");
  titleElement.className = "gv-reward-title";
  titleElement.textContent = title;

  const textElement = document.createElement("p");
  textElement.className = "gv-reward-text";
  textElement.textContent = text;

  card.append(titleElement, textElement);
  layer.appendChild(card);

  window.setTimeout(() => {
    card.remove();

    if (!layer.childElementCount) {
      layer.remove();
    }
  }, duration);
}


/* =========================================================
   CONFETTI
   ========================================================= */

export function playConfetti(count = 24) {
  const layer = ensureCelebrationLayer();
  const total = Math.min(count, CONFETTI_LIMIT);

  const colors = [
    "#38bdf8",
    "#a855f7",
    "#fbbf24",
    "#34d399"
  ];

  for (let index = 0; index < total; index += 1) {
    const piece = document.createElement("span");
    piece.className = "gv-confetti";

    piece.style.left = `${Math.random() * 100}%`;
    piece.style.setProperty(
      "--gv-x",
      `${(Math.random() - 0.5) * 180}px`
    );

    piece.style.setProperty(
      "--gv-rotate",
      `${360 + Math.random() * 540}deg`
    );

    piece.style.animationDelay = `${Math.random() * 450}ms`;
    piece.style.background = colors[
      Math.floor(Math.random() * colors.length)
    ];

    layer.appendChild(piece);

    window.setTimeout(() => piece.remove(), 3400);
  }

  window.setTimeout(() => {
    if (!layer.childElementCount) {
      layer.remove();
    }
  }, 3800);
}


/* =========================================================
   WIN CELEBRATION
   ========================================================= */

export function celebrateWin({
  title = "Chiến thắng!",
  text = "Hành trình tuổi 30 đã kết thúc."
} = {}) {
  playConfetti(28);

  showRewardCard({
    title,
    text
  });
}


/* =========================================================
   RICKROLL EASTER EGG
   ========================================================= */

function isRickrollAlreadyOpened() {
  return sessionStorage.getItem(RICKROLL_OPENED_FLAG) === "true";
}

function markRickrollAsOpened() {
  sessionStorage.setItem(RICKROLL_OPENED_FLAG, "true");
}

function showRickrollFallbackLink() {
  const rewardButton = document.getElementById(RICKROLL_BUTTON_ID);

  if (!rewardButton) return;

  const existingLink = rewardButton.nextElementSibling;

  if (
    existingLink &&
    existingLink.classList.contains("gv-reward-fallback-link")
  ) {
    return;
  }

  const fallbackLink = document.createElement("a");

  fallbackLink.href = RICKROLL_URL;
  fallbackLink.target = "_blank";
  fallbackLink.rel = "noopener noreferrer";
  fallbackLink.className = "gv-reward-fallback-link";
  fallbackLink.textContent = "🎬 Mở video trên YouTube";
  fallbackLink.setAttribute("aria-label", "Mở video Rick Astley trên YouTube");


  rewardButton.insertAdjacentElement("afterend", fallbackLink);
}

function openRickroll() {
  /**
   * window.open phải được gọi trực tiếp trong user gesture
   * để giảm khả năng bị trình duyệt chặn popup.
   */
  // Không truyền feature "noopener" ở đây vì window.open() sẽ trả về null
  // ngay cả khi tab đã mở thành công. Mở trực tiếp trong click handler,
  // sau đó tách opener để tab YouTube không điều khiển được trang GameVV.
  const popup = window.open(RICKROLL_URL, "_blank");

  if (popup) {
    try {
      popup.opener = null;
    } catch (error) {
      console.warn("Không thể tách window.opener:", error);
    }

    markRickrollAsOpened();

    showToast(
      "PHẦN THƯỞNG ĐẶC BIỆT ĐÃ ĐƯỢC MỞ KHÓA!",
      "success"
    );

    return;
  }

  showToast(
    "Trình duyệt đã chặn cửa sổ mới. Hãy bấm liên kết YouTube để nhận thưởng.",
    "warning",
    6000
  );

  showRickrollFallbackLink();
}

function initRickrollEasterEgg() {
  const rewardButton = document.getElementById(RICKROLL_BUTTON_ID);

  if (!rewardButton) return;

  rewardButton.addEventListener("click", () => {
    if (isRickrollAlreadyOpened()) {
      showToast(
        "Phần thưởng đặc biệt đã được mở trước đó.",
        "info"
      );

      return;
    }

    openRickroll();
  });
}


/* =========================================================
   PUBLIC API
   ========================================================= */

window.GVCelebrate = {
  toast: showToast,
  reward: showRewardCard,
  confetti: playConfetti,
  celebrateWin,
  openRickroll
};


/* =========================================================
   INIT
   ========================================================= */

if (document.readyState === "loading") {
  document.addEventListener(
    "DOMContentLoaded",
    initRickrollEasterEgg,
    { once: true }
  );
} else {
  initRickrollEasterEgg();
}