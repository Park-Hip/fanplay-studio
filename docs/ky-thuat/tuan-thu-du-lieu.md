# Tuân thủ dữ liệu: Channel DNA và YouTube API

## Ràng buộc chính sách

Chính sách YouTube API cấm dùng API để ước đoán nhân khẩu học hay thành phần khán giả, suy luận thể loại kênh, gộp dữ liệu nhiều kênh hoặc tạo chỉ số phái sinh (derived metrics) khi chưa được duyệt.
Dữ liệu API chỉ được lưu tối đa 30 ngày.
Cào dữ liệu (scraping) bị cấm.
Vì vậy Channel DNA lấy dữ liệu từ ba tầng dưới đây.

## Ba tầng dữ liệu

| Tầng dữ liệu                     | Nguồn                                                                                                              | Cần quyền gì                                                              | Dùng để                                                                        | Giới hạn                                                                                                                                        |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- | ------------------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| **1. Nội dung công khai**        | Gemini xem trực tiếp video công khai qua tính năng YouTube URL của Gemini API; metadata kênh và video qua Data API | API key, không cần creator đăng nhập                                      | Chủ đề, format, nhân vật, câu cửa miệng, phong cách hình ảnh và âm nhạc        | Chỉ video công khai; tính năng đang preview; không suy luận nhân khẩu học từ tầng này                                                           |
| **2. Creator cấp quyền** (OAuth) | YouTube Analytics API: độ tuổi, giới tính, quốc gia, thiết bị, nguồn traffic, retention; phụ đề video              | yt-analytics.readonly, youtube.readonly; phụ đề cần quyền chỉnh sửa video | Chân dung khán giả thật, độ dài phiên chơi phù hợp, ngôn ngữ                   | Chỉ chủ kênh (hoặc CMS liên kết) cấp được; nhân khẩu học chỉ có dạng %, bị ẩn dưới ngưỡng; tải một phụ đề tốn 200 đơn vị quota trên 10.000/ngày |
| **3. Creator tự cung cấp**       | Form brief, brand kit (logo, mascot, màu), file export từ YouTube Studio, buổi phỏng vấn 30 phút                   | Đồng ý bằng văn bản                                                       | Giọng điệu, điều nên và không nên, phạm vi được dùng hình ảnh, giọng nói, nhạc | Phụ thuộc mức hợp tác của creator                                                                                                               |

## Nguyên tắc tuân thủ

- Dữ liệu chỉ phục vụ chính creator đó; không xây cơ sở dữ liệu so sánh chéo giữa các kênh.
- Dữ liệu từ YouTube API tự làm mới hoặc xoá sau 30 ngày; xoá trong 7 ngày khi creator yêu cầu.
- Ẩn danh người bình luận trước khi đưa vào LLM; chỉ dùng gói AI trả phí, không dùng dữ liệu creator để huấn luyện model.
- Bật OAuth Analytics chỉ sau khi qua YouTube API Compliance Audit.
  Nếu Fit Score cần chỉ số phái sinh từ dữ liệu API, nộp đơn vào chương trình derived metrics của YouTube.
- Kênh made-for-kids bị loại khỏi pilot.

## Áp dụng cho đội bot

- Bot không lưu dữ liệu từ YouTube API vào repo.
  `BRIEF.md` chỉ chứa kết luận đã được người duyệt (chủ đề, giọng điệu, điều nên và không nên), không chứa số liệu khán giả thô.
- Bot không đưa bình luận, tên người xem hay thông tin cá nhân vào brief, code, asset hay tin nhắn.
- `game.json` chỉ ghi tên kênh khi đã có thoả thuận; không ghi email hay thông tin liên hệ.
- API key nằm trong `.env` (đã gitignore, mẫu ở `.env.example`), không bao giờ trong instructions của bot hay trong chat.
- Game không thu thập gì về người chơi: lint và e2e đã chặn mọi request mạng từ game.
