// [3.0:HEADER] BEGIN
/**
 * js/legacy.js — Bước 3.0 (lift-and-shift)
 *
 * Toàn bộ JavaScript của bản gốc, chuyển nguyên văn thành một ES module.
 * Chỉ có 2 thay đổi so với bản gốc (mỗi vùng được đánh dấu "[3.0:...] BEGIN/END"):
 *   1) [3.0:L5]     sửa lỗi arguments.callee trong switchAuthTab (không chạy được trong module/strict mode).
 *   2) [3.0:BRIDGE] gắn 21 hàm lên window để các thuộc tính onclick/onsubmit/onchange trong index.html
 *                   vẫn gọi được (module không tạo biến toàn cục). Sẽ xóa ở Bước 3.8 khi chuyển sang data-action.
 *
 * File này sẽ được tách dần thành các module ở Bước 3.1 → 3.8 rồi xóa.
 * `Peer` vẫn là biến toàn cục do thẻ <script> PeerJS (CDN) trong index.html cung cấp.
 */
// [3.0:HEADER] END

// [GV-UPGRADE] Bản nâng cấp: module ui/*, sửa lỗi Guest/Admin, emoji, chuyển động (xem docs/UPGRADE-NOTES.md)
import {
  escapeHTML as esc, imgAttr, safeImgSrc, cleanText, isValidUsername, clampInt,
  storeGet, storeSet, storeRemove, safeParse
} from './ui/safe.js';
import { icon, richText } from './ui/icons.js';
import {
  EMOJI_COOLDOWN_MS, isEmojiId, renderEmojiDock, startEmojiCooldown,
  spawnEmojiBubble as drawEmojiBubble
} from './ui/emoji.js';
import {
  setHTMLIfChanged, setTextIfChanged, setImgIfChanged, reconcileList,
  popValue, showDelta, revealRows, motion
} from './ui/fx.js';
import { showToast, celebrateWin, armEndSurprise } from './features/celebration.js';

const PEER_PREFIX = 'ddtl-2026-';
const PEER_CONFIG = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  }
};


// Avatar mặc định: SVG mã hóa chuẩn (encodeURIComponent) để hiển thị ổn định trên mọi trình duyệt.
function makeAvatar(bg, glyph) {
  const svg = `<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='${bg}'/><text x='50' y='54' font-size='52' text-anchor='middle' dominant-baseline='central' font-family='Apple Color Emoji,Segoe UI Emoji,Noto Color Emoji,sans-serif'>${glyph}</text></svg>`;
  return 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
}

const DEFAULT_AVATARS = [
  makeAvatar('#1d4ed8', '🦁'),
  makeAvatar('#047857', '🐉'),
  makeAvatar('#b45309', '🦊'),
  makeAvatar('#6d28d9', '🦅'),
  makeAvatar('#be123c', '🐺')
];

const ACCOUNTS_KEY = 'local_guest_accounts_v2';
const SESSION_KEY = 'currentUser_v2';
const STAT_KEYS = ['study', 'health', 'finance', 'character'];
const PEER_MISSING = 'Không tải được thư viện PeerJS (CDN). Kiểm tra mạng rồi tải lại trang.';

// ==================== ĐỊNH NGHĨA 12 THẺ CƠ HỘI & KHÍ VẬN ====================
const CARD_CATALOG = [
  // 6 Thẻ Cơ Hội
  { id: 'hoc_bong', deck: 'Cơ Hội', name: 'Học Bổng', tier: 'buff', needsTarget: false, desc: 'Nỗ lực được đền đáp: +20 Học tập, +15 Tài chính.' },
  { id: 'dai_ma_khien', deck: 'Cơ Hội', name: 'Đại Ma Khiên', tier: 'buff', needsTarget: false, desc: 'Nhận 1 khiên chắn: Chặn/Phản 1 hiệu ứng xấu nhắm vào bạn.' },
  { id: 'nhan_doi', deck: 'Cơ Hội', name: 'Nhân Đôi', tier: 'sprint', needsTarget: false, desc: 'Nhận hiệu ứng x2 toàn bộ điểm cộng ở lượt kế tiếp.' },
  { id: 'quy_nhan', deck: 'Cơ Hội', name: 'Quý Nhân Phù Trợ', tier: 'power', needsTarget: true, desc: 'Hút +25 điểm từ chỉ số cao nhất của 1 đối thủ bạn chọn (đối thủ -25).' },
  { id: 'tay_tat_bac_dong', deck: 'Cơ Hội', name: 'Tay Tất Bạc Đồng', tier: 'power', needsTarget: true, allowSelf: true, desc: 'Random +50 hoặc -50 gán cho đội mình hoặc đối thủ ở lượt sau! (Đúng: +50 hoặc -20; Sai: -50).' },
  { id: 'viec_nhe_luong_cao', deck: 'Cơ Hội', name: 'Việc Nhẹ Lương Cao', tier: 'trap', needsTarget: false, desc: 'Bẫy lừa đảo đa cấp: -25 Tài chính, -10 Nhân cách (Bị chặn nếu có Đại Ma Khiên).' },
  // 6 Thẻ Khí Vận
  { id: 'loc_troi_ban', deck: 'Khí Vận', name: 'Lộc Trời Ban', tier: 'sprint', needsTarget: false, desc: 'May mắn rực rỡ: +15 điểm cho cả 4 chỉ số!' },
  { id: 'lat_mat', deck: 'Khí Vận', name: 'Lật Mặt', tier: 'chaos', needsTarget: true, desc: 'Hoán đổi toàn bộ 4 chỉ số với 1 đối thủ bạn chọn (Bị chặn bởi Đại Ma Khiên).' },
  { id: 'vap_co', deck: 'Khí Vận', name: 'Vấp Cỏ', tier: 'trap', needsTarget: false, desc: 'Sơ suất nhỏ: Giảm 50% số điểm cộng nhận được ở lượt sau (Chặn bởi Khiên).' },
  { id: 'dinh_drama', deck: 'Khí Vận', name: 'Dính Drama', tier: 'trap', needsTarget: false, desc: 'Vạ lây mạng xã hội: -10 Tài chính, -20 Nhân cách (Chặn bởi Khiên).' },
  { id: 'thai_tu_cam', deck: 'Khí Vận', name: 'Thái Tử Campuchia', tier: 'power', needsTarget: true, desc: 'Đóng băng 1 đối thủ ở lượt kế tiếp: Điểm cộng và điểm trừ đều bị vô hiệu hóa!' },
  { id: 'lo_den', deck: 'Khí Vận', name: 'Lỗ Đen', tier: 'blackhole', needsTarget: false, desc: 'Hố đen vũ trụ: Đưa TẤT CẢ đội đang sống về điểm gốc 100-100-100-100, xóa mọi hiệu ứng (Không thể ngăn cản)!' }
];

// ==================== BỘ CÂU HỎI MẶC ĐỊNH ====================
const DEFAULT_QUESTIONS = [
  {
    id: 1, type: 'scenario',
    question: 'Tuổi 16: Nhóm bạn thân rủ bỏ tiết đi net cày game xuyên đêm để "xả stress" trước kỳ thi.',
    options: [
      { label: 'A. Đi theo cho vui, mất lòng bạn bè sao được', isPositive: false, delta: { health: -15, study: -20, character: -5 }, msg: 'Thức đêm khiến bạn kiệt sức và trượt bài kiểm tra!' },
      { label: 'B. Từ chối khéo, về nhà ôn bài và ngủ sớm', isPositive: true, delta: { study: +15, health: +5, character: +10 }, msg: 'Kỷ luật bản thân giúp bạn giữ vững phong độ!' }
    ]
  },
  {
    id: 2, type: 'scenario',
    question: 'Tuổi 18: Thấy bạn bè trên mạng khoe đồ hiệu, bạn nảy ý định vay tiền qua app tín dụng đen để mua điện thoại mới.',
    options: [
      { label: 'A. Vay ngay, sống là phải hưởng thụ hiện tại', isPositive: false, delta: { finance: -40, character: -10, health: -10 }, msg: 'Lãi mẹ đẻ lãi con! Bạn rơi vào vòng xoáy nợ nần tuổi 18.' },
      { label: 'B. Từ bỏ ý định, đi làm thêm tích góp dần', isPositive: true, delta: { finance: +20, character: +15 }, msg: 'Tự chủ tài chính giúp bạn vững vàng trước cám dỗ vật chất.' }
    ]
  },
  {
    id: 3, type: 'debate',
    question: 'TRANH LUẬN: Nguyên nhân chính dẫn đến lối sống buông thả của giới trẻ hiện nay là do đâu?',
    options: [
      { label: 'Phe A: Do bản thân người trẻ thiếu bản lĩnh, thích hưởng thụ' },
      { label: 'Phe B: Do mạng xã hội độc hại & sự thiếu quan tâm của gia đình' }
    ]
  },
  {
    id: 4, type: 'scenario',
    question: 'Tuổi 22: Trong bữa tiệc sinh nhật, có người mời bạn dùng thử "bóng cười" và chất kích thích để thể hiện đẳng cấp.',
    options: [
      { label: 'A. Thử một lần cho biết, chắc không nghiện được', isPositive: false, delta: { health: -35, character: -25, finance: -15 }, msg: 'Cạm bẫy bắt đầu từ chữ "thử"! Sức khỏe và nhân cách lao dốc.' },
      { label: 'B. Kiên quyết từ chối và rời khỏi bữa tiệc', isPositive: true, delta: { character: +25, health: +10 }, msg: 'Bản lĩnh từ chối đúng lúc đã cứu tương lai của bạn!' }
    ]
  },
  {
    id: 5, type: 'quiz',
    question: 'Kiến thức: Đâu là ranh giới cốt lõi phân biệt giữa "Sống hết mình" và "Sống buông thả"?',
    options: [
      { label: 'A. Sống hết mình là tiêu hết tiền mình có, buông thả là đi vay', isPositive: false, delta: { study: -15 }, msg: 'Chưa chính xác!' },
      { label: 'B. Sống hết mình có mục tiêu & trách nhiệm; buông thả là chạy theo cảm xúc bất chấp hậu quả', isPositive: true, delta: { study: +20, character: +15 }, msg: 'Chính xác! Tự do luôn đi kèm trách nhiệm.' },
      { label: 'C. Hai khái niệm này thực chất giống nhau', isPositive: false, delta: { study: -15 }, msg: 'Sai rồi! Đánh đồng hai khái niệm này rất nguy hiểm.' }
    ]
  },
  {
    id: 6, type: 'scenario',
    question: 'Tuổi 25: Áp lực công việc khiến bạn chán nản, bạn bè rủ tham gia cá độ bóng đá online để "đổi đời nhanh".',
    options: [
      { label: 'A. Tất tay một trận gỡ gạc', isPositive: false, delta: { finance: -50, character: -20, health: -15 }, msg: 'Cờ bạc là bác thằng bần! Tài chính sụp đổ.' },
      { label: 'B. Chạy bộ giải tỏa căng thẳng và học thêm kỹ năng mới', isPositive: true, delta: { health: +15, study: +15, finance: +15 }, msg: 'Vượt qua khủng hoảng bằng kỷ luật giúp bạn thăng tiến!' }
    ]
  },
  {
    id: 7, type: 'scenario',
    question: 'Tuổi 27: Sau giờ làm, bạn có thói quen lướt mạng xã hội và thức đến 3 giờ sáng suốt nhiều tháng liền.',
    options: [
      { label: 'A. Kệ, tuổi trẻ còn khỏe thì cứ thức', isPositive: false, delta: { health: -25, study: -15 }, msg: 'Sức khỏe suy kiệt khiến hiệu suất công việc tụt dốc!' },
      { label: 'B. Cài giới hạn ứng dụng, ngủ trước 23h và tập thể dục', isPositive: true, delta: { health: +20, character: +10 }, msg: 'Thói quen lành mạnh giúp bạn bứt phá ở chặng cuối!' }
    ]
  },
  {
    id: 8, type: 'debate',
    question: 'TRANH LUẬN CUỐI CHẶNG: Theo bạn, "liều thuốc giải" hiệu quả nhất để ngăn chặn lối sống buông thả là gì?',
    options: [
      { label: 'Phe A: Tự xây dựng kỷ luật cá nhân & mục tiêu sống rõ ràng' },
      { label: 'Phe B: Giáo dục kỹ năng sống thực tế & môi trường bạn bè tích cực' }
    ]
  }
];

