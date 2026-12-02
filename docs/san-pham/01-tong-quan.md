# Tổng quan: Fanplay Studio

> Nguồn: đề xuất "Creator tool for YouTube Playable Games" trên Lark wiki, bản nháp v0.1 để thảo luận.
> Tài liệu trong `docs/san-pham/` chia lại nội dung đó theo chủ đề; khi hai bên khác nhau, wiki là bản gốc.

## Đề xuất trong 1 phút

- **Làm gì:** xây Fanplay Studio (tên tạm), một studio AI giúp creator YouTube có game Playable "may đo" theo nội dung kênh và khán giả của họ.
  AI nghiên cứu kênh, đề xuất ý tưởng, build game HTML5 đạt chuẩn Playables, rồi hỗ trợ phát hành và cập nhật.
- **Vì sao bây giờ:** Playables đã chơi được ở Việt Nam (107 quốc gia).
  Công cụ AI tạo Playables của chính YouTube (Playables Builder) mới closed beta cho creator ở Mỹ, Canada, Anh, Úc.
  Creator Việt Nam và Đông Nam Á chưa có ai phục vụ.
- **Ràng buộc lớn nhất:** quyền phát hành Playables đang là early access theo lời mời, làm việc qua Partner Manager của YouTube và onboard từng kênh.
  Chưa có quyền này thì chưa bán được dịch vụ.
- **Đề xuất:** phương án D, "AI studio trước, platform sau": 6 tuần kiểm chứng (Phase 0), tiếp theo 15 tuần MVP và pilot với 5–10 creator (Phase 1).
  Cuối mỗi phase có cổng go/no-go.
- **Cần quyết ngay:** duyệt Phase 0 với 5–6 người (khoảng 7–9 man-month) và chi phí ngoài nhân sự khoảng 3.300–6.800 USD.
  Cho phép Gamota nộp hồ sơ Playables và làm việc với YouTube.

## YouTube Playables đang ở đâu

Playables là game và trải nghiệm tương tác chơi ngay trong app và web YouTube, không cần cài đặt.
Đây là kênh phân phối game mới nằm bên trong nền tảng video lớn nhất thế giới.

- **Nơi người chơi thấy game:** kệ Playables trên trang chủ, kết quả tìm kiếm, khu Playables (youtube.com/playables) và tab Playables trên trang kênh của nhà phát hành.
  Khi mở game, người chơi thấy nút đăng ký kênh.
- **Thiết bị:** app Android, app iOS, web trên máy tính và điện thoại.
- **Phủ sóng:** 107 quốc gia và khu vực theo Help Center, gồm Việt Nam, Thái Lan, Philippines, Malaysia, Singapore.
  Indonesia chưa có trong danh sách.
- **Quy mô:** YouTube chưa công bố số người dùng.
  Con số chính thức gần nhất là "75+ game"; báo chí ghi nhận game top như Tall Man Run đạt khoảng 106 triệu lượt chơi.
- **Hướng đi của YouTube:** thư đầu năm 2026 của CEO YouTube nói creator sẽ có thể "tạo game chỉ bằng một câu lệnh".
  Tháng 10/2026, YouTube ra mắt 6 Playables làm cùng các creator giáo dục như Veritasium, Khan Academy, TED-Ed.

## Creator làm game cho fan: đã có tiền lệ

- **PewDiePie:** Legend of the Brofist (2015) vào top doanh thu game trả phí App Store Mỹ sau 2 giờ; Tuber Simulator (2016) đứng số 1 lượt tải ngày ra mắt.
- **MrBeast:** làm trải nghiệm Beast Games trên Roblox (12/2024) cùng studio Twin Atlas.
- **Veritasium × YouTube Playables (10/2026):** YouTube chủ động tìm đến creator.
  Phản hồi "cực kỳ tích cực" và đơn hàng board game bản giấy tăng vọt.
- **Độ Mixi (Mixi City, GTA V, 2021):** thành hiện tượng cộng đồng.
  Bài học đi kèm: một buổi nhạc hội trong game dính 8 gậy bản quyền.
  Bản quyền phải xử lý từ đầu, không để sau.

## Đối thủ và tham chiếu

Trong 12 tháng qua, các nền tảng lớn đều ra công cụ tạo game bằng câu lệnh.
Phần "sinh code game" đang dần thành hàng hoá, nhưng chất lượng vẫn là vấn đề.
WIRED nhận xét game làm bằng Google Playground "chơi được, ổn định, nhưng không hề hay" và giống nhau rõ rệt.

