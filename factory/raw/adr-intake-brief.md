# Chốt ADR cho intake và chia issue

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào và chưa tạo ADR.

Câu hỏi: Mẫu BRIEF và thân issue bắt buộc gồm các cột và mục nào, phép đếm cảnh báo số dòng trừ những file nào và ngưỡng cảnh báo là bao nhiêu, phần checklist độ rõ nào máy tự kiểm được còn phần nào do Chief và Reviewer kiểm, ngoại lệ cho issue khung chơi đầu ôm nhiều việc nền được ghi ra sao, và lỗi chia việc lặp lại qua hai game thì mở sửa mẫu bằng cơ chế nào?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về việc mọi thành phần trên đường MVP phải qua spike rồi chốt bằng ADR riêng giữ, đổi hay bỏ.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây, và phần chờ chạy thật được ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Cách đọc brief này

- Brief này chỉ chuẩn bị hồ sơ quyết định cho lượt grill và không tự chốt thay người vận hành.
- Mỗi quyết định dưới đây gồm hiện trạng kèm dòng file, bằng chứng archive đã đếm, đề xuất của brief, phương án thay thế và bằng chứng còn thiếu.
- Các dòng hiện trạng và archive là bằng chứng cấp A trong repo được lượt intake trước đếm và trích lại ở đây.
- Đề xuất của brief là phương án khởi điểm để tranh luận chứ không phải nội dung đã chấp nhận cho ADR.
- Brief này không sửa mẫu BRIEF, skill hay charter nào và không tạo ADR.

## Danh sách quyết định và đề xuất một dòng

1. Cấu trúc mẫu BRIEF là câu hỏi nền vì nó khóa mọi thứ downstream trích từ BRIEF, và brief đề xuất giữ bảng tiêu chí năm cột rồi thêm ba cột điều kiện đại diện, kết quả quan sát được và bất biến, cộng mục dừng và hỏi người riêng ở cuối BRIEF.
2. Cấu trúc thân issue là câu hỏi nối BRIEF với một lượt Builder headless, và brief đề xuất bắt buộc đủ phụ thuộc đã phân giải, tiêu chí trích trọn ba cột mới, điều kiện đại diện và trường hợp âm, phạm vi, ngoài phạm vi, bằng chứng test, bất biến phải giữ và dấu hiệu dừng hỏi.
3. Phép đếm cảnh báo số dòng là câu hỏi quyết định con số được tính trên diff nào và trừ file nào, và brief đề xuất đếm additions cộng deletions chỉ trong `games/<slug>/`, trừ `pnpm-lock.yaml` ở gốc và `games/<slug>/src/data/**`.
4. Ngưỡng cảnh báo số dòng là câu hỏi quyết định số đếm ở mức nào thì dừng lại hỏi thay vì cấm cứng, và brief đề xuất giữ khoảng 300 dòng cộng deletions làm cảnh báo mềm và hơn gấp đôi kèm lý do ghi rõ.
5. Phân vai checklist độ rõ là câu hỏi quyết định phần nào máy tất định chặn còn phần nào Chief, Reviewer và người vận hành phán đoán, và brief đề xuất máy kiểm cấu trúc và trường trống, Chief kiểm ngữ nghĩa lúc lập BRIEF và chia issue, người chốt mơ hồ và rủi ro cao, còn Reviewer kiểm kết quả nhìn thấy khớp tiêu chí ở tầng PR.
6. Ngoại lệ issue khung chơi đầu là câu hỏi quyết định việc đầu ôm nhiều hành vi nền được ghi ra sao để không thành mẫu lỏm cho mọi issue sau, và brief đề xuất cho phép khung đầu ôm các hành vi nền nhưng bắt liệt kê từng hành vi kèm test riêng và lý do không tách được.
7. Cơ chế sửa mẫu khi lỗi lặp là câu hỏi quyết định khi nào một lỗi chia việc ở hai game thành thay đổi mẫu có ADR thay vì thêm luật vá cho một game, và brief đề xuất cùng một nhóm lỗi ở hai game khác nhau thì mở việc sửa mẫu riêng do người vận hành duyệt.

## Quyết định 1: Mẫu BRIEF bắt buộc gồm các cột và mục nào?

