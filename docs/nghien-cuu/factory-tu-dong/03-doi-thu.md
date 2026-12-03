# Mục 3: Đối thủ, quy trình làm game và mức độ tự động

Ngày nghiên cứu: 2026-12-02.
Ký hiệu: [ĐKC] là đã kiểm chứng, tức đã đọc tận nguồn gốc; [CKC] là chưa kiểm chứng, tức chỉ thấy qua nguồn thứ cấp hoặc đoạn trích tìm kiếm.
Số liệu do chính công ty công bố thì ghi rõ "công ty tự báo".

## Bảng so sánh

| Đối thủ                                     | AI/agent làm gì                                                     | Người còn làm gì                                      | Kiểm chất lượng                                                                       | Số liệu công khai                                                                        | Điểm yếu                                                       |
| ------------------------------------------- | ------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Astrocade                                   | Agent dựng game từ prompt, kể cả brainstorm ý tưởng                 | Viết prompt, chỉnh, remix                             | Analytics sau khi phát hành, feed xếp hạng theo người chơi                            | 10 triệu MAU, 220 triệu lượt chơi/tháng, hơn 100.000 game (công ty tự báo)               | Feed đầy bản nhái và IP bên thứ ba                             |
| Rosebud AI                                  | Agent hỏi ý tưởng, rồi "one-shot generator" ra bản chơi được        | Chat để sửa, có thể sửa code                          | Kiểm duyệt ảnh bằng Vision AI; không thấy quy trình playtest công khai                | Hơn 2,5 triệu game, 1 triệu creator, 3 kỹ sư, khoảng 0,12 USD mỗi lượt sinh              | Không có đánh giá độc lập lớn                                  |
| Google Playground                           | Gemini viết luật và code, Nano Banana vẽ, Lyria làm nhạc            | Chat để sửa, tự chơi thử                              | Rà an toàn mọi game trước khi đăng; gallery xếp theo đánh giá và lượt chơi            | Không công bố số người dùng                                                              | WIRED: chơi được, ổn định, nhưng "AI slop", na ná nhau         |
| YouTube Playables Builder                   | Gemini 3 sinh game nhỏ từ chữ, ảnh hoặc video                       | Creator viết prompt, chia sẻ cho khán giả             | Không công bố                                                                         | Không công bố; beta kín ở Mỹ, Canada, Anh, Úc                                            | Chỉ game rất nhỏ; không rõ xuất code, chứng nhận hay doanh thu |
| Meta Horizon Create và Studio               | Engine "agentic" sinh game 2D/3D có tiến trình, độ khó, multiplayer | Prompt; ở bản web thì chỉnh tay cảnh, asset, tham số  | Rà an toàn trước khi phát hành, tự gắn độ tuổi; phân phối ưu tiên game "vui, ổn định" | Chưa có; còn danh sách chờ                                                               | Chưa ra mắt rộng; Horizon trước đây yếu                        |
| Roblox Build (thêm)                         | Agent đầu-cuối: prompt, spec, code, asset, UI                       | Prompt và chỉnh                                       | Khung đánh giá 4 tín hiệu, có agent tự chơi thử                                       | Khoảng 100.000 người thử, khoảng 9.000 game đăng                                         | Game chạy được nhưng nông, thiếu điểm nhấn                     |
| Studio casual (Voodoo, Azur, Komet, Playco) | Sinh art, code, level, QA, creative test                            | Chọn ý tưởng, đánh bóng, quyết định giết hay giữ game | Thử thị trường bằng số liệu thật, playtest                                            | Voodoo khoảng 2.000 prototype/năm; Azur cắt thời gian làm màn từ 3-4 tuần xuống 3-4 ngày | Tốc độ tăng ít hơn kỳ vọng                                     |

## Từng đối thủ

### Astrocade

Người dùng mô tả ý tưởng, agent dựng game, rồi người dùng sửa bằng prompt và trình chỉnh sửa trong game; mọi game đều remix được. [CKC, nguồn thứ cấp VibeDream]
Trang creator có analytics hiệu suất, cuộc thi hai tuần một lần, khóa học "Astro Academy", và trả tiền theo lượt chơi. [ĐKC]
GamesBeat (10/2026) ghi 10 triệu MAU, 220 triệu phiên chơi mỗi tháng, hơn 100.000 game, vài chục nhân viên, gọi vốn 56 triệu USD; đây là số CEO tự báo. [ĐKC]
Fortune (5/2026) ghi 5 triệu MAU, 75.000 game, và nhóm dùng tốt nhất là phụ nữ 20-40 tuổi. [ĐKC]
Kotaku nhận xét game nổi nhất là bản nhái Minecraft, nhân vật có bản quyền và bản nhái game Roblox, vì cơ chế trả tiền theo độ phổ biến khuyến khích làm nhái. [ĐKC]
Khoảng trống: không xuất được code, game bị khóa trong feed của Astrocade, và rủi ro IP. [CKC]