// Câu hỏi phụ mở khóa KHI VÀ CHỈ KHI có hòa điểm ở Top 1-4
const TIE_BREAKER_QUESTION = {
  id: 999, type: 'quiz', isTieBreaker: true,
  question: '⚡ CÂU HỎI PHỤ PHÂN ĐỊNH HÒA: Yếu tố nào đóng vai trò QUYẾT ĐỊNH NHẤT giúp một người trẻ thoát khỏi lối sống buông thả?',
  options: [
    { label: 'A. Sự kiểm soát và cấm đoán tuyệt đối từ gia đình', isPositive: false, delta: { study: -10 }, msg: 'Chưa đủ, sự ép buộc bên ngoài không bền vững!' },
    { label: 'B. Ý thức tự giác, kỷ luật cá nhân và bản lĩnh làm chủ cuộc đời', isPositive: true, delta: { character: +25, study: +15 }, msg: 'Chính xác! Nội lực cá nhân là yếu tố quyết định.' },
    { label: 'C. Chờ đợi may mắn và hoàn cảnh tự thay đổi', isPositive: false, delta: { study: -10 }, msg: 'Sai rồi!' }
  ]
};

// ==================== TRẠNG THÁI HỆ THỐNG (IN-MEMORY P2P) ====================
let peer = null;
let hostConnections = [];
let clientConn = null;
let questionsBank = JSON.parse(JSON.stringify(DEFAULT_QUESTIONS));
let uploadedAvatars = [...DEFAULT_AVATARS];
let selectedRegAvatar = DEFAULT_AVATARS[0];
let roomState = null;
let timerInterval = null;
let lastEmojiSentAt = 0;
let myChoice = { key: null, idx: null };

// ==================== MÔ-ĐUN THUẬT TOÁN GACHA & NIÊM PHONG MÙ ====================
const GachaDeckEngine = {
  // Tạo mã niêm phong và bốc ngẫu nhiên các lượt kích hoạt ẩn (Admin cũng không biết)
  createSealedSchedule(maxQuestions) {
    const triggerCount = Math.max(2, Math.floor(maxQuestions * 0.35));
    const candidates = [];
    for (let turn = 2; turn <= maxQuestions; turn++) candidates.push(turn);
    // Fisher-Yates shuffle
    for (let i = candidates.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [candidates[i], candidates[j]] = [candidates[j], candidates[i]];
    }
    const secretTurns = candidates.slice(0, triggerCount).sort((a, b) => a - b);
    const randomHex = Array.from(crypto.getRandomValues(new Uint8Array(3)))
      .map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    return {
      sealHash: `SEAL-${randomHex}`,
      secretTurns,
      triggeredTurns: []
    };
  },

  // Gacha thẻ bài dựa trên tiến độ trận đấu (Đầu trận / Giữa trận / Cuối trận)
  drawCardByPhase(progressRatio) {
    let phase = 'early';
    if (progressRatio > 0.30 && progressRatio <= 0.70) phase = 'mid';
    else if (progressRatio > 0.70) phase = 'late';

    const weights = {
      early: {
        hoc_bong: 22, dai_ma_khien: 20, viec_nhe_luong_cao: 20, vap_co: 20, dinh_drama: 18,
        nhan_doi: 0, quy_nhan: 0, tay_tat_bac_dong: 0, loc_troi_ban: 0, lat_mat: 0, thai_tu_cam: 0, lo_den: 0
      },
      mid: {
        hoc_bong: 8, dai_ma_khien: 10, nhan_doi: 8, quy_nhan: 12, tay_tat_bac_dong: 12, viec_nhe_luong_cao: 6,
        loc_troi_ban: 8, lat_mat: 10, vap_co: 6, dinh_drama: 6, thai_tu_cam: 10, lo_den: 4
      },
      late: {
        hoc_bong: 22, dai_ma_khien: 18, nhan_doi: 25, quy_nhan: 12, loc_troi_ban: 18,
        vap_co: 5, tay_tat_bac_dong: 0, viec_nhe_luong_cao: 0, lat_mat: 0, dinh_drama: 0, thai_tu_cam: 0, lo_den: 0
      }
    };

    const pool = weights[phase];
    const totalWeight = Object.values(pool).reduce((a, b) => a + b, 0);
    let rand = Math.random() * totalWeight;
    for (const [cardId, w] of Object.entries(pool)) {
      if (w <= 0) continue;
      if (rand < w) return CARD_CATALOG.find(c => c.id === cardId);
      rand -= w;
    }
    return CARD_CATALOG[0];
  }
};

// ==================== QUẢN LÝ TÀI KHOẢN & AVATAR ====================
function getLocalAccounts() {
  return [
    { username: 'admin', password: '123456', displayName: 'Quản Trò (Admin)', role: 'admin', avatar: DEFAULT_AVATARS[0] },
    ...readGuests()
  ];
}

function getCurrentUser() {
  const user = safeParse(storeGet('session', SESSION_KEY), null);
  return user && typeof user.username === 'string' ? user : null;
}

// [3.0:L5] BEGIN
// Bản gốc dùng `arguments.callee` bên trong arrow function: sau lần chọn avatar đầu tiên, callback bị thay bằng
// chính switchAuthTab nên lần chọn thứ hai gọi switchAuthTab(url) và ẩn cả hai form; trong ES module (strict mode)
// `arguments.callee` còn ném TypeError. Tách thành hàm có tên để tự gọi lại.
function renderRegAvatarPicker() {
  renderAvatarPicker('regAvatarPicker', selectedRegAvatar, (url) => {
    selectedRegAvatar = url;
    renderRegAvatarPicker();
  });
}

function switchAuthTab(tab) {
  document.getElementById('tabLogin').classList.toggle('active', tab === 'login');
  document.getElementById('tabRegister').classList.toggle('active', tab === 'register');
  document.getElementById('loginForm').classList.toggle('hidden', tab !== 'login');
  document.getElementById('registerForm').classList.toggle('hidden', tab !== 'register');
  if (tab === 'register') renderRegAvatarPicker();
}
// [3.0:L5] END

function quickFillAdmin() {
  document.getElementById('loginUser').value = 'admin';
  document.getElementById('loginPass').value = '123456';
}

function handleLogin(e) {
  e.preventDefault();
  const u = document.getElementById('loginUser').value.trim();
  const p = document.getElementById('loginPass').value.trim();
  const acc = getLocalAccounts().find(a => a.username.toLowerCase() === u.toLowerCase() && a.password === p);
  if (!acc) return notify('Sai tên đăng nhập hoặc mật khẩu!', 'danger');
  saveSession(acc);
  renderUI();
}