- Hiện trạng: Mẫu BRIEF có mục Creator và kênh gồm kênh, Channel DNA, khán giả và ngôn ngữ tại [Mẫu BRIEF](../../templates/game-shell/BRIEF.md) dòng 7 đến 14.
- Hiện trạng: Khán giả mới chỉ ghi độ tuổi 13+ và thiết bị chính chứ chưa có dòng bối cảnh người chơi riêng tại [Mẫu BRIEF](../../templates/game-shell/BRIEF.md) dòng 13.
- Hiện trạng: Mục Ý tưởng bắt logline, core loop 30 giây, lưu game và nối với kênh tại [Mẫu BRIEF](../../templates/game-shell/BRIEF.md) dòng 16 đến 24.
- Hiện trạng: Điều khiển chạm, kéo và chuột chỉ xuất hiện trong checklist duyệt chứ không phải trường bắt buộc riêng trong mẫu BRIEF tại [new-game](../../skills/new-game.md) dòng 43.
- Hiện trạng: Bảng tiêu chí có năm cột là số thứ tự, hành động, kết quả mong đợi, kiểm bằng và kiểm được thế nào tại [Mẫu BRIEF](../../templates/game-shell/BRIEF.md) dòng 30 đến 32.
- Hiện trạng: Cột kết quả mong đợi và cột kiểm được thế nào hiện trộn kết quả nhìn thấy trên màn hình với trường debug đọc qua `DebugState.game` tại [Mẫu BRIEF](../../templates/game-shell/BRIEF.md) dòng 30 đến 32.
- Hiện trạng: Mẫu chưa có cột riêng cho điều kiện đại diện, kết quả nhìn thấy, bất biến giữ qua các issue và dấu hiệu dừng khi mơ hồ theo lượt intake tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 42.
- Hiện trạng: Quy trình new-game giới hạn tối đa năm tiêu chí riêng của game và bắt cột kiểm được thế nào ghi trường `DebugState.game`, bước `game.advance(ms)` khi có thời gian và tham số `e2eNumber` hoặc `e2eBoolean` hoặc `e2eString` khi cần tại [new-game](../../skills/new-game.md) dòng 23 đến 24.
- Hiện trạng: Builder bị cấm tự bịa phần còn trống và phải đăng `BLOCKED:` hỏi lại nếu thiếu tại [Mẫu BRIEF](../../templates/game-shell/BRIEF.md) dòng 4.
- Hiện trạng: Chief dừng hỏi người khi ý tưởng mơ hồ, vướng IP bên thứ ba, chưa rõ giấy phép asset hoặc vượt khung Phaser 2D ngoại tuyến tại [chief](../../bots/chief.md) dòng 24 đến 25.
- Bằng chứng archive đã đếm: Nhóm T1 về tiêu chí đặt sai điều kiện đo hoặc thiếu kiểm chứng hành vi thật có 5 incident trong tổng 35 incident của v0.1 đến v0.3 theo lượt intake tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 69 đến 77.
- Bằng chứng archive đã đếm: Ba incident trong nhóm T1 là test chờ ván 30 giây với timeout 30 giây ở v0.1, test chỉ đọc `moves` nên không bắt chữ sai trên màn thắng ở v0.2 và test cộng điểm chỉ kiểm tọa độ ngang nên HUD che diều ở khung vuông vẫn xanh ở v0.3 tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 77.
- Bằng chứng archive đã đếm: Phân tích v0.1 kết luận tiêu chí sai nên bằng chứng sai khi Builder chạy qua 480 lượt với `--workers=1` nhưng verify trên commit vẫn trượt tại [analysis v0.1](../archive/versions/v0.1/analysis.md) dòng 20 và dòng 177 đến 192.
- Đề xuất của brief: ADR nên giữ năm cột hiện tại và thêm ba cột bắt buộc là điều kiện đại diện, kết quả quan sát được và bất biến phải giữ cho từng dòng tiêu chí.
- Đề xuất của brief: Cột điều kiện đại diện nên ghi khung màn hình, mức tải hoặc worker, seed và tham số đầu vào mà test phải chạy đúng, nhất là với tiêu chí có thời gian, tốc độ, va chạm hoặc bố cục.
- Đề xuất của brief: Cột kết quả quan sát được nên tách khỏi kiểm được thế nào để ghi thứ người chơi nhìn thấy trên màn hình thay vì chỉ ghi trường debug nội bộ.
- Đề xuất của brief: Mục Ý tưởng nên thêm hai dòng bắt buộc là bối cảnh người chơi và điều khiển, trong đó bối cảnh người chơi mở rộng dòng khán giả hiện có và điều khiển ghi chạm, kéo hoặc chuột gắn với từng hành động của vòng chơi.
- Đề xuất của brief: BRIEF nên thêm mục dừng và hỏi người bắt buộc ở cuối file, liệt kê mơ hồ hình học, mơ hồ thời điểm tính điểm, thiếu điều kiện đo, vướng IP, thiếu giấy phép asset và vượt khung Phaser 2D ngoại tuyến.
- Phương án thay thế: Giữ nguyên bảng năm cột và chỉ thêm hướng dẫn viết điều kiện đại diện, kết quả nhìn thấy và bất biến vào skill new-game cùng checklist duyệt mà không đổi mẫu BRIEF.
- Phương án thay thế: Thêm đủ tám cột một lúc gồm cả cột điều khiển và cột dừng hỏi cho từng dòng tiêu chí thay vì đặt hai mục này ở cấp BRIEF.
- Bằng chứng còn thiếu: Chưa có lượt chạy đối chứng nào cho thấy thêm cột làm giảm vòng sửa trên cùng một bộ việc, nên số cột tối ưu vẫn là suy luận từ năm incident T1 và các nguồn ngoài của lượt intake.
- Bằng chứng còn thiếu: Archive chưa lưu mẫu BRIEF nào ghi điều kiện đại diện theo tải máy thật để đối chiếu với cách test được viết sau đó.