### Rosebud AI

Theo case study của Google Cloud, một agent Gemini hỏi người dùng vài câu, rồi "one-shot generator" dựng bản đầu tiên trong dưới 2 phút. [ĐKC]
Chi phí trung bình khoảng 0,12 USD cho mỗi lượt sinh bằng Gemini Flash, và khoảng 80% nhu cầu asset 3D được đáp ứng bằng asset có sẵn. [ĐKC, nguồn là nhà cung cấp cloud]
Nền tảng có hơn 2,5 triệu game với chỉ 3 kỹ sư; trang chủ ghi hơn 1 triệu creator. [ĐKC, công ty tự báo]
Code sinh ra là JavaScript sửa được, và game có thể đưa lên Steam. [ĐKC]
Không tìm thấy quy trình playtest tự động công khai, cũng không có đánh giá độc lập từ báo lớn; chỉ có các trang review nhỏ. [ĐKC về việc không tìm thấy]

### Google Playground

Ra mắt 7/10/2026 tại Mỹ cho người từ 18 tuổi, và mở ở Ấn Độ ngày 1/12/2026 với 43 ngôn ngữ. [ĐKC]
Dùng Gemini, Nano Banana và Lyria, cộng một "harness" được tinh chỉnh qua các game Google tự làm và bộ đánh giá nội bộ. [ĐKC, The Verge]
Mọi game đăng công khai đều qua rà an toàn, kèm cơ chế báo cáo của người dùng; gallery xếp hạng theo đánh giá và lượt chơi. [ĐKC]
Hạn mức token theo tuần, phụ thuộc gói Google AI. [ĐKC]
WIRED làm 3 game trong một ngày: chơi được, ổn định, nhưng "không hề hay"; người viết bị chặn hạn mức giữa chừng, và thấy các game giống nhau từ menu tới nhạc. [ĐKC]
Sắp tích hợp Unity Spark cho người muốn đi sâu hơn. [ĐKC]

### YouTube Playables Builder

Đây là web app prototype dùng Gemini 3, sinh game nhỏ từ chữ, ảnh hoặc video. [ĐKC]
Beta kín dành cho creator ở Mỹ, Canada, Anh, Úc; cần kênh YouTube đang hoạt động và phải được duyệt. [ĐKC, PocketGamer.biz 9/2026]
Người được chọn nhận tài khoản đăng nhập riêng, tách khỏi tài khoản Google. [ĐKC]
Không có số liệu công khai về số game, số người chơi hay quy trình kiểm chất lượng. [ĐKC về việc không có]
Engadget cho rằng công cụ "hiểu sai thế mạnh của AI", vì làm được game không có nghĩa là có người muốn chơi. [ĐKC]
Chưa có tài liệu nào về xuất code, chứng nhận Playables hay chia doanh thu cho game làm bằng Builder. [CKC]

### Meta Horizon Create và Horizon Studio

Công bố 24/9/2026, dựa trên engine "agentic" của Horizon.
Create chạy trên điện thoại, có thể dựng song song nhiều dự án và báo khi xong; Studio chạy trên web, chỉnh tay được asset và tham số script. [ĐKC]
Mọi nội dung sinh ra đều qua hệ thống an toàn, game được duyệt trước khi phát hành và tự động gắn độ tuổi. [ĐKC]
Game được phân phối trên Facebook, Instagram và Horizon; game "vui, ổn định, giữ chân người chơi" được đẩy, game kém thì chìm dần. [ĐKC]
Android Central chơi thử và khen tốt, nhưng cho biết sản phẩm mới làm từ tháng 4 và dự kiến mở rộng đầu năm sau. [ĐKC]
VP Saxs Persson nói đây là công cụ để lặp nhiều vòng, không phải làm game bằng một prompt. [ĐKC]

### Roblox Build (thêm)

