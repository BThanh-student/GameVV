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

const PEER_PREFIX = 'ddtl-2026-';
const PEER_CONFIG = {
  config: {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' }
    ]
  }
};

// ==================== BỘ EMOJI .WEBP TRONG THƯ MỤC DỰ ÁN ====================
const EMOJI_LIBRARY = [
  { id: 'haha', src: 'assets/emojis/haha.webp', fallback: '😂', label: 'Haha' },
  { id: 'fire', src: 'assets/emojis/fire.webp', fallback: '🔥', label: 'Gắt' },
  { id: 'skull', src: 'assets/emojis/skull.webp', fallback: '💀', label: 'Toang' },
  { id: 'cry', src: 'assets/emojis/cry.webp', fallback: '😭', label: 'Khóc' },
  { id: 'clap', src: 'assets/emojis/clap.webp', fallback: '👏', label: 'Đỉnh' },
  { id: 'clown', src: 'assets/emojis/clown.webp', fallback: '🤡', label: 'Hề' }
];

// Avatar mặc định (SVG Data URI siêu nhẹ) + ảnh Admin tải lên
const DEFAULT_AVATARS = [
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%231d4ed8'/><text x='50' y='65' font-size='50' text-anchor='middle' fill='white'>🦁</text></svg>",
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23047857'/><text x='50' y='65' font-size='50' text-anchor='middle' fill='white'>🐉</text></svg>",
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23b45309'/><text x='50' y='65' font-size='50' text-anchor='middle' fill='white'>🦊</text></svg>",
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%236d28d9'/><text x='50' y='65' font-size='50' text-anchor='middle' fill='white'>🦅</text></svg>",
  "data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 100 100'><rect width='100' height='100' fill='%23be123c'/><text x='50' y='65' font-size='50' text-anchor='middle' fill='white'>🐺</text></svg>"
];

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
let roomStateRevision = 0;
let lastAppliedRoomRevision = 0;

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
  const raw = localStorage.getItem('local_guest_accounts_v2');
  const guests = raw ? JSON.parse(raw) : [];
  return [
    { username: 'admin', password: '123456', displayName: 'Quản Trò (Admin)', role: 'admin', avatar: DEFAULT_AVATARS[0] },
    ...guests
  ];
}