## Quyết định 2: Thân issue bắt buộc gồm các mục nào?

- Hiện trạng: Issue 1 luôn là khung chơi được kèm test nghiệm thu đầu tiên và mỗi issue tiếp theo gắn với một đến hai tiêu chí của BRIEF tại [plan-issues](../../skills/plan-issues.md) dòng 9 đến 10.
- Hiện trạng: Mẫu thân issue hiện bắt game và nhánh, phụ thuộc, tiêu chí trích nguyên văn dòng năm cột, bằng chứng test, phạm vi kèm gợi ý file và ngoài phạm vi tại [plan-issues](../../skills/plan-issues.md) dòng 24 đến 39.
- Hiện trạng: Hai issue chạm cùng file thì issue sau ghi phụ thuộc bằng số issue do Chief tự gõ tại [plan-issues](../../skills/plan-issues.md) dòng 11.
- Hiện trạng: Mẫu issue sửa test chập chờn đã bắt buộc có mục điều kiện tái hiện và bằng chứng chạy đúng điều kiện tải với `--retries=0` cộng ba lượt verify PASS tại [plan-issues](../../skills/plan-issues.md) dòng 44 đến 49.
- Hiện trạng: Thân issue hiện chưa bắt buộc ghi bất biến từ issue trước phải giữ, trường hợp âm hoặc biên, điều kiện không hành động và dấu hiệu dừng hỏi ngoài dự kiến theo lượt intake tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 64.
- Bằng chứng archive đã đếm: Nhóm T2 về ghi nhầm phụ thuộc, giao việc sai cờ hoặc thiếu đường chuyển trạng thái có 3 incident tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 78.
- Bằng chứng archive đã đếm: Chief ghi phụ thuộc của bốn issue thành số #1 đến #3 thay vì #42 đến #44 ở v0.2 tại [incidents v0.2](../archive/versions/v0.2/logs/incidents.md) dòng 11.
- Bằng chứng archive đã đếm: Thân PR chỉ có đường dẫn tạm và `factory next` không có đường tự sửa mà trả thẳng leo thang ở v0.2 tại [incidents v0.2](../archive/versions/v0.2/logs/incidents.md) dòng 24.
- Bằng chứng archive đã đếm: Nhóm T4 ghi hai issue phát sinh vì khâu kiểm chứng chưa gói trong kế hoạch ban đầu, gồm việc sửa riêng test lưu tiến độ ở v0.1 tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 80.
- Đề xuất của brief: ADR nên bắt buộc thân issue gồm game và nhánh, phụ thuộc, mục tiêu một lát dọc, tiêu chí trích nguyên văn gồm cả ba cột mới ở Quyết định 1, bằng chứng test kèm ảnh khi tiêu chí là hiển thị, phạm vi và gợi ý file, ngoài phạm vi, bất biến phải giữ, và điều kiện không hành động kèm dấu hiệu dừng hỏi.
- Đề xuất của brief: Mục tiêu chí nên kèm điều kiện đại diện và ít nhất một trường hợp âm hoặc biên khi hành vi có ranh giới chạm, va chạm, thời gian hay bố cục.
- Đề xuất của brief: Số phụ thuộc nên được phân giải bằng máy từ thứ tự issue đã tạo thay vì để Chief tự gõ số như lượt intake đã đề xuất tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 278.
- Đề xuất của brief: Mẫu issue sửa test chập chờn hiện tại nên giữ nguyên làm mẫu mở rộng bắt buộc cho loại issue đó tại [plan-issues](../../skills/plan-issues.md) dòng 44 đến 72.
- Phương án thay thế: Giữ mẫu thân issue sáu mục hiện tại và chỉ yêu cầu ghi thêm bất biến, điều kiện đại diện và dấu hiệu dừng khi issue chạm lưu dữ liệu, va chạm, tốc độ mặc định hoặc bố cục ba khung.
- Phương án thay thế: Bắt buộc thêm mục công cụ được dùng và định dạng đầu ra của lượt chạy cho mọi issue dù việc chỉ là một lát game hẹp.
- Bằng chứng còn thiếu: Archive chỉ lưu thân bốn issue của v0.3 trong `github.json` nên chưa đếm được tần suất thân issue thiếu từng mục trong v0.1 và v0.2 tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 91 đến 92.
- Bằng chứng còn thiếu: Chưa có số liệu nào cho thấy mục nào trong các mục đề xuất trên thực sự được Builder đọc và dùng khi chạy headless.

