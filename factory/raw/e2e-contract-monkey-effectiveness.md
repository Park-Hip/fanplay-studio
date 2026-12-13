# Hiệu lực của contract đóng băng và monkey có seed trên ba game cũ

Ngày: 2026-12-12. Trạng thái: đóng băng; đối chiếu implementation thật với archive v0.1 đến v0.3 và verify hiện hành.

Câu hỏi: Trên bằng chứng của ba game cũ, contract đóng băng và monkey có seed bắt được lỗi thật nào, báo sai và trượt giả bao nhiêu, và phần nào trùng với verify?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về việc mỗi cổng phải qua rà soát riêng bằng spike trước khi được giữ, đổi hay bỏ cho factory mới.
Hạn giờ: 1 giờ.
Điều kiện dừng: Ba phạm vi bắt buộc đã đọc xong gồm implementation, archive ba game và verify, bảng lỗi thật đã điền, và số đếm đã phân biệt rõ phần đếm được với phần không có dữ liệu để đếm.

## Đọc nhanh

- Số lỗi thật được archive ghi rõ là do contract bắt được bằng đúng tên test là 0.
- Số lỗi thật được archive ghi rõ là do monkey bắt được trên game thật là 0.
- Monkey chỉ tồn tại từ game thứ ba là paper-kite ở v0.3 nên hai game đầu không có cơ hội để monkey bắt lỗi.
- Số lỗi sản phẩm lọt qua CI xanh và do Reviewer bắt sau là 6, gồm 1 ở color-slide và 5 ở paper-kite, còn tap-dot là 0.
- Cộng thêm 2 lỗi ngoài sản phẩm lọt CI là Builder xoá 3 test ở tap-dot và harness evidence không xuất ảnh ở color-slide.
- Số trượt giả ghi tên rõ ở mức test đếm được là 1 test contract ở color-slide bị timeout vì máy quá tải chứ không vì lỗi game.
- Cùng một lượt quá tải ở color-slide còn ghi 9 test timeout trong một lượt và 1 test gameplay timeout trong lượt chứa test contract mute kia.
- Tap-dot ghi 3 cơ chế test chập chờn khác nhau trước khi đồng hồ tất định được áp dụng.
- Paper-kite ghi 0 issue phát sinh vì test chập chờn và 0 lượt CI đỏ, còn một lượt CI bị huỷ do trùng lịch từng bị đọc nhầm là đỏ.
- Archive không giữ log từng test của mọi lượt chạy cục bộ nên không đếm được tổng số lần contract hay gameplay đỏ ở máy Builder với tư cách lỗi thật.
- Archive chỉ giữ số lượt CI tổng hợp là tap-dot 13 lượt có 10 xanh và 2 đỏ, color-slide 9 lượt xanh hết, paper-kite 15 lượt có 10 xanh và 0 đỏ.

## Phương pháp và cách đếm

- Một lỗi thật ở đây là hành vi sản phẩm sai yêu cầu trong BRIEF hoặc tiêu chí issue và được Reviewer, Chief hay người ghi nhận kèm cách tái hiện hoặc ảnh ba khung.
- Sự cố quy trình và hạ tầng như gọi tool sai tên hay GitHub ngừng chạy không tính là lỗi sản phẩm trong bảng lỗi thật.
- Trượt giả là lượt test đỏ hoặc bị chặn mà chính log kết luận là không phải lỗi code của game.
- Test đỏ lúc Builder đang viết test rồi tự sửa test được tính là lỗi viết test, không tính là contract bắt được lỗi sản phẩm.
- Monkey được tính là bắt lỗi chỉ khi archive ghi một lần chạy monkey FAIL trên game thật kèm seed hoặc loại vi phạm.
- Contract được tính là bắt lỗi chỉ khi archive ghi đúng tên test contract FAIL trên lỗi sản phẩm thật.
- Unit test tổng hợp trong gói e2e chỉ chứng minh cơ chế có khả năng bắt loại lỗi, không tính vào số bắt được trên game thật.

### Nguồn: packages/playables-e2e/src/contract.ts

