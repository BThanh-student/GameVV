# Checklist kiểm tra

Dùng cho **mọi bước** của Giai đoạn 3 và 4. Mỗi bước giao xong, chạy lại phần liên quan; đến Giai đoạn 4 chạy toàn bộ.

Chuẩn bị: chạy bằng server tĩnh (xem README), mở **1 tab Admin** và **ít nhất 2 tab/thiết bị Guest** (đăng ký 2 tài khoản khác nhau, ví dụ `nhom1`, `nhom2`).

## A. So sánh giao diện với bản gốc

Chụp ảnh cùng một màn hình ở **bản gốc** và **bản mới**, cùng kích thước cửa sổ, ở 2 khổ: **desktop (≥ 1280 px)** và **mobile (~ 390 px)**. Hai ảnh phải giống nhau.

- [ ] 1. Đăng nhập (tab Đăng nhập)
- [ ] 2. Tab Tạo tài khoản Guest (có lưới avatar)
- [ ] 3. Admin – thiết lập phòng
- [ ] 4. Admin – bảng điều khiển khi vừa tạo phòng
- [ ] 5. Admin – đang phát một câu tình huống (có đồng hồ)
- [ ] 6. Admin – câu tranh luận (biểu đồ bình chọn + nút chấm)
- [ ] 7. Admin – banner Sự kiện Gacha
- [ ] 8. Guest – nhập mã phòng
- [ ] 9. Guest – phòng chờ (khung đổi avatar)
- [ ] 10. Guest – đang trả lời câu hỏi
- [ ] 11. Guest – thẻ Gacha cần chọn mục tiêu
- [ ] 12. Bảng tổng kết cuối trận

## B. 16 tính năng phải bảo toàn

| # | Tính năng | Cách kiểm tra | Đạt |
|---|---|---|---|
| 1 | Đăng nhập Admin và Guest | Đăng nhập `admin` / `123456`; đăng nhập lại bằng tài khoản Guest đã tạo; thử sai mật khẩu phải báo lỗi | [ ] |
| 2 | Đăng ký tài khoản Guest | Tạo tài khoản; để trống mật khẩu thì mật khẩu là `123`; tên `admin` phải bị từ chối | [ ] |
| 3 | Quản lý avatar | Chọn avatar nhiều lần ở tab đăng ký; Admin tải ảnh lên trước khi tạo phòng; Guest đổi avatar ở phòng chờ | [ ] |
| 4 | Tạo phòng và vào phòng bằng mã | Admin sinh mã 4 ký tự; Guest nhập mã (chữ thường vẫn được) và vào phòng; mã sai phải báo "Không tìm thấy phòng" sau ~7 giây | [ ] |
| 5 | Kết nối P2P qua PeerJS | Thanh trên cùng hiện "🟢 Phòng XXXX"; Admin đóng phòng thì Guest nhận thông báo | [ ] |
| 6 | Đồng bộ trạng thái trận đấu | Mọi thay đổi ở Admin (phát câu, điểm, đồng hồ) hiện ngay ở các Guest | [ ] |
| 7 | Hệ thống câu hỏi | Phát đủ 3 loại: tình huống, trắc nghiệm, tranh luận; thêm câu mới trước khi bắt đầu; sau khi bắt đầu phải bị khóa | [ ] |
| 8 | Hệ thống đếm ngược | Đồng hồ đếm từng giây, nhấp nháy khi ≤ 5 giây; hết giờ thì khóa đáp án; tất cả đã trả lời thì dừng sớm | [ ] |
| 9 | Gacha và lịch niêm phong | Bấm Xáo Bài & Niêm Phong; Guest chỉ thấy mã SEAL, không thấy lượt; các lượt Gacha xuất hiện ngẫu nhiên; nút "Tiếp tục" mở câu hỏi | [ ] |
| 10 | 12 thẻ Cơ Hội và Khí Vận | Gặp đủ thẻ có mục tiêu và không mục tiêu; Đại Ma Khiên chặn thẻ xấu; Lỗ Đen đưa mọi đội về 100 | [ ] |
| 11 | 4 chỉ số | Học tập, Sức khỏe, Tài chính, Nhân cách thay đổi đúng theo đáp án; mỗi chỉ số nằm trong khoảng 0–200 | [ ] |
| 12 | Tranh luận và bình chọn | Vote nhanh +5 Nhân cách; Admin chấm Hợp lệ (+10 nếu phe nhiều phiếu hơn, +2 nếu không) hoặc Không hợp lệ (+0) | [ ] |
| 13 | Emoji | Guest bấm emoji, bong bóng bay lên ở các máy; bấm liên tục trong 2,5 giây chỉ gửi 1 lần | [ ] |
| 14 | Bảng xếp hạng | Bảng bên hông cập nhật trực tiếp; hai đội bằng điểm thì đội có tổng thời gian ít hơn xếp trên | [ ] |
| 15 | Câu hỏi phụ phân định hòa | Sau khi hết số câu chính thức mà có hai đội bằng tổng điểm, nút "Mở Câu Phụ" xuất hiện | [ ] |
| 16 | Bảng kết quả cuối trận | Bấm Tổng Kết: bảng có hạng, 4 chỉ số, tổng điểm, thời gian, danh hiệu; Admin có nút "Quay lại điều khiển" | [ ] |

## C. Kiểm tra riêng cho Bước 3.0

- [ ] `node tools/verify-lift.mjs` → tất cả `[ĐẠT]`
- [ ] Mở bằng server (không phải `file://`); tab **Network** của trình duyệt thấy `base.css`, `layout.css`, `components.css`, `features.css`, `legacy.js` đều trạng thái 200
- [ ] Tab **Console** không có lỗi đỏ khi tải trang và khi bấm qua lại các tab Đăng nhập / Tạo Guest
- [ ] **L5:** ở tab Tạo tài khoản Guest, bấm chọn 3–4 avatar liên tiếp → avatar được chọn đổi đúng và form vẫn hiện (bản gốc: lần bấm thứ hai làm biến mất cả hai form)
- [ ] Mọi nút đều bấm được (đây là chỗ dễ vỡ nhất vì các hàm `onclick` nay đi qua cầu nối `window`)