Một agent đầu-cuối biến prompt thành spec, rồi thành game. [ĐKC]
Khung đánh giá gồm 4 tín hiệu: chất lượng spec, kiểm tĩnh tách hai góc kỹ thuật và thiết kế, playtest bằng thao tác giống người thật, và chấm hình ảnh trên nhiều khung màn hình; ngoài ra theo dõi token và độ trễ. [ĐKC]
Ví dụ một game obby được 98/100 về kỹ thuật, 100% playtest, nhưng chỉ 31/100 về thiết kế. [ĐKC]
Tỉ lệ ra kết quả "không đúng ý" giảm từ 18% xuống 3%; khoảng 14% phiên prompt và 19% lượt playtest đi tới đăng game. [ĐKC, công ty tự báo]
Chuyển một phần việc sang mô hình nhẹ (dual agent) làm điểm playtest giảm 11,2 và điểm hình ảnh giảm 13,2. [ĐKC]

### Studio casual và hypercasual

Voodoo thử khoảng 2.000 prototype mỗi năm và giết game rất nhanh. [ĐKC, Deconstructor of Fun 2025]
Một cựu lãnh đạo Voodoo nói với FT rằng AI chỉ rút thời gian làm game từ khoảng 14 xuống 10 ngày. [CKC, đọc qua Digital Trends]
Voodoo có agent nội bộ tên "Sophia" để quản lý game và chạy A/B test. [CKC, tin tuyển dụng không còn truy cập được]
Komet, studio của một cựu nhân viên Voodoo, dùng agent cho kỹ thuật, art, level design và QA, làm mỗi game trong 2-3 tuần; họ giết một ý tưởng chỉ sau 18 giây mockup creative. [ĐKC, Gamigion, lời founder]
Azur Games rút thời gian làm một màn từ 3-4 tuần xuống 3-4 ngày; AI chỉ vẽ nền, phần hoàn thiện vẫn do người làm. [ĐKC]
Playco dùng IDE Playbot, cho mô hình tự chơi và tự kiểm thay đổi, và báo số lần phải sửa tay giảm 50%. [ĐKC, case study của OpenAI, nhà cung cấp]
Rollic, Supersonic, SayGames: không tìm thấy bài công khai về việc dùng AI làm game, chỉ có tin tuyển kỹ sư AI. [CKC]
Bối cảnh thị trường: 181.000 game di động ra mắt trong 6 tháng tính tới 5/2026, nhưng 1% nhà phát hành đứng đầu nắm phần lớn doanh thu. [CKC, ATTN qua Digital Trends]

## 5 bài học và khoảng trống cho Fanplay

1. **Chỗ hở là "vui", không phải "chạy được".**
   Roblox cho thấy một game có thể đạt 98 về kỹ thuật mà chỉ 31 về thiết kế, còn WIRED chê game của Playground giống nhau.
   Hiện `verify` của Fanplay chỉ kiểm phần kỹ thuật, nên cần thêm một lớp chấm thiết kế: vòng chơi cốt lõi, tiến trình, điểm nhấn.
   Gu của người vẫn là lợi thế cạnh tranh.

2. **Tách các tín hiệu đánh giá, đừng gộp thành một điểm.**
   Nên chép mô hình của Roblox: chấm spec trước khi build, kiểm tĩnh, playtest bằng thao tác thật, chấm hình ảnh ở khung dọc, ngang và vuông, và ghi lại chi phí token cho mỗi game.
   Kết quả thử nghiệm của Roblox còn cho thấy giao bớt việc cho mô hình rẻ hơn làm chất lượng giảm rõ.

3. **Playables Builder chưa phủ Việt Nam và chỉ làm game rất nhỏ.**
   Builder chỉ mở ở 4 nước, không có tài liệu về chứng nhận hay xuất code.
   Fanplay có thể đứng ở chỗ đó: game qua được chứng nhận Playables, có lưu game, tạm dừng, song ngữ, dành cho creator Đông Nam Á.
   Cần theo dõi rủi ro Google mở rộng sang châu Á: Playground đã vào Ấn Độ với 43 ngôn ngữ.

4. **Nền tảng nào cũng giữ kênh phân phối, còn Fanplay thì không.**
   Astrocade có feed riêng, Meta có Facebook và Instagram, Google có gallery.
   Lợi thế của Fanplay là khán giả sẵn có của creator, cộng với nội dung sạch IP, hợp 13+, an toàn cho thương hiệu, trái ngược với feed toàn bản nhái của Astrocade.