function createPlayerId() {
  if (window.crypto && typeof window.crypto.randomUUID === 'function') {
    return `player-${window.crypto.randomUUID()}`;
  }
  return `player-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
}

function getCurrentUser() {
  const raw = sessionStorage.getItem('currentUser_v2');
  if (!raw) return null;

  const user = JSON.parse(raw);
  if (user.role === 'guest' && !user.playerId) {
    // Tạo ID thiết bị/tài khoản ổn định. Username có thể trùng giữa các máy
    // vì tài khoản Guest hiện được lưu localStorage riêng trên từng thiết bị.
    user.playerId = createPlayerId();
    sessionStorage.setItem('currentUser_v2', JSON.stringify(user));

    const guestsRaw = localStorage.getItem('local_guest_accounts_v2');
    const guests = guestsRaw ? JSON.parse(guestsRaw) : [];
    const index = guests.findIndex((item) =>
      item.username.toLowerCase() === String(user.username).toLowerCase()
    );
    if (index >= 0) {
      guests[index] = { ...guests[index], playerId: user.playerId };
      localStorage.setItem('local_guest_accounts_v2', JSON.stringify(guests));
    }
  }

  return user;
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
  if (!acc) return alert('Sai tên đăng nhập hoặc mật khẩu!');
  sessionStorage.setItem('currentUser_v2', JSON.stringify(acc));
  renderUI();
}

function handleRegisterGuest(e) {
  e.preventDefault();
  const displayName = document.getElementById('regDisplay').value.trim();
  const username = document.getElementById('regUser').value.trim();
  const password = document.getElementById('regPass').value.trim() || '123';

  if (username.toLowerCase() === 'admin') return alert('Không thể đặt trùng tên admin!');
  const raw = localStorage.getItem('local_guest_accounts_v2');
  const guests = raw ? JSON.parse(raw) : [];
  const idx = guests.findIndex(g => g.username.toLowerCase() === username.toLowerCase());

  const newAcc = { username, password, displayName, role: 'guest', avatar: selectedRegAvatar, playerId: createPlayerId() };
  if (idx === -1) guests.push(newAcc);
  else guests[idx] = newAcc;

  localStorage.setItem('local_guest_accounts_v2', JSON.stringify(guests));
  sessionStorage.setItem('currentUser_v2', JSON.stringify(newAcc));
  renderUI();
}

// Nén ảnh Avatar Admin tải lên về 96x96 WebP/JPEG siêu nhẹ
function handleAvatarUpload(e) {
  const files = Array.from(e.target.files).slice(0, 8);
  files.forEach(file => {
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = 96; canvas.height = 96;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0, 96, 96);
        const compressed = canvas.toDataURL('image/webp', 0.75);
        uploadedAvatars.push(compressed);
        renderAdminAvatarPreview();
      };
      img.src = ev.target.result;
    };
    reader.readAsDataURL(file);
  });
}

function renderAdminAvatarPreview() {
  document.getElementById('adminAvatarPreview').innerHTML = uploadedAvatars.map(src => `
    <div class="avatar-choice"><img src="${src}" alt="avatar" /></div>
  `).join('');
}

function renderAvatarPicker(containerId, currentSrc, onSelect) {
  const list = (roomState && roomState.avatars) ? roomState.avatars : uploadedAvatars;
  const el = document.getElementById(containerId);
  if (!el) return;
  el.innerHTML = list.map((src, i) => `
    <div class="avatar-choice ${src === currentSrc ? 'selected' : ''}" data-idx="${i}">
      <img src="${src}" alt="avt" />
    </div>
  `).join('');
  el.querySelectorAll('.avatar-choice').forEach(node => {
    node.onclick = () => onSelect(list[parseInt(node.dataset.idx)]);
  });
}

function logout() {
  clearInterval(timerInterval);
  if (peer) { peer.destroy(); peer = null; }
  hostConnections = [];
  clientConn = null;
  roomState = null;
  sessionStorage.removeItem('currentUser_v2');
  renderUI();
}

function setConnBadge(online, text) {
  const el = document.getElementById('connStatusBadge');
  el.className = 'badge ' + (online ? 'badge-online' : 'badge-offline');
  el.innerText = text;
}

// ==================== LOGIC PHÍA ADMIN (HOST P2P) ====================
function generateCode() {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let res = '';
  for (let i = 0; i < 4; i++) res += chars[Math.floor(Math.random() * chars.length)];
  return res;
}

function createHostRoom() {
  const btn = document.getElementById('btnCreateRoom');
  btn.disabled = true;
  btn.innerText = 'Đang khởi tạo trạm phát P2P...';

  const code = generateCode();
  const maxQ = parseInt(document.getElementById('maxQuestionsInput').value) || 8;
  const duration = parseInt(document.getElementById('timerDurationInput').value) || 15;

  clearInterval(timerInterval);
  if (peer) peer.destroy();
  hostConnections = [];
  roomState = null;
  roomStateRevision = 0;
  lastAppliedRoomRevision = 0;
  peer = new Peer(PEER_PREFIX + code, PEER_CONFIG);

  peer.on('open', () => {
    btn.disabled = false;
    btn.innerText = '+ Mở Phòng & Sinh Mã';
    setConnBadge(true, '🟢 Phòng ' + code);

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

  peer.on('connection', (conn) => {
    conn.on('data', (data) => {
      if (!roomState || !data || typeof data.type !== 'string') return;

      if (data.type === 'JOIN') {
        const u = data.user;
        const playerId = u && typeof u.playerId === 'string' ? u.playerId : '';
        const username = u && typeof u.username === 'string' ? u.username.trim() : '';

        if (!playerId || !username || !u || u.role !== 'guest') {
          conn.send({
            type: 'JOIN_REJECTED',
            message: 'Thông tin người chơi không hợp lệ. Hãy đăng xuất và đăng nhập lại.'
          });
          return;
        }

        // Một playerId chỉ được điều khiển bởi một kết nối đang hoạt động.
        const existingConnection = hostConnections.find((item) =>
          item !== conn && item.open && item.playerId === playerId
        );
        if (existingConnection) {
          conn.send({
            type: 'JOIN_REJECTED',
            message: 'Tài khoản này đã tham gia phòng trên một thiết bị/phiên khác.'
          });
          return;
        }

        if (!roomState.players[playerId]) {
          roomState.players[playerId] = {
            playerId,
            username,
            online: true,
            displayName: String(u.displayName || username).slice(0, 60),
            avatar: u.avatar || roomState.avatars[0],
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
        } else {
          // Reconnect cùng playerId: giữ nguyên điểm và trạng thái trận.
          roomState.players[playerId].online = true;
        }

        conn.playerId = playerId;
        if (!hostConnections.includes(conn)) hostConnections.push(conn);
        conn.send({ type: 'JOIN_ACCEPTED', playerId });
        broadcastRoomState();
        return;
      }

      // Sau JOIN, danh tính được lấy từ chính kết nối PeerJS,
      // không tin username/playerId do client tự gửi trong từng hành động.
      const playerId = conn.playerId;
      const player = playerId ? roomState.players[playerId] : null;
      if (!player) return;

      if (data.type === 'UPDATE_AVATAR') {
        if (typeof data.avatar === 'string' && data.avatar.length <= 500000) {
          player.avatar = data.avatar;
          broadcastRoomState();
        }
      } else if (data.type === 'ACTION') {
        processGuestActionOnHost(data, playerId);
      } else if (data.type === 'RESOLVE_CARD') {
        processCardResolutionOnHost(data, playerId);
      } else if (data.type === 'EMOJI') {
        const payload = {
          type: 'EMOJI',
          emojiId: data.emojiId,
          displayName: player.displayName
        };
        spawnEmojiBubble(payload.emojiId, payload.displayName);
        hostConnections.forEach((c) => {
          if (c.open) c.send(payload);
        });
      }
    });

    conn.on('close', () => {
      hostConnections = hostConnections.filter((item) => item !== conn);
      if (roomState && conn.playerId && roomState.players[conn.playerId]) {
        roomState.players[conn.playerId].online = false;
        broadcastRoomState();
      }
    });
  });

  peer.on('error', (err) => {
    btn.disabled = false;
    btn.innerText = '+ Mở Phòng & Sinh Mã';
    alert('Lỗi kết nối PeerJS: ' + err.type + '. Thử bấm tạo lại nhé!');
  });
}

function broadcastRoomState() {
  if (!roomState) return;

  // Tạo snapshot độc lập cho mỗi broadcast; không gửi lịch Gacha bí mật.
  const safeState = JSON.parse(JSON.stringify(roomState));
  safeState.sealInfo = roomState.sealInfo
    ? { sealHash: roomState.sealInfo.sealHash }
    : null;
  safeState.revision = ++roomStateRevision;

  hostConnections = hostConnections.filter((conn) => conn.open);
  hostConnections.forEach((conn) => {
    conn.send({ type: 'SYNC_STATE', state: safeState });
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
      return alert(`Đã chạm giới hạn ${roomState.maxQuestions} câu hỏi chính thức!`);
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

  timerInterval = setInterval(() => {
    if (!roomState || roomState.status !== 'playing') {
      clearInterval(timerInterval);
      return;
    }
    roomState.timeLeft--;
    if (roomState.timeLeft <= 0) {
      roomState.timeLeft = 0;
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
  }, 1000);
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

function processCardResolutionOnHost(data, casterPlayerId) {
  const caster = roomState.players[casterPlayerId];
  const target = roomState.players[data.targetPlayerId];
  if (!caster || !caster.pendingCard || !target || target.eliminated) return;
  if (!caster.pendingCard.allowSelf && target.playerId === casterPlayerId) return;

  const card = caster.pendingCard;
  caster.pendingCard = null;
  const isSelf = caster.playerId === target.playerId;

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
function processGuestActionOnHost(data, playerId) {
  const player = roomState.players[playerId];
  const q = roomState.currentQuestion;
  if (!player || !q || !Number.isInteger(data.optIndex) || !q.options[data.optIndex] || player.answeredCurrent || player.eliminated || roomState.status !== 'playing') return;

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
  if (roomState && roomState.locked) return alert('Game đã bắt đầu, số câu hỏi đã bị khóa cứng!');
  const type = document.getElementById('newQType').value;
  const question = document.getElementById('newQText').value.trim();
  const optA = document.getElementById('newQOptA').value.trim();
  const optB = document.getElementById('newQOptB').value.trim();
  if (!question || !optA || !optB) return alert('Nhập đủ nội dung và 2 phương án!');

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
  if (!hasScoreTie()) return alert('Hiện không có đội nào bằng tổng điểm nhau!');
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
  clearInterval(timerInterval);
  if (peer) { peer.destroy(); peer = null; }
  hostConnections = [];
  roomState = null;
  setConnBadge(false, 'Chưa mở phòng');
  renderUI();
}

// ==================== LOGIC PHÍA GUEST (CLIENT P2P) ====================
function joinHostRoom() {
  const code = document.getElementById('joinCodeInput').value.trim().toUpperCase();
  if (code.length !== 4) return alert('Nhập đủ 4 ký tự mã phòng!');

  const btn = document.getElementById('btnJoinRoom');
  btn.disabled = true;
  btn.innerText = 'Đang kết nối phòng ' + code + '...';

  const user = getCurrentUser();
  if (!user || user.role !== 'guest' || !user.playerId) {
    btn.disabled = false;
    btn.innerText = 'Kết Nối Vào Phòng';
    return alert('Không đọc được hồ sơ Guest. Hãy đăng xuất rồi đăng nhập lại.');
  }

  if (peer) peer.destroy();
  clientConn = null;
  roomState = null;
  lastAppliedRoomRevision = 0;
  peer = new Peer(PEER_CONFIG);

  peer.on('open', () => {
    clientConn = peer.connect(PEER_PREFIX + code, { reliable: true });
    const timeout = setTimeout(() => {
      if (!roomState) {
        btn.disabled = false;
        btn.innerText = 'Kết Nối Vào Phòng';
        alert('Không tìm thấy phòng ' + code + '! Kiểm tra lại mã hoặc mạng.');
      }
    }, 7000);

    clientConn.on('open', () => {
      clearTimeout(timeout);
      btn.disabled = false;
      btn.innerText = 'Kết Nối Vào Phòng';
      setConnBadge(true, '🟡 Đã kết nối, đang đăng ký...');
      clientConn.send({
        type: 'JOIN',
        user: {
          playerId: user.playerId,
          username: user.username,
          displayName: user.displayName,
          role: user.role,
          avatar: user.avatar
        }
      });
    });

    clientConn.on('data', (data) => {
      if (data.type === 'JOIN_REJECTED') {
        setConnBadge(false, '🔴 Chưa vào phòng');
        alert(data.message || 'Không thể tham gia phòng.');
        roomState = null;
        renderUI();
      } else if (data.type === 'JOIN_ACCEPTED') {
        setConnBadge(true, '🟢 Phòng ' + code);
      } else if (data.type === 'SYNC_STATE') {
        if (!data.state) return;
        const incomingRevision = Number(data.state.revision || 0);
        if (incomingRevision && incomingRevision < lastAppliedRoomRevision) return;
        if (incomingRevision) lastAppliedRoomRevision = incomingRevision;
        roomState = data.state;
        renderUI();
      } else if (data.type === 'EMOJI') {
        spawnEmojiBubble(data.emojiId, data.displayName);
      }
    });

    clientConn.on('close', () => {
      setConnBadge(false, '🔴 Mất kết nối');
      alert('Quản trò đã đóng phòng hoặc kết nối bị ngắt!');
      roomState = null;
      renderUI();
    });

    clientConn.on('error', (err) => {
      console.error('PeerJS guest connection error:', err);
      btn.disabled = false;
      btn.innerText = 'Kết Nối Vào Phòng';
      setConnBadge(false, '🔴 Lỗi kết nối');
    });
  });

  peer.on('error', (err) => {
    btn.disabled = false;
    btn.innerText = 'Kết Nối Vào Phòng';
    setConnBadge(false, '🔴 Không kết nối');
    alert('Lỗi PeerJS: ' + (err.type || 'unknown') + '. Kiểm tra mã phòng và kết nối mạng.');
  });
}

function sendGuestAction(optIndex) {
  if (!clientConn || !clientConn.open) return alert('Mất kết nối tới Quản trò!');
  if (!Number.isInteger(optIndex)) return;
  clientConn.send({ type: 'ACTION', optIndex });
}

function sendCardTarget(targetPlayerId) {
  if (!clientConn || !clientConn.open) return;
  clientConn.send({ type: 'RESOLVE_CARD', targetPlayerId });
}

function sendEmojiReaction(emojiId) {
  if (!clientConn || !clientConn.open) return;
  const now = Date.now();
  if (now - lastEmojiSentAt < 2500) return; // Hồi chiêu 2.5s chống spam
  lastEmojiSentAt = now;
  clientConn.send({ type: 'EMOJI', emojiId });
  const user = getCurrentUser();
  spawnEmojiBubble(emojiId, user.displayName);
}

function spawnEmojiBubble(emojiId, senderName) {
  const item = EMOJI_LIBRARY.find(e => e.id === emojiId);
  if (!item) return;
  const stage = document.getElementById('floatingStage');
  const bubble = document.createElement('div');
  bubble.className = 'msg-bubble';
  bubble.style.right = (10 + Math.floor(Math.random() * 90)) + 'px';
  bubble.innerHTML = `
    <img src="${item.src}" alt="${item.label}" onerror="this.outerHTML='<span style=font-size:18px>${item.fallback}</span>'" />
    <span>${senderName}</span>
  `;
  stage.appendChild(bubble);
  setTimeout(() => bubble.remove(), 3300);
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
    el.innerHTML = '<p style="color:var(--muted);font-size:0.85rem;">Chưa có đội nào vào phòng.</p>';
    return;
  }
  el.innerHTML = sorted.map((p, idx) => {
    const icons = [];
    if (p.effects.shield > 0) icons.push(`🛡️x${p.effects.shield}`);
    if (p.effects.doubleGain) icons.push('⚡x2');
    if (p.effects.halfGain) icons.push('🌿50%');
    if (p.effects.frozen) icons.push('🧊Đóng băng');
    if (p.effects.gamble !== null) icons.push(`🎲${p.effects.gamble > 0 ? '+50' : '-50'}`);
    const lowStat = !p.eliminated && (p.stats.study <= 25 || p.stats.health <= 25 || p.stats.finance <= 25 || p.stats.character <= 25);

    return `
      <div class="sb-row ${p.eliminated ? 'eliminated' : ''}">
        <div class="sb-rank">#${idx + 1}</div>
        <img class="avatar-img" src="${p.avatar}" alt="avt" />
        <div class="sb-info">
          <div class="sb-name">${p.displayName} ${lowStat ? '⚠️' : ''}</div>
          <div class="sb-sub">
            <span>⏱ ${(p.totalTimeMs / 1000).toFixed(1)}s</span>
            ${icons.length ? `<span>${icons.join(' ')}</span>` : ''}
          </div>
          <div class="sb-sub" style="font-size:0.72rem; flex-wrap:wrap; gap:4px;">
            <span>📚 ${p.stats.study}</span>
            <span>❤️ ${p.stats.health}</span>
            <span>💰 ${p.stats.finance}</span>
            <span>🌟 ${p.stats.character}</span>
          </div>
        </div>
        <div class="sb-score">${p.eliminated ? '💀' : p.total}</div>
      </div>
    `;
  }).join('');
}

// ==================== RENDER GIAO DIỆN ====================
function renderUI() {
  const user = getCurrentUser();
  const authScreen = document.getElementById('authScreen');
  const adminScreen = document.getElementById('adminScreen');
  const guestScreen = document.getElementById('guestScreen');
  const leaderboardScreen = document.getElementById('leaderboardScreen');
  const userBar = document.getElementById('userBar');

  [authScreen, adminScreen, guestScreen, leaderboardScreen].forEach(el => el.classList.add('hidden'));

  if (!user) {
    userBar.classList.add('hidden');
    authScreen.classList.remove('hidden');
    return;
  }

  userBar.classList.remove('hidden');
  const badge = document.getElementById('userBadge');
  badge.innerText = user.role === 'admin' ? 'QUẢN TRÒ' : 'ĐỘI CHƠI';
  badge.className = 'badge ' + (user.role === 'admin' ? 'badge-admin' : 'badge-guest');
  document.getElementById('headerAvatar').src = user.avatar || DEFAULT_AVATARS[0];
  document.getElementById('userDisplay').innerText = user.displayName;

  if (roomState && roomState.status === 'ended') {
    leaderboardScreen.classList.remove('hidden');
    document.getElementById('adminLeaderboardActions').classList.toggle('hidden', user.role !== 'admin');
    renderFinalLeaderboard();
    return;
  }

  if (user.role === 'admin') {
    adminScreen.classList.remove('hidden');
    renderAdminView();
  } else {
    guestScreen.classList.remove('hidden');
    renderGuestView(user);
  }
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

  document.getElementById('adminRoomCode').innerText = roomState.code;
  const playerCountEl = document.getElementById('adminPlayerCount');
  if (playerCountEl) playerCountEl.innerText = `${Object.keys(roomState.players).length} đội tham gia`;
  document.getElementById('adminRoomProgress').innerText =
    `Tiến độ: ${roomState.askedIds.length}/${roomState.maxQuestions} câu | ${roomState.locked ? '🔒 Đã khóa số câu' : 'Mở'}`;

  const sealBadge = document.getElementById('adminSealBadge');
  if (roomState.sealInfo) {
    sealBadge.innerText = `🔒 Đã niêm phong Gacha (${roomState.sealInfo.sealHash} - Ẩn lượt)`;
  } else {
    sealBadge.innerText = '⚠️ Chưa niêm phong bộ bài';
  }

  document.getElementById('btnSealDeck').disabled = roomState.locked;
  document.getElementById('btnStartGame').disabled = roomState.locked;
  document.getElementById('adminAddQBox').classList.toggle('hidden', roomState.locked);

  // Nút câu hỏi phụ chỉ hiện khi đã hết câu chính thức VÀ đang có hòa điểm
  const finishedMain = roomState.askedIds.length >= roomState.maxQuestions;
  document.getElementById('btnTieBreaker').classList.toggle('hidden', !(finishedMain && hasScoreTie()));

  // Danh sách câu hỏi
  document.getElementById('adminQuestionList').innerHTML = questionsBank.map(q => {
    const isAsked = roomState.askedIds.includes(q.id);
    const typeLabel = { scenario: 'Tình huống', debate: 'Tranh luận', quiz: 'Trắc nghiệm' }[q.type];
    return `
      <div class="q-item ${isAsked ? 'asked' : ''}">
        <div>
          <span class="badge">${typeLabel}</span>
          <div style="margin-top: 4px; font-size: 0.88rem;">${q.question}</div>
        </div>
        <button class="btn-sm" onclick="hostPushQuestion(${q.id})">${isAsked ? 'Phát lại' : 'Phát câu'}</button>
      </div>
    `;
  }).join('');

  // Đồng hồ & Câu hỏi hiện tại
  const timerEl = document.getElementById('adminTimerDisplay');
  const gachaBanner = document.getElementById('adminGachaBanner');
  const curQBox = document.getElementById('adminCurrentQBox');
  const voteChart = document.getElementById('adminVoteChart');

  if (roomState.status === 'gacha') {
    timerEl.classList.add('hidden');
    gachaBanner.classList.remove('hidden');
    curQBox.innerHTML = `<span style="color:#c084fc;">Lượt ${roomState.askedIds.length} kích hoạt ngẫu nhiên Sự Kiện Gacha!</span>`;
    voteChart.classList.add('hidden');
  } else {
    gachaBanner.classList.add('hidden');
    if (roomState.currentQuestion) {
      timerEl.classList.remove('hidden');
      timerEl.innerText = `⏱ ${roomState.timeLeft}s`;
      timerEl.classList.toggle('urgent', roomState.timeLeft <= 5 && roomState.timeLeft > 0);

      const cq = roomState.currentQuestion;
      curQBox.innerHTML = `<b style="color: #38bdf8; font-size: 1.02rem;">${cq.question}</b>`;
      if (cq.type === 'debate') {
        voteChart.classList.remove('hidden');
        voteChart.innerHTML = buildVoteChartHTML(cq, roomState.votes, true);
      } else {
        voteChart.classList.add('hidden');
      }
    } else {
      timerEl.classList.add('hidden');
      curQBox.innerHTML = 'Chưa phát câu hỏi nào.';
      voteChart.classList.add('hidden');
    }
  }

  // Bảng chi tiết & Fairplay
  const sorted = getSortedPlayers();
  document.getElementById('adminPlayerTable').innerHTML = sorted.map(p => {
    const fx = [];
    if (p.effects.shield > 0) fx.push(`🛡️x${p.effects.shield}`);
    if (p.effects.doubleGain) fx.push('⚡x2');
    if (p.effects.halfGain) fx.push('🌿50%');
    if (p.effects.frozen) fx.push('🧊Đóng băng');
    if (p.effects.gamble !== null) fx.push(`🎲${p.effects.gamble > 0 ? '+50' : '-50'}`);
    return `
      <tr>
        <td><b>${p.displayName}</b></td>
        <td><span class="badge ${p.online === false ? 'badge-offline' : 'badge-online'}">${p.online === false ? 'Ngoại tuyến' : 'Đang kết nối'}</span></td>
        <td>${p.stats.study}</td>
        <td>${p.stats.health}</td>
        <td>${p.stats.finance}</td>
        <td>${p.stats.character}</td>
        <td>${fx.join(' ') || '-'}</td>
        <td>${p.lastReactionMs !== null ? (p.lastReactionMs / 1000).toFixed(2) + 's' : '⏳'}</td>
        <td><b>${(p.totalTimeMs / 1000).toFixed(2)}s</b></td>
      </tr>
    `;
  }).join('');

  renderSidebarLeaderboard('adminSidebarLeaderboard');
}

function renderGuestView(user) {
  const joinBox = document.getElementById('guestJoinBox');
  const playBox = document.getElementById('guestPlayBox');

  if (!roomState || !roomState.players[user.playerId]) {
    joinBox.classList.remove('hidden');
    playBox.classList.add('hidden');
    return;
  }

  joinBox.classList.add('hidden');
  playBox.classList.remove('hidden');

  const player = roomState.players[user.playerId];
  document.getElementById('headerAvatar').src = player.avatar;

  // Lobby avatar picker
  const lobbyAvtBox = document.getElementById('guestLobbyAvatarBox');
  if (roomState.status === 'lobby' && roomState.avatars.length > 1) {
    lobbyAvtBox.classList.remove('hidden');
    renderAvatarPicker('guestAvatarPicker', player.avatar, (newAvt) => {
      if (clientConn && clientConn.open) {
        clientConn.send({ type: 'UPDATE_AVATAR', avatar: newAvt });
      }
    });
  } else {
    lobbyAvtBox.classList.add('hidden');
  }

  // Timeline tuổi
  const ratio = roomState.askedIds.length / roomState.maxQuestions;
  const ageIdx = Math.min(4, Math.floor(ratio * 4.99));
  document.querySelectorAll('#ageTimeline .age-node').forEach((node, idx) => {
    node.classList.toggle('active', idx === ageIdx);
    node.classList.toggle('passed', idx < ageIdx);
  });

  // 4 Thanh chỉ số
  ['study', 'health', 'finance', 'character'].forEach(key => {
    const val = player.stats[key];
    document.getElementById(`val-${key}`).innerText = val;
    const bar = document.getElementById(`bar-${key}`);
    bar.style.width = Math.min(100, val) + '%';
    if (val <= 25) bar.style.background = 'var(--danger)';
    else if (val <= 50) bar.style.background = 'var(--warning)';
  });

  document.getElementById('eliminatedBanner').classList.toggle('hidden', !player.eliminated);

  // Hiển thị thẻ Gacha nếu có
  const gachaArea = document.getElementById('guestGachaCardArea');
  if (player.pendingCard || player.cardLog) {
    gachaArea.classList.remove('hidden');
    if (player.pendingCard) {
      const c = player.pendingCard;
      const targets = Object.values(roomState.players).filter(t => !t.eliminated && (c.allowSelf || t.playerId !== player.playerId));
      gachaArea.innerHTML = `
        <span class="gacha-type-tag ${c.deck === 'Cơ Hội' ? 'tag-chance' : 'tag-fate'}">THẺ ${c.deck}</span>
        <h3 style="margin: 4px 0;">🃏 ${c.name}</h3>
        <p style="font-size: 0.9rem; margin-bottom: 12px;">${c.desc}</p>
        <div style="display: flex; gap: 8px; flex-wrap: wrap; justify-content: center;">
          ${targets.map(t => `
            <button class="btn-warning btn-sm" onclick="sendCardTarget('${t.playerId}')">
              🎯 Chọn: ${t.playerId === player.playerId ? 'Chính mình' : t.displayName}
            </button>
          `).join('')}
        </div>
      `;
    } else {
      gachaArea.innerHTML = `<div style="font-weight: 700; color: #e9d5ff;">${player.cardLog}</div>`;
    }
  } else {
    gachaArea.classList.add('hidden');
  }

  // Câu hỏi hiện tại
  const waitEl = document.getElementById('guestWaitingText');
  const activeEl = document.getElementById('guestActiveQ');

  if (roomState.status !== 'playing' || !roomState.currentQuestion) {
    waitEl.classList.remove('hidden');
    waitEl.innerText = roomState.status === 'gacha'
      ? '🎲 Đang trong lượt mở thẻ Gacha! Chờ Quản trò chuyển sang câu hỏi...'
      : '⏳ Đang chờ Quản trò phát câu hỏi tiếp theo...';
    activeEl.classList.add('hidden');
  } else {
    waitEl.classList.add('hidden');
    activeEl.classList.remove('hidden');

    const cq = roomState.currentQuestion;
    const typeMap = { scenario: 'Tình huống cuộc sống', debate: 'Tranh luận (Vote nhanh +5đ)', quiz: 'Kiến thức' };
    document.getElementById('guestQBadge').innerText = cq.isTieBreaker ? '⚡ CÂU PHỤ PHÂN ĐỊNH HÒA' : typeMap[cq.type];
    document.getElementById('guestQTitle').innerText = cq.question;

    const gTimer = document.getElementById('guestTimerDisplay');
    gTimer.innerText = `⏱ ${roomState.timeLeft}s`;
    gTimer.classList.toggle('urgent', roomState.timeLeft <= 5 && roomState.timeLeft > 0);

    const disabled = player.answeredCurrent || player.eliminated || roomState.timeLeft <= 0;
    document.getElementById('guestOptionsArea').innerHTML = cq.options.map((opt, idx) => `
      <button class="option-btn" ${disabled ? 'disabled' : ''} onclick="sendGuestAction(${idx})">
        ${opt.label}
      </button>
    `).join('');

    document.getElementById('guestFeedback').innerText = player.lastFeedback || '';

    const debateChart = document.getElementById('guestDebateChart');
    if (cq.type === 'debate' && player.answeredCurrent) {
      debateChart.classList.remove('hidden');
      debateChart.innerHTML = buildVoteChartHTML(cq, roomState.votes, false);
    } else {
      debateChart.classList.add('hidden');
    }
  }

  // Render thanh Emoji .webp
  const emojiContainer = document.getElementById('emojiButtonsContainer');
  if (!emojiContainer.innerHTML) {
    emojiContainer.innerHTML = EMOJI_LIBRARY.map(e => `
      <button class="emoji-btn" title="${e.label}" onclick="sendEmojiReaction('${e.id}')">
        <img src="${e.src}" alt="${e.label}" onerror="this.outerHTML='<span>${e.fallback}</span>'" />
      </button>
    `).join('');
  }

  renderSidebarLeaderboard('guestSidebarLeaderboard');
}

function buildVoteChartHTML(q, votes, isAdmin) {
  const total = Object.values(votes).reduce((a, b) => a + b, 0);
  return `<h4>📊 Biểu đồ bình chọn (${total} phiếu)</h4>` + q.options.map((opt, idx) => {
    const count = votes[idx] || 0;
    const pct = total ? Math.round((count / total) * 100) : 0;
    const otherVotes = q.options.map((_, i) => i === idx ? -1 : (votes[i] || 0));
    const isStrictMajority = count > Math.max(...otherVotes);
    const bonusValue = isStrictMajority ? 10 : 2;

    let adminControls = '';
    if (isAdmin) {
      const judged = roomState.debateJudged[idx];
      if (judged) {
        adminControls = `<div style="font-size: 0.82rem; color: #38bdf8; margin-top: 6px; font-weight: bold;">${judged}</div>`;
      } else {
        adminControls = `
          <div style="display:flex; gap:6px; flex-wrap:wrap; margin-top:8px;">
            <button class="btn-success btn-sm" ${count === 0 ? 'disabled' : ''} onclick="hostJudgeDebate(${idx}, true)">
              ✔ Hợp lệ (+${bonusValue}đ)
            </button>
            <button class="btn-danger btn-sm" ${count === 0 ? 'disabled' : ''} onclick="hostJudgeDebate(${idx}, false)">
              ✖ Không hợp lệ (+0đ)
            </button>
          </div>
        `;
      }
    }

    return `
      <div class="bar-row">
        <div style="font-size: 0.88rem; font-weight: 600;">${opt.label}</div>
        <div class="bar-track">
          <div class="bar-fill" style="width: ${Math.max(pct, 6)}%;">${pct}% (${count})</div>
        </div>
        ${adminControls}
      </div>
    `;
  }).join('');
}

function renderFinalLeaderboard() {
  const sorted = getSortedPlayers();
  const TOP_TITLES = [
    '🥇 Độc Tôn Thiên Hạ',
    '🥈 Vạn Quân Bất Bại',
    '🥉 Huyết Chiến Tu La',
    '🏅 Ẩn Long Xuất Thế'
  ];

  document.getElementById('finalLeaderboardBody').innerHTML = sorted.map((p, idx) => {
    let title = '🌟 Người Trẻ Bản Lĩnh';
    if (p.eliminated) title = '💀 Gục Ngã Trước Cám Dỗ';
    else if (idx < 4) title = TOP_TITLES[idx];

    return `
      <tr>
        <td><b>#${idx + 1}</b></td>
        <td style="display:flex; align-items:center; gap:8px;">
          <img class="avatar-img" style="width:30px;height:30px;" src="${p.avatar}" alt="" />
          <b>${p.displayName}</b>
        </td>
        <td>${p.stats.study}</td>
        <td>${p.stats.health}</td>
        <td>${p.stats.finance}</td>
        <td>${p.stats.character}</td>
        <td><b style="color: #38bdf8; font-size: 1.05rem;">${p.total}</b></td>
        <td>${(p.totalTimeMs / 1000).toFixed(2)}s</td>
        <td><b>${title}</b></td>
      </tr>
    `;
  }).join('');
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

renderUI();