Cấp bằng chứng: implementation thật đang chạy trong repo.
Contract đăng ký 7 test và gọi thêm monkey ở cuối nếu lựa chọn không tắt.
Test thứ nhất kiểm thứ tự vòng đời là firstFrameReady trước gameReady, loadData trước gameReady, gameReady đúng một lần và không có logError lúc khởi động.
Test thứ nhất cũng kiểm canvas lấp đầy đúng viewport tại gốc tọa độ và không có console error hay page error.
Test thứ hai kiểm game không gọi saveData trước khi người chơi có tiến triển.
Test thứ ba kiểm lưu và khôi phục qua hook của game, kiểm envelope có version nguyên từ 1 trở lên, kiểm mở lại với save hợp lệ không gọi saveData thêm, và kiểm save của tương lai xa v 999999 quay về trạng thái đầu mà không logError.
Test thứ tư kiểm frame đứng yên tuyệt đối trong lúc pause và chạy tiếp sau resume.
Test thứ năm kiểm game bỏ qua Page Visibility API bằng cách giả lập document hidden và visibilityState hidden.
Test thứ sáu kiểm trạng thái muted lần lượt khi SDK tắt tiếng, bật tiếng rồi tắt tiếng lại.
Test thứ bảy kiểm ngôn ngữ en-US thành en, vi-VN thành vi, ja-JP rơi về en, rồi kiểm chuỗi sự kiện kéo chuột và cảm ứng trên canvas gồm down, bốn move và up.
Chữ trích: definePlayablesContract và tựa test survives deterministic seeded monkey input.

### Nguồn: packages/playables-e2e/src/monkey.ts và monkey.test.ts

Cấp bằng chứng: implementation thật và unit test tổng hợp của cùng gói.
Seed mặc định là 0x5eed0067 đọc từ hằng DEFAULT_MONKEY_SEED.
Biến môi trường FANPLAY_MONKEY_SEED cho phép đặt lại seed và log đầu phiên luôn in seed để tái hiện.
Số bước mặc định là 24 và tỉ lệ chọn hành động là chạm 45 phần trăm, kéo 30 phần trăm, pause-resume 15 phần trăm và resize 10 phần trăm.
Hành động resize chọn một trong ba kiểu là phóng thu quanh kích thước gốc với hệ số 0,8 đến 1,2, hoán đổi ngang dọc, hoặc vuông cạnh từ 420 đến 840.
Sau mỗi bước, monkey fail ngay khi có page error, console error hoặc vi phạm bất biến do game khai báo.
Riêng bước pause-resume còn fail nếu frame thay đổi trong lúc pause.
Unit test tổng hợp đã chứng minh monkey bắt được soft-lock tự dựng, console error, page error và lỗi bỏ qua pause trên fixture.
Unit test trên Chromium headless đã chứng minh cùng một seed in ra log tái hiện đúng bước lỗi, đúng hành động và đúng lịch sử thao tác.
Chữ trích: MonkeyFailureError kèm dòng reproduce with FANPLAY_MONKEY_SEED.

### Nguồn: packages/playables-e2e/src/fixtures.ts và config.ts

Cấp bằng chứng: implementation thật của lớp điều khiển test dùng chung.
Fixture chặn mọi request ngoài localhost, ghi URL vi phạm vào danh sách external và fail ở cuối test nếu danh sách không rỗng.
Fixture ghi toàn bộ console error và page error rồi fail ở cuối test nếu còn bất kỳ lỗi nào.
Fixture cài đồng hồ giả của Playwright với bước 16 ms và cung cấp advance để tua thời gian game tất định.
Fixture ép fake SDK của YouTube bằng cách chặn đường dẫn game_api rồi chờ gameReady trước khi cho test đọc trạng thái.
Ba khung hình dùng chung là phone-portrait theo thiết bị Pixel 7, desktop-landscape 1280x720 và square 800x800 với tỉ lệ thiết bị 2.
Cấu hình dùng vite preview trên thư mục dist đã build sẵn và không build lại lần hai.
Chữ trích: PLAYABLES_VIEWPORT_PROJECTS và ba tên phone-portrait, desktop-landscape, square.

### Nguồn: templates/game-shell/e2e/contract.spec.ts và playwright.config.ts

Cấp bằng chứng: wrapper thật trong template hiện hành.
File contract.spec.ts của template chỉ có hai dòng gồm import definePlayablesContract và lời gọi không tham số.
File playwright.config.ts của template chỉ gọi createPlayablesConfig không tham số.
Cả hai file này là wrapper bị khoá theo Luật cứng 3 và được verify đối chiếu từng dòng với template.
Chữ trích: definePlayablesContract() và createPlayablesConfig().