5. **AI làm build rẻ đi, nên chọn đúng game mới là việc khó.**
   Voodoo giết game sớm, Komet giết ý tưởng sau 18 giây mockup, còn tốc độ thật chỉ tăng vừa phải (14 xuống 10 ngày).
   Fanplay nên đầu tư vào bước chọn và kiểm ý tưởng rẻ trước khi cho bot build, và giữ người ở khâu hoàn thiện như Azur.

## Nguồn

- GamesBeat, Astrocade 10M MAU: https://gamesbeat.com/astrocade-hits-10m-monthly-players-for-its-ai-assisted-ugc-casual-games-platform/
- Fortune, Astrocade gọi vốn 56M USD: https://fortune.com/2026/05/05/astrocade-raises-56-million-series-b-sequoia-video-games-platform-ali-amir-sadeghian/
- Kotaku, Astrocade: https://kotaku.com/ai-generated-games-platform-already-has-10-million-monthly-users-2000741894
- Astrocade, trang creator: https://www.astrocade.com/creators
- VibeDream, review Astrocade (thứ cấp, là đối thủ): https://www.vibedream.ai/blog/astrocade-review
- Google Cloud, case study Rosebud: https://cloud.google.com/customers/rosebudai
- Rosebud AI, trang chủ: https://rosebud.ai
- Google Blog, ra mắt Playground: https://blog.google/innovation-and-ai/technology/ai/playground-experimental-gaming-platform/
- Google Blog, Playground ở Ấn Độ: https://blog.google/intl/en-in/company-news/technology/introducing-playground-in-india-create-and-play-custom-games/
- The Verge, Playground: https://www.theverge.com/tech/1006477/google-playground-unity-spark-ai
- WIRED, chơi thử Playground: https://www.wired.com/story/i-made-terrible-games-with-googles-ai-playground/
- YouTube, trang Playables Builder: https://www.youtube.com/playablesbuilder/
- 9to5Google, Playables Builder: https://9to5google.com/2025/12/23/youtube-playables-builder/
- Engadget, Playables Builder: https://www.engadget.com/ai/youtube-is-letting-creators-make-playable-games-with-a-gemini-3-tool-195500318.html
- PocketGamer.biz, Playables mở rộng hơn 50 thị trường: https://www.pocketgamer.biz/youtube-playables-expands-to-more-than-50-markets-including-the-eu-and-nordics/
- CloudsPress, Playables Builder (thứ cấp): https://www.cloudspress.com/youtube-is-testing-an-ai-tool-for-making-games-heres-what-it-actually-does/
- Meta, Horizon Create và Horizon Studio: https://developers.meta.com/blog/meta-connect-recap-horizon-create-and-horizon-studio/
- The Verge, Horizon Create: https://www.theverge.com/games/999972/meta-horizon-create-studio-ai-games
- Android Central, chơi thử Horizon Create: https://www.androidcentral.com/gaming/meta-horizon-create-horizon-studio-hands-on
- The Game Business, phỏng vấn Saxs Persson: https://www.thegamebusiness.com/p/can-you-build-a-legitimate-video
- Roblox, cách đánh giá Build: https://about.roblox.com/newsroom/2026/10/how-roblox-evaluates-build-game-creation
- TechCrunch, Roblox RDC 2026: https://techcrunch.com/2026/09/11/roblox-is-making-it-easier-to-build-games-with-ai-and-play-them-outside-roblox/
- Deconstructor of Fun, Voodoo: https://www.deconstructoroffun.com/blog/2025/06/02/how-voodoo-builds-hits-four-product-lessons-from-a-2000-prototypes-a-year-machine
- Digital Trends, AI và làn sóng game mới (dẫn FT, ATTN): https://www.digitaltrends.com/gaming/ai-and-vibe-coding-are-making-more-games-but-not-necessarily-better-ones/
- Gamigion, Komet: https://www.gamigion.com/from-voodoos-puzzle-economy-lead-to-founding-ai-native-game-studio-komet/
- PocketGamer.biz, Azur Games và Hidden Objects 2: https://www.pocketgamer.biz/how-azur-games-increased-retention-and-doubled-revenue-with-hidden-objects-2/
- OpenAI, case study Playco: https://openai.com/index/playco-game-prototyping-with-astra/
