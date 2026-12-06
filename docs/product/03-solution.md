# Giải pháp: năm module

## Định vị

**Fanplay Studio (tên tạm): studio AI giúp creator Việt Nam và Đông Nam Á có một game Playable mang đúng chất kênh của mình, đạt chuẩn YouTube ngay từ lần nộp đầu.**

Tên chính thức không được chứa "YouTube" hay "YT" và không được ngụ ý YouTube bảo trợ, theo quy định thương hiệu của YouTube API.
Cần kiểm tra nhãn hiệu trước khi chốt.

## Luồng end-to-end

![Luồng end-to-end từ creator tới game live](../assets/end-to-end-flow.jpg)

Trong Phase 0–1, designer của Gamota vận hành pipeline cùng creator (human-in-the-loop).
Từ Phase 2 mới mở dần cho creator tự dùng, khi pipeline đủ ổn định và đường phát hành đã rõ.

## Module 1: Channel DNA, nghiên cứu kênh và khán giả

Mục tiêu: dựng hồ sơ "DNA" của kênh làm đầu vào cho thiết kế game.
Dữ liệu lấy từ ba tầng, vì chính sách YouTube API hạn chế những gì được suy luận từ API.
Chi tiết tầng dữ liệu và nguyên tắc tuân thủ ở [tuân thủ dữ liệu](../engineering/data-compliance.md).

**Đầu ra: Channel DNA Card**, gồm:

- chủ đề chính, giọng điệu và kiểu hài hước;
- nhân vật hoặc mascot và đồ vật đặc trưng;
- câu cửa miệng và meme cộng đồng;
- phong cách hình ảnh và âm nhạc;
- chân dung khán giả (khi có OAuth);
- danh sách điều nên và không nên;
- các cờ rủi ro (kênh made-for-kids, IP bên thứ ba xuất hiện trong video).

## Module 2: Concept Engine, ý tưởng game và Fit Score

Từ Channel DNA, thư viện thể loại và cơ chế game (genre library), cùng các ràng buộc của Playables, Concept Engine đề xuất 3 concept card.
Mỗi card gồm: tên game, logline một câu, core loop 30 giây, cách game nối với kênh (nhân vật, meme, video nào thành màn chơi), art direction kèm moodboard, độ khả thi và KPI kỳ vọng.

| Tiêu chí Fit Score | Trọng số ban đầu | Câu hỏi kiểm tra                                                                              |
| ------------------ | ---------------- | --------------------------------------------------------------------------------------------- |
| Khớp nội dung      | 30%              | Fan nhìn vào có nhận ra ngay đây là "game của kênh" không?                                    |
| Khớp khán giả      | 20%              | Hợp độ tuổi (13+), thiết bị (chủ yếu mobile) và độ dài phiên của khán giả không?              |
| Độ mới             | 20%              | Khác đủ xa các game đã có không? YouTube từ chối game "substantially identical".              |
| Vòng lặp với kênh  | 15%              | Game có kéo người chơi về video của creator và có lý do quay lại khi kênh ra video mới không? |
| Khả thi sản xuất   | 15%              | Làm được trong ngân sách dung lượng và thời gian với genre kit hiện có không?                 |

Trọng số sẽ được hiệu chỉnh bằng dữ liệu pilot.
Ví dụ minh hoạ theo kiểu kênh (không phải kênh thật):

| Kiểu kênh         | DNA nổi bật                                           | Ý tưởng game                                                                                                    | Vì sao hợp                                                                        |
| ----------------- | ----------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------- |
| Ẩm thực đường phố | Món ăn vùng miền, chợ đêm, câu cửa miệng của chủ kênh | **Chợ Đêm Rush:** game quản lý thời gian, phục vụ khách bằng các món trong video; mỗi video mới mở thêm một món | Khán giả trẻ xem trên mobile, thích phiên ngắn; có lý do quay lại theo lịch video |
| Vlog du lịch bụi  | Xe máy, đèo dốc, địa danh                             | **Phượt Runner:** endless runner qua các cung đường đã quay; checkpoint mở tập video tương ứng                  | Hình ảnh địa danh có sẵn; kéo người chơi xem lại video                            |
| Hài, tiểu phẩm    | Dàn nhân vật cố định, câu thoại viral                 | **Ai Nói Câu Này?:** đố vui kết hợp phản xạ, dùng câu thoại và nhân vật vẽ cách điệu                            | Fan thuộc thoại; điểm cao nhất hiển thị ngay trên YouTube                         |
| Gaming, streamer  | Biệt danh fan, thử thách quen thuộc, linh vật kênh    | **Thử Thách Của Streamer:** arcade có boss là linh vật kênh; thử thách mới theo từng đợt stream                 | Fan thích cạnh tranh; tận dụng điểm cao nhất (sendScore)                          |

## Module 3: AI Builder, từ prompt ra game

**Hướng kỹ thuật: genre kit kết hợp code agent, không sinh code từ con số 0.**