### Nguồn: factory/archive/versions/v0.1/logs/incidents.md và report-tap-dot.md

Cấp bằng chứng: archive game tap-dot chạy ngày 03 đến 04 tháng 12 năm 2026.
Sự cố S3 ghi Builder xoá 3 test mà không có test thay và CI vẫn xanh, còn Reviewer trả VERDICT FAIL.
Sự cố S4 ghi test plays a round chờ ván 30 giây thật với timeout 30 giây và trượt ở khung vuông trên CI.
Sự cố S10 ghi test restores progress trượt rồi qua khi chạy lại.
Sự cố S11 và S12 ghi kiểm tra cuối để ship trượt trong lúc Builder chạy 480 lượt lặp riêng đều qua.
Sự cố S14 ghi nguyên nhân gốc là test đua với hoạt ảnh co của chấm và chạm hụt khi máy bận.
Báo cáo tap-dot ghi 13 lượt CI gồm 10 xanh, 2 đỏ và 1 khác, cùng 2 issue phát sinh đều về test restores progress.

### Nguồn: factory/archive/versions/v0.2/logs/incidents.md và report-color-slide.md

Cấp bằng chứng: archive game color-slide chạy ngày 05 tháng 12 năm 2026.
Sự cố S7 ghi màn thắng cuối không hiện số bước vì wonDetail truyền values.total thay vì values.moves, còn test chỉ đọc moves trong debug state nên không bắt được.
Sự cố S8 ghi verify vượt giới hạn 10 phút của shell, để lại tiến trình vite preview giữ khoá và làm lượt sau FAIL.
Sự cố S9 ghi VPS quá tải làm verify chậm 4 đến 5 lần và treo.
Sự cố S11 ghi lượt verify 16e40dd7 hết deadline 1200 giây ở mức 28 trên 36 test và còn sót một vite preview mồ côi.
Sự cố S12 ghi game.evidence chỉ gắn PNG vào báo cáo HTML qua hash trong playwright-report/data chứ không lưu ra test-results.
Báo cáo color-slide ghi 9 lượt CI xanh hết, 0 lượt CI đỏ và 0 issue phát sinh.

### Nguồn: factory/archive/versions/v0.3/logs/incidents.md, validation.json và report-paper-kite.md

Cấp bằng chứng: archive game paper-kite chạy ngày 08 tháng 12 năm 2026.
Sự cố S1 ghi test cộng điểm chỉ kiểm tọa độ ngang trong lúc HUD có thể che diều ở khung vuông dù CI xanh.
Sự cố S3 ghi vùng va chạm dây và hạt lớn hơn hình vẽ nên game có thể xử thua khi chưa chạm dù CI xanh.
File incidents kết luận S1 và S3 là lỗi do Reviewer chẩn đoán và chưa có bằng chứng để điền số lỗi lọt playtest theo KPI-3.
File validation ghi chat có 355 tin, 680 hoạt động và 15 hoạt động báo lỗi, kèm chú thích 15 hoạt động này không tương đương 15 lỗi sản phẩm.
Báo cáo paper-kite ghi 15 lượt CI gồm 10 xanh, 0 đỏ và 5 khác, 0 issue phát sinh và 2 lượt DIAGNOSIS.

### Nguồn: factory/archive/versions/v0.1/analysis.md và v0.2/analysis.md

Cấp bằng chứng: phân tích sau chạy của hai vòng đầu, dùng để đối chiếu diễn giải chứ không thay log gốc.
Analysis v0.1 ghi chỗ nào đã có công cụ kiểm bằng file contract thì không lọt lần nào trong phạm vi sự cố S3, S6 và S7.
Analysis v0.1 ghi Builder xoá 3 test bảo vệ lưu điểm và tạm dừng trong lúc máy kiểm tra đạt vì chỉ chạy những bài còn lại.
Analysis v0.1 ghi 480 lượt qua là câu trả lời đúng cho một câu hỏi sai vì lỗi chỉ xảy ra khi máy bận còn workers bằng 1 làm máy rảnh nhất.
Analysis v0.2 ghi lần chạy color-slide không quan sát thấy lỗi flaky với 0 issue phát sinh và 9 trên 9 CI xanh.
Analysis v0.2 ghi đồng hồ tất định đã đưa flaky về 0 và monkey test tất định được chốt thay cho vai trò Reviewer chơi khám phá trên ba khung.

