# GameVV UI/UX Lift Checklist

## Nguyên tắc bất biến

- [ ] Không đổi luật chơi.
- [ ] Không đổi thuật toán tính điểm.
- [ ] Không đổi cơ chế Admin/Guest.
- [ ] Không phá Multiplayer/PeerJS.
- [ ] Không xoá chức năng hiện có.
- [ ] Không đổi ID/class đang được JS sử dụng.
- [ ] Không đổi cấu trúc dữ liệu hoặc giao thức đồng bộ.
- [ ] Chỉ dùng HTML/CSS/JavaScript thuần.
- [ ] Không thêm React/Vue hoặc framework khác.

## Trước khi sửa

- [ ] Backup `index.html` vào `legacy/index.original.html`.
- [ ] Ghi lại danh sách ID/class JS đang dùng.
- [ ] Chạy game ở chế độ Admin và Guest.
- [ ] Kiểm tra tạo phòng, vào phòng, phát câu hỏi, trả lời, tranh luận, Gacha, tổng kết.

## Sau mỗi lần nâng cấp

- [ ] Mở trang bằng Live Server hoặc GitHub Pages.
- [ ] Đăng nhập Admin.
- [ ] Tạo phòng và lấy mã 4 ký tự.
- [ ] Đăng nhập/đăng ký Guest trên thiết bị khác.
- [ ] Guest vào phòng thành công.
- [ ] Admin xáo bài và niêm phong bộ thẻ.
- [ ] Admin bắt đầu khảo sát.
- [ ] Câu hỏi tình huống hoạt động.
- [ ] Câu hỏi tranh luận và vote hoạt động.
- [ ] Câu hỏi trắc nghiệm hoạt động.
- [ ] Gacha kích hoạt đúng luồng cũ.
- [ ] Thẻ có/không cần mục tiêu hoạt động đúng.
- [ ] Timer hoạt động đúng.
- [ ] Leaderboard cập nhật.
- [ ] Tổng kết và danh hiệu hoạt động.
- [ ] Emoji reaction hoạt động.
- [ ] Không có lỗi Console.

## Kiểm tra UI

- [ ] Mobile dọc 360px.
- [ ] Mobile dọc 390px.
- [ ] Mobile dọc 414px.
- [ ] Mobile ngang.
- [ ] Tablet dọc 768px.
- [ ] Tablet ngang 1024px.
- [ ] Laptop 1280px.
- [ ] Desktop 1440px.
- [ ] Màn hình rộng 1600px.

## Kiểm tra hiệu năng

- [ ] Không animation chạy vô hạn ngoài UI cần thiết.
- [ ] Không dùng blur lớn trên mobile.
- [ ] Không thêm thư viện UI nặng.
- [ ] Animation chỉ dùng transform/opacity.
- [ ] Tôn trọng `prefers-reduced-motion`.