- **Runtime:** HTML5/JS trên Phaser hoặc PixiJS, cả hai đều có mẫu chính thức cho Playables.
  Phía trên là lớp Playables Kit đóng sẵn mọi yêu cầu bắt buộc: firstFrameReady và gameReady, tạm dừng và tiếp tục, âm thanh theo isAudioEnabled, lưu game qua SDK có quản lý phiên bản, co giãn mọi tỉ lệ màn hình, touch và chuột, tiếng Anh và tiếng Việt qua getLanguage.
- **Genre kit:** các bộ hệ thống game đã kiểm thử (runner, puzzle hoặc match, quản lý thời gian, đố vui phản xạ, arcade có boss, idle hoặc merge) đóng vai "khung xương".
  Code agent viết logic riêng cho từng game và lắp thêm cơ chế mới để tránh reskin.
- **Giới hạn kỹ thuật cứng:** không dùng WebAssembly, eval() hay Web Worker; không gọi mạng ra ngoài; mọi asset đóng gói sẵn.
- **Asset:** ảnh 2D (sprite, nền, UI) giữ đúng style theo DNA; nhạc và SFX bằng model nhạc như Lyria; giọng đọc TTS.
  Hình ảnh và giọng của creator chỉ dùng khi có giấy phép, ưu tiên bản cách điệu thay vì giống thật.
- **Trải nghiệm chỉnh sửa:** chat để sửa ("cho boss giống con mèo của mình", "màn 3 khó quá"), preview tức thì trong khung điện thoại, lịch sử phiên bản và rollback.
  Build chạy nền có thông báo (học từ Meta); bản nháp tách khỏi bản đang live (học từ Playground).
- **Quy tắc độc bản:** mỗi game phải khác các game khác trong catalog về cơ chế, bố cục giao diện và asset cốt lõi.
  Bước originality check chạy trước khi nộp.

Trong repo, Playables Kit là `packages/playables-kit`, khung game là `templates/game-phaser`, và đội bot làm vai trò code agent (xem [vận hành factory](../factory/operations.md)).

## Module 4: QA và Compliance tự động

Mỗi bản build chạy bộ **Playables Readiness Check**, ánh xạ thẳng từ yêu cầu chứng nhận của YouTube (chi tiết ở [checklist Playables](../engineering/playables-checklist.md)):

- **Dung lượng và hiệu năng:** tải ban đầu dưới 30 MiB (mục tiêu dưới 15 MiB), tương tác được trong 5 giây, heap JS tối đa 512 MB, FPS ổn định trên máy cấu hình thấp.
- **Tích hợp SDK:** đúng thứ tự firstFrameReady rồi gameReady; khi tạm dừng phải dừng hẳn vòng lặp và âm thanh; dữ liệu lưu dưới 3 MiB.
- **Thiết kế:** co giãn mọi tỉ lệ, không khoá xoay màn hình, touch và chuột cho mọi thao tác; không nút thoát, không lời nhắc chia sẻ, không link ra ngoài.
- **Riêng tư và mạng:** không gọi mạng ngoài, không analytics bên thứ ba, không thu thập thông tin cá nhân.
- **Nội dung:** hợp khán giả 13+, không IP bên thứ ba, nhạc và hình ảnh có giấy phép, gắn đúng tag accessibility.
- **Test Suite chính thức của Playables** chạy tự động cho mọi bản build.
- **Bot chơi thử:** tìm chỗ kẹt màn, crash, độ khó tăng đột ngột, thiếu thông báo khi hết nội dung.
- **Người duyệt:** designer Gamota ký duyệt trước khi nộp (Phase 0–1) và chuẩn bị bảng câu hỏi xếp hạng tuổi IARC.

## Module 5: Phát hành và tăng trưởng

1. **Phát hành:** kênh của creator được YouTube onboard; creator thêm Gamota làm Manager hoặc Editor trong YouTube Studio.
   Gamota nộp file ZIP, metadata, thumbnail, xếp hạng IARC và tag accessibility qua Developer Portal.
   YouTube duyệt rồi phát hành, có thể rollout từng phần.
   Mỗi kênh có tối đa 10 game chờ duyệt cùng lúc.
2. **Vòng lặp game và video:** game nằm ở tab Playables của kênh creator, có nút đăng ký kênh.
   Trong game có thể mở video của creator bằng openYTContent, ví dụ "xem tập gốc của màn này".
3. **Bộ quảng bá tự động:** trailer Shorts cắt từ gameplay, thumbnail, bài đăng cộng đồng, gợi ý kịch bản video giới thiệu game.
4. **Số liệu sau khi live:** chủ yếu từ YouTube (phạm vi dữ liệu trong Developer Portal cần xác minh), điểm cao nhất qua sendScore, log lỗi qua ytgame.health.
   Không được nhúng analytics riêng, nên playtest trước khi nộp trên bản web nội bộ để đo bằng công cụ của mình.
5. **Cập nhật theo đợt:** mọi cập nhật, kể cả chỉ sửa metadata, đều phải duyệt lại.
   Vì vậy gom thành các đợt nội dung gắn với lịch video lớn của creator, không cập nhật lẻ tẻ.