## Quyết định 3: Phép đếm cảnh báo số dòng trừ những file nào?

- Hiện trạng: Checklist duyệt BRIEF hỏi phạm vi tách được thành 3 đến 6 issue dưới khoảng 300 dòng mỗi issue tại [new-game](../../skills/new-game.md) dòng 46.
- Hiện trạng: Quy trình chia issue ghi cỡ khoảng dưới 300 dòng thay đổi cho mỗi issue tiếp theo tại [plan-issues](../../skills/plan-issues.md) dòng 10.
- Hiện trạng: Charter Builder ghi phạm vi khoảng dưới 300 dòng thay đổi trong `games/<slug>/` và `pnpm-lock.yaml` tại [builder](../../bots/builder.md) dòng 16.
- Hiện trạng: Thành phần issue nhỏ trong factory hiện hành ghi mỗi PR dưới khoảng 300 dòng đổi tại [factory](../factory.md) dòng 34.
- Hiện trạng: Chưa tài liệu nào trong bốn chỗ trên định nghĩa phép đếm là additions, deletions hay tổng hai thứ, cũng chưa nêu file nào được trừ.
- Hiện trạng: Trần 250 dòng mỗi file đã miễn riêng `games/*/src/data/**` tại luật chung của repo được dẫn trong [plan v0.3](../archive/versions/v0.3/plan.md) dòng 112.
- Bằng chứng archive đã đếm: PR #46 của v0.2 thay đổi +605/-249 dòng, tức 854 dòng cộng lại và gấp đôi mốc khoảng 300 dòng tại [incidents v0.2](../archive/versions/v0.2/logs/incidents.md) dòng 13.
- Bằng chứng archive đã đếm: Bốn PR issue của v0.3 là PR #93 +429/-53, PR #94 +353/-16, PR #96 +442/-52 và PR #97 +85/-3 theo `github.json` đã lưu tại [github.json v0.3](../archive/versions/v0.3/logs/github.json) dòng 555 đến 569.
- Bằng chứng archive đã đếm: Ba trong bốn PR issue của v0.3 có additions lớn hơn 300 và tổng dòng đổi cũng lớn hơn 300 theo lượt intake tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 104.
- Đề xuất của brief: ADR nên định nghĩa phép đếm là additions cộng deletions trên diff của PR, chỉ tính trong `games/<slug>/`.
- Đề xuất của brief: Phép đếm nên trừ `pnpm-lock.yaml` ở gốc repo khi PR mang theo file này và trừ `games/<slug>/src/data/**` vì dữ liệu tĩnh đã được miễn trần 250 dòng.
- Đề xuất của brief: File nhị phân như ảnh và âm thanh đóng gói sẵn không tạo dòng chữ nên mặc nhiên không vào phép đếm và không cần ghi thành ngoại lệ đếm dòng.
- Đề xuất của brief: `e2e/gameplay.spec.ts`, `src/i18n.ts` và mã scene vẫn tính vào phép đếm vì đây là phần việc thật của Builder.
- Phương án thay thế: Chỉ đếm additions như con số lớn trên trang PR, không cộng deletions.
- Phương án thay thế: Đếm mọi file trong PR không trừ file nào, kể cả lockfile và dữ liệu tĩnh.
- Phương án thay thế: Bỏ hẳn phép đếm dòng và chỉ dùng lát dọc một mục tiêu cộng hợp đồng kiểm được đóng băng theo phương án A của lượt intake tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 251.
- Bằng chứng còn thiếu: `github.json` của v0.3 chỉ lưu additions, deletions và changed_files ở cấp PR chứ không theo từng file nên chưa tính lại được bốn PR đó dưới phép trừ đề xuất nếu không dựng lại diff từ các SHA đã lưu.
- Bằng chứng còn thiếu: Archive v0.1 và v0.2 không lưu kích thước PR theo additions, deletions, changed_files và commits cho mọi issue tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 285.