| Sản phẩm                                       | Trạng thái và đối tượng                                                                                                           | Cách tạo game                                                                                                            | Phát hành                                               | Ý nghĩa với mình                                                                                                                             |
| ---------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| **YouTube Playables Builder**                  | Closed beta từ 12/2025, chỉ creator được duyệt ở Mỹ, Canada, Anh, Úc; form đăng ký đã đóng                                        | Prompt bằng chữ, ảnh, link hoặc video; chạy trên Gemini 3                                                                | Playables trên kênh của creator                         | Đối thủ trực tiếp, nhưng chưa mở cho Việt Nam                                                                                                |
| **Meta Horizon Studio và Horizon Create**      | Ra mắt bản mới 09/2026; Create cho mọi người (mobile), Studio cho creator chuyên sâu (web); đang waitlist, dự kiến mở từ đầu 2027 | Mô tả bằng lời ra game 2D/3D hoàn chỉnh; template, remix; đổi style cả cảnh bằng một prompt; chạm để sửa ngay trong game | Facebook, Instagram, Horizon: chạm vào clip là vào chơi | Chuẩn tham chiếu về UX: build chạy nền có thông báo, gợi ý cải thiện từ số liệu người chơi                                                   |
| **Google Playground** (labs.google/playground) | Ra mắt 07/10/2026 cho người 18+ ở Mỹ (Help Center nay ghi thêm Ấn Độ)                                                             | Chat, template theo thể loại, ảnh tham chiếu; dùng Gemini, Nano Banana, Lyria                                            | Link, gallery Explore; xuất file .zip HTML/JS/CSS       | Cùng công nghệ web với Playables, Google có thể nối thẳng sang YouTube. Đáng học: chỉ trừ lượt khi build thành công; Draft, Unlisted, Listed |
| **Astrocade**                                  | Người chơi và creator nghiệp dư; 10 triệu người dùng/tháng, 100k+ game; gọi vốn 56 triệu USD (05/2026)                            | Prompt                                                                                                                   | Feed game riêng trên web                                | Chứng minh có nhu cầu chơi game AI ngắn; tiền trả cho creator còn rất thấp                                                                   |
| **Rosebud AI**                                 | Hobbyist, indie dev; gói 15–100 USD/tháng                                                                                         | Agent hỏi vài câu (2D hay 3D, mobile hay desktop…) rồi build bản đầu                                                     | Link, X, Steam                                          | Tham chiếu onboarding dạng hỏi đáp và cách tính giá theo credit                                                                              |
| **Roblox Build**                               | Alpha ở New Zealand, mở rộng Serbia và Singapore                                                                                  | Prompt trên mobile                                                                                                       | Roblox, web player, feed Moments                        | Nơi thay thế cho game của creator; mô hình "xem clip rồi chạm để chơi"                                                                       |

## Khoảng trống cho Gamota

1. **Chưa ai phục vụ creator Việt Nam và Đông Nam Á.**
   Builder chỉ mở cho Mỹ, Canada, Anh, Úc; Playground chỉ cho Mỹ (và Ấn Độ); Horizon còn waitlist.
   Trong khi đó người chơi Việt Nam đã chơi được Playables.
2. **Chưa công cụ nào "đọc" kênh để thiết kế game.**
   Builder nhận ảnh hoặc video làm cảm hứng, nhưng không phân tích chủ đề, nhân vật, câu cửa miệng, khán giả của kênh.
3. **Phát hành mới là nút thắt.**
   Early access, Partner Manager, chuẩn kỹ thuật chặt, luật chống trùng lặp, xếp hạng IARC, quyền hình ảnh và nhạc.
   Creator cần một đối tác lo trọn phần này.
4. **Chất lượng tạo khác biệt.**
   Game AI sinh đại trà dễ na ná nhau, đúng thứ YouTube từ chối.
   Lợi thế thuộc về bên có game designer và quy trình QA.

## Vì sao Gamota làm được

Những năng lực Gamota có thể tận dụng (team xác nhận mức độ sẵn có):

- Năng lực phát hành và vận hành game: QA, live-ops, đọc số liệu người chơi.
- Quan hệ với creator và KOL qua các chiến dịch marketing game.
- Kinh nghiệm làm việc với Google, có lợi khi tìm đường vào chương trình đối tác Playables.
- Đội ngũ game designer, yếu tố quyết định để game AI không bị "na ná nhau".

## Nếu không làm gì

Chi phí bằng 0, nhưng có ba cái giá:

- Cửa sổ "người đầu tiên" ở Việt Nam và Đông Nam Á đóng lại khi YouTube mở Builder cho thị trường này.
  YouTube chưa công bố mốc thời gian.
- Creator lớn sẽ được YouTube mời làm trực tiếp, như trường hợp Veritasium.
- Gamota mất cơ hội xây năng lực "sản xuất game bằng AI", vốn dùng được cho cả các mảng game HTML5 và mini game khác.
