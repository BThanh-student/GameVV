# Ghi chú bản nâng cấp (UI + sửa lỗi)

> Mọi kết luận dưới đây rút ra từ **phân tích tĩnh** (đọc code, kiểm tra cú pháp, đối chiếu ID/handler).
> Game **chưa được chạy thử trên trình duyệt** — hãy chạy checklist trong `docs/CHECKLIST.md` bằng Live Server.

## 1. Lỗi đã sửa

### Emoji
- Giao diện gọi `assets/emojis/*.webp` nhưng thư mục này không có → mỗi nút/bong bóng đều lỗi tải ảnh rồi mới rơi về ký tự. Nay mặc định dùng ký tự emoji (không cần file); muốn dùng ảnh: `USE_EMOJI_IMAGES = true` trong `js/ui/emoji.js`.
- Bong bóng emoji kết thúc ở `opacity: 0`; khi hệ điều hành bật *giảm chuyển động* (Windows tắt "Animation effects"), animation rút xuống ~0 ms nên **bong bóng không bao giờ hiện**. Nay chế độ giảm chuyển động hiển thị bong bóng đứng yên ~2 giây.
- Người gửi thấy bong bóng **hai lần** (tự hiện + Admin gửi lại) → Admin không gửi lại cho chính người gửi.
- Bấm trong lúc hồi chiêu 2,5 giây bị bỏ qua im lặng → có thanh hồi chiêu và nút mờ.
- **Giới hạn emoji theo từng người** (js/ui/emoji.js → `createEmojiLimiter`): mỗi người chơi tối đa 5 bong bóng / 10 giây (cách nhau ~2 giây), kể cả spam. Guest tự giới hạn khi gửi, Host kiểm tra lại theo `username` (không theo kết nối) nên đội này bấm không chặn đội kia và đổi kết nối không lách được. Hằng số chỉnh ở đầu `emoji.js`: `EMOJI_COOLDOWN_MS`, `EMOJI_WINDOW_MS`, `EMOJI_MAX_PER_WINDOW`.
- Bong bóng trước đây dồn vào dải 80px nên bong bóng của nhiều đội đè lên nhau; nay rải ra toàn bề rộng vùng bay (3 làn xoay vòng), tối đa 24 bong bóng cùng lúc (trước là 10).
- Admin chưa có thanh emoji → đã thêm.
- Tên người gửi chèn thẳng vào HTML (XSS) → dùng DOM API.
- Ký tự emoji trong văn bản game được bọc bằng bộ font emoji riêng; icon giao diện đổi sang Font Awesome (1 hệ icon duy nhất).

### Guest
- Mất đồng bộ giao diện mỗi giây: danh sách đáp án/bảng xếp hạng bị tạo lại liên tục → mất focus, có thể nuốt click, animation vào hàng chạy lại mỗi giây. Nay chỉ ghi lại DOM khi nội dung đổi.
- Thanh chỉ số kẹt màu đỏ/vàng khi chỉ số hồi phục → dùng class trạng thái.
- Nút "Kết nối vào phòng" có thể kẹt "Đang kết nối" mãi nếu máy chủ PeerJS không phản hồi → thêm xử lý lỗi và hạn chót 10 giây.
- `alert()` "Quản trò đã đóng phòng" hiện nhầm khi chính Guest thoát/đổi phòng → bỏ qua kết nối cũ.
- Người chơi không thấy mình đã chọn đáp án nào → đáp án vừa chọn được đánh dấu.
- Session lưu cả mật khẩu và gửi sang Admin khi vào phòng → chỉ gửi username/tên/avatar.
- Lộ đáp án đúng (`isPositive`, `delta`, `msg`) qua dữ liệu đồng bộ → Guest chỉ nhận nhãn đáp án.
- `localStorage`/`sessionStorage` hỏng hoặc bị chặn làm trắng trang → có try/catch và bộ nhớ dự phòng.

### Admin
- Gói tin sai (`optIndex` không hợp lệ, `targetUsername` lạ) có thể làm Admin ném lỗi → kiểm tra phía Admin.
- Guest có thể mạo danh người khác bằng cách tự khai `username` trong gói tin → danh tính gắn theo kết nối lúc JOIN.
- Thẻ bài nhắm mục tiêu không được kiểm tra phía Admin (đội đã gục, nhắm chính mình) → đã kiểm tra.
- Tên đội/câu hỏi/nhãn đáp án chèn thẳng vào HTML (XSS, kể cả `onclick="sendCardTarget('${username}')"`) → escape toàn bộ, nút chọn mục tiêu dùng `data-*`.
- Đồng hồ trôi khi tab Admin bị trình duyệt làm chậm → tính theo `Date.now()`.
- `alert()` làm đứng đồng hồ của Admin → thay bằng toast không chặn.
- Số câu / thời gian không bị giới hạn → kẹp trong khoảng hợp lệ.
- Ảnh avatar tải lên bị méo → cắt vuông ở giữa.

### Giao diện / chuyển động
- `index.html` nạp 5 file CSS không tồn tại (+ `favicon.ico`) → 6 lỗi 404 trong Console. Đã bỏ/nhúng sẵn.
- `.gacha-box::after` thiếu `position: relative` nên lớp phủ conic phủ **cả trang** → đã sửa.
- Toast: class JS (`gv-toast-<loại>`) không khớp CSS; khi giảm chuyển động `transform: none` làm toast lệch tâm → làm lại, xếp chồng, có `aria-live`.
- `window.open(..., "noopener")` luôn trả `null` nên mã luôn tưởng bị chặn popup → sửa cách mở.
- Dọn animation chết/trùng (`.btn`, orb nền, spinner...), bỏ `backdrop-filter` trên thẻ/hàng/nút, bỏ `transition: all`.

## 2. Cấu trúc mới

```
js/ui/safe.js    escape HTML, kiểm tra avatar, storage an toàn
js/ui/icons.js   hệ icon + định dạng emoji trong văn bản
js/ui/emoji.js   thư viện emoji, thanh nút, bong bóng
js/ui/fx.js      Web Animations API: FLIP bảng xếp hạng, +/- chỉ số, render không nháy
css/variables.css  tokens (nạp sau base.css)
css/animations.css hệ chuyển động
css/polish.css     giao diện thống nhất
css/{emoji,guest,admin,leaderboard,celebration}.css
```

## 3. Chưa đổi (cần bạn duyệt — Bước 5)
- Mật khẩu `admin / 123456` đang in trên màn đăng nhập và mật khẩu lưu dạng chữ thường trong `localStorage` (L6).
- Chưa có xác thực thật khi JOIN: ai biết `username` của đội khác và vào trước vẫn có thể chiếm chỗ.
- `SYNC_STATE` gửi cả danh sách avatar mỗi giây — có thể chỉ gửi khi đổi (đổi giao thức).
- `tools/verify-lift.mjs` không còn khớp vì dự án đã tách view và nâng cấp UI.