## Quyết định 4: Ngưỡng cảnh báo số dòng là bao nhiêu và ràng buộc ở mức nào?

- Hiện trạng: Mốc khoảng 300 dòng xuất hiện ở checklist duyệt BRIEF, quy trình chia issue, charter Builder và bảng thành phần của factory tại [new-game](../../skills/new-game.md) dòng 46.
- Hiện trạng: Lượt intake kết luận số dòng chỉ nên giữ làm cảnh báo để hỏi lại khi vượt xa, không nên là điều kiện qua hay trượt tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 258.
- Bằng chứng archive đã đếm: PR #46 vượt gấp đôi mốc 300 dòng nhưng Reviewer vẫn chấp nhận vì việc 1 dựng khung đầu tiên tại [incidents v0.2](../archive/versions/v0.2/logs/incidents.md) dòng 13.
- Bằng chứng archive đã đếm: PR #97 nhỏ nhất của v0.3 với +85/-3 là PR duy nhất qua APPROVED lần đầu trong bốn PR issue tại [report paper-kite](../archive/versions/v0.3/report-paper-kite.md) dòng 34 đến 37.
- Bằng chứng archive đã đếm: Hai PR #93 và #96 có additions thuộc nhóm lớn nhất nhưng số vòng sửa khác nhau là một và hai lần CHANGES_REQUESTED nên số dòng không tự phân xử vòng sửa trong mẫu bốn PR tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 106 đến 107.
- Bằng chứng archive đã đếm: Tỉ lệ qua Reviewer lần đầu của ba game lần lượt là 5/6 ở v0.1, 2/4 ở v0.2 và 1/4 ở v0.3 theo ba report đã lưu tại [report tap-dot](../archive/versions/v0.1/report-tap-dot.md) dòng 14.
- Đề xuất của brief: ADR nên giữ khoảng 300 dòng theo phép đếm ở Quyết định 3 làm cảnh báo mềm cho mọi issue.
- Đề xuất của brief: Vượt cảnh báo thì Chief hoặc Reviewer hỏi lại để tách việc nhỏ hơn hoặc ghi lý do ôm việc vào thân issue hay thân PR, chứ không chặn cứng bằng số dòng.
- Đề xuất của brief: Vượt gấp đôi cảnh báo, tức hơn khoảng 600 dòng theo phép đếm ở Quyết định 3, thì lý do phải được ghi tường minh và riêng với issue khung chơi đầu phải theo Quyết định 6.
- Phương án thay thế: Chặn cứng mọi PR vượt 300 dòng theo phép đếm ở Quyết định 3.
- Phương án thay thế: Nâng cảnh báo lên khoảng 500 dòng vì ba trong bốn PR của v0.3 đã vượt 300 dòng mà vẫn gộp được.
- Phương án thay thế: Xóa mốc dòng khỏi mọi tài liệu và chỉ cảnh báo theo số file chạm và số quyết định ngầm như phương án B của lượt intake tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 252.
- Bằng chứng còn thiếu: Chưa có benchmark chạy cùng bộ việc trên hai ngưỡng 300 dòng và 500 dòng nên chưa ngưỡng nào chứng minh được là tối ưu cho model hiện tại tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 288.
- Bằng chứng còn thiếu: Mẫu bốn PR của v0.3 quá nhỏ và nhiễu bởi model, hạ tầng và độ khó từng việc nên chưa suy được quan hệ nhân quả giữa dòng và vòng sửa.

## Quyết định 5: Checklist độ rõ gồm phần nào máy kiểm được và phần nào do Chief, Reviewer và người kiểm?