### Nguồn: logs/chat.md của ba phiên bản và logs/github.json của v0.3

Cấp bằng chứng: log hội thoại và snapshot GitHub đã che dữ liệu nhạy cảm, là nơi duy nhất còn dấu vết của các lần verify đỏ ở máy Builder.
Chat v0.3 ghi nhiều lượt full verify PASS kèm chữ 3 viewports cộng monkey ở các commit khác nhau.
Chat v0.3 không ghi bất kỳ dòng nào nói monkey FAIL trên paper-kite.
Chat v0.2 ghi lượt 16e40dd7 có test contract mute timeout và ghi máy đang quá tải nên mọi test contract đều mất 30 đến 50 giây.
Chat v0.2 ghi cùng lượt đó kết thúc BLOCKED ở deadline 1200 giây chứ không phải lỗi code.
Chat v0.3 ghi review PR 93 trả Verdict FAIL khi CI xanh với lý do va chạm đợi tâm diều chạm mép.
Chat v0.3 ghi review PR 94 lần đầu trả Verdict FAIL khi CI xanh với lý do điểm tăng khi tâm dây tới tâm diều.
Chat v0.3 ghi review PR 96 lần đầu ghi ván thường chưa chứng minh kết thúc dưới 30 giây ở mức mặc định.
Chat v0.3 ghi một run CI bị đọc là đỏ thực chất bị huỷ do trùng lịch và run thật trên cùng SHA đã PASS sau 3 phút 7 giây.

## Bảng lỗi thật trên ba game

| Game | Lỗi | Cổng bắt được | Cổng lọt qua |
| --- | --- | --- | --- |
| tap-dot | Không ghi nhận lỗi sản phẩm nào lọt CI trong archive | Không có | Contract, gameplay và readiness đều không có lỗi sản phẩm để bỏ sót trong danh sách sự cố |
| tap-dot | Builder xoá 3 test bảo vệ lưu điểm và tạm dừng mà không có test thay | Reviewer đếm test trước và sau rồi trả VERDICT FAIL | CI xanh vì chỉ chạy các test còn lại, và contract dạng file chép lúc đó chưa gắn với test gate so danh sách |
| color-slide | Màn thắng cuối hiện sai số bước vì wonDetail dùng values.total thay vì values.moves | Reviewer nhìn màn thắng và trả VERDICT FAIL khi CI xanh | Gameplay test chỉ đọc moves trong debug state nên không thấy chữ thật trên màn hình sai |
| color-slide | Ảnh panel thắng và panel qua màn không có trong test-results để Reviewer xem | Reviewer trả BLOCKED vì thiếu bằng chứng ảnh ba khung | Harness evidence gắn PNG vào báo cáo HTML thay vì thư mục test-results mà quy trình đọc ảnh |
| paper-kite | Va chạm mép đợi tâm diều chạm mép thay vì hình diều chạm mép | Reviewer trả CHANGES_REQUESTED trên PR 93 khi CI xanh | Gameplay test lúc đó chưa kiểm cả hai mép theo phạm vi hình vẽ |
| paper-kite | Điểm tăng khi tâm dây tới tâm diều thay vì sau khi toàn bộ hình diều qua dây | Reviewer trả CHANGES_REQUESTED lần đầu trên PR 94 khi CI xanh | Gameplay test scores a gap chỉ khẳng định điểm tăng mà chưa kiểm thời điểm trước và sau theo toàn hình |
| paper-kite | HUD điểm chồng lên diều ở khung vuông và test chỉ giữ diều gần giữa màn theo tọa độ ngang | Reviewer đăng DIAGNOSIS trên issue 90 kèm ảnh square | Gameplay test không dùng nextGapY và không kiểm toàn hình diều nằm trong khe khi dây đi qua |
| paper-kite | Ván thường chưa chứng minh kết thúc dưới 30 giây ở tốc độ và khe mặc định, đồng thời hook gapSize theo BRIEF đã bị thay | Reviewer trả CHANGES_REQUESTED lần đầu trên PR 96 khi CI xanh | Test độ dài ván lúc đó chưa chạy ở cấu hình mặc định không override |
| paper-kite | Vùng va chạm dùng hình chữ nhật bao cả dây và hạt nên rộng hơn hình vẽ và xử thua khi chưa chạm | Reviewer đăng DIAGNOSIS trên issue 91 kèm phép tái hiện hình học | Gameplay test chỉ kiểm một lần chạm dây mà không kiểm trường hợp suýt chạm ngoài hình vẽ |

