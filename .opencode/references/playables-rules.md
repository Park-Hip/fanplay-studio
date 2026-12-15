# Luật YouTube Playables mà thiết kế và code phải theo

Tóm tắt từ [yêu cầu chứng nhận](https://developers.google.com/youtube/gaming/playables/certification/requirements); bảng đầy đủ và nơi repo kiểm từng mục ở [`docs/playables-checklist.md`](../../docs/playables-checklist.md).

## Thiết kế phải tính tới

- Game chạy trong YouTube trên điện thoại (dọc), máy tính (ngang) và khung vuông; bố cục phải đẹp ở cả ba.
- Điều khiển bằng chạm; trên máy tính chuột thay ngón tay. Không cần bàn phím.
- YouTube có thể tạm dừng game bất kỳ lúc nào; khi tiếp tục, người chơi ở đúng chỗ cũ.
- Âm thanh theo trạng thái tắt/bật tiếng của YouTube; game vẫn phải hiểu được khi tắt tiếng.
- Ngôn ngữ lấy từ YouTube: tiếng Anh bắt buộc, tiếng Việt cho khán giả chính; ngôn ngữ khác rơi về tiếng Anh.
- Lưu tiến độ qua YouTube (tối đa 3 MiB); không tài khoản, không đăng nhập.
- Không gọi mạng, không link ngoài, không nút thoát, không chia sẻ, không mã QR.
- Nội dung hợp 13+; không dùng IP của bên thứ ba.

## Code đã được khóa sẵn

Lint (`eslint.config.js`), readiness (`@fanplay/readiness-check`) và contract E2E (`@fanplay/playables-e2e`) kiểm tự động:
vòng đời `firstFrameReady` rồi `gameReady`, tạm dừng dừng hẳn vòng lặp, không dùng Page Visibility API, lưu có version, đổi ngôn ngữ, canvas phủ kín màn hình, không lỗi console, monkey test có seed không làm game lỗi.