function handleRegisterGuest(e) {
  e.preventDefault();
  const displayName = cleanText(document.getElementById('regDisplay').value, 24);
  const username = cleanText(document.getElementById('regUser').value, 32);
  const password = document.getElementById('regPass').value.trim() || '123';

  if (!displayName || !isValidUsername(username)) return notify('Tên hiển thị (tối đa 24 ký tự) và tên đăng nhập (tối đa 32 ký tự) không hợp lệ.');
  if (username.toLowerCase() === 'admin') return notify('Không thể đặt trùng tên admin!');

  const guests = readGuests();
  const idx = guests.findIndex(g => g.username.toLowerCase() === username.toLowerCase());
  const newAcc = { username, password, displayName, role: 'guest', avatar: safeImgSrc(selectedRegAvatar, DEFAULT_AVATARS[0]) };
  if (idx === -1) guests.push(newAcc);
  else guests[idx] = newAcc;

  storeSet('local', ACCOUNTS_KEY, JSON.stringify(guests));
  saveSession(newAcc);
  renderUI();
}

// Nén ảnh Avatar Admin tải lên về 96x96 WebP/JPEG siêu nhẹ
function handleAvatarUpload(e) {
  const files = Array.from(e.target.files).slice(0, 8);
  files.forEach(file => {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 96; canvas.height = 96;
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        canvas.getContext('2d').drawImage(img, sx, sy, side, side, 0, 0, 96, 96);
        uploadedAvatars.push(canvas.toDataURL('image/webp', 0.75));
        renderAdminAvatarPreview();
      };
      img.onerror = () => notify('Không đọc được ảnh ' + file.name);
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
  e.target.value = '';
}

function renderAdminAvatarPreview() {
  setHTMLIfChanged(document.getElementById('adminAvatarPreview'), uploadedAvatars.map((src, i) => `
    <div class="avatar-choice"><img src="${imgAttr(src)}" alt="Avatar ${i + 1}" /></div>
  `).join(''));
}

function renderAvatarPicker(containerId, currentSrc, onSelect) {
  const source = (roomState && roomState.avatars) ? roomState.avatars : uploadedAvatars;
  const list = source.map(s => safeImgSrc(s)).filter(Boolean);
  const el = document.getElementById(containerId);
  if (!el) return;

  setHTMLIfChanged(el, list.map((src, i) => `
    <div class="avatar-choice ${src === currentSrc ? 'selected' : ''}" data-idx="${i}" role="button" tabindex="0"
         aria-label="Chọn avatar ${i + 1}" aria-pressed="${src === currentSrc}">
      <img src="${imgAttr(src)}" alt="" />
    </div>
  `).join(''));

  const pick = (target) => {
    const node = target && target.closest ? target.closest('.avatar-choice') : null;
    if (!node || !el.contains(node)) return;
    const chosen = list[parseInt(node.dataset.idx, 10)];
    if (chosen) onSelect(chosen);
  };
  el.onclick = (ev) => pick(ev.target);
  el.onkeydown = (ev) => {
    if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); pick(ev.target); }
  };
}

function logout() {
  teardownPeer();
  roomState = null;
  myChoice = { key: null, idx: null };
  storeRemove('session', SESSION_KEY);
  setConnBadge(false, 'Chưa kết nối');
  renderUI();
}

function setConnBadge(online, text) {
  const el = document.getElementById('connStatusBadge');
  if (!el) return;
  el.className = 'badge ' + (online ? 'badge-online' : 'badge-offline');
  const dot = document.createElement('span');
  dot.className = 'status-dot';
  dot.setAttribute('aria-hidden', 'true');
  el.replaceChildren(dot, document.createTextNode(text));
}

// ==================== LOGIC PHÍA ADMIN (HOST P2P) ====================
function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let res = '';
  for (let i = 0; i < 4; i++) res += chars[Math.floor(Math.random() * chars.length)];
  return res;
}

function createHostRoom() {
  openHostRoom(0);
}

function broadcastRoomState() {
  const safeState = {
    ...roomState,
    sealInfo: roomState.sealInfo ? { sealHash: roomState.sealInfo.sealHash } : null,
    currentQuestion: publicQuestion(roomState.currentQuestion)
  };
  hostConnections.forEach(conn => {
    if (conn.open) conn.send({ type: 'SYNC_STATE', state: safeState });
  });
  renderUI();
}

// Admin bấm Xáo Bài & Niêm Phong (Không thể xem trước lượt hay lá bài)
function hostSealAndShuffle() {
  if (!roomState) return;
  roomState.sealInfo = GachaDeckEngine.createSealedSchedule(roomState.maxQuestions);
  broadcastRoomState();
}

function hostStartGame() {
  if (!roomState) return;
  if (!roomState.sealInfo) {
    roomState.sealInfo = GachaDeckEngine.createSealedSchedule(roomState.maxQuestions);
  }
  roomState.locked = true; // Khóa cứng số câu hỏi
  roomState.status = 'playing';
  broadcastRoomState();
}

function hostPushQuestion(qId, customQuestionObj = null) {
  if (!roomState) return;
  if (!roomState.locked) hostStartGame();

  const q = customQuestionObj || questionsBank.find(item => item.id === qId);
  if (!q) return;

  if (!q.isTieBreaker) {
    if (!roomState.askedIds.includes(q.id) && roomState.askedIds.length >= roomState.maxQuestions) {
      return notify(`Đã chạm giới hạn ${roomState.maxQuestions} câu hỏi chính thức!`);
    }
    if (!roomState.askedIds.includes(q.id)) roomState.askedIds.push(q.id);
  }

  const currentTurnNum = roomState.askedIds.length;
  roomState.currentQuestion = q;
  roomState.votes = {};
  roomState.debateJudged = {};

  Object.values(roomState.players).forEach(p => {
    p.answeredCurrent = false;
    p.votedOption = null;
    p.lastReactionMs = null;
    p.lastFeedback = '';
    p.pendingCard = null;
    p.cardLog = '';
  });

  // Kiểm tra xem lượt này có nằm trong lịch Gacha niêm phong không
  const seal = roomState.sealInfo;
  if (!q.isTieBreaker && seal && seal.secretTurns.includes(currentTurnNum) && !seal.triggeredTurns.includes(currentTurnNum)) {
    seal.triggeredTurns.push(currentTurnNum);
    clearInterval(timerInterval);
    roomState.status = 'gacha';
    const progressRatio = currentTurnNum / roomState.maxQuestions;

    // Gacha ngẫu nhiên 1 thẻ cho mỗi đội còn sống
    Object.values(roomState.players).forEach(p => {
      if (p.eliminated) return;
      const drawn = GachaDeckEngine.drawCardByPhase(progressRatio);
      if (drawn.needsTarget) {
        p.pendingCard = drawn;
        p.cardLog = `Bạn bốc được thẻ [${drawn.deck}] ${drawn.name}! Hãy chọn mục tiêu bên dưới.`;
      } else {
        applyInstantCard(p, drawn);
      }
    });

    broadcastRoomState();
    return;
  }

  startQuestionTimer();
}

function hostProceedAfterGacha() {
  if (!roomState || roomState.status !== 'gacha') return;
  // Xóa các thẻ chưa chọn mục tiêu nếu quá thời gian chờ
  Object.values(roomState.players).forEach(p => { p.pendingCard = null; });
  roomState.status = 'playing';
  startQuestionTimer();
}

function startQuestionTimer() {
  clearInterval(timerInterval);
  roomState.status = 'playing';
  roomState.questionStartTime = Date.now();
  roomState.timeLeft = roomState.timerDuration;
  broadcastRoomState();
  timerInterval = setInterval(tickQuestionTimer, 1000);
}

// ==================== XỬ LÝ 12 THẺ CƠ HỘI & KHÍ VẬN ====================
function applyInstantCard(player, card) {
  player.pendingCard = null;
  if (card.id === 'hoc_bong') {
    modifyStat(player, 'study', +20);
    modifyStat(player, 'finance', +15);
    player.cardLog = `🎓 [Cơ Hội - Học Bổng]: +20 Học tập, +15 Tài chính!`;
  } else if (card.id === 'dai_ma_khien') {
    player.effects.shield += 1;
    player.cardLog = `🛡️ [Cơ Hội - Đại Ma Khiên]: Nhận 1 lớp khiên chặn hiệu ứng xấu!`;
  } else if (card.id === 'nhan_doi') {
    player.effects.doubleGain = true;
    player.cardLog = `⚡ [Cơ Hội - Nhân Đôi]: x2 toàn bộ điểm cộng ở câu hỏi lượt này!`;
  } else if (card.id === 'loc_troi_ban') {
    ['study', 'health', 'finance', 'character'].forEach(k => modifyStat(player, k, +15));
    player.cardLog = `🌈 [Khí Vận - Lộc Trời Ban]: +15 điểm cho cả 4 chỉ số!`;
  } else if (card.id === 'viec_nhe_luong_cao') {
    if (player.effects.shield > 0) {
      player.effects.shield -= 1;
      player.cardLog = `🛡️ Đại Ma Khiên đã chặn đứng bẫy [Việc Nhẹ Lương Cao]!`;
    } else {
      modifyStat(player, 'finance', -25);
      modifyStat(player, 'character', -10);
      player.cardLog = `💸 [Cơ Hội - Việc Nhẹ Lương Cao]: Dính bẫy lừa đảo! -25 Tài chính, -10 Nhân cách.`;
    }
  } else if (card.id === 'vap_co') {
    if (player.effects.shield > 0) {
      player.effects.shield -= 1;
      player.cardLog = `🛡️ Đại Ma Khiên đã đỡ giúp bạn pha [Vấp Cỏ]!`;
    } else {
      player.effects.halfGain = true;
      player.cardLog = `🌿 [Khí Vận - Vấp Cỏ]: Giảm 50% điểm cộng nhận được ở lượt này!`;
    }
  } else if (card.id === 'dinh_drama') {
    if (player.effects.shield > 0) {
      player.effects.shield -= 1;
      player.cardLog = `🛡️ Đại Ma Khiên đã bảo vệ bạn khỏi [Dính Drama]!`;
    } else {
      modifyStat(player, 'finance', -10);
      modifyStat(player, 'character', -20);
      player.cardLog = `🔥 [Khí Vận - Dính Drama]: Vạ lây mạng xã hội! -10 Tài chính, -20 Nhân cách.`;
    }
  } else if (card.id === 'lo_den') {
    // Lỗ Đen: Không thể ngăn cản, đưa tất cả đội sống sót về điểm gốc 100
    Object.values(roomState.players).forEach(other => {
      if (!other.eliminated) {
        other.stats = { study: 100, health: 100, finance: 100, character: 100 };
        other.effects = { shield: 0, doubleGain: false, halfGain: false, frozen: false, gamble: null };
        other.cardLog = `🕳️ LỖ ĐEN KÍCH HOẠT bởi ${player.displayName}! Toàn bộ đội sống sót trở về 100-100-100-100!`;
      }
    });
  }
  checkElimination(player);
}

