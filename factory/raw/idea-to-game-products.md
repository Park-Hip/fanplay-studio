# Lượt A: sản phẩm biến ý tưởng thành game chơi được

Ngày: 2026-12-13. Trạng thái: Lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13.

Câu hỏi: Q-001 (factory tự chạy) Các sản phẩm "gõ ý tưởng, ra game" hiện nay nhận đầu vào gì, người dùng phải chạm bao nhiêu lần, chúng dừng ở đâu, làm ra game cỡ nào, và chất lượng thật ra sao?
Quyết định mở khóa: [ADR-008](../decisions/adr-008-two-touches-ai-reviewer.md).
Hạn giờ: 1,5 giờ.
Điều kiện dừng: Đủ bằng chứng để người vận hành chọn giữa các phương án của lượt grill v0.4 ngày 2026-12-13.

## Tóm tắt cho người không làm game (5-10 câu)

Nhóm sản phẩm làm thẳng từ một câu chữ tới game chơi được thường hứa hẹn bản chơi đầu trong vài giây tới vài phút, nhưng bằng chứng đã đọc cho thấy đó mới là bản đầu thô và phần lớn công sức nằm ở các lượt sửa bằng chat sau đó.
Các sản phẩm làm game chuyên dụng như Rosebud AI, Astrocade, Websim và Upit đều cho bắt đầu từ một mô tả ngắn và tự viết code kèm hình và âm thanh trong cùng một luồng.
Nhóm công cụ làm ứng dụng nói chung như Replit Agent, Lovable và Bolt.new cũng làm được game web nhỏ, nhưng phải nói rõ thể loại và cách điều khiển ngay từ đầu và vẫn cần người chơi thử từng vòng.
Ludo.ai đi theo hướng ngược lại là dừng ở bước lên ý tưởng, tài liệu thiết kế và tài sản hình âm thanh, còn Bezi chỉ giúp làm tiếp trong một dự án Unity hoặc Unreal có sẵn chứ không biến trang trắng thành game.
Google Genie 3 là mô hình thế giới sinh từng khung hình theo thời gian thực chứ không phải game có code, nên không có luật thắng thua, không có cân bằng để chỉnh và không xuất được mã nguồn để sửa tiếp.
Điểm yếu lặp lại ở nhiều nguồn là sửa một chỗ làm hỏng chỗ khác, lỗi chỉ hết sau nhiều lượt nhắc lại, và credit hoặc token bị trừ cả cho những lần sinh lỗi.
Các nền tảng khép kín như Astrocade mạnh ở chỗ có sẵn người chơi và cơ chế làm lại game của người khác, nhưng bài kiểm tra tháng 10-2026 không tìm thấy đường xuất mã nguồn hay gắn tên miền riêng trên các trang chính thức đã đọc.
Bài học chung cho Fanplay là nên nhắm một game web nhỏ có một cơ chế chính, cho người vận hành thấy bản chơi sớm, giới hạn số lượt sửa tự động và dừng ở một bản chơi thử thuộc về mình để duyệt.

## Từng sản phẩm hoặc nguồn

### Rosebud AI