- Hiện trạng: Bằng chứng điền xong BRIEF hiện nay là đếm `TODO` trong BRIEF bằng không tại [new-game](../../skills/new-game.md) dòng 26.
- Hiện trạng: Checklist duyệt BRIEF gồm năm câu hỏi về vòng chơi và điều khiển ở ba khung, kiểm bằng `game.advance(ms)` và `DebugState.game`, tham số test qua `E2EConfig`, phạm vi 3 đến 6 issue dưới khoảng 300 dòng và nội dung 13+ cùng giấy phép asset tại [new-game](../../skills/new-game.md) dòng 43 đến 47.
- Hiện trạng: Chief chỉ chạy ở bốn điểm cần phán đoán gồm lập BRIEF, chia issue, phát hành và xử lý leo thang tại [chief](../../bots/chief.md) dòng 16 đến 20.
- Hiện trạng: Người vận hành duyệt BRIEF bằng cách trả lời `ok` hoặc yêu cầu sửa trước khi chia issue tại [new-game](../../skills/new-game.md) dòng 50.
- Bằng chứng archive đã đếm: Nhóm T1 có 5 incident cho thấy tiêu chí đúng chữ nhưng sai điều kiện đo vẫn lọt qua cổng hiện tại, gồm cả trường hợp test chỉ đọc `moves` tại [incidents v0.2](../archive/versions/v0.2/logs/incidents.md) dòng 17.
- Bằng chứng archive đã đếm: Vùng va chạm lớn hơn hình vẽ mà CI không bắt được ở v0.3 cho thấy phần hình học phải do Reviewer và người nhìn ảnh phán đoán chứ máy đếm cấu trúc không thấy tại [incidents v0.3](../archive/versions/v0.3/logs/incidents.md) dòng 11.
- Đề xuất của brief: Phần máy tất định nên kiểm đếm `TODO` bằng không, trường bắt buộc không trống, đủ các cột và mục mới ở Quyết định 1 và 2, tối đa năm tiêu chí, mỗi issue trích một đến hai dòng tiêu chí, tên test tồn tại trong BRIEF, phụ thuộc phân giải được và không vòng, phạm vi chỉ trong `games/<slug>/` và ngoài phạm vi khác rỗng.
- Đề xuất của brief: Phần máy kiểm sai một mục cấu trúc được thì chặn tạo hoặc giao issue theo mức một của lượt intake tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 264.
- Đề xuất của brief: Phần do Chief kiểm lúc lập BRIEF và chia issue gồm bối cảnh người chơi và điều khiển có thật hay không, điều kiện đại diện có đo đúng lỗi thật như máy bận và cả ba khung hay không, trường hợp âm và biên có đủ hay không, hình học và thời điểm tính điểm có khóa đủ chưa và bất biến có mâu thuẫn nhau không.
- Đề xuất của brief: Phần do người vận hành kiểm gồm ý tưởng mơ hồ, IP bên thứ ba, giấy phép asset, duyệt BRIEF, xác nhận ngoại lệ issue khung đầu và các điểm rủi ro cao như lưu dữ liệu, va chạm, tốc độ mặc định và bố cục ba khung.
- Đề xuất của brief: Phần do Reviewer kiểm ở tầng PR gồm kết quả quan sát được trên màn hình có khớp tiêu chí hay chỉ khớp trường debug, ảnh ba khung có lộ che khuất hoặc lệch hình học không, và khi tiêu chí tự nó sai thì đăng `DIAGNOSIS:` kèm hướng sửa thay vì chỉ trả FAIL.
- Phương án thay thế: Cho một lượt agent khác chấm rubric độ rõ và chặn giao việc khi tổng điểm thấp, không chia phần máy và phần người như đề xuất trên.
- Phương án thay thế: Giữ checklist năm câu hỏi hiện tại do người đọc bằng mắt và không xây thêm kiểm cấu trúc bằng máy.
- Bằng chứng còn thiếu: Chưa script nào trong repo kiểm đủ cột, mục, trích dẫn tiêu chí hay phụ thuộc không vòng cho BRIEF và thân issue, nên mức một ở trên là việc phải dựng chứ không phải cổng đã có.
- Bằng chứng còn thiếu: Nghiên cứu intake ghi mô hình dự đoán độ sẵn sàng của issue chỉ đạt precision 69,1% và recall 77,4% nên chấm bằng model không đủ làm cổng duy nhất tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 237.

## Quyết định 6: Ngoại lệ cho issue khung chơi đầu ôm nhiều việc nền được ghi ra sao?