function processCardResolutionOnHost(data) {
  const caster = ownPlayer(data.username);
  const target = ownPlayer(data.targetUsername);
  if (!caster || !caster.pendingCard || !target) return;
  // Kiểm tra phía Admin: không nhắm đội đã gục; chỉ thẻ allowSelf mới được nhắm chính mình.
  if (target.eliminated || (caster.username === target.username && !caster.pendingCard.allowSelf)) return;

  const card = caster.pendingCard;
  caster.pendingCard = null;
  const isSelf = caster.username === target.username;

  // Kiểm tra Đại Ma Khiên nếu đánh vào đối thủ
  if (!isSelf && target.effects.shield > 0) {
    target.effects.shield -= 1;
    caster.cardLog = `🛡️ Thẻ [${card.name}] của bạn đã bị Đại Ma Khiên của ${target.displayName} chặn đứng!`;
    target.cardLog = `🛡️ Đại Ma Khiên đã chặn đứng thẻ [${card.name}] từ ${caster.displayName}!`;
    broadcastRoomState();
    return;
  }

  if (card.id === 'quy_nhan') {
    const keys = ['study', 'health', 'finance', 'character'];
    let maxKey = keys[0];
    keys.forEach(k => { if (target.stats[k] > target.stats[maxKey]) maxKey = k; });
    const stolen = Math.min(25, target.stats[maxKey]);
    modifyStat(target, maxKey, -stolen);
    modifyStat(caster, maxKey, +stolen);
    const statNames = { study: 'Học tập', health: 'Sức khỏe', finance: 'Tài chính', character: 'Nhân cách' };
    caster.cardLog = `🤝 [Quý Nhân Phù Trợ]: Hút +${stolen} ${statNames[maxKey]} từ ${target.displayName}!`;
    target.cardLog = `⚠️ Bị ${caster.displayName} dùng [Quý Nhân Phù Trợ] hút -${stolen} ${statNames[maxKey]}!`;
    checkElimination(target);
  } else if (card.id === 'tay_tat_bac_dong') {
    const roll = Math.random() < 0.5 ? 50 : -50;
    target.effects.gamble = roll;
    const signText = roll > 0 ? '+50' : '-50';
    caster.cardLog = `🎲 [Tay Tất Bạc Đồng]: Quay ra hiệu ứng (${signText}) gán cho ${isSelf ? 'chính bạn' : target.displayName}!`;
    if (!isSelf) target.cardLog = `🎲 Bị ${caster.displayName} gán hiệu ứng [Tay Tất Bạc Đồng (${signText})] ở lượt này!`;
  } else if (card.id === 'lat_mat') {
    const temp = { ...caster.stats };
    caster.stats = { ...target.stats };
    target.stats = temp;
    caster.cardLog = `🎭 [Lật Mặt]: Đã hoán đổi toàn bộ 4 chỉ số với ${target.displayName}!`;
    target.cardLog = `😱 Bị ${caster.displayName} dùng thẻ [Lật Mặt] hoán đổi toàn bộ điểm số!`;
    checkElimination(caster);
    checkElimination(target);
  } else if (card.id === 'thai_tu_cam') {
    target.effects.frozen = true;
    caster.cardLog = `🧊 [Thái Tử Campuchia]: Đã đóng băng điểm số lượt này của ${target.displayName}!`;
    target.cardLog = `🧊 Bị ${caster.displayName} dùng [Thái Tử Campuchia] vô hiệu hóa điểm cộng & trừ lượt này!`;
  }

  broadcastRoomState();
}

// ==================== XỬ LÝ TRẢ LỜI CÂU HỎI & TRANH LUẬN ====================
function processGuestActionOnHost(data) {
  const player = ownPlayer(data.username);
  const q = roomState.currentQuestion;
  if (!player || !q || player.answeredCurrent || player.eliminated || roomState.status !== 'playing') return;
  if (!Number.isInteger(data.optIndex) || !q.options[data.optIndex]) return; // chặn gói tin sai (trước đây làm Admin văng lỗi)

  const reactionMs = Math.max(50, Date.now() - roomState.questionStartTime);
  player.lastReactionMs = reactionMs;
  player.totalTimeMs += reactionMs;
  player.answeredCurrent = true;

  if (q.type === 'debate') {
    // Bước 1 Tranh luận: Vote nhanh +5 Nhân cách (chịu ảnh hưởng đóng băng nếu dính Thái tử Campuchia)
    roomState.votes[data.optIndex] = (roomState.votes[data.optIndex] || 0) + 1;
    player.votedOption = data.optIndex;
    if (player.effects.frozen) {
      player.lastFeedback = `🧊 Đang bị [Thái Tử Campuchia] đóng băng nên không nhận +5đ vote nhanh!`;
    } else {
      modifyStat(player, 'character', +5);
      player.lastFeedback = `✅ Đã chốt "${q.options[data.optIndex].label}" (+5 Nhân cách | ${(reactionMs / 1000).toFixed(2)}s). Chờ Quản trò chấm phản biện!`;
    }
    consumeTurnEffects(player);
  } else {
    const opt = q.options[data.optIndex];
    if (player.effects.frozen) {
      player.lastFeedback = `🧊 Bị [Thái Tử Campuchia] vô hiệu hóa toàn bộ điểm cộng và điểm trừ lượt này!`;
    } else {
      let appliedLog = [];
      const entries = Object.entries(opt.delta || {});
      entries.forEach(([statKey, rawVal], idx) => {
        let val = rawVal;
        // Áp dụng Nhân Đôi hoặc Vấp Cỏ cho điểm cộng
        if (val > 0) {
          if (player.effects.doubleGain) val *= 2;
          if (player.effects.halfGain) val = Math.floor(val * 0.5);
        }
        // Áp dụng Tay Tất Bạc Đồng vào chỉ số chính đầu tiên của câu hỏi
        if (idx === 0 && player.effects.gamble !== null) {
          if (player.effects.gamble === 50 && opt.isPositive) val += 50;
          else if (player.effects.gamble === -50 && opt.isPositive) val -= 20;
          else if (player.effects.gamble === -50 && !opt.isPositive) val -= 50;
        }
        modifyStat(player, statKey, val);
        const map = { study: 'Học tập', health: 'Sức khỏe', finance: 'Tài chính', character: 'Nhân cách' };
        appliedLog.push(`${map[statKey]} ${val >= 0 ? '+' + val : val}`);
      });
      player.lastFeedback = `${opt.msg} (${appliedLog.join(', ')}) [${(reactionMs / 1000).toFixed(2)}s]`;
    }
    consumeTurnEffects(player);
    checkElimination(player);
  }

  // Nếu tất cả đội còn sống đã trả lời xong -> dừng đồng hồ sớm
  const livingPlayers = Object.values(roomState.players).filter(p => !p.eliminated);
  if (livingPlayers.length > 0 && livingPlayers.every(p => p.answeredCurrent)) {
    clearInterval(timerInterval);
    roomState.timeLeft = 0;
  }

  broadcastRoomState();
}

function consumeTurnEffects(player) {
  player.effects.doubleGain = false;
  player.effects.halfGain = false;
  player.effects.frozen = false;
  player.effects.gamble = null;
}

// Bước 2 Tranh luận: Quản trò chấm thủ công (+10 / +2 / 0)
function hostJudgeDebate(optIndex, isValid) {
  if (!roomState || !roomState.currentQuestion || roomState.currentQuestion.type !== 'debate') return;
  if (roomState.debateJudged[optIndex] !== undefined) return;

  const q = roomState.currentQuestion;
  const myVotes = roomState.votes[optIndex] || 0;
  const otherVotes = q.options.map((_, i) => i === optIndex ? -1 : (roomState.votes[i] || 0));
  const isStrictMajority = myVotes > Math.max(...otherVotes);

  let bonus = 0;
  let statusText = '';
  if (!isValid) {
    bonus = 0;
    statusText = '❌ Quản trò đánh giá: Giải thích chưa hợp lệ (+0đ)';
  } else if (isStrictMajority) {
    bonus = 10;
    statusText = '👑 Phe phiếu lớn hơn + Giải thích hợp lệ (+10 Học tập)';
  } else {
    bonus = 2;
    statusText = '💡 Phe ít phiếu/hòa nhưng giải thích hợp lệ (+2 Học tập)';
  }

  roomState.debateJudged[optIndex] = statusText;
  Object.values(roomState.players).forEach(p => {
    if (p.votedOption === optIndex && !p.eliminated) {
      if (bonus > 0) modifyStat(p, 'study', bonus);
      p.lastFeedback = `Bước 1: +5 Nhân cách | Bước 2: ${statusText}`;
    }
  });

  broadcastRoomState();
}