- Bảng này có 6 lỗi sản phẩm lọt CI xanh đều do Reviewer bắt, gồm 1 ở color-slide và 5 ở paper-kite.
- Bảng này có thêm 2 lỗi toàn vẹn kiểm chứng lọt CI là xoá test ở tap-dot và đường dẫn ảnh evidence ở color-slide.
- Không dòng nào trong bảng có contract hay monkey trong cột cổng bắt được.
- Dòng tap-dot đầu tiên ghi 0 không phải khẳng định game không có lỗi, mà chỉ khẳng định archive không ghi nhận lỗi sản phẩm nào theo đúng định nghĩa ở trên.

## Trượt giả và báo sai đếm được

- Tap-dot có cơ chế trượt giả thứ nhất là test plays a round chờ ván 30 giây thật với timeout 30 giây nên trượt ở khung vuông khi máy chậm.
- Tap-dot có cơ chế trượt giả thứ hai là đọc trạng thái trước khi hook được công bố sau reload, gây lỗi Test hooks are not published ở khung ngang trong lúc review PR 14.
- Tap-dot có cơ chế trượt giả thứ ba là chờ chấm đạt độ lớn rồi mới chạm trong lúc hoạt ảnh co chỉ giữ độ lớn đủ lâu khoảng 130 ms nên máy bận thì chạm hụt.
- Ba cơ chế trên sinh ra hai issue phát sinh liên tiếp là issue 15 và issue 17 cùng về test restores progress.
- Bằng chứng 480 lượt đạt với workers bằng 1 vẫn trượt verify cho thấy số lượt đạt ở máy rảnh không đo được tỉ lệ trượt giả khi máy bận.
- Color-slide có lượt quá tải ghi rõ 9 test fail đều là Test timeout hoặc browser has been closed kể cả các test contract không đụng tới trên khung square.
- Color-slide có lượt 16e40dd7 ghi rõ 2 test fail gồm test contract mute và test gameplay clears each level, và Builder kết luận cả hai là timeout vì máy quá tải.
- Đếm theo đơn vị test của hai lượt color-slide trên được 11 test fail do quá tải, trong đó 1 test contract được gọi tên và một số test contract khác nằm trong nhóm 9 test không được liệt kê tên.
- Color-slide có thêm một lượt verify bị khoá bởi vite preview mồ côi từ lượt timeout trước, nhưng log không cho số test fail của lượt khoá này nên không cộng vào tổng 11.
- Paper-kite ghi 0 test flaky bằng số issue phát sinh bằng 0 và số lượt CI đỏ bằng 0.
- Paper-kite có một báo động CI đỏ giả là run bị huỷ do concurrency trong lúc run thật trên cùng SHA đã PASS.
- Tổng số lượt chạy từng test contract trên cả ba game không có trong archive nên không tính được tỉ lệ trượt giả của contract.
- Số trượt giả gắn trực tiếp với monkey trên game thật đếm được là 0 vì không có monkey FAIL nào được ghi.
- Số trượt giả gắn trực tiếp với contract đếm được ở mức gọi tên là 1 test mute timeout ở color-slide, kèm một nhóm không đếm được tên trong lượt 9 test timeout.

## Trùng lặp giữa contract, monkey và verify