- Hiện trạng: Issue 1 luôn là khung chơi được gồm menu, vòng chơi cốt lõi, thắng hoặc thua và chơi lại kèm test nghiệm thu đầu tiên tại [plan-issues](../../skills/plan-issues.md) dòng 9.
- Hiện trạng: Mốc dưới 300 dòng chỉ được ghi cho mỗi issue tiếp theo gắn với một đến hai tiêu chí tại [plan-issues](../../skills/plan-issues.md) dòng 10.
- Hiện trạng: Mẫu thân issue gộp khung chơi được thành một mô tả chung cho issue 1 thay vì liệt kê từng hành vi kèm test riêng tại [plan-issues](../../skills/plan-issues.md) dòng 29.
- Bằng chứng archive đã đếm: Nhóm T3 về issue đầu ôm phá mẫu hoặc vượt mốc cỡ việc có 2 incident tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 79.
- Bằng chứng archive đã đếm: Builder xóa ba test khi thay game mẫu ở v0.1 và analysis kết luận template đặt bẫy cho việc đầu tiên tại [analysis v0.1](../archive/versions/v0.1/analysis.md) dòng 19 và dòng 161 đến 175.
- Bằng chứng archive đã đếm: PR #46 của v0.2 là việc một dựng khung đầu tiên với +605/-249 dòng và được Reviewer chấp nhận tại [incidents v0.2](../archive/versions/v0.2/logs/incidents.md) dòng 13.
- Bằng chứng archive đã đếm: Issue #89 của v0.3 ôm menu, diều bay và rơi, thua và chơi lại trong một khung chơi được với PR #93 là +429/-53 dòng tại [report paper-kite](../archive/versions/v0.3/report-paper-kite.md) dòng 24.
- Đề xuất của brief: ADR nên cho phép issue khung đầu ôm các hành vi nền nhưng bắt ghi rõ nhãn ngoại lệ khung chơi đầu ngay đầu thân issue.
- Đề xuất của brief: Thân issue khung đầu nên liệt kê từng hành vi nền gồm menu, vào vòng chơi, điều khiển cốt lõi, thắng hoặc thua và chơi lại, mỗi hành vi kèm tên test riêng thay vì một dòng mô tả gộp.
- Đề xuất của brief: Thân issue khung đầu nên ghi lý do không tách nhỏ hơn được, là chưa có vòng chơi để gắn các tiêu chí sau, kèm phép đếm dòng theo Quyết định 3 và ngưỡng ở Quyết định 4.
- Đề xuất của brief: Ngoại lệ này không áp cho issue thứ hai trở đi và không cho phép xóa test cũ mà không có test thay tương ứng theo từng hành vi đã liệt kê.
- Phương án thay thế: Tách issue 1 thành hai issue con lần lượt là dựng vỏ và menu rồi dựng vòng chơi cốt lõi có phụ thuộc rõ ràng.
- Phương án thay thế: Giữ nguyên quy định hiện tại mà không ghi nhãn ngoại lệ, để issue đầu mặc nhiên không bị mốc dòng ràng buộc.
- Bằng chứng còn thiếu: Kế hoạch v0.3 ghi việc thử chia hai đến ba mốc chơi được bị hoãn sang vòng sau để giữ nhịp khoảng bốn issue làm biến kiểm soát tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 86.
- Bằng chứng còn thiếu: Chưa có lượt nào chạy cùng một game khung đầu theo cả hai cách gộp và tách để so vòng sửa và phút người.

## Quyết định 7: Lỗi chia việc lặp lại qua hai game mở sửa mẫu bằng cơ chế nào?

