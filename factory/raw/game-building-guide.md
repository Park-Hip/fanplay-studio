# Tự động hóa làm game: sản phẩm đang làm gì và người mới cần biết gì

Ngày: 2026-12-13. Trạng thái: đóng băng; lượt nghiên cứu ngày 2026-12-13 cho việc cập nhật kế hoạch v0.4.

Câu hỏi: Q-001 (factory tự chạy) Các sản phẩm tự động hóa làm game hiện nay tự động hóa những phần nào của việc làm game, và người mới cần biết gì để lập BRIEF, chơi thử và gửi góp ý cho một game nhỏ?
Quyết định mở khóa: [kế hoạch v0.4](../versions/v0.4/plan.md).
Hạn giờ: 1 giờ.
Điều kiện dừng: Đủ bằng chứng để quyết định cần bổ sung gì vào kế hoạch v0.4.

Ngày nghiên cứu: 2026-12-13.
Đã giám sát ba phiên OpenCode dùng `opencode/muse-ember-1.1-free` với TinyFish Search và Fetch.
Sau khi gộp và bỏ URL trùng, có 184 URL xuất hiện trong kết quả tìm kiếm hoặc lượt đọc; đây không phải số bài đã đọc sâu.
Người tổng hợp trực tiếp đọc lại 25 trang để kiểm tra các kết luận chính.
Bản này chỉ dùng luồng Fanplay bạn đã nêu làm đường chuẩn, không đánh giá implementation hiện hành.

## Điều quan trọng nhất với bạn

Bạn có thể bắt đầu điều hành việc làm game mà chưa cần học một engine đầy đủ.
Trước hết, cần biết mô tả trải nghiệm muốn tạo, nhận ra luật chơi chưa rõ và quan sát người khác chơi.
Bot có thể đề xuất thiết kế, viết code, làm asset và chạy kiểm tra; người vận hành vẫn cần chọn hướng sản phẩm và quyết định bản chơi thử có đáng tiếp tục hay không.

Các sản phẩm có tài liệu rõ đều cung cấp một cách sửa project rồi xem và thử kết quả.
Tài liệu đã đọc chưa chứng minh rằng chỉ cần một prompt là luôn có game hay, bền và đạt chuẩn phát hành.

## 1. Phân biệt bốn nghĩa của chữ xong

| Mức                        | Câu hỏi                                         | Bằng chứng phù hợp                                                       |
| -------------------------- | ----------------------------------------------- | ------------------------------------------------------------------------ |
| Đóng gói được              | Có tạo ra bộ file triển khai được không?        | Build thành công và artifact đầy đủ; vẫn cần thử mở artifact.            |
| Chơi đúng luật             | Thao tác thật có làm trạng thái đổi đúng không? | Test thao tác, điểm số, thắng/thua, chơi lại, lưu và mở lại.             |
| Người chơi thấy có ý nghĩa | Họ có hiểu và muốn tiếp tục không?              | Quan sát người chưa biết game chơi, ghi chỗ bối rối và lý do dừng.       |
| Đạt nền tảng               | YouTube có chấp nhận bản này không?             | Kiểm tra SDK, các yêu cầu liên quan và quy trình chứng nhận của YouTube. |