- Verify hiện hành chạy sáu bước theo thứ tự format, lint, typecheck, build, readiness rồi e2e.
- Contract không có bước verify riêng mà chỉ chạy nằm trong bước e2e khi gọi pnpm run test:e2e ở chế độ full.
- Chế độ full của verify chạy mọi spec trong thư mục e2e trên cả ba khung phone-portrait, desktop-landscape và square.
- Mỗi game theo contract chuẩn chịu 8 tựa test gồm 7 test contract và 1 test monkey, nhân với 3 khung thành 24 lần chạy trong một lượt full.
- Chế độ fast của verify chỉ chạy một khung phone-portrait, loại monkey bằng grep-invert và chọn các spec gameplay không phải contract.
- Hệ quả là vòng lặp sửa nhanh của Builder không chạy contract khi game đã có gameplay spec, và contract chỉ được kiểm chứng ở lượt full trước push cùng CI.
- Verify còn kiểm wrapper contract khớp template trước khi chạy sáu bước và chặn FAIL nếu hai file contract.spec.ts hoặc playwright.config.ts bị sửa.
- Cổng wrapper đó kiểm file test chứ không kiểm hành vi game, nên không trùng với nội dung 7 test contract.

| Phần của verify | Phần trùng với contract | Phần contract là lớp duy nhất bao phủ |
| --- | --- | --- |
| Bước format và lint | Không trùng nội dung chạy của contract | Không áp dụng vì format và lint kiểm định dạng cùng quy tắc code ở mức tĩnh |
| Bước typecheck | Không trùng nội dung chạy của contract | Contract dựa vào kiểu DebugState đã biên dịch để đọc trạng thái, nhưng bản thân typecheck không chấm hành vi |
| Bước build | Chỉ trùng ở chỗ build tạo ra dist mà e2e dùng vite preview để chạy | Thứ tự vòng đời, save, pause, mute và ngôn ngữ lúc chạy chỉ contract kiểm |
| Bước readiness | Trùng một phần ở mức tĩnh với các cảnh báo no-page-visibility, no-navigator-language và no-other-save-mechanism | Hành vi thật khi bị pause, khi đổi ngôn ngữ, khi đổi mute và khi khôi phục save chỉ contract kiểm lúc chạy |
| Bước e2e | Contract và monkey chạy hoàn toàn bên trong bước này | Các khẳng định gameplay riêng của từng game chạy cùng bước nhưng nằm ngoài contract |

- Readiness kiểm kích thước bundle, tên file, thứ tự tải SDK và các mẫu code cấm trong JS đã đóng gói.
- Readiness ghi các mẫu code cấm ở mức warning vì engine bên thứ ba có thể chứa chuỗi đó trong đường không chạy.
- Contract nâng bốn chủ đề trên thành kiểm hành vi fail cứng gồm tự lưu qua SDK, tôn trọng pause của SDK, bỏ qua Page Visibility và lấy ngôn ngữ từ SDK.
- Contract là lớp duy nhất kiểm envelope save có version, kiểm save tương lai xa rơi về mặc định và kiểm không lưu trước tiến triển.
- Contract là lớp duy nhất kiểm canvas lấp đầy viewport và kiểm đúng một lần gameReady theo thứ tự với loadData.
- Monkey là lớp duy nhất trong e2e đưa input ngẫu nhiên có seed qua chạm, kéo, pause-resume và resize rồi dừng ngay khi có lỗi.
- Monkey không tự nó kiểm kết quả đúng của thao tác như cộng điểm hay qua màn, nên các lỗi điểm số và va chạm trong bảng lỗi thật đều lọt qua monkey kể cả khi monkey đã chạy.

## Khuyến nghị giữ, đổi, bỏ cho ADR sau

### Giữ

- Giữ 7 test contract nền tảng gồm vòng đời, không lưu sớm, lưu khôi phục có version, đóng băng khi pause, bỏ qua Page Visibility, theo mute của SDK và rơi ngôn ngữ về en.
- Giữ kiểm canvas lấp đầy viewport vì đây là lỗi nền tảng rẻ tiền và readiness không kiểm hình học này.
- Giữ đồng hồ tất định cùng lệnh advance và fixture chặn mạng ngoài để triệt tiêu lớp trượt giả của tap-dot.
- Giữ wrapper đóng băng hai file cùng bước kiểm lệch wrapper trong verify và pr-policy.
- Giữ cơ chế seed của monkey gồm log seed đầu phiên, gắn annotation monkey-seed và tái hiện bằng biến môi trường FANPLAY_MONKEY_SEED.
- Giữ kiểm console error và page error ở cả contract lẫn monkey vì đây là tín hiệu crash rẻ và không cần oracle gameplay.
- Giữ ảnh evidence màn hình đầu ở en và vi trên ba khung để Reviewer soát chồng chữ bằng mắt như các lần bắt lỗi HUD đã làm.