- Rosebud nhận một câu mô tả bằng lời thường gồm thể loại, cơ chế và phong cách hình, và trang sản phẩm ghi rõ một câu là đủ để bắt đầu [nguồn](https://rosebud.ai/ai-game-creator).
- Luồng chính thức gồm ba bước là mô tả ý tưởng, hệ thống tự sinh code cùng hình và âm thanh, rồi chơi thử, sửa bằng chat và đăng một cú bấm để lấy liên kết chia sẻ [nguồn](https://rosebud.ai/ai-game-creator).
- Trang sản phẩm tự công bố đã có hơn 2,5 triệu game được làm trên Rosebud và mô tả game chạy trên trình duyệt bằng Three.js với code JavaScript xem và sửa được [nguồn](https://rosebud.ai/ai-game-creator).
- Các trang đã đọc không mô tả bước tài liệu thiết kế cho xem trước khi code và không mô tả bước hệ thống hỏi lại khi ý tưởng mơ hồ, thay vào đó hệ thống được mô tả là tự sinh một bản chơi được trong vài phút [nguồn](https://rosebud.ai/ai-game-creator).
- Rosebud cho sửa tiếp bằng chat với câu ngắn, làm lại từ một game đã đăng, tự sinh sprite, mô hình 3D, bầu trời 360 độ và âm thanh trong cùng luồng [nguồn](https://rosebud.ai/ai-game-creator).
- Trang giá hiện tại ghi gói Free bắt đầu với 10.000 credit không cần thẻ và được nạp lại hằng tuần ở vùng đủ điều kiện, trong khi một lượt sửa mặc định tốn khoảng 2.000 credit và một lượt dùng mô hình cao cấp tốn khoảng 20.000 credit [nguồn](https://rosebud.ai/pricing).
- Bài kiểm tra Rosebud ngày 25-10-2026 ghi các gói Free gấp 8.000 credit một tuần, Indie Dev 15 đô la một tháng, 10x Dev 30 đô la một tháng, Pro 50 đô la một tháng và Scale 100 đô la một tháng theo trang giá chính thức lúc kiểm tra [nguồn](https://vibedream.ai/blog/rosebud-ai-review).
- Quyền thương mại và gỡ nhãn Rosebud bắt đầu từ gói 10x Dev trở lên, còn tải mã nguồn dự án và xuất bản dựng Windows để đưa lên Steam bắt đầu từ gói Pro trở lên [nguồn](https://rosebud.ai/pricing).
- Một bài đăng cộng đồng tháng 1-2025 mô tả lỗi kéo dài khi làm game đi cảnh, thay đổi không bám vào game, mã nguồn phình to và rối, và có người dùng nói đốt hết 100.000 credit trong một ngày chỉ để hệ thống tự sửa lỗi của nó [nguồn](https://www.reddit.com/r/RosebudAI/comments/1hwb886/feedback_on_creating_with_rosebudai_and_building/).
- Bài kiểm tra tháng 10-2026 cũng nêu giới hạn là game được lưu trên hạ tầng của Rosebud, một số tính năng khóa ở máy tính để bàn và dự án Free là công khai để người khác làm lại [nguồn](https://vibedream.ai/blog/rosebud-ai-review).

### Astrocade

- Astrocade bắt đầu từ vài câu mô tả ý tưởng gồm thế giới, nhân vật chính và mục tiêu, rồi hệ thống tự tạo nhân vật, cảnh và lựa chọn cho game kể chuyện [nguồn](https://astrocade.com/blog/storytelling-games-ai-astrocade).
- Hướng dẫn chính thức ngày 13-10-2025 nói sau khi nhập ý tưởng thì trong vài khoảnh khắc đã có một game chơi được để thử, rồi người dùng sửa cảnh, sửa lời thoại, thêm kết thúc và bấm đăng để chia sẻ trong thư viện [nguồn](https://astrocade.com/blog/storytelling-games-ai-astrocade).
- Bài viết chính thức ngày 12-10-2026 về kết nối với các tác nhân lập trình bên ngoài nói mọi game trên Astrocade đều bắt đầu bằng ý tưởng và lời mô tả, nhập vào thì trong vài phút đã có thứ người khác chơi được [nguồn](https://astrocade.com/blog/introducing-astrocade-mcp).
- Bài kiểm tra ngày 25-10-2026 dẫn thông báo ra mắt tháng 7-2025 rằng bước động não cùng tác nhân có thể biến một ý niệm thô thành bản thiết kế khung của game trước khi dựng [nguồn](https://vibedream.ai/blog/astrocade-review).
- Astrocade có cơ chế làm lại game của người khác làm tính năng trung tâm, trong đó mỗi game được nhân bản, chỉnh sửa và chia sẻ lại [nguồn](https://vibedream.ai/blog/astrocade-review).
- Khi đăng qua kết nối với tác nhân bên ngoài, game chỉ xuất hiện trong bảng tin công cộng sau khi qua kiểm duyệt của Astrocade [nguồn](https://astrocade.com/blog/introducing-astrocade-mcp).
- Bài kiểm tra tháng 10-2026 ghi trang chủ trình bày là miễn phí nhưng đường dẫn giá chính thức trả về lỗi 404 và họ không tìm thấy gói trả tiền chính thức nào cho người sáng tạo tại thời điểm kiểm tra [nguồn](https://vibedream.ai/blog/astrocade-review).
- Bài kiểm tra trên cũng nói họ không tìm thấy tính năng xuất mã nguồn, gắn tên miền riêng hay nhúng game vào trang của người dùng trên các trang chính thức đã đọc [nguồn](https://vibedream.ai/blog/astrocade-review).
- Bài kiểm tra tháng 10-2026 tự ghi rõ họ chưa tự dựng một game trên Astrocade nên không có thời gian đo thực tế cho sản phẩm này [nguồn](https://vibedream.ai/blog/astrocade-review).

### Websim

- Websim mô tả luồng là gõ một ý tưởng rồi thấy nó thành thứ chơi thử và chia sẻ được trong vài giây, trong đó người dùng mang ý tưởng và tài sản còn trí tuệ nhân tạo viết toàn bộ mã [nguồn](https://websim.com/blog/what-is-websim).
- Bài viết ngày 13-11-2025 của Websim nói khi đăng dự án lên bảng tin thì người khác có thể thích, bình luận, làm lại hoặc tặng credit, và mọi thứ đều có thể làm nhiều người chơi rồi được người khác làm lại [nguồn](https://websim.com/blog/what-is-websim).
- Bài thực nghiệm ngày 6-7-2024 trên Tom's Guide dùng một câu năm chữ để tạo Missile Command và thấy một màn chơi được ngay trong vài giây nhưng còn sơ sài và thiếu nhiều tính năng [nguồn](https://tomsguide.com/ai/meet-websim-the-ai-playground-that-lets-you-make-anything-you-can-imagine-in-seconds).
- Cùng bài thực nghiệm đó cho biết phải nhập thêm nhiều câu lệnh nữa để bổ sung nút chơi lại, bảng điểm cao và giao diện đẹp hơn, và sau tối đa khoảng hai giờ thì game chơi được và vui nhưng thiết kế vẫn hơi vụng về và thiếu tính năng so với bản gốc [nguồn](https://tomsguide.com/ai/meet-websim-the-ai-playground-that-lets-you-make-anything-you-can-imagine-in-seconds).
- Websim thông báo ngày 12-1-2026 rằng chương trình tặng credit miễn phí hằng ngày bị dừng từ tuần đó, nhưng người dùng vẫn dùng được mô hình miễn phí, kiếm credit qua tương tác và tặng thưởng, hoặc mua credit một lần hay theo gói Starter và Pro [nguồn](https://websim.com/blog/update-on-daily-credits).
- Các trang đã đọc cho Websim không nêu con số giá Starter hay Pro và không mô tả một bước tài liệu thiết kế bắt buộc cho xem trước khi sinh [nguồn](https://websim.com/blog/update-on-daily-credits).

### Ludo.ai

- Ludo.ai không phải sản phẩm biến một câu chữ thành game chơi được trọn vẹn, mà là hệ thống sinh ý tưởng, tài liệu thiết kế, tài sản và hướng dẫn làm theo công cụ dựng game [nguồn](https://ludo.ai/).
- Game Ideator nhận từ khóa, chủ đề, thể loại, cơ chế, tựa game ngưỡng mộ hoặc chủ đề thịnh hành kèm bộ lọc nền tảng, thể loại, phong cách hình và góc nhìn [nguồn](https://ludo.ai/features/game-ideator).
- Game Ideator sinh một loạt hạt ý tưởng trong vài giây, mỗi ý có tranh ý niệm và mô tả, rồi người dùng bấm thích hoặc không thích để lái hướng và sinh thêm biến thể [nguồn](https://ludo.ai/features/game-ideator).
- Khi chọn một ý tưởng yêu thích thì người dùng mở thành Project để Ludo phát triển thành tài liệu thiết kế đầy đủ với tranh ý niệm và các game tương tự để tham chiếu [nguồn](https://ludo.ai/features/game-ideator).
- Công cụ Project nhận ý tưởng, tập tin PDF, đoạn chữ hoặc một game có thật, rồi viết từng mục như cơ chế, truyện, nhân vật và hình ảnh để người dùng sửa tiếp từng mục [nguồn](https://ludo.ai/features/project).
- Ask Ludo nằm trong từng mục của tài liệu, biết ngữ cảnh của mục đó, viết lại đoạn chữ và tạo hình cho mục theo yêu cầu [nguồn](https://ludo.ai/features/project).
- Tài liệu thiết kế xuất được thành PDF hoặc chữ thuần, có lịch sử phiên bản để khôi phục, và có mục hướng dẫn từng bước cho Unity, Godot, Unreal, Roblox, Cocos2d-x, Buildbox và Solar2D với đoạn mã mẫu làm điểm khởi đầu có thể phải chỉnh lại [nguồn](https://ludo.ai/features/project).
- Ludo.ai cũng sinh sprite có hoạt hình, biểu tượng, giao diện, họa tiết, mô hình 3D, nhạc, hiệu ứng âm thanh, giọng nói và video để thả vào công cụ dựng game của người dùng [nguồn](https://ludo.ai/).
- Trang giá ghi gói Indie là 15 đô la một tháng khi trả theo năm với 4.800 credit một năm và 5 dự án đang hoạt động, gói Pro là 35 đô la một tháng khi trả theo năm với 12.000 credit một năm và thêm truy cập API, MCP và CLI, gói Studio là 300 đô la một tháng khi trả theo năm với 120.000 credit một năm [nguồn](https://ludo.ai/pricing).
- Trang chủ ghi người dùng mới được 30 credit miễn phí không cần thẻ [nguồn](https://ludo.ai/).

### Upit

- Upit trình bày quy trình năm bước gồm tưởng tượng, tăng cường hình và âm, lặp lại thử và sửa, đăng lên cộng đồng và xây cộng đồng quanh game [nguồn](https://upit.com/learn/about).
- Trợ lý AVA của Upit được mô tả là sinh code, đồ họa và âm thanh đồng thời đưa gợi ý cải thiện trong trình biên tập kéo thả và xem thử trực tiếp [nguồn](https://upit.com/learn/about).
- Câu hỏi thường gặp chính thức của Upit ghi hiện chỉ tạo được game 2D thể loại thường và người mới đăng ký chương trình sáng tạo phải chờ duyệt thủ công thường từ 1 tới 7 ngày [nguồn](https://upit.com/learn/about).
- Trang giới thiệu vẫn mang bản quyền năm 2024 nên con số thời gian duyệt trên trang này cần được xem là thông tin có thể đã cũ [nguồn](https://upit.com/learn/about).
- Thông báo của Upit về credit hằng ngày ghi mỗi hành động cần trí tuệ nhân tạo tốn 1 credit, credit nạp lại sau 24 giờ, còn sửa mã thủ công và tải tài sản lên không bị trừ credit [nguồn](https://upit.com/up/announcements/klntj318a).
- Nhiều bình luận của người dùng ngay dưới thông báo trên cùng trang phàn nàn là mỗi ngày chỉ có khoảng 10 lượt, lần sinh lỗi vẫn bị trừ credit và có người bị mất credit khi việc sinh game bị treo [nguồn](https://upit.com/up/announcements/klntj318a).
- Bài kiểm tra ngày 21-10-2026 của Make AI Games ghi Upit chưa công bố gói trả tiền nào, ứng dụng iOS miễn phí không có mua trong ứng dụng được liệt kê, và FRVR giữ quyền sở hữu game sinh ra trong khi người dùng chỉ có giấy phép cá nhân dùng và hiển thị trong Upit [nguồn](https://makeaigames.com/tools/upit).
- Cùng bài kiểm tra đó ghi Upit xem và sửa được mã, sinh được hình và nhạc, có một cú bấm đăng và liên kết chia sẻ, nhưng việc tải tập tin dự án chưa được xác nhận [nguồn](https://makeaigames.com/tools/upit).

### Bezi

- Bezi là trợ lý nằm trong Unity và Unreal Engine, đọc toàn bộ ngữ cảnh thật của dự án gồm kịch bản, cảnh, prefab, Blueprint, tài sản và gói mở rộng để lên kế hoạch rồi thực thi ngay trong công cụ dựng [nguồn](https://docs.bezi.com/get-started/welcome).
- Bezi nhận đặc tả bằng lời thường hoặc một câu mô tả chức năng, rồi tự làm rõ ý tưởng, lên kế hoạch triển khai và thực thi trong công cụ theo kiến trúc có sẵn của dự án [nguồn](https://docs.bezi.com/get-started/welcome).
- Bezi lưu tài liệu thiết kế, đặc tả tính năng và chuẩn viết mã trong Shared Pages để mọi người và mọi lượt trả lời của trợ lý đều dùng chung một nguồn sự thật [nguồn](https://docs.bezi.com/get-started/welcome).
- Hướng dẫn dùng Bezi khuyên người dùng tự đặt mục tiêu rõ ràng, ghim trang mô tả ý tưởng và trụ cột thiết kế, rồi với việc lớn thì tách thành nhiều câu lệnh và dựng từ nền lên [nguồn](https://docs.bezi.com/more/prompt-guide).
- Hướng dẫn đó cũng khuyên nếu đáp án đi chệch hướng thì sửa lại câu lệnh gốc hoặc mở luồng mới thay vì nhắc lại nguyên văn [nguồn](https://docs.bezi.com/more/prompt-guide).
- Bezi viết và chạy kiểm thử tự động trong Unity gồm EditMode và PlayMode và trong Unreal gồm kiểm thử đơn vị và kịch bản chơi, rồi tự lặp lại sửa và chạy lại cho tới khi xanh trong lúc người dùng làm việc khác [nguồn](https://docs.bezi.com/get-started/welcome).
- Trang giá chính thức ghi gói Trial miễn phí 100 credit, gói Pro 20 đô la một tháng với 800 credit một tháng, gói Advanced 60 đô la một tháng với 2.400 credit một tháng và gói Ultimate 180 đô la một tháng với 7.200 credit một tháng [nguồn](https://bezi.com/contact-sales).
- Các trang đã đọc cho thấy Bezi cần một dự án Unity hoặc Unreal có sẵn và ngữ cảnh dự án rõ ràng, chứ không hứa biến một trang trắng thành game chơi đầu tiên [nguồn](https://docs.bezi.com/get-started/welcome).

### Google Genie 3 và Project Genie

- Google DeepMind công bố Genie 3 ngày 5-8-2025 là mô hình thế giới sinh được môi trường động điều hướng được theo thời gian thực ở 24 khung hình một giây, độ phân giải 720p và giữ nhất quán trong vài phút từ một câu mô tả chữ [nguồn](https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/).
- Genie 3 sinh thế giới từng khung hình dựa trên mô tả và hành động của người dùng, với trí nhớ hình ảnh nhìn lại tới một phút trước và môi trường còn nhất quán trong vài phút [nguồn](https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/).
- Genie 3 có sự kiện thế giới ra lệnh được bằng chữ như đổi thời tiết hoặc thêm vật và nhân vật mới trong lúc đang khám phá [nguồn](https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/).
- Tài liệu chính thức liệt kê giới hạn gồm không gian hành động bị giới hạn, tương tác nhiều tác nhân độc lập còn khó mô hình hóa chính xác, địa điểm thật không có độ chính xác địa lý hoàn hảo, chữ rõ ràng thường chỉ có khi đã nằm trong mô tả đầu vào và thời gian tương tác liên tục chỉ vài phút thay vì nhiều giờ [nguồn](https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/).
- Genie 3 được phát hành dưới dạng xem trước nghiên cứu giới hạn cho một nhóm nhỏ học giả và người sáng tạo chọn lọc [nguồn](https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/).
- Project Genie mở cho người đăng ký Google AI Ultra ở Mỹ từ 18 tuổi trở lên từ ngày 29-1-2026 và là ứng dụng web thử nghiệm chạy bằng Genie 3, Nano Banana Pro và Gemini [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/project-genie/).
- Project Genie cho nhập chữ cùng ảnh sinh ra hoặc tải lên để phác họa thế giới, xem trước và chỉnh ảnh trước khi bước vào, đồng thời chọn góc nhìn thứ nhất hoặc thứ ba và cách di chuyển như đi, cưỡi, bay hay lái [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/project-genie/).
- Project Genie sinh đường đi phía trước theo thời gian thực theo hành động của người dùng, cho làm lại thế giới có sẵn bằng cách dựng tiếp trên câu mô tả gốc và cho tải video về thế giới và chuyến khám phá [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/project-genie/).
- Project Genie tự ghi giới hạn là mỗi lần sinh bị giới hạn 60 giây, thế giới có thể không bám sát câu chữ, ảnh hay vật lý thật, nhân vật có lúc khó điều khiển và độ trễ cao hơn, và tính năng sự kiện ra lệnh được chưa có trong bản thử nghiệm này [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/project-genie/).
- Khác biệt cốt lõi là Genie 3 mô phỏng khung hình và vật lý cảm nhận được chứ không viết ra một trò chơi có mã nguồn, luật thắng thua cố định hay cơ chế cân bằng xuất được để kỹ sư sửa tiếp [nguồn](https://deepmind.google/blog/genie-3-a-new-frontier-for-world-models/).

### Replit Agent

- Replit Agent nhận mô tả bằng lời thường không cần biết mã, rồi tự đặt dự án, viết mã, dựng hạ tầng, kiểm thử và sửa lỗi trong lúc làm [nguồn](https://docs.replit.com/features/agent/overview).
- Luồng tài liệu chính thức gồm mô tả thứ muốn làm, chọn loại dự án nếu muốn, chờ hệ thống dựng hạ tầng và kiểm thử, rồi trò chuyện để tinh chỉnh và đăng khi sẵn sàng [nguồn](https://docs.replit.com/features/agent/overview).
- Replit có chế độ Plan bằng lệnh tắt tùy chọn hoặc tự khởi động khi yêu cầu cần hoạch định, trong đó hệ thống bẻ việc lớn thành danh sách nhiệm vụ có thứ tự, cân nhắc cách tiếp cận và cho người dùng xem xét rồi phê duyệt trước khi viết mã [nguồn](https://docs.replit.com/features/agent/overview).
- Trang làm game bằng trí tuệ nhân tạo của Replit liệt kê game đi cảnh 2D, chạy vô tận, giải đố, đua xe và truyện tương tác, với hệ thống tự viết cấu trúc, mã và tài sản gồm vật lý, va chạm và di chuyển [nguồn](https://replit.com/usecases/ai-game-builder?device=c&matchtype=a&network=g).
- Quy trình làm game trên trang đó gồm mô tả khái niệm gồm cơ chế, phong cách và tính năng, hệ thống dựng nền móng gồm cấu trúc, mã và tài sản, người dùng tinh chỉnh cân bằng và tính năng qua hội thoại, rồi đăng một cú bấm để chơi và chia sẻ [nguồn](https://replit.com/usecases/ai-game-builder?device=c&matchtype=a&network=g).
- Người dùng đổi diện mạo bằng một câu chữ hoặc bấm vào phần tử và chỉnh trực tiếp, và có thể mời bạn cùng dựng, cùng đặt màn và cùng chơi thử trong cùng dự án [nguồn](https://replit.com/usecases/ai-game-builder?device=c&matchtype=a&network=g).
- Replit Agent tự kiểm thử bằng trình duyệt trong lúc dựng, sinh báo cáo và sửa vấn đề nó tìm thấy, đồng thời tạo điểm khôi phục để quay lại trạng thái trước [nguồn](https://replit.com/products/agent).
- Các trang đã đọc mô tả các tầng Free Mode, Power và Max kèm việc hỏi xác nhận trước một hành động trả tiền và giới hạn nạp lại mỗi năm giờ trên gói Core và Pro, nhưng không nêu con số giá đô la cụ thể trên các trang đó [nguồn](https://docs.replit.com/features/agent/overview).
- Bài phân tích ngày 1-10-2026 ghi Bolt, Lovable và Replit đều không phải công cụ dựng game, không kèm sẵn động cơ vật lý, đường ống sprite hay bộ dựng WebGL mà tác nhân sẽ tự viết vòng lặp Canvas hoặc WebGL bằng JavaScript thuần, cách này ổn cho giải đố, bấm nhấp, bài lá và vòng đua arcade nhỏ [nguồn](https://playgama.com/blog/business-faqs/can-web-builders-like-bolt-lovable-or-replit-create-browser/).

### Lovable

- Tài liệu chính thức của Lovable khuyên bắt đầu bằng mười lăm phút trả lời bốn câu về sản phẩm là gì, dành cho ai, vì sao dùng và hành động chính của người dùng là gì [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Tài liệu đó khuyên kể một câu chuyện ngắn thay vì viết đặc tả, gắn ảnh chụp hoặc thiết kế mẫu nếu có, và giữ bản đầu nhỏ với một người dùng, một hành động và một kết quả cùng dữ liệu mẫu [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Người dùng có thể yêu cầu Lovable phỏng vấn mình bằng năm câu hỏi cần thiết trước khi viết mã nếu chưa biết nên đưa vào những gì [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Plan Mode của Lovable đọc tệp, cơ sở dữ liệu và nhật ký của dự án, đặt câu hỏi làm rõ và đề xuất một kế hoạch có cấu trúc để sửa trước khi bất kỳ mã nào được viết [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Lovable khuyên dựng theo vòng nhỏ là mỗi câu lệnh một thay đổi, xem trước để kiểm chứng rồi mới đi tiếp, vì câu lệnh lớn dễ gộp nhiều thay đổi không mong muốn khó gỡ [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Lovable lưu lịch sử phiên bản tự động để quay lại bản tốt đã biết, nhưng việc khôi phục chỉ khôi phục mã chứ không khôi phục dữ liệu cơ sở dữ liệu [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Câu hỏi thường gặp của Lovable nói nếu công cụ sửa lỗi không xong sau hai tới ba lần thử thì nên dừng nhắc lại, chuyển sang Plan Mode để điều tra căn nguyên trước khi đổi mã [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Lovable đăng ứng dụng tại địa chỉ lovable.app bằng nút Publish, bản đang chạy là một ảnh chụp tại thời điểm đăng và muốn đưa thay đổi mới lên phải đăng lại, đồng thời người dùng sở hữu mã và đồng bộ được sang GitHub hoặc GitLab hoặc tự lưu trữ bên ngoài [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Trang giá ghi gói Free gồm 5 credit dựng mỗi ngày tối đa 30 mỗi tháng cộng 20 credit Cloud mỗi tháng, gói Pro 25 đô la một tháng gồm 100 credit Pro và tên miền riêng, trong khi Plan Mode tốn 1 credit mỗi tin nhắn và một câu lệnh làm trang đích có hình tốn 1,7 credit theo bảng ví dụ chính thức [nguồn](https://lovable.dev/pricing).
- Bài viết ngày 4-11-2026 dẫn các trang của Lovable rằng Lovable hợp nhất với game web 2D như giải đố, trắc nghiệm, bài lá, arcade và đi cảnh đơn giản kèm điều khiển bằng bàn phím, chuột và chạm cùng khả năng lưu điểm cao và tài khoản từ hệ thống nền [nguồn](https://roam.gg/lovable-game-maker).

### Bolt.new

- Bolt mô tả chi phí bằng token theo lượng việc đọc câu lệnh và tệp dự án, lập kế hoạch và viết mã, và trang giá ghi dự án càng lớn thì mỗi tin nhắn càng tốn nhiều token hơn [nguồn](https://bolt.new/pricing).
- Plan Mode của Bolt cho thảo luận dự án mà không đổi mã, thống nhất cách tiếp cận và thu hẹp phạm vi trước, rồi chuyển sang Build Mode để áp dụng khi kế hoạch sẵn sàng [nguồn](https://support.bolt.new/prompting).
- Tài liệu Bolt khuyên mỗi câu lệnh chỉ mô tả một luồng trọn vẹn gồm người dùng, màn hình, trạng thái và trường hợp lỗi, đồng thời giữ ngữ cảnh dự án gọn vì ngữ cảnh càng phình thì token càng tốn [nguồn](https://support.bolt.new/prompting).
- Trang giá ghi gói Free 0 đô la gồm 1 triệu token mỗi tháng với trần 300.000 token mỗi ngày và không có chuyển số dư, gói Pro ghi 18 đô la một tháng khi trả theo năm tức 216 đô la một năm với từ 10 triệu token mỗi tháng và có chuyển số dư, gói Teams ghi 27 đô la một tháng mỗi thành viên khi trả theo năm [nguồn](https://bolt.new/pricing).
- Bolt đăng dự án miễn phí tại địa chỉ kết thúc bằng bolt.host bằng nút Publish trong menu, quá trình triển khai chờ khoảng một phút, gói Free chỉ đăng công khai còn đăng riêng tư và tên miền riêng dành cho gói trả tiền [nguồn](https://support.bolt.new/bolt-cloud/hosting/publish).
- Các thay đổi sau khi đăng không tự lên bản đang chạy mà phải bấm Update, và dùng nút Publish không tốn token còn ra lệnh bằng chat để đăng thì bị trừ token [nguồn](https://support.bolt.new/bolt-cloud/hosting/publish).
- Bài viết ngày 4-11-2026 dẫn trung tâm trợ giúp của Bolt rằng game nằm trong danh sách ứng dụng di động làm bằng Expo, nên phải nói rõ làm game di động ngay từ câu đầu vì chuyển dự án web sang di động sau này rất khó, và phát hành lên kho ứng dụng cần tài khoản nhà phát triển của Apple hoặc Google [nguồn](https://roam.gg/lovable-game-maker).
- Bài phân tích ngày 1-10-2026 cũng xếp Bolt vào nhóm dựng ứng dụng web bằng khung JavaScript thay vì công cụ dựng game chuyên dụng, nên game nặng về hạt, 3D hoặc tài sản lớn cần công cụ dựng game thật xuất WebGL hay HTML5 để có nhịp khung hình và công cụ tài sản tốt hơn [nguồn](https://playgama.com/blog/business-faqs/can-web-builders-like-bolt-lovable-or-replit-create-browser/).

## Bảng so sánh

| Sản phẩm     | Đầu vào                                       | Có bước thiết kế                               | Hỏi lại hay tự quyết                                     | Số lần chạm tới bản đầu                        | Thời gian                                                | Cỡ game                                               | Điểm yếu chính                                     | Đầu ra                                    |
| ------------ | --------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------- | ---------------------------------------------- | -------------------------------------------------------- | ----------------------------------------------------- | -------------------------------------------------- | ----------------------------------------- |
| Rosebud AI   | Một câu chữ                                   | Không thấy bước cho xem trước                  | Tự quyết trên trang đã đọc                               | 1 lần mô tả                                    | Vài phút theo trang chính thức                           | Game 2D, 3D, voxel và truyện, nhập vai theo quảng cáo | Lỗi và tốn credit khi sửa                          | Liên kết chơi, mã tải ở gói cao           |
| Astrocade    | Vài câu gồm thế giới, nhân vật, mục tiêu      | Động não ra bản khung theo bài kiểm tra        | Trợ lý động não khi mới có nửa ý                         | 1 lần mô tả tới chơi thử                       | Vài phút hoặc vài khoảnh khắc theo chính thức            | Chủ yếu game có lựa chọn và cảnh                      | Khó thấy đường xuất mã và tên miền riêng           | Bảng tin Astrocade và làm lại             |
| Websim       | Một ô nhập câu chữ và tài sản mang theo       | Không thấy bước bắt buộc                       | Tự quyết                                                 | 1 lần nhập tới chơi thử                        | Vài giây theo chính thức và thực nghiệm 2024             | Trang và game web nhỏ, có nhiều người chơi            | Bản đầu thô, tính năng tích lũy qua nhiều câu lệnh | Bài đăng lên bảng tin                     |
| Ludo.ai      | Từ khóa, chủ đề, game mẫu, đoạn chữ hoặc PDF  | Có, ra tài liệu thiết kế từng mục              | Người lái bằng thích, không thích và chọn ý              | Không áp cho bản chơi                          | Ý tưởng trong vài giây                                   | Không tự ra game chơi, ra kế hoạch và tài sản         | Phải tự dựng tiếp trong công cụ khác               | PDF, tài sản, hướng dẫn theo công cụ dựng |
| Upit         | Câu chữ cho trợ lý AVA và lệnh dẫn dắt        | Năm bước tưởng tượng tới đăng                  | Dẫn dắt bằng gợi ý trong trình sửa                       | Mô tả rồi sinh khung, thêm chờ duyệt           | Không thấy số đo chính thức trên trang đã đọc            | Chỉ 2D thể loại thường theo FAQ                       | Trần credit hằng ngày gây bức xúc                  | Liên kết trong Upit, xem sửa mã           |
| Bezi         | Đặc tả trong dự án Unity hoặc Unreal có sẵn   | Có, lên kế hoạch trong công cụ và Shared Pages | Người dùng chọn Ask hay Agent và tự bẻ nhỏ việc          | Không áp từ trang trắng                        | Không thấy số đo trên trang đã đọc                       | Tính năng trong dự án 3D có sẵn                       | Cần dự án và ngữ cảnh rõ từ trước                  | Thay đổi trực tiếp trong Unity, Unreal    |
| Genie 3      | Câu mô tả, thêm ảnh phác họa ở Project Genie  | Không, chỉ phác họa ảnh thế giới               | Tự sinh tiếp theo hành động, có sự kiện ra lệnh bằng chữ | 1 lần nhập tới bước vào thế giới               | Thời gian thực, sinh bị giới hạn 60 giây ở Project Genie | Thế giới đi lại vài phút, không phải game có luật     | Không mã, không luật thắng thua, nhất quán ngắn    | Video tải về và làm lại thế giới          |
| Replit Agent | Lời thường về cơ chế, vẻ ngoài và tính năng   | Có Plan tùy chọn hoặc chủ động khi cần         | Thường lập kế hoạch và cho phê duyệt trước mã            | 1 lần mô tả, cộng 1 lần duyệt nếu mở Plan      | Không tìm thấy số đo trên trang đã đọc                   | Đi cảnh, chạy vô tận, giải đố, đua, truyện            | Không phải công cụ dựng game, dễ lỗi cần thử tay   | Ứng dụng đăng một cú bấm                  |
| Lovable      | Câu chuyện ngắn, ảnh mẫu hoặc bản mẫu làm lại | Có Plan Mode đọc dự án và đề xuất kế hoạch     | Hỏi làm rõ trong Plan Mode                               | Mô tả và xem trước, cộng duyệt kế hoạch nếu mở | Bản làm việc trong vài phút theo FAQ                     | Hợp nhất game web 2D đơn giản                         | Câu lệnh lớn dễ hỏng, sửa lỗi lặp lại tốn credit   | lovable.app, mã riêng và đồng bộ Git      |
| Bolt.new     | Mô tả một luồng trọn vẹn bằng câu thường      | Có Plan Mode không đổi mã                      | Thảo luận kế hoạch trước rồi mới dựng                    | 1 lần mô tả tới xem trước                      | Không tìm thấy số đo dựng trên trang đã đọc              | Ứng dụng web và di động qua Expo                      | Token phình theo kích cỡ dự án                     | Địa chỉ bolt.host hoặc tên miền riêng     |

## Bài học cho luồng của Fanplay (3-8 ý, mỗi ý nói rõ dựa trên nguồn nào)

- Nhắm bản đầu thật nhỏ gồm một cơ chế, một hành động và một kết quả, vì Lovable khuyên giữ bản đầu như vậy và thừa nhận game hợp nhất của họ là game web 2D đơn giản, còn Upit hiện chỉ nhận làm game 2D thể loại thường [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Cho người vận hành chạm một lần để thấy bản chơi đầu khi ổn, nhưng thêm một lần duyệt kế hoạch ngắn khi ý tưởng mơ hồ, vì Rosebud và Websim đi thẳng từ mô tả tới chơi trong phút hoặc giây, còn Replit và Lovable tách riêng bước lập kế hoạch để xem và sửa trước mã [nguồn](https://docs.replit.com/features/agent/overview).
- Chỉ hỏi lại tối đa vài câu về vòng lặp chính, cách điều khiển và điều kiện thắng thua rồi tự quyết phần còn lại bằng mặc định ghi rõ, vì Lovable Plan hỏi làm rõ dựa trên dự án và Replit chỉ lập kế hoạch chủ động khi yêu cầu cần chứ không bắt duyệt mọi việc nhỏ [nguồn](https://docs.lovable.dev/tips-tricks/from-idea-to-app).
- Bắt vòng sửa theo từng thay đổi một và luôn có bản tốt để quay lại, vì Lovable khuyến cáo một thay đổi mỗi câu lệnh và đánh dấu phiên bản tốt, còn Replit tạo điểm khôi phục và tự kiểm thử bằng trình duyệt trong lúc dựng [nguồn](https://replit.com/products/agent).
- Đặt trần dừng hiển thị được và không tính công sửa lỗi của chính hệ thống vào ngân sách của người, vì người dùng Rosebud than đốt ngân sách để hệ thống tự sửa lỗi, người dùng Upit bức xúc vì lần sinh lỗi vẫn bị trừ credit, và Bolt báo token phình theo kích cỡ dự án [nguồn](https://www.reddit.com/r/RosebudAI/comments/1hwb886/feedback_on_creating_with_rosebudai_and_building/).
- Dừng ở bản chơi thử thuộc về Fanplay trên liên kết của mình kèm mã trong kho riêng, vì Astrocade mạnh ở bảng tin sẵn người chơi nhưng bài kiểm tra không thấy xuất mã hay tên miền riêng, còn Lovable cho giữ mã và đồng bộ Git còn Rosebud khóa tải mã ở gói Pro [nguồn](https://vibedream.ai/blog/astrocade-review).
- Không dùng mô hình thế giới như Genie 3 làm đường chính cho game, vì đầu ra của nó là khung hình mô phỏng theo thời gian thực với giới hạn vài phút và 60 giây mỗi lần sinh ở Project Genie chứ không phải trò chơi có luật và mã sửa được [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/project-genie/).

## Câu hỏi người vận hành cần tự quyết (mỗi câu kèm các lựa chọn và ví dụ sản phẩm nào chọn gì)

- Hệ thống dừng ở đâu khi có bản chơi đầu?
  Chọn A là dừng ở liên kết chơi thử nội bộ cho người duyệt như Rosebud đăng liên kết và Astrocade đăng lên bảng tin của nó.
  Chọn B là dừng ở đề xuất hợp nhất chờ duyệt kèm kiểm thử tự động như đường Replit và Lovable đăng bản xem trước của mình.
  Chọn C là tự đóng gói và nộp lên nền tảng đích, việc mà không sản phẩm nào trong lượt này tự làm tới nơi như lên YouTube Playables trên các trang đã đọc.
- Người vận hành chạm bao nhiêu lần từ ý tưởng tới bản chơi đầu?
  Chọn A là một lần nhập rồi chơi ngay như Rosebud mô tả một câu là đủ và Websim gần như tức thì.
  Chọn B là nhập ý tưởng cộng một lần duyệt hoặc sửa kế hoạch ngắn như Replit phê duyệt danh sách nhiệm vụ và Lovable sửa bản kế hoạch trong Plan Mode.
  Chọn C là trả lời một vòng phỏng vấn ngắn trước khi dựng như mẹo hỏi năm câu của Lovable và bước động não của Astrocade theo bài kiểm tra.
- Ý tưởng đưa vào dạng gì là đủ?
  Chọn A là một câu gồm thể loại và cảm giác như cách Rosebud khởi động.
  Chọn B là vài câu gồm thế giới, nhân vật chính và mục tiêu như hướng dẫn của Astrocade.
  Chọn C là một đoạn kể chuyện có người chơi cụ thể kèm ảnh mẫu như cách Lovable khuyên dùng thay cho đặc tả khô.
  Chọn D là từ khóa và game tham chiếu rồi chọn trong nhiều ý sinh ra như Game Ideator của Ludo.ai.
- Khi ý tưởng mơ hồ thì hệ thống hỏi lại hay tự quyết?
  Chọn A là tự quyết hết và sinh luôn như đường đi chính của Rosebud và Websim trên các trang đã đọc.
  Chọn B là hỏi làm rõ có chọn lọc trong lúc lập kế hoạch như Lovable Plan Mode.
  Chọn C là chỉ lập kế hoạch khi việc lớn và cho người dùng tự yêu cầu chờ phê duyệt như Replit mô tả.
  Chọn D là bắt người dùng tự bẻ nhỏ thành nhiều câu lệnh liên tiếp như hướng dẫn Bezi và thói quen vòng nhỏ của Lovable.
- Cỡ game nên nhắm trong các đợt đầu là mức nào?
  Chọn A là một màn và một cơ chế chơi lại được như bản đầu một màn của quy trình Lovable.
  Chọn B là vài màn có tiến trình và mở khóa như Rosebud quảng cáo nhiệm vụ, lên cấp và thế giới mở trong mục nhập vai.
  Chọn C là chỉ 2D thể loại thường đúng như giới hạn FAQ hiện tại của Upit.
- Đo một game là đạt bằng bằng chứng nào?
  Chọn A là kiểm tự động pass và không lỗi khi bấm mọi nút như danh sách tự kiểm của Lovable và vòng tự kiểm bằng trình duyệt của Replit.
  Chọn B là thêm một người thật không thuộc đội làm chơi trên điện thoại như lời khuyên của Lovable rằng chia sẻ cho một người dùng thật trước khi công bố.
  Chọn C là bắt buộc đủ ba khung hình và điều khiển chạm như yêu cầu đích của Fanplay, tiêu chí này chưa thấy sản phẩm nào trong lượt tự cam kết trọn vẹn trên trang đã đọc.
- Khi hệ thống kẹt thì trần dừng đặt ở đâu?
  Chọn A là dừng khi hết ngân sách lượt như credit tuần của Rosebud, credit ngày của Upit và token tháng của Bolt.
  Chọn B là dừng sửa cùng một lỗi sau hai tới ba lần thử rồi chuyển sang điều tra căn nguyên hoặc khôi phục bản tốt như FAQ của Lovable.
  Chọn C là dừng khi hết số vòng tự sửa cố định do Fanplay tự đặt, vì các sản phẩm trên đều bán ngân sách theo lượt chứ chưa thấy ai công bố trần vòng sửa cho một game cụ thể trên trang đã đọc.

## Điều chưa tìm được

- Thời gian đo thực tế tới bản chơi đầu của Replit Agent, Lovable, Bolt.new và Astrocade không tìm thấy trên các trang đã đọc, còn Astrocade còn được bài kiểm tra ghi rõ là họ chưa tự dựng nên chưa có số đo [nguồn](https://vibedream.ai/blog/astrocade-review).
- Giá đô la cụ thể của Replit không tìm thấy trên các trang đã đọc, các trang này chỉ nêu tầng Free Mode, Power, Max và quy tắc nạp lại hạn mức [nguồn](https://docs.replit.com/features/agent/overview).
- Giá cụ thể của gói Starter và Pro của Websim không tìm thấy trên các trang đã đọc, trang cập nhật ngày 12-1-2026 chỉ nêu các kênh mua credit mà không nêu con số [nguồn](https://websim.com/blog/update-on-daily-credits).
- Số credit mỗi ngày hiện tại và giá gói trả tiền của Upit không tìm thấy trên trang thông báo chính thức đã đọc, trang này chỉ nêu cách tính một credit mỗi hành động trí tuệ nhân tạo và nạp lại sau 24 giờ [nguồn](https://upit.com/up/announcements/klntj318a).
- Đánh giá cân bằng và độ vui độc lập của bản chơi đầu do Bezi làm không tìm thấy trong các trang đã đọc, các trang này tập trung vào kế hoạch, thực thi trong công cụ và kiểm thử tự động [nguồn](https://docs.bezi.com/get-started/welcome).
- Số lần chạm thực tế đo bằng tay trên tài khoản thật của từng sản phẩm không có trong lượt này, cột số lần chạm trong bảng đếm theo các bước người dùng được chính trang sản phẩm mô tả và không tính khâu đăng ký tài khoản.
- Giá và điều kiện truy cập rộng hơn của Genie 3 ngoài việc phát hành Project Genie cho người đăng ký Google AI Ultra ở Mỹ từ 18 tuổi trở lên không tìm thấy trên các trang đã đọc [nguồn](https://blog.google/innovation-and-ai/models-and-research/google-deepmind/project-genie/).
