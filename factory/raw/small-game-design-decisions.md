# Lượt C: một game nhỏ cần những quyết định thiết kế nào

Ngày: 2026-12-13. Trạng thái: Lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13.

Câu hỏi: Q-001 (factory tự chạy) Một game casual nhỏ chơi trên điện thoại cần những quyết định thiết kế nào để "chơi được và hiểu cách chơi", các studio làm game nhỏ nhanh (hyper-casual, prototype) quyết những điều đó ra sao, và quyết định nào hệ thống tự động có thể tự chọn mặc định?
Quyết định mở khóa: [ADR-008](../decisions/adr-008-two-touches-ai-reviewer.md).
Hạn giờ: 1,5 giờ.
Điều kiện dừng: Đủ bằng chứng để người vận hành chọn giữa các phương án của lượt grill v0.4 ngày 2026-12-13.

## Tóm tắt cho người không làm game (5-10 câu)

- Một game nhỏ nên được mô tả bằng một câu về việc người chơi lặp lại, kèm thắng, thua, điều khiển và dấu hiệu hoàn thành, theo mẫu một trang của Unity [Unity](https://unity.com/blog/one-page-game-design-document).
- Vòng lặp chính là chuỗi ngắn người chơi lặp đi lặp lại, gồm thử thách, hành động rồi phản hồi hoặc phần thưởng dẫn tới thử thách tiếp theo [Unity](https://unity.com/glossary/core-game-loop).
- Flappy Bird là ví dụ dễ hiểu nhất vì người chơi chỉ chạm để chim bay lên, chui qua khe giữa các ống để lấy mỗi lần một điểm và chạm ống hoặc đất là kết thúc lượt [Wikipedia](https://en.wikipedia.org/wiki/Flappy_Bird).
- Ở game hyper-casual, lần đầu chơi thường được thiết kế để người mới hiểu cách chơi trong dưới 10 giây và màn đầu ở gần trạng thái không thể thất bại [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes).
- Độ khó tốt bắt đầu hơi trên kỹ năng người chơi, không quá dễ gây chán và không quá khó gây ức chế, rồi tăng dần theo tiến triển của người chơi [Game Developer](https://gamedeveloper.com/design/difficulty-curves-how-to-get-the-right-balance-).
- Phản hồi khi thao tác như tia lửa, âm thanh hay số điểm bật lên làm hành động đã có cảm giác rõ hơn, nhưng phản hồi quá mạnh có thể che thông tin quan trọng [GameDesign.gg](https://gamedesign.gg/glossary/juice).
- Các studio làm nhanh thường làm bản thử chơi được để kiểm tra ý tưởng trước khi làm sâu, chẳng hạn Kwalee nói tối thiểu ba màn đã đủ để bắt đầu thử bản mẫu [Kwalee](https://web.archive.org/web/20210225191228/https://www.kwalee.com/blog/kwalee-knowledge/making-a-hyper-casual-game-prototype/).
- Máy tự động kiểm được khung như có màn dạy chơi, có điểm, có thắng-thua và chơi lại được, còn việc người chơi có hiểu mục tiêu, có thấy công bằng và có muốn chơi lại hay không cần người chơi thử thật [Apple](https://developer.apple.com/app-store/onboarding-for-games/).

## Từng sản phẩm hoặc nguồn

### Unity - vòng lặp chính và mẫu một trang

- Unity định nghĩa vòng lõi là chu kỳ hành động lặp lại mà người chơi thực hiện nhiều nhất, thường gồm thử thách, hành động và phản hồi hoặc phần thưởng [Unity](https://unity.com/glossary/core-game-loop).
- Unity nêu ví dụ vòng lặp của game nền tảng là nhìn thấy khe hở, nhảy qua rồi đáp đất an toàn [Unity](https://unity.com/glossary/core-game-loop).
- Unity nói game dễ hiểu nên có mục tiêu rõ và hành động trung tâm tự thân đã thỏa mãn, kể cả khi chưa có thêm hệ thống nào xung quanh [Unity](https://unity.com/glossary/core-game-loop).
- Bài viết ngày 27-10-2026 của Unity khuyên kiểm tra vòng lõi bằng bốn câu về một câu mô tả, mục tiêu không cần hướng dẫn dài, hành động tự thân thỏa mãn và phần thưởng dẫn về thử thách kế tiếp [Unity](https://unity.com/blog/find-your-core-game-loop).
- Unity dùng mẫu một trang gồm tên tạm, khái niệm một câu, vòng lõi bằng ba đến bốn động từ, mục tiêu-thắng-thua, điều khiển, phải có, nên có, sẽ không có lần này, hình và âm, nguồn cảm hứng, người chơi đích và mốc hoàn thành [Unity](https://unity.com/blog/one-page-game-design-document).
- Bài viết ngày 13-10-2026 của Unity mô tả phạm vi là lượng tính năng, màn chơi, nhân vật và nội dung đã lên kế hoạch, đồng thời cảnh báo việc thêm dần tính năng có thể khiến dự án không bao giờ xong [Unity](https://unity.com/blog/one-page-game-design-document).
- Unity đề xuất một vòng hoàn thành tối thiểu gồm màn tựa, vòng chơi chính, cách thắng hoặc thua, hiệu ứng âm thanh, điểm hoặc cách theo dõi tiến trình và bản chơi được để chia sẻ [Unity](https://unity.com/blog/one-page-game-design-document).

### GameAnalytics - vòng lặp, lỗi hyper-casual và độ dài phiên

- GameAnalytics cho rằng trên di động hoặc web, nếu cơ chế chính không trực quan hoặc điều khiển chưa mượt, người chơi có thể mất hứng trong một đến hai phút [GameAnalytics](https://www.gameanalytics.com/blog/how-to-perfect-your-games-core-loop).
- GameAnalytics dẫn ví dụ Don’t Touch The Spikes, nơi chạm làm chim vỗ cánh, gai hình tam giác tự báo nguy hiểm và người mới hiểu là phải tránh gai càng lâu càng tốt mà không cần chữ hướng dẫn [GameAnalytics](https://www.gameanalytics.com/blog/how-to-perfect-your-games-core-loop).
- GameAnalytics khuyên bắt đầu dự án bằng tài liệu ngắn khoảng một đến ba trang rồi làm bản thử chơi được càng sớm càng tốt vì cảm giác tưởng tượng thường khác cảm giác chơi thật [GameAnalytics](https://www.gameanalytics.com/blog/how-to-perfect-your-games-core-loop).
- GameAnalytics nói mỗi bản mẫu nên có một câu hỏi cụ thể cần trả lời, chẳng hạn cơ chế mới có cân bằng và vui không hay cách điều khiển có dễ học không [GameAnalytics](https://www.gameanalytics.com/blog/how-to-perfect-your-games-core-loop).
- Bài viết được cập nhật ngày 17-03-2025 nói màn đầu của game hyper-casual nên gần như không thể thất bại để người chơi thấy cách thành công trong mười giây đầu [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes).
- Bài viết trên cũng nói onboarding nên dùng biểu tượng và rung phản hồi thay vì chữ dài gây khó khi dịch sang ngôn ngữ khác [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes).
- Bài viết trên khuyên kiểm tra bản mẫu sớm bằng video lối chơi ngay cả khi game mới làm một nửa, thay vì chờ hoàn thiện rồi mới biết tính thị trường [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes).
- Bài viết trên cảnh báo không nên dồn thời gian vào cửa hàng, kinh tế trong game, giao diện hay hình ảnh phụ khi cơ chế lõi còn chưa bán được ý tưởng [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes).
- Bài viết cập nhật ngày 09-10-2025 dẫn dữ liệu Benchmarks+ của GameAnalytics rằng phiên chơi casual điển hình dài khoảng bốn đến năm phút [GameAnalytics](https://www.gameanalytics.com/blog/adapting-games-for-mobile).
- Bài viết trên dẫn ví dụ Rocket League Sideswipe thu ngắn trận từ năm phút xuống trung bình một phút rưỡi nên một phiên gồm khoảng hai đến ba trận [GameAnalytics](https://www.gameanalytics.com/blog/adapting-games-for-mobile).

### Apple - dạy người mới chơi

- Apple nói hướng dẫn onboarding lần đầu nên dạy vòng lõi, đưa mục tiêu theo từng bước nhỏ và cho người chơi tự thể hiện đã hiểu trước khi chuyển sang mục tiêu khó hơn [Apple](https://developer.apple.com/app-store/onboarding-for-games/).
- Apple dẫn ví dụ Clash Royale chia onboarding thành năm bài học ngắn, các bài sau thêm yếu tố phức tạp hơn và đòi người chơi tự áp dụng điều đã học [Apple](https://developer.apple.com/app-store/onboarding-for-games/).
- Apple khuyên bắt đầu onboarding ngay khi mở game và tránh màn hình khởi động, thực đơn hay thông báo làm chậm việc vào lối chơi [Apple](https://developer.apple.com/app-store/onboarding-for-games/).
- Apple nói nên cho người chơi chủ động chơi càng sớm càng tốt, chơi không có người hướng dẫn sau khi đã học và có cách bỏ qua phần giới thiệu nếu muốn [Apple](https://developer.apple.com/app-store/onboarding-for-games/).
- Apple nhắc người chơi có thể quên hướng dẫn nên game có thể có mục xem lại cách điều khiển như nút How to Play trong Super Fowlst [Apple](https://developer.apple.com/app-store/onboarding-for-games/).

### Game Developer - đường cong độ khó

- Bài viết ngày 24-01-2024 mô tả độ khó thấp là khi kỹ năng vượt thử thách, độ khó cao là khi thử thách vượt kỹ năng và trạng thái dòng chảy nằm giữa chán và ức chế [Game Developer](https://gamedeveloper.com/design/difficulty-curves-how-to-get-the-right-balance-).
- Bài viết trên khuyên giữ thử thách hơi cao hơn kỹ năng người chơi nhưng vẫn trong tầm tay để người chơi có cảm giác tiến bộ [Game Developer](https://gamedeveloper.com/design/difficulty-curves-how-to-get-the-right-balance-).
- Bài viết trên dẫn ví dụ Tall Man Run tăng độ khó bằng cách rút khoảng cách giữa các cổng và thêm vật cản để người chơi có ít thời gian phản ứng hơn [Game Developer](https://gamedeveloper.com/design/difficulty-curves-how-to-get-the-right-balance-).
- Bài viết trên nói có thể giảm độ khó bằng cách tăng khoảng cách phản ứng hoặc cho vật phẩm hỗ trợ, thay vì thay đổi toàn bộ vòng lặp [Game Developer](https://gamedeveloper.com/design/difficulty-curves-how-to-get-the-right-balance-).

### GameDesign.gg - cảm giác chơi và juice

- GameDesign.gg định nghĩa juice là lớp phản hồi hình âm phóng đại như hạt hiệu ứng, âm thanh, rung màn hình, chuyển động nhỏ và chớp sáng làm hành động có vẻ thỏa mãn hơn [GameDesign.gg](https://gamedesign.gg/glossary/juice).
- GameDesign.gg dẫn ví dụ Peggle dùng chuyển động chậm, thu phóng, cầu vồng và nhạc ở chốt cuối cho một sự kiện cơ học đơn giản [GameDesign.gg](https://gamedesign.gg/glossary/juice).
- GameDesign.gg cảnh báo juice chỉ nhân lên thứ vòng lặp đã có, nên vòng lặp rỗng thì thêm hiệu ứng chỉ trì hoãn lúc người chơi phát hiện ra [GameDesign.gg](https://gamedesign.gg/glossary/juice).
- GameDesign.gg nói hiệu ứng xếp chồng quá ngưỡng sẽ thành nhiễu, che trạng thái game, tăng tải nhận thức và có thể gây say chuyển động hoặc nhạy cảm với ánh chớp [GameDesign.gg](https://gamedesign.gg/glossary/juice).

### Kwalee - bản mẫu hyper-casual

- Bài viết ngày 08-09-2020 của Kwalee nói studio dùng bản mẫu đơn giản để xác định tiềm năng trước khi đào sâu phát triển và khuyến khích đối tác làm vậy [Kwalee](https://web.archive.org/web/20210225191228/https://www.kwalee.com/blog/kwalee-knowledge/making-a-hyper-casual-game-prototype/).
- Kwalee mô tả chu trình quen thuộc là xây dựng, kiểm tra và lấy phản hồi lặp lại, đồng thời học cách thất bại sớm bằng chu trình ngắn [Kwalee](https://web.archive.org/web/20210225191228/https://www.kwalee.com/blog/kwalee-knowledge/making-a-hyper-casual-game-prototype/).
- Kwalee nói bản mẫu cần truyền đạt bản chất lối chơi gồm tương tác nào, lựa chọn chính nào và công thức của mỗi màn [Kwalee](https://web.archive.org/web/20210225191228/https://www.kwalee.com/blog/kwalee-knowledge/making-a-hyper-casual-game-prototype/).
- Kwalee nói tối thiểu ba màn đã đủ để bắt đầu kiểm tra bản mẫu và xem người chơi có thể tương tác với phiên bản đầy đủ trong tương lai không [Kwalee](https://web.archive.org/web/20210225191228/https://www.kwalee.com/blog/kwalee-knowledge/making-a-hyper-casual-game-prototype/).
- Kwalee khuyên dùng tài sản dựng sẵn để bản mẫu gần với hình dung cuối nhưng không làm chậm chu trình phát triển nhanh [Kwalee](https://web.archive.org/web/20210225191228/https://www.kwalee.com/blog/kwalee-knowledge/making-a-hyper-casual-game-prototype/).

### Voodoo - làm nhanh và giết ý tưởng yếu

- Trang công ty của Voodoo kể giai đoạn 2016-2018 là lúc họ nhận ra giá trị của việc tạo mẫu nhanh, ra một game mỗi tuần, kiểm tra ý tưởng và thu thập dữ liệu [Voodoo](https://voodoo.io/company).
- Trang công ty của Voodoo nói cách làm đó dẫn tới hit đầu tiên Paper.io với hơn 35 triệu lượt tải theo cách họ kể [Voodoo](https://voodoo.io/company).
- Bài phỏng vấn ngày 02-06-2025 trên Deconstructor of Fun dẫn lời người của Voodoo rằng thêm một lần lặp nữa là mất một cơ hội vì người khác sẽ làm game đó nếu mình chậm [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2025/06/02/how-voodoo-builds-hits-four-product-lessons-from-a-2000-prototypes-a-year-machine).
- Bài phỏng vấn trên nói Voodoo hỏi cơ chế lõi có tiến hóa được lâu dài không, cấu trúc tiến trình có dựa vào mánh khóe không và màn 500 có còn vui không [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2025/06/02/how-voodoo-builds-hits-four-product-lessons-from-a-2000-prototypes-a-year-machine).
- Bài phỏng vấn trên cũng nói Voodoo thường tránh quảng cáo chen ngang sớm để không làm giảm giữ chân người chơi hoặc che mất tín hiệu mua trong ứng dụng [Deconstructor of Fun](https://www.deconstructoroffun.com/blog/2025/06/02/how-voodoo-builds-hits-four-product-lessons-from-a-2000-prototypes-a-year-machine).

### Supersonic - quyết định bằng số khi thử thị trường

- Bài viết ngày 24-08-2021 của Supersonic nói mục tiêu thử bản mẫu là chứng minh khái niệm có chỗ trên thị trường và có thể mở rộng thành kinh doanh có lợi [Supersonic](https://supersonic.com/learn/blog/the-3-most-important-kpis-for-testing-your-hyper-casual-prototype).
- Supersonic nêu ba chỉ số chính là chi phí cho mỗi lượt cài, thời gian chơi trung bình mỗi người dùng và tỷ lệ quay lại ngày một [Supersonic](https://supersonic.com/learn/blog/the-3-most-important-kpis-for-testing-your-hyper-casual-prototype).
- Supersonic nói họ hướng tới chi phí mỗi lượt cài dưới 0,30 đô la trong ngữ cảnh mua người dùng quảng cáo để tăng khả năng khái niệm hấp dẫn người dùng [Supersonic](https://supersonic.com/learn/blog/the-3-most-important-kpis-for-testing-your-hyper-casual-prototype).
- Supersonic nói ngưỡng tham khảo của họ cho bản Android là giữ chân ngày một từ 38 phần trăm trở lên và thời gian chơi tích lũy bảy ngày trên 2000 giây [Supersonic](https://supersonic.com/learn/blog/the-3-most-important-kpis-for-testing-your-hyper-casual-prototype).
- Các ngưỡng trên thuộc ngữ cảnh mua người dùng và quảng cáo của Supersonic nên không được suy ra thành tiêu chuẩn mặc định cho game YouTube Playables của Fanplay [Supersonic](https://supersonic.com/learn/blog/the-3-most-important-kpis-for-testing-your-hyper-casual-prototype).

### SayGames - mẫu thử nửa ngày

- Bài viết ngày 02-11-2026 của SayGames dẫn lời nhà sản xuất tại SayStudio rằng designer có thể dùng nửa ngày để làm bản mẫu một cơ chế lạ, cho mọi người chơi thử và xem ý tưởng có tiềm năng không [SayGames](https://blog.say.games/posts/from-building-features-to-owning-outcomes-how-game-design-is-changing).
- Bài viết trên nói một thử nghiệm có giả thuyết hợp lý và rủi ro thấp có thể đi từ đề xuất tới ra mắt trong một đến hai ngày theo cách họ mô tả [SayGames](https://blog.say.games/posts/from-building-features-to-owning-outcomes-how-game-design-is-changing).
- Bài viết trên nhấn mạnh tốc độ kiểm chứng ý tưởng trước khi đầu tư hoàn thiện vì không nên dành nhiều tháng cho thứ người chơi có thể không thích [SayGames](https://blog.say.games/posts/from-building-features-to-owning-outcomes-how-game-design-is-changing).

### Flappy Bird - một vòng lặp tối thiểu

- Wikipedia mô tả Flappy Bird là game người chơi điều khiển chim bay sang phải qua các cặp ống có khe hở đặt ở độ cao ngẫu nhiên [Wikipedia](https://en.wikipedia.org/wiki/Flappy_Bird).
- Wikipedia nói chim tự động đi xuống và chỉ bay lên khi người chơi chạm màn hình, mỗi lần qua một cặp ống được một điểm và chạm ống hoặc mặt đất là kết thúc [Wikipedia](https://en.wikipedia.org/wiki/Flappy_Bird).
- Wikipedia nói huy chương được trao ở các mốc mười, hai mươi, ba mươi và bốn mươi điểm trong lúc người chơi vẫn theo đuổi điểm cao hơn [Wikipedia](https://en.wikipedia.org/wiki/Flappy_Bird).
- Wikipedia dẫn lời tác giả rằng bản ban đầu dễ hơn nhiều bị ông thấy nhàm nên ông siết độ khó lại trước khi phát hành [Wikipedia](https://en.wikipedia.org/wiki/Flappy_Bird).
- Wikipedia nói Flappy Bird được tạo và phát triển trong hai đến ba ngày và tác giả muốn game đơn giản cho người luôn di chuyển [Wikipedia](https://en.wikipedia.org/wiki/Flappy_Bird).

## Bảng so sánh

| Quyết định              | Giải thích một câu                                                  | Ví dụ game thật                                                                                                                                                                                   | Mặc định đề xuất                                                                                                       | Máy kiểm được hay cần người                                   |
| ----------------------- | ------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Ý tưởng một câu         | Nói người chơi làm gì lặp lại để đạt gì trong một câu               | [Flappy Bird](https://en.wikipedia.org/wiki/Flappy_Bird) chạm để bay qua khe ống lấy điểm                                                                                                         | Người chơi chạm hoặc vuốt để đạt mục tiêu trong khi tránh nguy hiểm                                                    | Máy kiểm trường tồn tại; người duyệt ý nghĩa                  |
| Vòng lặp chính          | Chuỗi ba đến bốn động từ lặp lại tạo nhịp chơi                      | [Flappy Bird](https://en.wikipedia.org/wiki/Flappy_Bird) thấy khe, chạm, qua khe, lặp lại                                                                                                         | Một động từ chính lặp mỗi vài giây kèm thử thách mới                                                                   | Cả hai; máy kiểm chu kỳ còn người kiểm cảm giác               |
| Mục tiêu trong lượt     | Người chơi biết ngay cần đạt gì trong lượt này                      | [Don't Touch The Spikes qua GameAnalytics](https://www.gameanalytics.com/blog/how-to-perfect-your-games-core-loop) tránh gai càng lâu càng tốt                                                    | Một mục tiêu nhìn thấy được không cần đọc đoạn dài                                                                     | Cần người chơi thử nói lại mục tiêu                           |
| Điều khiển chính        | Thao tác chạm, kéo hoặc chuột nào khiển hành động chính             | [Flappy Bird](https://en.wikipedia.org/wiki/Flappy_Bird) chỉ chạm màn hình để bay lên                                                                                                             | Một thao tác chính có bản tương đương chuột trên desktop                                                               | Máy kiểm được ánh xạ chạm và chuột                            |
| Cách dạy lần đầu        | Người mới học thao tác và mục tiêu trong lần chơi đầu               | [Clash Royale qua Apple](https://developer.apple.com/app-store/onboarding-for-games/) học qua bài ngắn tăng dần                                                                                   | Dạy bằng làm thử một bước, biểu tượng rõ và màn đầu gần như không thua                                                 | Máy kiểm có dạy; người kiểm có hiểu                           |
| Điều kiện thua          | Sự kiện nào làm lượt kết thúc không thành công                      | [Flappy Bird](https://en.wikipedia.org/wiki/Flappy_Bird) chạm ống hoặc đất là hết lượt                                                                                                            | Va chạm, hết giờ hoặc hết lượt di chuyển tùy thể loại và kèm chơi lại ngay                                             | Máy kiểm được sự kiện kết thúc                                |
| Điều kiện thắng         | Sự kiện nào làm lượt kết thúc thành công                            | [Tall Man Run qua Game Developer](https://gamedeveloper.com/design/difficulty-curves-how-to-get-the-right-balance-) qua cổng tăng kích thước để hạ boss cuối màn                                  | Đạt điểm mục tiêu, xóa bảng hoặc qua màn ngắn nếu ý tưởng có đích; nếu endless thì dùng mốc huy chương như Flappy Bird | Máy kiểm được cổng thắng; người kiểm cảm giác hoàn thành      |
| Lý do chơi lại          | Thứ làm người chơi bấm chơi lại ngay sau kết thúc                   | [Flappy Bird](https://en.wikipedia.org/wiki/Flappy_Bird) đuổi điểm và mốc huy chương 10-20-30-40                                                                                                  | Điểm cao lưu lại cộng một nút chơi lại một chạm hiện ngay                                                              | Máy kiểm lưu điểm; người kiểm muốn chơi lại                   |
| Độ khó lúc đầu          | Thử thách đầu thấp hơn kỹ năng sau khi đã học thao tác              | [Hyper-casual qua GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes) màn đầu gần như không thể thất bại                                                         | Vài giây đầu chỉ có một việc cần làm và tha thứ lỗi lần đầu                                                            | Cả hai; máy kiểm tham số còn người kiểm công bằng             |
| Cách tăng độ khó        | Thông số nào tăng dần để tránh nhàm mà không vượt kỹ năng           | [Tall Man Run qua Game Developer](https://gamedeveloper.com/design/difficulty-curves-how-to-get-the-right-balance-) rút khoảng cách cổng và thêm vật cản                                          | Mỗi lượt chỉ tăng một núm như tốc độ, mật độ vật cản hoặc thu hẹp khe                                                  | Cả hai; máy kiểm đường tham số còn người kiểm chán hay ức chế |
| Phản hồi thao tác       | Game báo ngay hành động có tác dụng bằng hình, số và âm             | [Peggle qua GameDesign.gg](https://gamedesign.gg/glossary/juice) nổ hiệu ứng lớn ở chốt cuối                                                                                                      | Hiệu ứng tối thiểu rõ cho trúng, hụt và thua; không che thông tin chính                                                | Máy kiểm sự kiện phản hồi; người kiểm vừa hay nhiễu           |
| Điểm và tiến trình ngắn | Cách ghi thành tích và mở thử thách mới ngoài một lượt              | [Toon Blast qua Apple](https://developer.apple.com/app-store/onboarding-for-games/) thưởng ngày quay lại và tiến trình theo màn                                                                   | Điểm một lượt, điểm cao nhất và tối thiểu ba biến thể màn để thử                                                       | Máy kiểm được điểm và mở màn                                  |
| Độ dài lượt và phiên    | Một lượt nên ngắn để nghỉ bất cứ lúc nào và chơi nhiều lượt liền    | [Sideswipe qua GameAnalytics](https://www.gameanalytics.com/blog/adapting-games-for-mobile) trận trung bình một phút rưỡi trong phiên bốn đến năm phút                                            | Lượt khoảng 30-120 giây và phiên tự nhiên hai đến bốn phút từ nhiều lượt                                               | Máy kiểm thời lượng; người kiểm hứng hay ngắn quá             |
| Phạm vi cắt bỏ          | Phần nào phải có để chơi được và phần nào hẹn lần sau               | [Voodoo qua Deconstructor](https://www.deconstructoroffun.com/blog/2025/06/02/how-voodoo-builds-hits-four-product-lessons-from-a-2000-prototypes-a-year-machine) bỏ ý tưởng nếu không vượt ngưỡng | Danh sách phải có tối thiểu và sẽ không có lần này ngay trong BRIEF                                                    | Máy kiểm BRIEF đủ mục; người duyệt cắt đúng                   |
| Đối tượng người chơi    | Người chơi nào có sẵn kỹ năng nền để hiểu nhanh                     | [Flinthook qua GameAnalytics](https://www.gameanalytics.com/blog/how-to-perfect-your-games-core-loop) nhắm người đã quen roguelike và platformer                                                  | Người casual phổ thông và chỉ một cơ chế mới so với thao tác quen                                                      | Cần người chơi thử thuộc nhóm đích                            |
| Đọc hình và âm          | Người chơi phân biệt nguy hiểm, phần thưởng và sai lầm bằng mắt tai | [Don't Touch The Spikes qua GameAnalytics](https://www.gameanalytics.com/blog/how-to-perfect-your-games-core-loop) gai tam giác tự báo nguy hiểm                                                  | Hình dạng và âm riêng cho nguy hiểm, phần thưởng và thua; không cần đọc chữ                                            | Máy kiểm tương phản và chữ tràn; người kiểm đọc nhanh         |

## Bài học cho luồng của Fanplay (3-8 ý, mỗi ý nói rõ dựa trên nguồn nào)

- BRIEF của Fanplay nên buộc trả lời mười sáu quyết định trong bảng vì Unity dùng mẫu một trang và một vòng hoàn thành tối thiểu có thắng, thua, điểm và điều khiển [Unity](https://unity.com/blog/one-page-game-design-document).
- Lượt làm việc nên dừng ở bản thử chơi được gồm vòng lõi và ít nhất ba biến thể ngắn để người vận hành chơi thử thật vì Kwalee nói ba màn đã đủ bắt đầu kiểm tra tiềm năng [Kwalee](https://web.archive.org/web/20210225191228/https://www.kwalee.com/blog/kwalee-knowledge/making-a-hyper-casual-game-prototype/).
- Khi ý tưởng mơ hồ, hệ thống nên tự chọn mặc định một thao tác chính, một mục tiêu nhìn thấy được, thua rõ, chơi lại ngay và điểm cao vì các nguồn trên đều ưu tiên vòng lõi một mục tiêu thay vì hệ thống phụ [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes).
- Kiểm tự động chỉ nên tuyên bố đạt khung như có màn dạy, có trạng thái thắng-thua, có điểm và chơi lại được vì Apple đo onboarding bằng giữ chân người thật chứ không bằng sự tồn tại của hướng dẫn [Apple](https://developer.apple.com/app-store/onboarding-for-games/).
- Người vận hành hoặc người chơi lần đầu cần được hỏi sau lượt đầu rằng mục tiêu là gì, bấm gì và vì sao thua để phân biệt lỗi vòng lõi với lỗi dạy chơi theo cách Apple và GameAnalytics khuyến nghị [Apple](https://developer.apple.com/app-store/onboarding-for-games/).
- Độ khó mặc định nên tha thứ ở đầu rồi tăng một núm mỗi lượt vì GameAnalytics khuyên màn đầu gần như không thua và Game Developer khuyên tăng thử thách theo kỹ năng [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes).
- Juice mặc định nên tối thiểu và đọc được thay vì nhiều hiệu ứng vì GameDesign.gg nói juice nhân vòng lõi sẵn có còn quá đà sẽ che thông tin [GameDesign.gg](https://gamedesign.gg/glossary/juice).
- Tiêu chí bỏ hoặc sửa ý tưởng nên chốt trước khi chơi thử dựa trên hiểu và muốn chơi lại của người vận hành, thay vì mượn ngưỡng quảng cáo của Supersonic vì bối cảnh Playables không có mua cài đặt như nguồn đó [Supersonic](https://supersonic.com/learn/blog/the-3-most-important-kpis-for-testing-your-hyper-casual-prototype).

## Câu hỏi người vận hành cần tự quyết (mỗi câu kèm các lựa chọn và ví dụ sản phẩm nào chọn gì)

- Khi ý tưởng chỉ cho chủ đề mà chưa cho động từ chính thì mặc định nên là chạm để bay qua khe như [Flappy Bird](https://en.wikipedia.org/wiki/Flappy_Bird), vuốt để hoán đổi khối như các game khớp ba mà Unity nêu là thể loại quen thuộc [Unity](https://unity.com/blog/find-your-core-game-loop), hay dừng hỏi lại trước khi viết BRIEF?
- Ván nên có đích cuối rõ như qua cổng tăng kích thước rồi hạ boss trong [Tall Man Run](https://gamedeveloper.com/design/difficulty-curves-how-to-get-the-right-balance-) hay không có thắng mà chỉ đuổi điểm cao và huy chương như [Flappy Bird](https://en.wikipedia.org/wiki/Flappy_Bird)?
- Độ khó khởi đầu nên dễ gần như không thua để người mới thấy cách thắng trong mười giây đầu theo [GameAnalytics](https://www.gameanalytics.com/blog/hyper-casual-game-common-mistakes) hay khó ngay để tạo cảm giác phá kỷ lục như cách tác giả Flappy Bird siết độ khó vì bản dễ bị thấy nhàm [Wikipedia](https://en.wikipedia.org/wiki/Flappy_Bird)?
- Cách dạy chơi nên là làm thử ngay trong lượt đầu theo [Apple](https://developer.apple.com/app-store/onboarding-for-games/) hay tách thành bài học ngắn riêng như năm bài của Clash Royale mà Apple dẫn làm ví dụ [Apple](https://developer.apple.com/app-store/onboarding-for-games/)?
- Tiến trình nên chỉ là điểm cao một màn như [Flappy Bird](https://en.wikipedia.org/wiki/Flappy_Bird) hay có nhiều màn và phần thưởng quay lại như [Toon Blast](https://developer.apple.com/app-store/onboarding-for-games/)?
- Khi bản thử đầu bị chê không hiểu thì nên sửa onboarding trước, khi bị chê không vui sau khi đã hiểu thì nên sửa vòng lõi hay bỏ ý tưởng để làm bản thử khác theo tinh thần giết ý tưởng yếu của [Voodoo](https://www.deconstructoroffun.com/blog/2025/06/02/how-voodoo-builds-hits-four-product-lessons-from-a-2000-prototypes-a-year-machine)?

## Điều chưa tìm được

- Bài viết 48 giờ của Kwalee ở URL cũ trả mã 410 khi đọc ngày 2026-12-13 và chỉ thấy đoạn trích tìm kiếm nên lượt này không dùng con số 48 giờ làm bằng chứng.
- Bài viết năm bước của Voodoo ở URL cũ trả mã 404 khi đọc ngày 2026-12-13 nên lượt này dùng trang công ty chính thức và bài phỏng vấn thứ cấp thay thế.
- Bài viết Playables của SayGames trả lỗi HTTP 500 khi đọc ngày 2026-12-13 nên lượt này dùng bài phỏng vấn SayGames ngày 02-11-2026 đọc được thay thế.
- Trang hướng dẫn vòng ngắn của Meta yêu cầu đăng nhập khi đọc ngày 2026-12-13 nên lượt này không dùng trang đó cho khẳng định về độ dài phiên.
- Chưa tìm thấy trong các nguồn đã đọc một con số mặc định riêng cho độ dài một lượt trên YouTube Playables vì con số bốn đến năm phút tìm được là độ dài phiên casual chung chứ không phải một lượt.
- Chưa tìm thấy trong các nguồn đã đọc ngưỡng máy kiểm nào chứng minh được người chơi thấy vui hay thấy công bằng vì các nguồn đều dựa trên người chơi thật, giữ chân hoặc thử nghiệm thị trường.