function hostAddQuestion() {
  if (roomState && roomState.locked) return notify('Game đã bắt đầu, số câu hỏi đã bị khóa cứng!');
  const type = document.getElementById('newQType').value;
  const question = document.getElementById('newQText').value.trim();
  const optA = document.getElementById('newQOptA').value.trim();
  const optB = document.getElementById('newQOptB').value.trim();
  if (!question || !optA || !optB) return notify('Nhập đủ nội dung và 2 phương án!');

  const newId = questionsBank.length ? Math.max(...questionsBank.map(q => q.id)) + 1 : 1;
  let obj = { id: newId, type, question };
  if (type === 'debate') {
    obj.options = [{ label: 'Phe A: ' + optA }, { label: 'Phe B: ' + optB }];
  } else {
    obj.options = [
      { label: 'A. ' + optA, isPositive: true, delta: { character: +15, study: +10 }, msg: 'Lựa chọn bản lĩnh!' },
      { label: 'B. ' + optB, isPositive: false, delta: { health: -15, study: -15, character: -10 }, msg: 'Hệ lụy từ sự buông thả!' }
    ];
  }
  questionsBank.push(obj);
  document.getElementById('newQText').value = '';
  document.getElementById('newQOptA').value = '';
  document.getElementById('newQOptB').value = '';
  renderUI();
}

// Mở câu hỏi phụ KHI VÀ CHỈ KHI có hòa tổng điểm
function hostTriggerTieBreaker() {
  if (!hasScoreTie()) return notify('Hiện không có đội nào bằng tổng điểm nhau!');
  hostPushQuestion(999, TIE_BREAKER_QUESTION);
}

function hasScoreTie() {
  if (!roomState) return false;
  const alive = Object.values(roomState.players).filter(p => !p.eliminated);
  if (alive.length < 2) return false;
  const totals = alive.map(p => getTotalScore(p));
  return new Set(totals).size < totals.length;
}

function hostEndGame() {
  if (!roomState) return;
  clearInterval(timerInterval);
  roomState.status = 'ended';
  broadcastRoomState();
}

function hostResumeGame() {
  if (!roomState) return;
  roomState.status = 'playing';
  broadcastRoomState();
}

function hostCloseRoom() {
  if (!confirm('Đóng phòng và ngắt kết nối tất cả người chơi?')) return;
  teardownPeer();
  roomState = null;
  setConnBadge(false, 'Chưa mở phòng');
  renderUI();
}

// ==================== LOGIC PHÍA GUEST (CLIENT P2P) ====================
function joinHostRoom() {
  const code = document.getElementById('joinCodeInput').value.trim().toUpperCase();
  if (code.length !== 4) return notify('Nhập đủ 4 ký tự mã phòng!');
  if (typeof Peer === 'undefined') return notify(PEER_MISSING, 'danger');

  const btn = document.getElementById('btnJoinRoom');
  const resetBtn = () => { btn.disabled = false; btn.textContent = 'Kết nối vào phòng'; };
  btn.disabled = true;
  btn.textContent = 'Đang kết nối phòng ' + code + '...';

  const user = getCurrentUser();
  teardownPeer();
  const guestPeer = new Peer(PEER_CONFIG);
  peer = guestPeer;

  let settled = false;
  const fail = (message) => {
    if (settled || peer !== guestPeer) return;
    settled = true;
    clearTimeout(overall);
    resetBtn();
    notify(message, 'danger');
    teardownPeer();
  };
  // Hạn chót chung: trước đây nếu máy chủ PeerJS không phản hồi, nút kẹt "Đang kết nối" mãi mãi.
  const overall = setTimeout(() => fail('Không tìm thấy phòng ' + code + '! Kiểm tra lại mã hoặc mạng.'), 10000);

  guestPeer.on('error', (err) => {
    fail(err.type === 'peer-unavailable'
      ? 'Không tìm thấy phòng ' + code + '! Kiểm tra lại mã phòng.'
      : 'Lỗi kết nối: ' + err.type);
  });

  guestPeer.on('open', () => {
    const conn = guestPeer.connect(PEER_PREFIX + code, { reliable: true });
    clientConn = conn;

    conn.on('open', () => {
      if (peer !== guestPeer) return;
      settled = true;
      clearTimeout(overall);
      resetBtn();
      setConnBadge(true, 'Phòng ' + code);
      // Chỉ gửi thông tin công khai — không gửi mật khẩu.
      conn.send({ type: 'JOIN', user: { username: user.username, displayName: user.displayName, avatar: user.avatar } });
    });

    conn.on('data', (data) => {
      if (!data || typeof data !== 'object') return;
      if (data.type === 'SYNC_STATE' && data.state && typeof data.state === 'object') {
        roomState = data.state;
        renderUI();
      } else if (data.type === 'EMOJI' && isEmojiId(data.emojiId)) {
        spawnEmojiBubble(data.emojiId, data.displayName);
      }
    });

    conn.on('close', () => {
      // Bỏ qua khi chính người chơi thoát/đổi phòng (không phải Admin đóng phòng).
      if (clientConn !== conn) return;
      clientConn = null;
      setConnBadge(false, 'Mất kết nối');
      notify('Quản trò đã đóng phòng hoặc mất kết nối.');
      roomState = null;
      renderUI();
    });
  });
}

function sendGuestAction(optIndex) {
  if (!clientConn || !clientConn.open) return notify('Mất kết nối tới Quản trò!', 'danger');
  const key = choiceKey();
  if (key !== null && myChoice.key === key) return; // đã chọn rồi
  const user = getCurrentUser();
  myChoice = { key, idx: optIndex };
  clientConn.send({ type: 'ACTION', username: user.username, optIndex });
  renderUI(); // hiện ngay đáp án vừa chọn
}

function sendCardTarget(targetUsername) {
  if (!clientConn || !clientConn.open) return notify('Mất kết nối tới Quản trò!', 'danger');
  const user = getCurrentUser();
  clientConn.send({ type: 'RESOLVE_CARD', username: user.username, targetUsername });
}

function sendEmojiReaction(emojiId) {
  if (!isEmojiId(emojiId)) return;
  if (!clientConn || !clientConn.open) return notify('Chưa kết nối tới phòng nên chưa gửi được cảm xúc.');
  const now = Date.now();
  if (now - lastEmojiSentAt < EMOJI_COOLDOWN_MS) return; // Hồi chiêu — thanh chờ hiển thị trên giao diện
  lastEmojiSentAt = now;
  const user = getCurrentUser();
  clientConn.send({ type: 'EMOJI', emojiId, displayName: user.displayName });
  spawnEmojiBubble(emojiId, user.displayName);
  startEmojiCooldown(document.getElementById('emojiButtonsContainer'));
}

function spawnEmojiBubble(emojiId, senderName) {
  drawEmojiBubble(document.getElementById('floatingStage'), emojiId, senderName);
}

// ==================== TIỆN ÍCH ĐIỂM SỐ & XẾP HẠNG ====================
function modifyStat(player, key, amount) {
  player.stats[key] = Math.max(0, Math.min(200, player.stats[key] + amount));
}

function checkElimination(player) {
  if (player.stats.study <= 0 || player.stats.health <= 0 || player.stats.finance <= 0 || player.stats.character <= 0) {
    player.eliminated = true;
  }
}

function getTotalScore(p) {
  return p.stats.study + p.stats.health + p.stats.finance + p.stats.character;
}

function getSortedPlayers() {
  if (!roomState) return [];
  return Object.values(roomState.players)
    .map(p => ({ ...p, total: getTotalScore(p) }))
    .sort((a, b) => {
      if (a.eliminated !== b.eliminated) return a.eliminated ? 1 : -1;
      if (b.total !== a.total) return b.total - a.total;
      return a.totalTimeMs - b.totalTimeMs; // Chỉ số phụ Fairplay: ai nhanh hơn xếp trên
    });
}

function renderSidebarLeaderboard(containerId) {
  const el = document.getElementById(containerId);
  if (!el) return;
  const sorted = getSortedPlayers();

  if (!sorted.length) {
    reconcileList(el, []);
    if (!el.firstElementChild) el.innerHTML = '<p class="empty-note">Chưa có đội nào vào phòng.</p>';
    return;
  }

  reconcileList(el, sorted.map((p, idx) => {
    const lowStat = !p.eliminated && STAT_KEYS.some(k => p.stats[k] <= 25);
    const chips = effectChips(p);
    return {
      key: p.username,
      className: `sb-row rank-${idx + 1}${p.eliminated ? ' eliminated' : ''}`,
      html: `
        <div class="sb-rank">#${idx + 1}</div>
        <img class="avatar-img" src="${imgAttr(p.avatar, DEFAULT_AVATARS[0])}" alt="" />
        <div class="sb-info">
          <div class="sb-name">${esc(p.displayName)}${lowStat ? ' ' + icon('warn', 'ico-warn') : ''}</div>
          <div class="sb-sub">
            <span>${icon('timer')} ${(p.totalTimeMs / 1000).toFixed(1)}s</span>
            ${chips}
          </div>
        </div>
        <div class="sb-score">${p.eliminated ? icon('skull') : p.total}</div>
      `
    };
  }));
}

