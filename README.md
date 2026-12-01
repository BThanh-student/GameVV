# Đường Đua Tương Lai – Hành Trình Tuổi Trẻ

**Trạng thái:** Bước 0 + Bước 3.0 (lift-and-shift) đã xong. Chờ bạn kiểm tra trước khi sang Bước 3.1.

Mục tiêu tổng thể: tái cấu trúc thành kiến trúc module ES Modules, **không đổi giao diện, không đổi nội dung câu hỏi, không đổi quy tắc tính điểm, vẫn dùng PeerJS**. Các thay đổi gameplay chỉ làm ở Bước 5 sau khi bạn duyệt.

## 1. Chạy dự án

ES Modules **không chạy khi mở trực tiếp file** (`file://`). Dùng một trong các cách:

- VS Code → extension **Live Server** → *Open with Live Server*
- `npx serve .`
- `python -m http.server 8080` rồi mở `http://localhost:8080`

Máy cần có internet (PeerJS tải từ CDN, kết nối dùng STUN của Google). Mở Admin và Guest ở 2 tab hoặc 2 thiết bị khác nhau.

## 2. Thiết lập lần đầu (3 việc)

1. Chép thư mục `assets/` (các emoji `.webp`) từ dự án cũ vào cạnh `index.html`.
2. Chép `index.html` **cũ của bạn** vào `legacy/index.original.html` (giữ nguyên, không sửa gì).
3. Chạy `node tools/verify-lift.mjs` (cần Node 18+). Kết quả mong đợi: tất cả dòng đều `[ĐẠT]`.

Ghi chú: khi mở `legacy/index.original.html` qua server, đường dẫn `assets/emojis/...` được tính từ thư mục `legacy/` nên không tìm thấy ảnh; các nút emoji sẽ hiện ký tự Unicode dự phòng. Đó là bình thường, chỉ ảnh hưởng thanh emoji.

## 3. Cấu trúc hiện tại

```
duong-dua-tuong-lai/
├── index.html                  # markup giữ nguyên; nạp 4 file CSS + js/legacy.js (module)
├── assets/emojis/*.webp        # bạn tự chép vào (mục 2, việc 1)
├── legacy/index.original.html  # bản gốc của bạn (mục 2, việc 2) — chưa xóa
├── css/
│   ├── base.css                # biến màu, reset, body, header, container, tiêu đề
│   ├── layout.css              # lưới + media query
│   ├── components.css          # card, input, button, badge, tabs, table, .hidden, alert
│   └── features.css            # avatar, chỉ số, timeline, đồng hồ, đáp án, gacha, emoji, bảng xếp hạng, tranh luận
├── js/
│   └── legacy.js               # toàn bộ JS cũ dạng module — sẽ được tách dần ở 3.1 → 3.8
├── docs/CHECKLIST.md           # checklist 16 tính năng + so sánh giao diện
└── tools/verify-lift.mjs       # đối chiếu tự động với bản gốc
```

Thứ tự nạp CSS: `base → layout → components → features` (giữ đúng thứ tự ưu tiên như khi còn một khối `<style>`).

## 4. Bước 3.0 đã đổi gì (chỉ 3 thứ)

| # | Thay đổi | Vị trí |
|---|---|---|
| 1 | Tách `<style>` thành 4 file CSS (nội dung từng luật giữ nguyên) và `<script>` thành `js/legacy.js` | `index.html`, `css/*`, `js/legacy.js` |
| 2 | Cầu nối tạm: gắn 21 hàm lên `window` để `onclick/onsubmit/onchange` vẫn gọi được (module không tạo biến toàn cục). Xóa ở Bước 3.8 | `legacy.js`, vùng `[3.0:BRIDGE]` |
| 3 | Sửa lỗi **L5**: `arguments.callee` trong `switchAuthTab` ném `TypeError` ở chế độ module và làm ẩn cả 2 form khi chọn avatar lần thứ hai | `legacy.js`, vùng `[3.0:L5]` |

Mọi thứ khác trong `legacy.js` là bản sao nguyên văn của script gốc (đã bỏ thụt lề 2 ký tự). Ba vùng trên được đánh dấu bằng comment `// [3.0:...] BEGIN/END` để `verify-lift.mjs` gỡ ra và so phần còn lại với bản gốc.

## 5. Cố ý chưa làm ở bước này

Các lỗi đã liệt kê ở phần phân tích (L1 XSS, L2 lộ đáp án, L3 giả mạo người gửi, L4 kiểm tra payload, L6 mật khẩu…) **vẫn còn nguyên**, vì bước này chỉ chuyển nơi chứa code. Chúng được sửa ở bước tạo module tương ứng (3.3 network, 3.4 auth/room…), còn các mục "Cần duyệt" gom vào Bước 5.

## 6. Lộ trình

| Bước | Nội dung | Trạng thái |
|---|---|---|
| 0 | Khung dự án, checklist, công cụ đối chiếu | xong |
| 3.0 | Lift-and-shift (tách CSS/JS, cầu nối `window`, sửa L5) | xong, chờ bạn kiểm tra |
| 3.1 | `config` + `data` + `utils` | chưa |
| 3.2 | `core` (store, eventBus, ranking, timer, playerFactory, scoreEngine giữ nguyên hành vi) | chưa |
| 3.3 | `network` | chưa |
| 3.4 | `features/auth` + `features/room` | chưa |
| 3.5 | `features/cards` + `features/gacha` | chưa |
| 3.6 | `features/debate` | chưa |
| 3.7 | `features/gameplay` + `features/reactions` | chưa |
| 3.8 | `ui` (thay `onclick` bằng `data-action`, xóa `legacy.js`) | chưa |
| 4 | Tích hợp và kiểm tra toàn bộ | chưa |
| 5 | Đổi gameplay theo mục 4 của yêu cầu (commit riêng) | chưa |

## 7. Bản nâng cấp UI + sửa lỗi

Xem `docs/UPGRADE-NOTES.md`. Các file CSS không còn tồn tại (`emoji/leaderboard/admin/guest/legacy.css`) đã được thay bằng file thật hoặc bỏ khỏi `index.html`; thư mục `assets/emojis` không còn bắt buộc.