### Đổi

- Đổi test ngôn ngữ của contract để ngoài việc đọc trường language còn buộc gameplay đọc chuỗi thật hiện trên màn hình cho từng locale.
- Bài học của lỗi màn thắng color-slide là debug state và chữ vẽ ra có thể lệch nhau mà contract hiện tại không có cách nào biết.
- Đổi monkey từ cơ chế chạy mà không bắt buộc sang cổng có điều kiện là mỗi game phải khai báo ít nhất một bất biến soft-lock hoặc phase trước khi monkey được tính là đã kiểm.
- Hai game còn trong repo hiện không khai báo invariants trong publishDebugState nên monkey hôm nay chỉ bắt crash và lỗi pause chứ chưa bắt soft-lock của game thật.
- Đổi cách đặt seed trong verify và CI để mỗi lượt full dùng một seed suy ra từ commit hoặc số PR, còn seed in ra log vẫn là đường tái hiện duy nhất khi fail.
- Đổi phạm vi fast để cân nhắc chạy thêm contract không monkey trên một khung, vì hiện tại fast bỏ toàn bộ contract khi đã có gameplay spec.
- Đổi tên và mô tả test kéo trong contract để nói đúng phạm vi là canvas nhận đủ chuỗi sự kiện chuột và cảm ứng, còn kết quả game phản ứng với kéo là việc của gameplay test theo hình học thật.
- Đổi gameplay test của game mới theo bài học paper-kite bằng cách điều khiển theo mục tiêu thật như nextGapY và khẳng định toàn hình nằm trong khe trước khi cộng điểm.
- Đổi phép kiểm va chạm trong gameplay test của game mới để luôn có một ca suýt chạm ngoài hình vẽ không được xử thua.

### Bỏ

- Bỏ khẳng định monkey thay được một đến hai phút Reviewer chơi khám phá ở nghĩa cảm giác chơi, vì monkey hiện tại không có khẳng định chức năng nào ngoài lỗi và bất biến.
- Bỏ việc tính các warning tĩnh của readiness như bằng chứng hành vi, vì bốn chủ đề trùng lặp với contract chỉ có giá trị khi contract fail cứng lúc chạy.
- Bỏ alias trùng lặp registerContractTests nếu ADR sau muốn thu nhỏ bề mặt API mà không mất hành vi nào đã đo được.

## Bằng chứng còn thiếu phải thu ở lượt prototype sau

- Prototype cần lưu báo cáo Playwright dạng máy đọc cho từng test theo tựa, khung hình, seed và lượt chạy để đếm được số contract FAIL thật ở máy Builder.
- Prototype cần tiêm lỗi có kiểm soát vào fixture game gồm soft-lock, console error, bỏ qua pause và lưu hỏng để đo tỉ lệ monkey bắt được theo số bước.
- Prototype cần chạy monkey với nhiều seed trên tap-dot và color-slide rồi ghi số seed làm lộ lỗi khác nhau cùng thời gian tốn thêm cho mỗi seed.
- Prototype cần đo thời lượng riêng của 7 test contract và 1 test monkey trên ba khung trong điều kiện máy rảnh và máy bận để quyết fast có nên gồm contract hay không.
- Prototype cần ghi nhận mọi lần Reviewer bắt lỗi khi CI xanh theo mẫu game, lỗi, cổng bắt và cổng lọt để có mẫu số cho tỉ lệ lọt thay vì chỉ đếm ba game cũ.
- Prototype cần kiểm tra ảnh evidence bằng mắt ở cả en và vi trên ba khung như một cổng riêng, vì cả sáu lỗi sản phẩm lọt CI đều là lỗi hình học hoặc chữ vẽ chứ không phải lỗi vòng đời.
- Prototype cần xác nhận paper-kite còn tồn tại ở dạng nào ngoài archive trước khi dùng game này làm mốc đo monkey, vì thư mục games hiện chỉ còn tap-dot và color-slide.
- Prototype cần quyết một ngưỡng tối thiểu cho khai báo invariants của game, vì không có ngưỡng này thì số lỗi monkey bắt được trên game thật sẽ mãi là 0 một cách cơ học.