// ==================== RENDER GIAO DIỆN ====================
function renderUI() {
  const user = getCurrentUser();
  const ended = !!(user && roomState && roomState.status === 'ended');
  const view = !user ? 'auth' : ended ? 'leaderboard' : user.role === 'admin' ? 'admin' : 'guest';

  // toggle(force) chỉ đổi khi cần → không có khoảnh khắc "ẩn rồi hiện" làm animation chạy lại mỗi giây.
  document.getElementById('authScreen').classList.toggle('hidden', view !== 'auth');
  document.getElementById('adminScreen').classList.toggle('hidden', view !== 'admin');
  document.getElementById('guestScreen').classList.toggle('hidden', view !== 'guest');
  document.getElementById('leaderboardScreen').classList.toggle('hidden', view !== 'leaderboard');
  document.getElementById('userBar').classList.toggle('hidden', !user);

  if (!user) {
    endedShown = false;
    return;
  }

  const badge = document.getElementById('userBadge');
  setTextIfChanged(badge, user.role === 'admin' ? 'Quản trò' : 'Đội chơi');
  const badgeClass = 'badge ' + (user.role === 'admin' ? 'badge-admin' : 'badge-guest');
  if (badge.className !== badgeClass) badge.className = badgeClass;
  setImgIfChanged(document.getElementById('headerAvatar'), safeImgSrc(user.avatar, DEFAULT_AVATARS[0]));
  setTextIfChanged(document.getElementById('userDisplay'), user.displayName);

  if (ended) {
    document.getElementById('adminLeaderboardActions').classList.toggle('hidden', user.role !== 'admin');
    const firstReveal = !endedShown;
    endedShown = true;
    renderFinalLeaderboard(firstReveal);
    if (firstReveal) {
      celebrateWin({ title: 'Hành trình kết thúc!', text: 'Xem xếp hạng và danh hiệu của từng đội.' });
      armEndSurprise();
    }
    return;
  }
  endedShown = false;

  if (view === 'admin') renderAdminView();
  else renderGuestView(user);
}

function renderAdminView() {
  const createBox = document.getElementById('adminCreateRoom');
  const dashBox = document.getElementById('adminDashboard');

  if (!roomState) {
    createBox.classList.remove('hidden');
    dashBox.classList.add('hidden');
    renderAdminAvatarPreview();
    return;
  }

  createBox.classList.add('hidden');
  dashBox.classList.remove('hidden');

  setTextIfChanged(document.getElementById('adminRoomCode'), roomState.code);
  setHTMLIfChanged(document.getElementById('adminRoomProgress'),
    `Câu ${roomState.askedIds.length}/${roomState.maxQuestions}${roomState.locked ? ' ' + icon('lock') + ' Đã khóa số câu' : ' · Đang mở'}`);

  setHTMLIfChanged(document.getElementById('adminSealBadge'), roomState.sealInfo
    ? `${icon('lock')} Đã niêm phong Gacha (${esc(roomState.sealInfo.sealHash)} - ẩn lượt)`
    : `${icon('warn')} Chưa niêm phong bộ bài`);

  document.getElementById('btnSealDeck').disabled = roomState.locked;
  document.getElementById('btnStartGame').disabled = roomState.locked;
  document.getElementById('adminAddQBox').classList.toggle('hidden', roomState.locked);

  // Nút câu hỏi phụ chỉ hiện khi đã hết câu chính thức VÀ đang có hòa điểm
  const finishedMain = roomState.askedIds.length >= roomState.maxQuestions;
  document.getElementById('btnTieBreaker').classList.toggle('hidden', !(finishedMain && hasScoreTie()));

  // Danh sách câu hỏi (chỉ ghi lại khi đổi → nút "Phát câu" không bị thay mới mỗi giây)
  setHTMLIfChanged(document.getElementById('adminQuestionList'), questionsBank.map(q => {
    const isAsked = roomState.askedIds.includes(q.id);
    const typeLabel = { scenario: 'Tình huống', debate: 'Tranh luận', quiz: 'Trắc nghiệm' }[q.type] || 'Câu hỏi';
    return `
      <div class="q-item ${isAsked ? 'asked' : ''}">
        <div>
          <span class="badge">${typeLabel}</span>
          <div class="q-text">${richText(q.question)}</div>
        </div>
        <button type="button" class="btn-sm" onclick="hostPushQuestion(${Number(q.id)})">${isAsked ? 'Phát lại' : 'Phát câu'}</button>
      </div>
    `;
  }).join(''));

  // Đồng hồ & câu hỏi hiện tại
  const timerEl = document.getElementById('adminTimerDisplay');
  const gachaBanner = document.getElementById('adminGachaBanner');
  const curQBox = document.getElementById('adminCurrentQBox');
  const voteChart = document.getElementById('adminVoteChart');

  if (roomState.status === 'gacha') {
    timerEl.classList.add('hidden');
    gachaBanner.classList.remove('hidden');
    setHTMLIfChanged(curQBox, `<span class="gacha-note">Lượt ${roomState.askedIds.length} kích hoạt ngẫu nhiên Sự Kiện Gacha!</span>`);
    voteChart.classList.add('hidden');
  } else {
    gachaBanner.classList.add('hidden');
    if (roomState.currentQuestion) {
      timerEl.classList.remove('hidden');
      setHTMLIfChanged(timerEl, `${icon('timer')} ${roomState.timeLeft}s`);
      timerEl.classList.toggle('urgent', roomState.timeLeft <= 5 && roomState.timeLeft > 0);

      const cq = roomState.currentQuestion;
      setHTMLIfChanged(curQBox, `<b class="current-q">${richText(cq.question)}</b>`);
      if (cq.type === 'debate') {
        voteChart.classList.remove('hidden');
        renderVoteChart(voteChart, cq, roomState.votes, true);
      } else {
        voteChart.classList.add('hidden');
      }
    } else {
      timerEl.classList.add('hidden');
      setHTMLIfChanged(curQBox, 'Chưa phát câu hỏi nào.');
      voteChart.classList.add('hidden');
    }
  }

  // Bảng chi tiết & Fairplay
  setHTMLIfChanged(document.getElementById('adminPlayerTable'), getSortedPlayers().map(p => `
    <tr>
      <td><b>${esc(p.displayName)}</b></td>
      <td>${p.stats.study}</td>
      <td>${p.stats.health}</td>
      <td>${p.stats.finance}</td>
      <td>${p.stats.character}</td>
      <td>${effectChips(p) || '-'}</td>
      <td>${p.lastReactionMs !== null ? (p.lastReactionMs / 1000).toFixed(2) + 's' : icon('hourglass')}</td>
      <td><b>${(p.totalTimeMs / 1000).toFixed(2)}s</b></td>
    </tr>
  `).join(''));

  renderEmojiDock(document.getElementById('adminEmojiButtons'), hostSendEmoji);
  renderSidebarLeaderboard('adminSidebarLeaderboard');
}

function renderGuestView(user) {
  const joinBox = document.getElementById('guestJoinBox');
  const playBox = document.getElementById('guestPlayBox');

  if (!ownPlayer(user.username)) {
    joinBox.classList.remove('hidden');
    playBox.classList.add('hidden');
    return;
  }

  joinBox.classList.add('hidden');
  playBox.classList.remove('hidden');

  const player = roomState.players[user.username];
  setImgIfChanged(document.getElementById('headerAvatar'), safeImgSrc(player.avatar, DEFAULT_AVATARS[0]));

  // Đổi avatar trong phòng chờ
  const lobbyAvtBox = document.getElementById('guestLobbyAvatarBox');
  if (roomState.status === 'lobby' && roomState.avatars.length > 1) {
    lobbyAvtBox.classList.remove('hidden');
    renderAvatarPicker('guestAvatarPicker', player.avatar, (newAvt) => {
      if (clientConn && clientConn.open) {
        clientConn.send({ type: 'UPDATE_AVATAR', username: user.username, avatar: newAvt });
      }
    });
  } else {
    lobbyAvtBox.classList.add('hidden');
  }

  renderRaceTrack(player);
  renderStatBars(player);
  document.getElementById('eliminatedBanner').classList.toggle('hidden', !player.eliminated);
  renderGachaArea(player);
  renderGuestQuestion(player);
  renderEmojiDock(document.getElementById('emojiButtonsContainer'), sendEmojiReaction);
  renderSidebarLeaderboard('guestSidebarLeaderboard');
}

function buildVoteChartHTML(q, votes, isAdmin) {
  const total = Object.values(votes).reduce((a, b) => a + b, 0);
  return `<h4 class="chart-title">${icon('chart')} Biểu đồ bình chọn (${total} phiếu)</h4>` + q.options.map((opt, idx) => {
    const count = votes[idx] || 0;
    const ratio = total ? count / total : 0;
    const pct = Math.round(ratio * 100);
    const otherVotes = q.options.map((_, i) => i === idx ? -1 : (votes[i] || 0));
    const isStrictMajority = count > Math.max(...otherVotes);
    const bonusValue = isStrictMajority ? 10 : 2;

    let adminControls = '';
    if (isAdmin) {
      const judged = roomState.debateJudged[idx];
      if (judged) {
        adminControls = `<div class="judged">${richText(judged)}</div>`;
      } else {
        adminControls = `
          <div class="judge-actions">
            <button type="button" class="btn-success btn-sm" ${count === 0 ? 'disabled' : ''} onclick="hostJudgeDebate(${idx}, true)">
              ${icon('ok')} Hợp lệ (+${bonusValue}đ)
            </button>
            <button type="button" class="btn-danger btn-sm" ${count === 0 ? 'disabled' : ''} onclick="hostJudgeDebate(${idx}, false)">
              ${icon('no')} Không hợp lệ (+0đ)
            </button>
          </div>
        `;
      }
    }

    return `
      <div class="bar-row">
        <div class="bar-name">${richText(opt.label)}</div>
        <div class="bar-track">
          <span class="bar-fill" data-w="${ratio}" style="transform: scaleX(${ratio});"></span>
          <span class="bar-value">${pct}% (${count})</span>
        </div>
        ${adminControls}
      </div>
    `;
  }).join('');
}