- Hiện trạng: Vòng R&D quy định sự cố lặp lại qua hai vòng mở một câu hỏi mới trong `questions.md` thay vì thêm một luật vá tại [README của vòng](../README.md) dòng 128.
- Hiện trạng: Chỉ quyết định đổi cách factory chạy mà khó đảo ngược hoặc đổi luồng, vai trò, cổng hay cách đo mới mở ADR, còn lựa chọn nhỏ hơn là một dòng trong `plan.md` hoặc README của phần code liên quan tại [README của vòng](../README.md) dòng 147 đến 149.
- Hiện trạng: Chief phải dừng hỏi người khi cần sửa `templates/`, `packages/`, `tools/` hoặc `.github/` tại [chief](../../bots/chief.md) dòng 26.
- Hiện trạng: Builder không sửa ngoài `games/<slug>/` và `pnpm-lock.yaml` tại [builder](../../bots/builder.md) dòng 31.
- Bằng chứng archive đã đếm: Lượt intake gắn nhãn 12 trên 35 incident có yếu tố lập kế hoạch hoặc chia việc góp phần theo cách đếm của lượt đó tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 72.
- Bằng chứng archive đã đếm: Nhóm T1 về tiêu chí sai điều kiện đo lặp ở cả ba game gồm `tap-dot` ở v0.1, `color-slide` ở v0.2 và `paper-kite` ở v0.3 tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 77.
- Bằng chứng archive đã đếm: Nhóm T2 về phụ thuộc và đường chuyển trạng thái cũng lặp ở `color-slide` với ba incident riêng trong cùng một game tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 78.
- Bằng chứng archive đã đếm: Tiền lệ đã chạy là template đặt bẫy việc đầu tiên ở v0.1 được sửa ở template và contract sang v0.2 theo quyết định A6 tại [analysis v0.1](../archive/versions/v0.1/analysis.md) dòng 171 đến 175.
- Đề xuất của brief: ADR nên định nghĩa kích hoạt là cùng một nhóm lỗi chia việc xuất hiện ở hai game khác nhau, có incident kèm dòng hoặc PR kèm SHA dẫn chứng cho từng game.
- Đề xuất của brief: Khi kích hoạt xảy ra thì mở một việc sửa mẫu riêng nằm ngoài PR của từng game, gồm sửa mẫu BRIEF hoặc thân issue trong `templates/game-shell/BRIEF.md` và các skill liên quan, kèm ví dụ đã điền và ghi rõ game nào sẽ đo lại.
- Đề xuất của brief: Việc sửa mẫu thuộc phạm vi phải hỏi người vận hành theo charter Chief và chỉ thành ADR khi nó đổi luồng, cổng hay cách đo theo ngưỡng của vòng R&D, còn lại ghi một dòng trong kế hoạch của phần liên quan.
- Đề xuất của brief: Không sửa mẫu lặng lẽ trong PR của một game và không thêm luật vá chỉ cho một game khi lỗi chưa lặp qua game thứ hai.
- Phương án thay thế: Sửa mẫu ngay sau lần xuất hiện đầu tiên ở một game để học nhanh nhất có thể.
- Phương án thay thế: Chờ lỗi lặp ở ba game mới mở sửa mẫu để tránh sửa quá sớm theo một mẫu duy nhất.
- Phương án thay thế: Mọi lần sửa mẫu đều bắt buộc thành một ADR riêng bất kể quy mô thay đổi.
- Bằng chứng còn thiếu: Archive chưa có sổ gắn nhóm lỗi thống nhất cho từng incident giữa các game nên việc đếm ở trên là gắn nhãn lại của lượt intake chứ không phải nhãn nguyên nhân do người vận hành gắn tại thời điểm xảy ra tại [intake-issue-decomposition](intake-issue-decomposition.md) dòng 290.
- Bằng chứng còn thiếu: Chưa định nghĩa nào trong repo phân biệt cùng một lỗi với cùng một họ lỗi, ví dụ tiêu chí sai tải máy và tiêu chí thiếu kiểm hình học có được tính là một nhóm T1 hay hai nhóm riêng hay không.

## Thứ tự chốt đề xuất khi grill

1. Chốt cấu trúc mẫu BRIEF ở Quyết định 1 trước vì thân issue trích nguyên văn từ BRIEF.
2. Chốt cấu trúc thân issue ở Quyết định 2 ngay sau BRIEF vì các mục mới phải khớp tên cột với BRIEF.
3. Chốt phép đếm ở Quyết định 3 trước ngưỡng ở Quyết định 4 vì ngưỡng chỉ có nghĩa khi định nghĩa phép đếm đã xong.
4. Chốt ngưỡng cảnh báo ở Quyết định 4 cùng Quyết định 3 vì ngoại lệ khung đầu ở Quyết định 6 cần tham chiếu cả hai.
5. Chốt phân vai checklist ở Quyết định 5 sau khi cấu trúc ở Quyết định 1 và 2 đã khóa vì máy chỉ kiểm được thứ đã có tên trong mẫu.
6. Chốt ngoại lệ khung chơi đầu ở Quyết định 6 sau ngưỡng cảnh báo vì ngoại lệ này ghi theo phép đếm và ngưỡng vừa chốt.
7. Chốt cơ chế sửa mẫu ở Quyết định 7 sau cùng vì cơ chế này quyết định cách các quyết định trên được thay đổi khi bằng chứng mới đến.
