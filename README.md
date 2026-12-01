# GameVV – Đường Đua Tương Lai

GameVV là website trò chơi học tập nhiều người chơi, chạy trên HTML/CSS/JavaScript thuần và PeerJS.

## 1. Cách chạy

Không mở `index.html` bằng `file://`, vì `js/bootstrap.js` dùng `fetch()` để tải các mảnh giao diện trong `views/`.

Có thể chạy bằng:

- VS Code → Live Server → Open with Live Server.
- `python -m http.server 8080` rồi mở `http://localhost:8080`.
- `npx serve .`.

Cần Internet để tải PeerJS và Font Awesome từ CDN, đồng thời để PeerJS thiết lập kết nối mạng.

## 2. Cấu trúc hiện tại

```text
GameVV/
├── index.html                    # Khung HTML chung, header, container và các vị trí chèn view
├── views/
│   ├── auth.html                 # Đăng nhập / đăng ký Guest
│   ├── admin.html                # Giao diện Admin – Quản trò
│   ├── guest.html                # Giao diện Guest – Người chơi
│   └── leaderboard.html          # Tổng kết và bảng xếp hạng cuối trận
├── css/
│   ├── variables.css             # Design tokens / biến màu
│   ├── base.css                  # Reset và nền tảng
│   ├── layout.css                # Bố cục và lưới
│   ├── components.css            # Card, nút, input, badge, table...
│   ├── features.css              # Thành phần gameplay
│   ├── animations.css            # Animation dùng chung
│   ├── polish.css                # Lớp tinh chỉnh UI/UX
│   └── celebration.css           # Giao diện hiệu ứng / phần thưởng
├── js/
│   ├── bootstrap.js              # Tải views, chèn DOM, rồi khởi chạy các module game
│   ├── legacy.js                 # Logic game hiện tại; chưa tách nhỏ các module
│   └── features/
│       └── celebration.js        # Toast, confetti và Rickroll Easter Egg
├── assets/                       # Tùy chọn: emoji .webp; nếu thiếu sẽ dùng emoji Unicode dự phòng
├── docs/
│   └── CHECKLIST.md              # Checklist kiểm thử gameplay và giao diện
├── legacy/
│   └── CHEP-FILE-GOC-VAO-DAY.txt # Ghi chú lưu bản gốc (nếu cần)
├── tools/
│   ├── verify-lift.mjs           # Lệnh kiểm tra cấu trúc modular hiện tại
│   └── verify-modular.mjs        # Bộ kiểm tra cấu trúc, đường dẫn và ID
└── README.md
```

## 3. Thứ tự khởi chạy

1. `index.html` tải CSS và nạp `js/bootstrap.js` dưới dạng ES Module.
2. `bootstrap.js` tải bốn file `views/*.html` bằng `fetch()`.
3. Sau khi tải đủ, các view được chèn vào đúng vị trí trong DOM.
4. `bootstrap.js` mới import `js/legacy.js`; vì vậy các ID mà logic cũ truy cập đã tồn tại.
5. Sau đó import `js/features/celebration.js` để gắn hiệu ứng và nút phần thưởng.

Các file trong `views/` là **mảnh giao diện**, không phải trang HTML độc lập. Không mở trực tiếp từng file trong `views/`.

## 4. Nguyên tắc khi chỉnh sửa

- Giữ nguyên các ID đang được `legacy.js` dùng, trừ khi cập nhật đồng bộ toàn bộ nơi tham chiếu.
- Giữ các hàm cầu nối trên `window` trong `legacy.js` khi markup còn dùng `onclick`, `onsubmit` hoặc `onchange` nội tuyến.
- Không thay đổi luật chơi, tính điểm, trạng thái phòng hoặc giao thức PeerJS khi chỉ nâng cấp giao diện.
- Giữ giao diện Admin hiện tại; các nâng cấp Guest nên triển khai riêng trong phạm vi `views/guest.html` và module CSS/JS liên quan.
- Rickroll chỉ được mở sau thao tác bấm nút của Admin/Host; không tự mở trên thiết bị Guest.

## 5. Kiểm tra nhanh

Chạy từ thư mục gốc GameVV:

```bash
node tools/verify-lift.mjs
```

Lệnh này kiểm tra file view, đường dẫn CSS/JS, ID trùng và các ID tĩnh mà `legacy.js` tham chiếu. Đây là kiểm tra tĩnh; vẫn cần chạy Live Server để kiểm thử đăng nhập, tạo phòng, PeerJS, gameplay và tổng kết trên trình duyệt.

## 6. Tài nguyên emoji

Nếu muốn dùng ảnh emoji `.webp`, chép thư mục `assets/emojis/` từ bản dự án cũ vào cạnh `index.html`. Nếu không có, `legacy.js` tự thay ảnh lỗi bằng emoji Unicode dự phòng; gameplay không phụ thuộc vào bộ ảnh này.