function renderFinalLeaderboard(firstReveal) {
  const sorted = getSortedPlayers();
  const TOP_TITLES = [
    icon('medal', 'medal-gold') + ' Độc Tôn Thiên Hạ',
    icon('medal', 'medal-silver') + ' Vạn Quân Bất Bại',
    icon('medal', 'medal-bronze') + ' Huyết Chiến Tu La',
    icon('medal', 'medal-honor') + ' Ẩn Long Xuất Thế'
  ];

  const body = document.getElementById('finalLeaderboardBody');
  setHTMLIfChanged(body, sorted.map((p, idx) => {
    let title = icon('character') + ' Người Trẻ Bản Lĩnh';
    if (p.eliminated) title = icon('skull') + ' Gục Ngã Trước Cám Dỗ';
    else if (idx < 4) title = TOP_TITLES[idx];

    return `
      <tr class="rank-${idx + 1}${p.eliminated ? ' eliminated' : ''}">
        <td><b>#${idx + 1}</b></td>
        <td>
          <div class="who">
            <img class="avatar-img" src="${imgAttr(p.avatar, DEFAULT_AVATARS[0])}" alt="" />
            <b>${esc(p.displayName)}</b>
          </div>
        </td>
        <td>${p.stats.study}</td>
        <td>${p.stats.health}</td>
        <td>${p.stats.finance}</td>
        <td>${p.stats.character}</td>
        <td class="total-cell">${p.total}</td>
        <td>${(p.totalTimeMs / 1000).toFixed(2)}s</td>
        <td class="title-cell">${title}</td>
      </tr>
    `;
  }).join(''));
  if (firstReveal) revealRows(body.children);
}

// ==================== [GV-UPGRADE] HÀM MỚI ====================
function notify(message, type = 'warning') {
  showToast(message, type, 4200);
}

// ==================== QUẢN LÝ TÀI KHOẢN & AVATAR ====================

function readGuests() {
  const list = safeParse(storeGet('local', ACCOUNTS_KEY), []);
  return Array.isArray(list) ? list.filter(g => g && typeof g.username === 'string') : [];
}

// Session không giữ mật khẩu (trước đây mật khẩu bị gửi sang Admin khi vào phòng).

function saveSession(acc) {
  const { password, ...publicUser } = acc;
  storeSet('session', SESSION_KEY, JSON.stringify(publicUser));
}

// Nén ảnh Avatar Admin tải lên về 96x96 WebP, cắt vuông ở giữa (không làm méo ảnh).

function teardownPeer() {
  clearInterval(timerInterval);
  const old = peer;
  peer = null;
  clientConn = null;
  hostConnections = [];
  if (old) {
    try { old.destroy(); } catch (err) { /* bỏ qua */ }
  }
}

function ownPlayer(name) {
  return roomState && typeof name === 'string' && Object.prototype.hasOwnProperty.call(roomState.players, name)
    ? roomState.players[name]
    : null;
}

// ==================== LOGIC PHÍA ADMIN (HOST P2P) ====================

function openHostRoom(retry) {
  if (typeof Peer === 'undefined') return notify(PEER_MISSING, 'danger');

  const btn = document.getElementById('btnCreateRoom');
  const resetBtn = () => {
    btn.disabled = false;
    btn.innerHTML = icon('plus') + ' Mở phòng &amp; sinh mã';
  };
  btn.disabled = true;
  btn.textContent = 'Đang khởi tạo trạm phát P2P...';

  const code = generateCode();
  const maxQ = clampInt(document.getElementById('maxQuestionsInput').value, 4, 25, 8);
  const duration = clampInt(document.getElementById('timerDurationInput').value, 5, 120, 15);
  document.getElementById('maxQuestionsInput').value = maxQ;

  teardownPeer();
  const hostPeer = new Peer(PEER_PREFIX + code, PEER_CONFIG);
  peer = hostPeer;

  hostPeer.on('open', () => {
    resetBtn();
    setConnBadge(true, 'Phòng ' + code);

    roomState = {
      code,
      maxQuestions: maxQ,
      timerDuration: duration,
      locked: false,
      status: 'lobby', // lobby | gacha | playing | ended
      sealInfo: null,  // Chứa lịch Gacha ẩn (Admin không được đọc)
      avatars: uploadedAvatars,
      currentQuestion: null,
      questionStartTime: 0,
      timeLeft: duration,
      askedIds: [],
      votes: {},
      debateJudged: {},
      players: {}
    };
    renderUI();
  });

  hostPeer.on('connection', (conn) => {
    hostConnections.push(conn);
    conn.on('data', (data) => handleHostMessage(conn, data));
    conn.on('close', () => { hostConnections = hostConnections.filter(c => c !== conn); });
  });

  hostPeer.on('error', (err) => {
    if (peer !== hostPeer) return;
    resetBtn();
    if (err.type === 'unavailable-id' && retry < 3) return openHostRoom(retry + 1);
    notify('Lỗi kết nối PeerJS: ' + err.type + '. Thử bấm tạo lại nhé!', 'danger');
  });
}

// Danh tính người gửi gắn theo kết nối lúc JOIN; mọi "username" do client tự khai trong gói tin đều bị bỏ qua.

function handleHostMessage(conn, data) {
  if (!roomState || !data || typeof data !== 'object') return;
  if (data.type === 'JOIN') return handleJoinOnHost(conn, data.user);

  const player = ownPlayer(conn.gvUsername);
  if (!player) return;

  if (data.type === 'UPDATE_AVATAR') {
    const avatar = safeImgSrc(data.avatar);
    if (avatar && roomState.avatars.includes(avatar)) {
      player.avatar = avatar;
      broadcastRoomState();
    }
  } else if (data.type === 'ACTION') {
    processGuestActionOnHost({ username: player.username, optIndex: data.optIndex });
  } else if (data.type === 'RESOLVE_CARD') {
    processCardResolutionOnHost({ username: player.username, targetUsername: data.targetUsername });
  } else if (data.type === 'EMOJI') {
    relayEmoji(conn, player, data.emojiId);
  }
}

function handleJoinOnHost(conn, user) {
  if (!user || typeof user !== 'object') return;
  const username = cleanText(user.username, 32);
  if (!isValidUsername(username)) return;

  conn.gvUsername = username;
  if (!ownPlayer(username)) {
    roomState.players[username] = {
      username,
      displayName: cleanText(user.displayName, 24) || username,
      avatar: safeImgSrc(user.avatar) || roomState.avatars[0],
      stats: { study: 100, health: 100, finance: 100, character: 100 },
      effects: { shield: 0, doubleGain: false, halfGain: false, frozen: false, gamble: null },
      pendingCard: null,
      cardLog: '',
      answeredCurrent: false,
      votedOption: null,
      lastReactionMs: null,
      totalTimeMs: 0,
      lastFeedback: '',
      eliminated: false
    };
  }
  broadcastRoomState();
}

function relayEmoji(fromConn, player, emojiId) {
  if (!isEmojiId(emojiId)) return;
  const now = Date.now();
  if (now - (fromConn.gvLastEmojiAt || 0) < 1000) return; // chống spam phía Admin
  fromConn.gvLastEmojiAt = now;

  spawnEmojiBubble(emojiId, player.displayName);
  const payload = { type: 'EMOJI', emojiId, displayName: player.displayName };
  // Không gửi lại cho người gửi (họ đã tự hiện bong bóng) → hết bong bóng đôi.
  hostConnections.forEach(c => { if (c.open && c !== fromConn) c.send(payload); });
}

function hostSendEmoji(emojiId) {
  if (!roomState || !isEmojiId(emojiId)) return;
  const now = Date.now();
  if (now - lastEmojiSentAt < EMOJI_COOLDOWN_MS) return;
  lastEmojiSentAt = now;

  const user = getCurrentUser();
  const displayName = user ? user.displayName : 'Quản trò';
  spawnEmojiBubble(emojiId, displayName);
  startEmojiCooldown(document.getElementById('adminEmojiButtons'));
  hostConnections.forEach(c => { if (c.open) c.send({ type: 'EMOJI', emojiId, displayName }); });
}

// Guest chỉ nhận nhãn đáp án — không nhận isPositive/delta/msg (trước đây lộ đáp án đúng qua DevTools).

function publicQuestion(q) {
  if (!q) return null;
  return {
    id: q.id,
    type: q.type,
    question: q.question,
    isTieBreaker: !!q.isTieBreaker,
    options: q.options.map(o => ({ label: o.label }))
  };
}

// Đồng hồ tính theo Date.now() nên không trôi khi tab Admin bị trình duyệt làm chậm.

function tickQuestionTimer() {
  if (!roomState || roomState.status !== 'playing') {
    clearInterval(timerInterval);
    return;
  }
  const elapsed = Math.floor((Date.now() - roomState.questionStartTime) / 1000);
  roomState.timeLeft = Math.max(0, roomState.timerDuration - elapsed);
  if (roomState.timeLeft <= 0) {
    clearInterval(timerInterval);
    // Khóa người chưa kịp trả lời và cộng full thời gian phạt vào Fairplay
    Object.values(roomState.players).forEach(p => {
      if (!p.answeredCurrent && !p.eliminated) {
        p.answeredCurrent = true;
        p.lastReactionMs = roomState.timerDuration * 1000;
        p.totalTimeMs += p.lastReactionMs;
        p.lastFeedback = '⌛ Hết giờ! Bạn do dự trước cám dỗ (+0 điểm).';
        consumeTurnEffects(p);
      }
    });
  }
  broadcastRoomState();
}

// ==================== LOGIC PHÍA GUEST (CLIENT P2P) ====================

function choiceKey() {
  return roomState && roomState.currentQuestion
    ? roomState.currentQuestion.id + ':' + roomState.questionStartTime
    : null;
}

// ==================== HIỂN THỊ HIỆU ỨNG & BẢNG XẾP HẠNG ====================

