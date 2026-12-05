# Đo lường và rủi ro

## Chỉ số

| Nhóm       | Chỉ số                                          | Mục tiêu Gate 1                      | Nguồn đo                               |
| ---------- | ----------------------------------------------- | ------------------------------------ | -------------------------------------- |
| Sản xuất   | Thời gian từ brief đến bản nộp                  | ≤10 ngày lịch, ≤5 ngày công designer | Hệ thống nội bộ                        |
| Sản xuất   | Chi phí AI mỗi game                             | ≤50 USD                              | Hệ thống nội bộ                        |
| Chất lượng | Tỉ lệ "Ready to publish" trong tối đa 2 lần nộp | ≥70%                                 | Developer Portal                       |
| Chất lượng | Lỗi nghiêm trọng sau khi live                   | 0                                    | ytgame.health và Developer Portal      |
| Người chơi | Lượt chơi, thời gian chơi, tỉ lệ quay lại       | Ngưỡng đặt sau 2 game mẫu Phase 0    | Số liệu YouTube (phạm vi cần xác minh) |
| Creator    | Tỉ lệ creator muốn làm game tiếp; NPS           | ≥50%; NPS ≥40                        | Khảo sát                               |
| Kênh       | Lượt đăng ký mới và lượt xem video đến từ game  | Theo dõi, chưa đặt mục tiêu          | YouTube Analytics của creator          |

Với factory, `pnpm factory list` và các file `.factory/verify-report.json` cho số liệu sản xuất: số game, verdict, thời gian từng bước kiểm tra.

## Rủi ro và cách giảm

| Rủi ro                                                  | Khả năng   | Tác động   | Cách giảm                                                                                                                                                | Tín hiệu dừng hoặc đổi hướng                                               |
| ------------------------------------------------------- | ---------- | ---------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| Không có, hoặc rất chậm có, quyền phát hành Playables   | Cao        | Rất cao    | Nộp hồ sơ ngay tuần đầu; dùng quan hệ Google và YouTube tại Việt Nam; mang game mẫu và thư cam kết của creator lớn khi làm việc                          | Đến Gate 0 chưa có đầu mối chính thức: dừng hoặc chuyển web-first          |
| YouTube mở Playables Builder cho Việt Nam               | Trung bình | Cao        | Định vị bổ trợ: nghiên cứu kênh, chất lượng, phát hành, live-ops, bản địa hoá; sẵn sàng dùng Builder trong pipeline                                      | Builder mở tại Việt Nam với chất lượng tương đương: thu về mô hình dịch vụ |
| Game bị từ chối vì trùng lặp                            | Cao        | Cao        | Originality check; cơ chế riêng cho từng game; designer duyệt; không reskin                                                                              | Tỉ lệ bị từ chối trên 30% ở Phase 1                                        |
| Vi phạm chính sách YouTube API                          | Trung bình | Cao        | Ba tầng dữ liệu; OAuth chỉ sau API audit; dữ liệu hết hạn sau 30 ngày; không so sánh chéo kênh                                                           | Có cảnh báo từ YouTube                                                     |
| Bản quyền, quyền hình ảnh, nhạc                         | Trung bình | Cao        | Hợp đồng cấp phép bằng văn bản; lọc IP bên thứ ba; nhạc tự sinh hoặc do creator sở hữu; asset cách điệu; đánh dấu nội dung AI theo Luật Trí tuệ nhân tạo | Phát sinh tranh chấp quyền                                                 |
| Game AI "chơi được nhưng không hay"                     | Cao        | Cao        | Genre kit đã kiểm thử, designer trong vòng lặp, bot chơi thử, playtest với fan trước khi nộp                                                             | Chỉ số chơi dưới ngưỡng 2 đợt liên tiếp                                    |
| Doanh thu chưa rõ                                       | Cao        | Trung bình | Thu phí sản xuất; coi doanh thu quảng cáo Playables là phần thưởng thêm; kiểm chứng mức sẵn sàng chi trả ở Phase 0                                       | Dưới 3/20 creator sẵn sàng trả phí                                         |
| Kênh hoặc khán giả trẻ em                               | Trung bình | Trung bình | Loại kênh made-for-kids; chỉ thiết kế game cho khán giả 13+                                                                                              |                                                                            |
| Chi phí AI tăng                                         | Thấp       | Trung bình | Model router, cache, ngân sách theo dự án; một số model Gemini tăng giá từ 01/2027                                                                       | Chi phí AI vượt 50 USD mỗi game                                            |
| Thiếu người làm HTML5 và AI agent                       | Trung bình | Trung bình | Điều chuyển nội bộ; thuê ngoài giai đoạn đầu                                                                                                             |                                                                            |
| Bot làm sai mà không ai thấy (rủi ro riêng của factory) | Trung bình | Cao        | Verdict dựa trên bằng chứng; Reviewer độc lập kiểm đúng commit; luật nằm trong CI; người duyệt mọi lần merge và nộp                                      | Hai game liên tiếp lọt lỗi qua Reviewer: quay lại chế độ Ask cho mọi bot   |