Ảnh đẹp, test xanh và link publish trả lời những câu hỏi khác nhau.
Rosebud nói rõ upload thành công chỉ có nghĩa file được nhận; YouTube cũng có quy trình review riêng trước khi công khai.
[Nguồn: Rosebud publish](https://rosebud.ai/docs/guides/publish-a-game), [YouTube certification](https://developers.google.com/youtube/gaming/playables/certification/requirements).

## 2. Năm sản phẩm tiêu biểu đang tự động hóa thế nào?

Đây là các trường hợp được chọn vì có tài liệu chính thức để kiểm tra, không phải bảng xếp hạng thị phần hay chất lượng.

| Sản phẩm                                                                          | AI thực sự tác động vào gì?                                                                   | Vòng làm và thử                                                                                          | Bài học cho Fanplay                                                                   |
| --------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| [Rosebud](https://rosebud.ai/)                                                    | Tạo project web có code, asset và bản chạy; người dùng yêu cầu sửa trong chat.                | Theo mô tả của hãng: mô tả -> bản đầu -> chơi -> yêu cầu sửa -> publish.                                 | Trả bản chơi được sớm và giữ cùng project qua các lượt sửa.                           |
| [GDevelop AI](https://wiki.gdevelop.io/gdevelop5/interface/ai/)                   | Đọc và sửa scene, object, behavior, biến và event; yêu cầu phức tạp được chia thành các bước. | Có kế hoạch nhìn thấy được, chế độ hỏi trước khi sửa và khả năng khôi phục cloud project.                | Agent cần hiểu cấu trúc game và sửa từng phần có thể xem lại.                         |
| [Roblox Studio Assistant](https://create.roblox.com/docs/ai/build-with-assistant) | Dựng thế giới, viết script, tạo nội dung và chỉnh project trong Studio.                       | Hướng dẫn chính thức đi từ kế hoạch tới greybox, chơi thử, sửa và polish.                                | Làm luật chơi hoạt động trước khi hoàn thiện hình ảnh; mỗi bước nên tạo thứ thử được. |
| [Replit Agent](https://docs.replit.com/features/agent/overview)                   | Viết code và vận hành project web; có checkpoint và vòng sửa lỗi.                             | App Testing dùng trình duyệt thật và lưu replay, trong phạm vi stack được hỗ trợ.                        | Người duyệt nên xem được agent đã thử gì, không chỉ đọc câu "đã test".                |
| [Unity AI](https://docs.unity.com/en-us/ai)                                       | Assistant trong editor hỗ trợ code, action và asset; có công cụ cho agent bên thứ ba và CLI.  | Project vẫn nằm trong môi trường Unity; trang tổng quan chưa đủ chứng minh một factory tự chạy đầu cuối. | Cần phân biệt trợ lý cho editor với hệ thống tự sản xuất và nghiệm thu cả game.       |

### Những chi tiết kỹ thuật đáng học

GDevelop MCP cho agent viết và chạy gameplay test, nhưng đường kết nối được tài liệu mô tả cần GDevelop desktop đang mở cùng máy.
Muốn dùng đường này trên Actions cần thử nghiệm môi trường chạy; không nên suy từ "có MCP" thành "đã chạy headless được".
[Nguồn: GDevelop MCP](https://wiki.gdevelop.io/gdevelop5/interface/ai/mcp/).

Roblox MCP có công cụ bắt đầu chơi, đọc console, gửi chuột/phím và chụp màn hình hoặc video.
Đây là ví dụ cụ thể về vòng quan sát và sửa trong runtime, thay vì chỉ sinh code rồi đọc lại code.
Tài liệu này mô tả game trong Roblox Studio, chưa cung cấp bằng chứng về một đường xuất thẳng sang bundle YouTube Playables.
[Nguồn: Roblox Studio MCP](https://create.roblox.com/docs/studio/mcp).

Rosebud connector sửa file theo bản vá và kiểm tra `content_version` trước khi cập nhật.
CLI còn cho phép kéo file của game về để sửa bằng công cụ riêng rồi cập nhật cùng link, với điều kiện tài khoản được tài liệu nêu.
Học được cơ chế quản lý phiên bản không đồng nghĩa đã biết toàn bộ kiến trúc nội bộ của Rosie.
[Nguồn: connector tools](https://rosebud.ai/docs/connector/tools), [edit a Rosebud game](https://rosebud.ai/docs/guides/edit-a-rosebud-game).

Replit ghi App Testing hỗ trợ Full Stack JavaScript và Streamlit Python web app.
Khả năng điều khiển trình duyệt đó chưa tự chứng minh agent sẽ chơi hết mọi dạng game Canvas hoặc 3D.
[Nguồn: Replit App Testing](https://docs.replit.com/features/agent/app-testing).

## 3. Bạn nên hiểu mười khái niệm này

| Khái niệm          | Hiểu bằng tiếng thường                                                |
| ------------------ | --------------------------------------------------------------------- |
| Mục tiêu           | Người chơi đang cố đạt điều gì?                                       |
| Cơ chế, mechanics  | Họ có thể làm những động tác nào: chạm, kéo, nhảy, chọn đường?        |
| Luật               | Động tác hợp lệ khi nào và tạo kết quả gì?                            |
| Core loop          | Chuỗi quan sát, lựa chọn, hành động và kết quả được lặp lại.          |
| Trạng thái         | Sự thật của game: vị trí, điểm, lượt còn lại, vật phẩm, màn đã mở.    |
| Feedback           | Tín hiệu cho biết hành động vừa được nhận và có kết quả gì.           |
| Game feel          | Cảm giác điều khiển: nhanh/chậm, rõ/mơ hồ, chắc tay/trôi nổi.         |
| Cân bằng và độ khó | Điều chỉnh thử thách bằng số, thời gian, bố trí và hình phạt.         |
| Onboarding         | Cách người mới học được thao tác và mục tiêu trong lúc chơi.          |
| Playtest           | Quan sát người chưa biết game chơi để kiểm tra các giả định thiết kế. |

Các khái niệm này dựa trên [Unity Learn: Game Design](https://learn.unity.com/tutorial/game-design.md?language=en&version=6.3) và [Unity: game design cho người mới](https://unity.com/resources/game-design-for-beginners).

Ví dụ, "game có chủ đề khu vườn" mới mô tả bối cảnh.
"Quan sát lưới, chọn ô kế bên để nhặt đủ hạt rồi tới cổng trong số bước cho phép" đã mô tả một hoạt động chơi.
Nếu người chơi chỉ bấm một nút hiển nhiên liên tục, cần hỏi lựa chọn hoặc kỹ năng nào làm hoạt động đó đáng lặp lại.
Đây là câu hỏi thiết kế, không phải quy tắc cấm game đơn giản.

Một game có thể cố ý không có màn thua.
Điều cần quyết định là kết quả, thử thách và cách chơi tiếp phù hợp với trải nghiệm muốn tạo; không phải thêm đồng hồ hoặc hình phạt theo thói quen.

## 4. Pipeline tự động hóa nên tạo ra những gì?

Phần này là đề xuất áp dụng cho luồng của bạn, không phải mô tả một sản phẩm đã chứng minh toàn bộ quy trình.

| Chặng                      | Đầu ra cụ thể                                                             | Câu hỏi nghiệm thu                                                     |
| -------------------------- | ------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| Chốt ý tưởng               | Mô tả người chơi, cảm giác đích, thao tác chính và phạm vi.               | Có thể nói người chơi làm gì bằng một câu không?                       |
| Planner lập BRIEF          | Luật, mặc định, điều kiện kết thúc, cách dạy chơi và tiêu chí kiểm tra.   | Một người chưa dự cuộc chat có hiểu cùng một game không?               |
| Builder dựng bản thô       | Một màn bằng hình khối đơn giản, có thao tác và kết quả.                  | Cơ chế chính có hoạt động không?                                       |
| Hoàn thiện một vòng nhỏ    | Vào chơi -> thao tác -> kết quả -> chơi lại, cùng các tích hợp cần thiết. | Có đi hết vòng bằng thao tác thật không?                               |
| Mở rộng nội dung           | Dữ liệu màn chơi và tham số độ khó.                                       | Nội dung mới có hợp lệ, giải được và tăng thử thách theo ý định không? |
| Hoàn thiện trình bày       | Hình, âm thanh, font, hiệu ứng và bố cục nhất quán.                       | Có giúp người chơi hiểu và cảm nhận hành động tốt hơn không?           |
| Kiểm, đóng gói và bàn giao | Artifact, bằng chứng đúng bản, link preview và PR phát hành.              | Đúng luật, đúng tích hợp và đủ cơ sở để người chơi thử đánh giá chưa?  |

Bản thô thường được gọi là greybox hoặc graybox.
Một vòng nhỏ hoàn chỉnh gần với ý niệm vertical slice; không có nghĩa phải làm hàng loạt màn trước khi thử.
Unity khuyến nghị prototype để trả lời một câu hỏi cụ thể, còn hướng dẫn Roblox cũng đặt playable prototype trước polish.
[Nguồn: Why Prototype](https://learn.unity.com/tutorial/why-prototype.md?language=en), [Roblox first game](https://create.roblox.com/docs/ai/build-with-assistant).

Trong luồng bạn đã chọn, Planner có thể chia các chặng này thành task, Builder làm tuần tự và Reviewer kiểm từng đầu ra.
Không cần tự thêm cổng người duyệt BRIEF hay prototype giữa luồng.
Người vận hành dùng bản preview cuối lượt để đánh giá trải nghiệm, rồi đưa quan sát trở lại qua `revise`.

### Tách năm thứ để agent sửa chính xác hơn

1. Logic luật chơi: hành động nào hợp lệ và đổi trạng thái thế nào.
2. Dữ liệu nội dung: các màn, vật cản, vị trí và chuỗi chữ.
3. Tham số cân bằng: số bước, tốc độ, thời gian hoặc kích thước vùng chạm.
4. Asset: ảnh, sprite, font, nhạc và hiệu ứng âm thanh.
5. Kiểm chứng và tích hợp nền tảng.

Đây là đề xuất tổ chức để sửa độ khó hoặc thay art mà ít kéo theo đổi luật không mong muốn.
Ví dụ Phaser có loader riêng cho nhiều loại asset và một template Playables cho thấy phần build cùng tích hợp SDK tách khỏi gameplay.
[Nguồn: Phaser loader](https://docs.phaser.io/phaser/concepts/loader), [Phaser Playables template](https://github.com/phaserjs/template-youtube-playables).

## 5. Máy có thể tự chứng minh phần nào?

Với game lưới có luật hữu hạn, có thể viết một bộ tìm đường riêng để kiểm tra màn có lời giải.
Nên để bộ kiểm tra tính luật theo cách độc lập, thay vì gọi lại chính hàm đang cần kiểm tra của game.
Sau đó vẫn cần cho test gửi thao tác lên giao diện và quan sát kết quả.
Một lời giải trên dữ liệu chưa chứng minh người chơi có chạm được ô hoặc nhìn thấy vật phẩm.

Nếu sinh màn ngẫu nhiên, giữ seed cùng phiên bản thuật toán và dữ liệu sinh ra để có thể tái hiện lỗi.
Seed một mình không bảo đảm game vật lý chạy giống hệt trên mọi thiết bị.
Với game realtime, kiểm thử còn phải quan tâm thời gian, chuyển động và đầu vào; không nên hứa một solver đơn giản sẽ kiểm được mọi thể loại.

AI có thể giúp tìm vấn đề về bố cục hoặc gợi ý cân bằng.
Trong các nguồn đã đọc, chưa có bằng chứng một điểm số AI tự chấm thay được việc xem người mới có hiểu và muốn chơi tiếp hay không.

## 6. Một BRIEF mẫu bạn có thể hiểu mà không đọc code

Đây là ví dụ thiết kế mới để học cách giao việc, chưa phải game đã build hoặc playtest.

| Mục                 | Bản chốt minh họa: Đường về vườn                                                                     |
| ------------------- | ---------------------------------------------------------------------------------------------------- |
| Người chơi          | Người thích câu đố nhẹ, chơi trên điện thoại hoặc máy tính.                                          |
| Cảm giác muốn tạo   | Thấy mình tìm được một đường đi khéo, không bị ép phản xạ nhanh.                                     |
| Màn chơi            | Lưới 4 x 4 có vị trí bắt đầu, vật cản, ba hạt và cổng đích.                                          |
| Thao tác chính      | Chạm hoặc click ô kề theo bốn hướng để đi một bước.                                                  |
| Luật                | Không đi xuyên vật cản; mỗi bước hợp lệ trừ một lượt; mỗi hạt chỉ nhặt một lần.                      |
| Thắng               | Đã nhặt đủ ba hạt và tới cổng khi vẫn đủ số lượt quy định.                                           |
| Hết lượt            | Hiện lý do chưa hoàn thành và cho thử lại ngay; không xóa màn đã mở.                                 |
| Chơi lại            | Đặt lại màn hiện tại; giữ tiến trình đã hoàn thành trước đó.                                         |
| Dạy chơi            | Màn đầu làm nổi ô hợp lệ và cho thấy số lượt đổi sau bước đầu.                                       |
| Feedback            | Di chuyển rõ; hạt biến mất khi được nhặt; bộ đếm và tín hiệu hợp lệ/sai đồng bộ.                     |
| Nội dung đầu        | Một màn dạy và một vài màn thử thách được kiểm tra lời giải trước.                                   |
| Art                 | Hình học rõ, bảng màu nhất quán; không dùng màu làm tín hiệu duy nhất.                               |
| Phạm vi đầu         | Một cơ chế; chưa thêm cửa hàng, nhiều nhân vật hay nhiều loại tiền.                                  |
| Điều cần chứng minh | Đi hợp lệ; chặn đi sai; không nhận hạt hai lần; thắng đúng điều kiện; thử lại đúng; màn có lời giải. |

Số lượt của từng màn cần được chọn sau khi kiểm lời giải và chơi thử, không để AI ghi một con số tùy tiện rồi xem là đã cân bằng.
Bạn chỉ cần sửa những lựa chọn về trải nghiệm mà mình không đồng ý; Planner có thể đề xuất chi tiết kỹ thuật và ghi mặc định rõ.

## 7. Cách chơi thử năm phút khi bạn chưa từng làm game

Kịch bản dưới đây là gợi ý thực hành cho một game nhỏ, không phải chuẩn thời lượng áp dụng cho mọi game.

1. Mở game cho một người chưa biết luật; chỉ nhờ họ thử chơi.
2. Quan sát xem họ tìm mục tiêu và thao tác đầu tiên thế nào; đừng chỉ đường ngay.
3. Để họ hoàn thành hoặc thất bại một lượt, rồi hỏi họ nghĩ điều gì vừa xảy ra.
4. Xem họ có hiểu cách thử lại và tự đổi chiến lược không.
5. Hỏi khoảnh khắc nào khó hiểu nhất và vì sao họ muốn chơi tiếp hoặc dừng.

Ghi hành vi như "bấm vào hạt ba lần vì tưởng nhặt trực tiếp được", thay vì chỉ ghi "UI chưa trực quan".
Hỏi một người có vui không vẫn hữu ích, nhưng quan sát họ làm gì giúp bạn biết nên sửa chỗ nào.
Unity cũng khuyến nghị chơi thử khi cơ chế chính đã chạy, quan sát mà không giúp và thay từng thứ giữa các lượt.
[Nguồn: How to playtest your first video game](https://unity.com/blog/how-to-playtest-your-first-video-game).

### Cách gửi góp ý vào chat cho Chief

Mẫu: "Ở trạng thái A, tôi làm B, tưởng sẽ thấy C, nhưng game làm D; điều đó khiến tôi E."

Ví dụ: "Khi còn một lượt, tôi đi tới cổng nhưng thiếu một hạt; game chỉ đứng yên nên tôi tưởng bị lỗi; cần hiện rõ còn thiếu gì."
Đây là góp ý cụ thể để Planner sửa BRIEF và thêm task trên cùng game theo luồng bạn đã chọn.
Nên kiểm lại cùng câu hỏi sau sửa để biết thay đổi có giải quyết vấn đề hay không.

## 8. Những điều riêng của YouTube Playables cần biết sớm

### AI lúc sản xuất khác với AI trong lúc chơi

Agent có thể gọi dịch vụ để tạo code hoặc asset trong quá trình làm game.
Tuy nhiên, game đang chạy không được tùy ý gọi dịch vụ ngoài; ngoại lệ trong tài liệu là các lời gọi được yêu cầu để tuân thủ những yêu cầu kỹ thuật khác.
Vì vậy, một demo dùng server, CDN hoặc API AI bên ngoài phải được xem xét riêng trước khi chuyển sang Playables.
[Nguồn: Privacy requirements, External calls](https://developers.google.com/youtube/gaming/playables/certification/requirements_privacydata).

### Web export là điểm bắt đầu, không phải giấy chứng nhận

YouTube hỗ trợ game dùng API web chuẩn và nêu nhiều engine đã được dùng, gồm Phaser, PixiJS, Godot và Unity.
Không cần kết luận chỉ một engine mới phù hợp; cần kiểm tra chính bản xuất ra, tích hợp, hiệu năng và hành vi trên thiết bị.
[Nguồn: Playables FAQ](https://developers.google.com/youtube/gaming/playables/support/faq).

Game còn phải xử lý trạng thái sẵn sàng, pause/resume, âm thanh và dữ liệu lưu theo SDK.
Thiết kế cần hỗ trợ chạm lẫn chuột, thích ứng khung hình và giữ tiến trình khi đổi kích thước.
Giới hạn dung lượng và bộ nhớ cũng có thể ảnh hưởng lựa chọn asset, không nên đợi tới cuối mới kiểm.
[Nguồn: Integration](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration), [Design](https://developers.google.com/youtube/gaming/playables/certification/requirements_design), [Stability](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).

### Tái dùng vỏ kỹ thuật khác với chỉ thay tên một game có sẵn

FAQ YouTube cảnh báo game dựa trên template thương mại vẫn có thể bị xem là nội dung trùng nếu gần như giống gameplay, bố cục và asset của tựa khác.
Đổi tên hay nhân vật đơn thuần chưa bảo đảm đủ khác biệt.
Nên ghi nguồn và quyền sử dụng asset, đồng thời xác định trải nghiệm riêng của game.
[Nguồn: Playables FAQ, open asset store templates](https://developers.google.com/youtube/gaming/playables/support/faq).

## 9. Bạn nên học và thử theo thứ tự nào?

1. Chơi vài game nhỏ và mô tả mục tiêu, thao tác, phản hồi cùng lý do muốn thử lại.
2. Viết một BRIEF ngắn như ví dụ trên; có thể thử luật trên giấy trước khi giao cho bot.
3. Chọn một cơ chế và yêu cầu một vòng chơi trọn vẹn trước khi tăng số màn hoặc làm art lớn.
4. Khi nhận preview, quan sát người mới chơi và đưa một vấn đề cụ thể trở lại qua `revise`.
5. Sau vài lượt sửa, đánh giá xem việc thêm nội dung có còn giữ đúng chất lượng và cảm giác muốn tạo không.

Với factory, ba thử nghiệm đáng làm là chứng minh một màn chơi bằng thao tác thật, sửa một tham số độ khó mà không làm đổi luật, và tái hiện một lỗi từ đúng bản build cùng dữ liệu màn.
Đây là đề xuất thí nghiệm tiếp theo, chưa phải kết quả đã chạy.

## 10. Giới hạn và hồ sơ nghiên cứu

Lượt này đọc tài liệu, API và hướng dẫn của nhà cung cấp; không đăng ký dịch vụ, mua gói, gọi API tạo asset hay chạy benchmark sản phẩm.
Chưa có số đo độc lập để xếp hạng chất lượng game do năm sản phẩm tạo ra.
Không suy ra sản phẩm thiếu một tính năng chỉ vì trang được chọn không mô tả tính năng đó.
Các bước pipeline, BRIEF ví dụ và kịch bản chơi thử là đề xuất tổng hợp, không phải tính năng đã kiểm chứng trong Fanplay.

| Nhánh nghiên cứu             | OpenCode session                 |
| ---------------------------- | -------------------------------- |
| Sản phẩm làm game bằng AI    | `ses_d9172d8f7ffeKvWaat1ogcv5j8` |
| Pipeline và yêu cầu nền tảng | `ses_d9172d83effel3Q5qqGSohEs3R` |
| Kiến thức cho người mới      | `ses_d9172d8f8ffecodba7555fiv6k` |

Cả ba nhánh đã hoàn tất; người tổng hợp đã đối chiếu chéo và sửa các điểm dễ nhầm giữa ảnh tĩnh với thao tác thật, luật với trình bày và khuyến nghị với yêu cầu bắt buộc.