function effectChips(p) {
  const chips = [];
  if (p.effects.shield > 0) chips.push(`<span class="fx-chip fx-shield" title="Đại Ma Khiên">${icon('shield')}×${p.effects.shield}</span>`);
  if (p.effects.doubleGain) chips.push(`<span class="fx-chip fx-double" title="Nhân đôi điểm cộng">${icon('bolt')}×2</span>`);
  if (p.effects.halfGain) chips.push(`<span class="fx-chip fx-half" title="Giảm 50% điểm cộng">${icon('leaf')}50%</span>`);
  if (p.effects.frozen) chips.push(`<span class="fx-chip fx-frozen" title="Bị đóng băng">${icon('snow')}Đóng băng</span>`);
  if (p.effects.gamble !== null) chips.push(`<span class="fx-chip fx-gamble" title="Tay Tất Bạc Đồng">${icon('dice')}${p.effects.gamble > 0 ? '+50' : '-50'}</span>`);
  return chips.join('');
}

// ==================== RENDER GIAO DIỆN ====================
let endedShown = false;

// ---------- Đường đua tuổi 16 → 30 ----------
let runnerRatio = 0;
let laneWidth = 0;

function renderRaceTrack(player) {
  const ratio = Math.max(0, Math.min(1, roomState.askedIds.length / roomState.maxQuestions));
  const ageIdx = Math.min(4, Math.floor(ratio * 4.99));
  document.querySelectorAll('#ageTimeline .age-node').forEach((node, idx) => {
    node.classList.toggle('active', idx === ageIdx);
    node.classList.toggle('passed', idx < ageIdx);
  });
  runnerRatio = ratio;
  const img = document.getElementById('raceRunnerImg');
  setImgIfChanged(img, safeImgSrc(player.avatar, DEFAULT_AVATARS[0]));
  placeRunner();
}

function placeRunner() {
  const lane = document.getElementById('raceLane');
  const runner = document.getElementById('raceRunner');
  const fill = document.getElementById('raceFill');
  if (!lane || !runner || !fill) return;
  const width = laneWidth || lane.clientWidth;
  runner.style.transform = `translateX(${Math.round(width * runnerRatio)}px)`;
  fill.style.transform = `scaleX(${runnerRatio})`;
}

function initRaceObserver() {
  const lane = document.getElementById('raceLane');
  if (!lane || typeof ResizeObserver === 'undefined') return;
  new ResizeObserver((entries) => {
    laneWidth = entries[0].contentRect.width;
    placeRunner();
  }).observe(lane);
}

// ---------- 4 chỉ số sinh tồn ----------

function renderStatBars(player) {
  STAT_KEYS.forEach(key => {
    const val = player.stats[key];
    const valueEl = document.getElementById(`val-${key}`);
    const bar = document.getElementById(`bar-${key}`);
    const box = bar.closest('.stat-box');

    const prev = valueEl.dataset.prev === undefined ? null : Number(valueEl.dataset.prev);
    setTextIfChanged(valueEl, String(val));
    if (prev !== null && prev !== val) {
      popValue(valueEl);
      showDelta(box, val - prev);
    }
    valueEl.dataset.prev = String(val);

    bar.style.transform = `scaleX(${Math.min(100, val) / 100})`;
    bar.parentElement.setAttribute('aria-valuenow', String(Math.min(100, val)));
    // Màu theo trạng thái bằng class → tự trở lại bình thường khi chỉ số hồi phục (trước đây bị kẹt đỏ/vàng).
    box.classList.toggle('is-low', val <= 25);
    box.classList.toggle('is-mid', val > 25 && val <= 50);
    box.classList.toggle('is-over', val > 100);
  });
}

// ---------- Thẻ Gacha ----------

function renderGachaArea(player) {
  const area = document.getElementById('guestGachaCardArea');
  if (!(player.pendingCard || player.cardLog)) {
    area.classList.add('hidden');
    return;
  }
  area.classList.remove('hidden');

  if (player.pendingCard) {
    const c = player.pendingCard;
    const targets = Object.values(roomState.players)
      .filter(t => !t.eliminated && (c.allowSelf || t.username !== player.username));
    setHTMLIfChanged(area, `
      <span class="gacha-type-tag ${c.deck === 'Cơ Hội' ? 'tag-chance' : 'tag-fate'}">Thẻ ${esc(c.deck)}</span>
      <h3 class="gacha-title">${icon('cards')} ${esc(c.name)}</h3>
      <p class="gacha-desc">${esc(c.desc)}</p>
      <div class="gacha-targets">
        ${targets.map(t => `
          <button type="button" class="btn-warning btn-sm" data-target-user="${esc(t.username)}">
            ${icon('target')} Chọn: ${t.username === player.username ? 'Chính mình' : esc(t.displayName)}
          </button>
        `).join('')}
      </div>
    `);
  } else {
    setHTMLIfChanged(area, `<div class="gacha-log">${richText(player.cardLog)}</div>`);
  }
}

// ---------- Câu hỏi hiện tại ----------

function renderGuestQuestion(player) {
  const waitEl = document.getElementById('guestWaitingText');
  const activeEl = document.getElementById('guestActiveQ');

  if (roomState.status !== 'playing' || !roomState.currentQuestion) {
    waitEl.classList.remove('hidden');
    setHTMLIfChanged(waitEl, roomState.status === 'gacha'
      ? `${icon('dice')} Đang trong lượt mở thẻ Gacha! Chờ Quản trò chuyển sang câu hỏi...`
      : `${icon('hourglass')} ${roomState.askedIds.length
        ? 'Đang chờ Quản trò phát câu hỏi tiếp theo...'
        : 'Đã vào phòng! Đang chờ Quản trò xáo bài và phát câu hỏi...'}`);
    activeEl.classList.add('hidden');
    return;
  }

  waitEl.classList.add('hidden');
  activeEl.classList.remove('hidden');

  const cq = roomState.currentQuestion;
  const typeMap = { scenario: 'Tình huống cuộc sống', debate: 'Tranh luận (vote nhanh +5đ)', quiz: 'Kiến thức' };
  setHTMLIfChanged(document.getElementById('guestQBadge'),
    cq.isTieBreaker ? `${icon('bolt')} Câu phụ phân định hòa` : esc(typeMap[cq.type] || 'Câu hỏi'));
  setHTMLIfChanged(document.getElementById('guestQTitle'), richText(cq.question));

  const gTimer = document.getElementById('guestTimerDisplay');
  setHTMLIfChanged(gTimer, `${icon('timer')} ${roomState.timeLeft}s`);
  gTimer.classList.toggle('urgent', roomState.timeLeft <= 5 && roomState.timeLeft > 0);

  const key = choiceKey();
  const chosen = myChoice.key === key ? myChoice.idx : null;
  const disabled = player.answeredCurrent || player.eliminated || roomState.timeLeft <= 0 || chosen !== null;
  setHTMLIfChanged(document.getElementById('guestOptionsArea'), cq.options.map((opt, idx) => `
    <button type="button" class="option-btn${chosen === idx ? ' selected' : ''}" ${disabled ? 'disabled' : ''}
            ${chosen === idx ? 'aria-pressed="true"' : ''} onclick="sendGuestAction(${idx})">
      ${richText(opt.label)}
    </button>
  `).join(''));

  setHTMLIfChanged(document.getElementById('guestFeedback'), richText(player.lastFeedback || ''));

  const debateChart = document.getElementById('guestDebateChart');
  if (cq.type === 'debate' && player.answeredCurrent) {
    debateChart.classList.remove('hidden');
    renderVoteChart(debateChart, cq, roomState.votes, false);
  } else {
    debateChart.classList.add('hidden');
  }
}

// ---------- Biểu đồ bình chọn ----------

function renderVoteChart(el, q, votes, isAdmin) {
  if (el._barQuestion !== q.id) {
    el._barQuestion = q.id;
    el._barPrev = [];
  }
  if (!setHTMLIfChanged(el, buildVoteChartHTML(q, votes, isAdmin))) return;

  const prev = el._barPrev || [];
  const now = [];
  el.querySelectorAll('.bar-fill').forEach((fill, i) => {
    const w = Number(fill.dataset.w) || 0;
    now.push(w);
    if (prev[i] !== undefined && prev[i] !== w) {
      motion(fill, [{ transform: `scaleX(${prev[i]})` }, { transform: `scaleX(${w})` }],
        { duration: 400, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' });
    }
  });
  el._barPrev = now;
}

function initUI() {
  const gachaArea = document.getElementById('guestGachaCardArea');
  if (gachaArea) {
    gachaArea.addEventListener('click', (ev) => {
      const btn = ev.target.closest('[data-target-user]');
      if (btn) sendCardTarget(btn.dataset.targetUser);
    });
  }
  initRaceObserver();
}

// [3.0:BRIDGE] BEGIN
// Cầu nối tạm: ES module không tạo biến toàn cục, nên 21 hàm được gọi từ onclick/onsubmit/onchange
// (17 chỗ trong index.html + 6 chỗ trong template động) phải gắn lên window. Xóa ở Bước 3.8.
Object.assign(window, {
  // markup tĩnh
  switchAuthTab, handleLogin, quickFillAdmin, handleRegisterGuest, logout,
  handleAvatarUpload, createHostRoom, hostSealAndShuffle, hostStartGame,
  hostTriggerTieBreaker, hostEndGame, hostCloseRoom, hostAddQuestion,
  hostProceedAfterGacha, joinHostRoom, hostResumeGame,
  // template động
  hostPushQuestion, sendGuestAction, sendCardTarget, sendEmojiReaction, hostJudgeDebate
});
// [3.0:BRIDGE] END

initUI();
renderUI();
