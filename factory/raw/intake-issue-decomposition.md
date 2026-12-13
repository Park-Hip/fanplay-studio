# Intake và chia issue cho một agent chạy một mình

Ngày: 2026-12-12. Trạng thái: hoàn thành lượt nghiên cứu cho ticket 09; chờ người vận hành quyết định thước cỡ issue và cổng độ rõ trước khi build intake mới.

## Câu hỏi của lượt

Câu hỏi: Mẫu BRIEF và giới hạn cỡ issue hiện tại có làm ra việc một agent làm một mình được không, lỗi thường nằm ở chia việc hay ở model, và intake phải đổi gì trước khi build?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md), vì ADR-002 thu hẹp MausBot thành mặt planning và đòi mỗi thành phần trên đường MVP có ADR riêng sau spike.
Hạn giờ: 2 giờ cho lượt rà soát này.
Điều kiện dừng: Đủ bốn góc ngoài đã đọc toàn văn, bảng lỗi chia việc từ archive v0.1 đến v0.3 đếm được theo nhóm, bảng thước cỡ issue đo được hoặc ghi rõ thiếu dữ liệu, và hết giờ thì dừng kể cả khi chưa có benchmark theo model.

## Cách thu

Lượt này gọi Skill tool với id `tinyfish-websearch` trước mọi tìm kiếm ngoài.
TinyFish `search` chạy trước `fetch_content` cho cả bốn góc ngoài.
Chỉ nguồn đã đọc toàn văn qua `fetch_content` mới vào mục bằng chứng ngoài cấp B.
Snippet kết quả tìm kiếm chỉ dùng làm đầu mối và không tính là bằng chứng.
Phần trong repo là bằng chứng cấp A từ mẫu BRIEF, charter Chief, skills, incidents, analysis, report và `github.json` đã lưu trong repo.
Số đếm trong lượt này là tính tay từ các bảng incidents và report đã dẫn đường dẫn kèm dòng.
Lượt này không chạy agent thật tốn phí.
Lượt này không sửa file nào ngoài file findings này.

## Đọc nhanh

Mục này là tổng hợp của lượt này và không dùng làm bằng chứng.
Mẫu BRIEF hiện tại đã gần với một việc một agent làm một mình ở khâu tiêu chí kiểm được, nhưng chưa đủ ở khâu điều kiện đại diện, kết quả nhìn thấy, bất biến giữ qua các issue và lệnh dừng khi mơ hồ.
Giới hạn khoảng dưới 300 dòng đang là cảm tính mềm vì không định nghĩa phép đếm, từng bị vượt gấp đôi và vẫn bị vượt ở ba trong bốn PR của v0.3.
Lỗi có yếu tố chia việc hoặc đặt tiêu chí góp phần xuất hiện trong 12 trên 35 incidents của archive theo cách gắn nhãn của lượt này.
Lỗi do model viết code là nguyên nhân trực tiếp của các vòng sửa ở phần lớn issue đầu ở v0.3, nhưng các vòng đó thường cũng lộ chỗ tiêu chí chưa khóa hình học, thời điểm tính điểm hoặc điều kiện chạy mẫu.
Thước mạnh nhất trong các phương án dưới đây là lát dọc một mục tiêu cộng hợp đồng kiểm được đóng băng, chứ không phải số dòng.
Điều kiện đủ rõ để giao headless là issue ghi đủ mục tiêu, kết quả mong đợi, điều kiện đại diện, cách kiểm kể cả trường hợp âm, phạm vi và ngoài phạm vi, bất biến từ issue trước, phụ thuộc đã phân giải bằng máy và dấu hiệu dừng hỏi.

## Bằng chứng trong repo

### Mẫu BRIEF và cổng duyệt hiện tại

Nguồn: [Mẫu BRIEF của game-shell](../../templates/game-shell/BRIEF.md), cấp bằng chứng A.
Mẫu cấm Builder tự bịa phần còn trống và bắt đăng `BLOCKED:` hỏi lại nếu thiếu (../../templates/game-shell/BRIEF.md).
Mục lưu game bắt ghi trường dữ liệu lưu qua `kit.save` và khi nào ghi (../../templates/game-shell/BRIEF.md).
Mỗi dòng tiêu chí phải thành một test trong `e2e/gameplay.spec.ts` hoặc một mục kiểm tra bằng mắt có ảnh chụp (../../templates/game-shell/BRIEF.md).
Bảng năm cột ghi hành động, kết quả mong đợi, kiểm bằng và kiểm được thế nào (../../templates/game-shell/BRIEF.md).
Mẫu chưa có cột riêng cho điều kiện đại diện, kết quả nhìn thấy trên màn hình, bất biến giữ nguyên và tín hiệu dừng khi mơ hồ.
Quy trình `new-game` giới hạn tối đa năm tiêu chí riêng của game (../../skills/new-game.md).
Cột kiểm được thế nào phải ghi trường đọc qua `DebugState.game`, bước `game.advance(ms)` nếu có yếu tố thời gian và tham số đọc qua `e2eNumber` hoặc `e2eBoolean` hoặc `e2eString` nếu cần (../../skills/new-game.md).
Bằng chứng điền xong là đếm `TODO` trong BRIEF bằng không (../../skills/new-game.md).
Checklist duyệt hỏi vòng chơi không quá 30 giây và chơi được ở dọc, ngang, vuông (../../skills/new-game.md).
Checklist duyệt hỏi tiêu chí có thời gian kiểm được bằng `game.advance(ms)` và trường `DebugState.game` (../../skills/new-game.md).
Checklist duyệt hỏi phạm vi tách được thành 3 đến 6 issue dưới khoảng 300 dòng mỗi issue (../../skills/new-game.md).
Ví dụ đã điền ở Color Slide cho thấy cột kiểm được thế nào có thể ghi cả chuỗi bàn cờ, `par` trong dữ liệu màn và cách test phát lại lời giải (../../games/color-slide/BRIEF.md).

### Charter Chief và quy trình chia issue hiện tại

Nguồn: [Charter Chief](../../bots/chief.md), cấp bằng chứng A.
Chief chỉ chạy ở bốn điểm cần phán đoán gồm lập BRIEF, chia issue, phát hành và xử lý leo thang (../../bots/chief.md).
Chief dừng hỏi người khi ý tưởng mơ hồ, vướng IP bên thứ ba, chưa rõ giấy phép asset hoặc vượt khung Phaser 2D ngoại tuyến (../../bots/chief.md).
Quy trình `plan-issues` đặt đầu ra là 3 đến 6 issue theo thứ tự phụ thuộc (../../skills/plan-issues.md).
Issue 1 luôn là khung chơi được kèm test nghiệm thu đầu tiên (../../skills/plan-issues.md).
Mỗi issue tiếp theo gắn với một đến hai tiêu chí của BRIEF kèm trường `DebugState` hoặc hook ở cột kiểm được thế nào (../../skills/plan-issues.md).
Quy trình ghi cỡ khoảng dưới 300 dòng thay đổi và luôn có bằng chứng kiểm được (../../skills/plan-issues.md).
Hai issue chạm cùng file thì issue sau ghi phụ thuộc để bộ điều phối mở khóa đúng thứ tự (../../skills/plan-issues.md).
Thân issue bắt gồm game, phụ thuộc, tiêu chí trích nguyên văn dòng năm cột, bằng chứng test, phạm vi, gợi ý file và ngoài phạm vi (../../skills/plan-issues.md).
Mẫu issue sửa test chập chờn đã bắt buộc có mục điều kiện tái hiện và bằng chứng chạy đúng điều kiện tải với `--retries=0` (../../skills/plan-issues.md).
Mẫu issue sửa test chập chờn cũng bắt buộc `verify` ba lần liên tiếp đều PASS (../../skills/plan-issues.md).
Chỗ thiếu so với cách đóng gói việc chạy một lần ở ngoài là issue chưa bắt buộc ghi công cụ được dùng, định dạng đầu ra của lượt chạy, điều kiện tiên quyết để không hành động và danh sách bất biến từ issue trước phải giữ.

### Archive v0.1 đến v0.3: bảng lỗi chia việc đếm được

Nguồn: [Incidents v0.1](../archive/versions/v0.1/logs/incidents.md), [incidents v0.2](../archive/versions/v0.2/logs/incidents.md) và [incidents v0.3](../archive/versions/v0.3/logs/incidents.md), cấp bằng chứng A.
Tổng số incidents trong ba file là 35, gồm 16 ở v0.1, 15 ở v0.2 và 4 ở v0.3.
Cách đếm của lượt này gắn một incident vào nhóm khi incidents, analysis hoặc review ghi rõ yếu tố đặt tiêu chí, chia việc, phụ thuộc, giao việc hoặc cỡ việc góp phần gây trượt.
Một incident có thể vào hai nhóm nên tổng theo nhóm lớn hơn số incident duy nhất.
Số incident duy nhất có yếu tố lập kế hoạch hoặc chia việc góp phần là 12 trên 35 theo cách gắn nhãn của lượt này.
Ba game có tổng cộng 12 issue kế hoạch và 2 issue phát sinh ở v0.1.

| Nhóm lỗi chia việc | Số đếm được | Bằng chứng kèm dòng |
| --- | --- | --- |
| T1. Tiêu chí đặt sai điều kiện đo hoặc thiếu kiểm chứng hành vi thật | 5 incident | v0.1 S4 cho test chờ ván 30 giây với timeout 30 giây (../archive/versions/v0.1/logs/incidents.md); v0.1 S12 cho issue yêu cầu `--workers=1` trong khi lỗi chỉ lộ khi máy bận (../archive/versions/v0.1/logs/incidents.md); v0.2 S7 cho test chỉ đọc `moves` trong debug state nên không bắt chữ sai trên màn thắng (../archive/versions/v0.2/logs/incidents.md); v0.3 S1 cho test cộng điểm chỉ kiểm tọa độ ngang nên HUD che diều ở khung vuông vẫn xanh (../archive/versions/v0.3/logs/incidents.md); v0.3 S3 cho vùng va chạm lớn hơn hình vẽ mà CI không bắt (../archive/versions/v0.3/logs/incidents.md) |
| T2. Ghi nhầm phụ thuộc, giao việc sai cờ hoặc thiếu đường chuyển trạng thái | 3 incident | v0.2 S1 ghi phụ thuộc của bốn issue thành #1 đến #3 thay vì #42 đến #44 (../archive/versions/v0.2/logs/incidents.md); v0.2 S13 giao issue #44 bằng `coordinate_bots` với `rework: false` nên bị từ chối (../archive/versions/v0.2/logs/incidents.md); v0.2 S14 cho thân PR chỉ có đường dẫn tạm và `factory next` không có đường tự sửa mà trả thẳng leo thang (../archive/versions/v0.2/logs/incidents.md) |
| T3. Issue đầu ôm phá mẫu hoặc vượt mốc cỡ việc | 2 incident | v0.1 S3 ghi Builder xóa ba test khi thay game mẫu và analysis kết luận template đặt bẫy cho việc đầu tiên (../archive/versions/v0.1/analysis.md); v0.2 S3 ghi PR #46 thay đổi +605/-249 dòng, gấp đôi mốc khoảng 300 dòng (../archive/versions/v0.2/logs/incidents.md) |
| T4. Issue phát sinh vì khâu kiểm chứng chưa gói trong kế hoạch ban đầu | 2 issue phát sinh | v0.1 S10 ghi test lưu tiến độ trượt rồi mở việc 5 để sửa riêng (../archive/versions/v0.1/logs/incidents.md); v0.1 có 4 issue kế hoạch và 2 issue phát sinh trong tổng số 6 issue (../archive/versions/v0.1/report-tap-dot.md) |

Phân tích v0.1 gọi trường hợp `--workers=1` là tiêu chí sai nên bằng chứng sai (../archive/versions/v0.1/analysis.md).
Phân tích v0.1 ghi Builder chạy đúng tiêu chí đó qua 480 lượt nhưng `verify` trên commit vẫn trượt (../archive/versions/v0.1/analysis.md).
Phân tích v0.1 ghi nguyên nhân là lỗi chỉ xảy ra khi máy bận còn `--workers=1` làm máy rảnh nhất có thể (../archive/versions/v0.1/analysis.md).
Phân tích v0.2 ghi việc phát sinh vì test chập chờn giảm từ 2 ở v0.1 xuống 0 ở v0.2 sau khi thêm thời gian tất định (../archive/versions/v0.2/plan.md).
Kế hoạch v0.3 ghi thử chia hai đến ba mốc chơi được bị hoãn sang vòng sau để giữ nhịp khoảng bốn issue làm biến kiểm soát (../archive/versions/v0.3/plan.md).

### Archive: thước cỡ issue đo được

Nguồn: [Report Tap Dot](../archive/versions/v0.1/report-tap-dot.md), [report Color Slide](../archive/versions/v0.2/report-color-slide.md), [report Paper Kite](../archive/versions/v0.3/report-paper-kite.md) và [github.json của v0.3](../archive/versions/v0.3/logs/github.json), cấp bằng chứng A.
Archive chỉ lưu đủ kích thước PR dạng additions, deletions, changed_files và commits cho bốn PR issue của v0.3 trong `github.json`.
Archive v0.1 và v0.2 không lưu bảng kích thước PR tương đương cho mọi issue nên lượt này không suy đoán các ô thiếu.
Điểm kích thước lẻ còn lưu được là PR #46 của v0.2 và một mốc nhắc tới issue đầu của Tap Dot trong log v0.2.

| Game | Số issue và vòng qua Reviewer lần đầu | Kích thước PR đo được trong repo | Thiếu dữ liệu |
| --- | --- | --- | --- |
| `tap-dot` v0.1 | 6 issue gồm 4 kế hoạch và 2 phát sinh; qua Reviewer lần đầu 5/6 (../archive/versions/v0.1/report-tap-dot.md) | Issue đầu được nhắc là +123 dòng trong log v0.2 (../archive/versions/v0.2/logs/chat.md) | Không có additions, deletions và changed_files cho sáu PR issue trong report v0.1 |
| `tap-dot` v0.1 theo issue | Issue #4 bị Reviewer trả lại một lần với hai lượt chấm; năm issue còn lại qua lần đầu theo bảng PR (../archive/versions/v0.1/report-tap-dot.md) | Không có kích thước cho issue #5, #6, #7, #15 và #17 | Không suy đoán kích thước các PR còn thiếu |
| `color-slide` v0.2 | 4 issue kế hoạch, 0 phát sinh; qua Reviewer lần đầu 2/4 (../archive/versions/v0.2/report-color-slide.md) | PR #46 là +605/-249 dòng (../archive/versions/v0.2/logs/incidents.md); toàn game khoảng 1.000 dòng thay đổi so với template và tổng 2.408 dòng (../archive/versions/v0.2/analysis.md) | Không có kích thước cho PR #50, #54 và #55 trong report v0.2 |
| `color-slide` v0.2 theo issue | Issue #43 bị trả hai lần và issue #44 bị BLOCKED hai lần; issue #45 qua lần đầu trong 21 phút (../archive/versions/v0.2/report-color-slide.md) | Không có kích thước PR cho issue #43, #44 và #45 | Thời gian từng issue bị nhiễu bởi CPU steal và lỗi công cụ nên không dùng làm thước cỡ thuần |
| `paper-kite` v0.3 | 4 issue kế hoạch, 0 phát sinh; qua Reviewer lần đầu 1/4 (../archive/versions/v0.3/report-paper-kite.md) | PR #93 +429/-53, 10 files, 2 commits (../archive/versions/v0.3/logs/github.json) | Đủ dữ liệu cho bốn PR issue trong `github.json` |
| `paper-kite` v0.3 theo issue | PR #93 có hai reviews; PR #94 có ba reviews; PR #96 có ba reviews; PR #97 có một review APPROVED lần đầu | PR #94 +353/-16, 8 files, 3 commits (../archive/versions/v0.3/logs/github.json); PR #96 +442/-52, 5 files, 3 commits (../archive/versions/v0.3/logs/github.json); PR #97 +85/-3, 5 files, 1 commit (../archive/versions/v0.3/logs/github.json) | Số reviews đếm từ mảng reviews trong `github.json` của lượt này |

Ba trong bốn PR issue của v0.3 có additions lớn hơn 300 và tổng dòng đổi lớn hơn 300.
PR issue nhỏ nhất của v0.3 là PR #97 với +85/-3 và qua APPROVED lần đầu.
Hai PR #93 và #96 có additions thuộc nhóm lớn nhất nhưng số vòng sửa khác nhau là một và hai lần CHANGES_REQUESTED.
Số dòng vì vậy không tự nó phân xử được vòng sửa trong mẫu bốn PR này.
Issue #92 của v0.3 ôm hai tiêu chí BRIEF gồm điểm cao nhất, en/vi và ảnh ba tỉ lệ nhưng vẫn qua lần đầu với PR nhỏ nhất (../archive/versions/v0.3/report-paper-kite.md).
Issue #89 của v0.3 ôm menu, bay/rơi, thua và chơi lại trong một khung chơi được nên là ngoại lệ issue đầu chứ không phải một lát hẹp thuần (../archive/versions/v0.3/report-paper-kite.md).

### Tách lỗi do model viết code khỏi lỗi do chia việc sai

Nguồn: [Incidents v0.1 đến v0.3](../archive/versions/v0.3/logs/incidents.md) và mảng reviews trong [github.json v0.3](../archive/versions/v0.3/logs/github.json), cấp bằng chứng A.
Lượt này gắn nhãn model là chính khi review chỉ ra code, test hoặc bố cục sai so với tiêu chí đã ghi khá rõ và không thấy lỗi hạ tầng chen vào vòng đó.
Các vòng ở v0.3 không nằm hết trong file incidents nên lượt này tách bằng chứng review khỏi đếm incidents ở bảng trên.

| Loại chính theo lượt này | Số đếm được | Ví dụ kèm dòng |
| --- | --- | --- |
| Model viết code sai trong incidents, có yếu tố tiêu chí hoặc công cụ góp phần | 5 incident | v0.1 S3 Builder xóa ba test (../archive/versions/v0.1/logs/incidents.md); v0.2 S7 truyền `values.total` thay vì `values.moves` (../archive/versions/v0.2/logs/incidents.md); v0.2 S14 gửi đường dẫn tạm thay thân PR (../archive/versions/v0.2/logs/incidents.md); v0.3 S1 HUD che diều ở khung vuông (../archive/versions/v0.3/logs/incidents.md); v0.3 S3 vùng va chạm lớn hơn hình vẽ (../archive/versions/v0.3/logs/incidents.md) |
| Model viết code hoặc test sai trong review v0.3 ngoài danh sách incidents | 3 vòng review | PR #93 xử thua theo tâm diều thay vì hình diều chạm mép; PR #94 cộng điểm khi tâm dây tới tâm diều dù tiêu chí yêu cầu qua khe; PR #96 bỏ hook `gapSize` và dùng `startSpeed: 600` không chứng minh ván mặc định dưới 30 giây |
| Chia việc sai hoặc đặt tiêu chí sai được ghi trực tiếp trong analysis | 2 quyết định gốc đã đặt tên | v0.1 A6 kết luận template đặt bẫy cho việc đầu tiên (../archive/versions/v0.1/analysis.md); v0.1 A7 kết luận tiêu chí sai nên bằng chứng sai (../archive/versions/v0.1/analysis.md) |
| Hạ tầng hoặc công cụ chen vào vòng sửa nên không quy cho model hay cỡ issue | Nhiều vòng ở v0.2 | v0.2 có 181,1 phút đứng im và CPU steal tới 73,8% trong khi chạy 31 lượt full E2E (../archive/versions/v0.2/analysis.md) |

Kết luận tách riêng của lượt này là lỗi model là nguyên nhân trực tiếp của hầu hết vòng CHANGES_REQUESTED ở v0.3.
Kết luận tách riêng của lượt này cũng là mọi incident lỗi code kể tên ở bảng trên đều có thêm một yếu tố đầu vào, template, test hoặc đường sửa góp phần.
Archive không gắn nhãn nguyên nhân chính cho từng incident nên không có tỉ lệ phần trăm tin cậy để nói lỗi thường nằm ở model hay ở chia việc trên toàn hệ.
Bằng chứng đếm được chỉ khẳng định cả hai phía cùng xuất hiện và phía chia việc thường nằm ở chỗ tiêu chí chưa khóa điều kiện đo, hình học, thời điểm hoặc bất biến giữ qua issue.

## Bằng chứng ngoài

### Anthropic, lead agent chia việc thành subagent

Nguồn: [How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system), Jeremy Hadfield và cộng sự, Anthropic, 2025-06-13, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish `fetch_content`.
Lead agent phân rã truy vấn thành subtask và mô tả cho subagent.
Mỗi subagent cần một mục tiêu, một định dạng đầu ra, hướng dẫn về công cụ và nguồn được dùng, cùng biên trách nhiệm rõ ràng.
Thiếu mô tả chi tiết làm agent trùng việc, bỏ sót khoảng trống hoặc không tìm được thông tin cần thiết.
Chỉ thị ngắn như nghiên cứu thiếu hụt chất bán dẫn từng làm subagent hiểu sai phạm vi và làm trùng tìm kiếm của nhau.
Bài đặt luật tỉ lệ công sức theo độ phức tạp truy vấn, gồm một agent với ba đến mười tool call cho việc tìm sự thật đơn giản.
Bài báo cáo hệ đa agent đánh bại agent đơn 90,2% trên bộ thử nghiên cứu nội bộ của họ.
Bài báo cáo hệ đa agent dùng khoảng mười lăm lần token so với chat trong dữ liệu của họ.
Điều kiện không hợp đa agent là lĩnh vực cần mọi agent chia sẻ cùng ngữ cảnh hoặc có nhiều phụ thuộc lẫn nhau.
Bài nói phần lớn việc viết code có ít phần song song thật hơn nghiên cứu và agent chưa giỏi điều phối giao việc cho nhau theo thời gian thực.
Áp vào Fanplay Studio thì một issue game chạm cùng scene, cùng save và cùng hook kiểm thử là việc phụ thuộc chặt nên hợp một Builder chạy tuyến tính hơn là nhiều thợ song song.

> Each subagent needs an objective, an output format, guidance on the tools and sources to use, and clear task boundaries.

> most coding tasks involve fewer truly parallelizable tasks than research

### Cognition, một luồng tuyến tính duy nhất và nén ngữ cảnh

Nguồn: [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents), Walden Yan, Cognition, 2025-06-12, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish `fetch_content`.
Ví dụ trung tâm của bài là chia việc làm game Flappy Bird cho hai subagent rồi ghép hai phần lệch phong cách và hành vi.
Nguyên tắc một là chia sẻ ngữ cảnh và toàn bộ vết làm việc chứ không chỉ tin nhắn rời.
Nguyên tắc hai là mỗi hành động mang quyết định ngầm và quyết định xung đột tạo kết quả tệ.
Cách đơn giản nhất tuân theo hai nguyên tắc là một agent chạy tuyến tính duy nhất với ngữ cảnh liên tục.
Bài cảnh báo việc rất lớn có nhiều phần phụ làm tràn cửa sổ ngữ cảnh.
Với việc dài thật sự, bài đề xuất một model riêng nén lịch sử hành động và hội thoại thành chi tiết, sự kiện và quyết định chính.
Bài nói nén ngữ cảnh khó làm đúng và vẫn chạm giới hạn dù làm tốt.
Áp vào cỡ việc cho một agent chạy một mình thì giới hạn đúng không nằm ở số dòng mà nằm ở số quyết định ngầm phải giữ nhất quán trong một cửa sổ ngữ cảnh.
Một issue chạm cùng lúc va chạm, tốc độ, lưu điểm và hiển thị ba khung tạo nhiều quyết định ngầm nên dễ trượt dù số dòng không lớn.

> Share context, and share full agent traces, not just individual messages

> Actions carry implicit decisions, and conflicting decisions carry bad results

### Stripe Minions, đóng gói một việc chạy một lần

Nguồn: [Minions Part 1](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents), Alistair Gray, Stripe, 2026-02-09, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish `fetch_content`.
Một lượt Minion điển hình bắt đầu từ một tin Slack và kết thúc bằng một PR qua CI chờ người duyệt mà không có tương tác ở giữa.
Minion được dựng để làm xong việc trong một lượt chạy không người giám sát.
CI chạy tối đa hai vòng sau khi đã sửa mọi thứ có thể ở máy cục bộ.
Phần hai mô tả blueprint là workflow viết bằng code gồm nút chạy code tất định và nút agent cho một việc hẹp như implement task hoặc fix CI failures.
Blueprint giúp quyết định nhỏ đoán trước được không nằm trong tay agent.
Áp vào Fanplay Studio thì intake là chỗ biến tin nhắn ý tưởng mơ hồ thành một việc hẹp có đầu ra PR và bằng chứng, còn các bước cơ học như phân giải phụ thuộc và đếm TODO nên là code tất định.

> A typical minion run starts in a Slack message and ends in a pull request which passes CI and is ready for human review, with no interaction in between.

> we only have at most two rounds of CI

Nguồn: [Minions Part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2), Alistair Gray, Stripe, 2026-02-19, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish `fetch_content`.

### Spotify Honk, hỏi lại để dựng prompt rồi mới giao nền

Nguồn: [Spotify Honk Part 1](https://engineering.atspotify.com/2025/11/spotifys-background-coding-agent-part-1), Spotify Engineering, 2025-11, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish `fetch_content`.
Người dùng Spotify nói chuyện trước với một interactive agent giúp thu thập thông tin về việc cần làm.
Tương tác đó tạo thành một prompt rồi mới được giao cho coding agent chạy nền để sinh PR.
Vòng tự chế đầu của Spotify gồm prompt, danh sách file trong phạm vi và điều kiện xong khi test qua hoặc vượt giới hạn mười lượt trong một session và ba lần retry session.
Vòng đó chạy tốt với thay đổi nhỏ như sửa manifest hoặc đổi một cờ cấu hình.
Vòng đó nhanh thành rối với thay đổi nhiều file vì chọn phạm vi file quá rộng làm tràn ngữ cảnh và quá hẹp làm thiếu thông tin.
Vòng đó cũng hết lượt và quên việc gốc khi thay đổi lan qua nhiều điểm gọi.

> They first talk to an interactive agent that helps to gather information about the task at hand.

> The task is complete once the tests are passed or limits are exceeded (10 turns per session, three session retries total).

Nguồn: [Spotify Honk Part 2](https://engineering.atspotify.com/2025/11/context-engineering-background-coding-agents-part-2), Spotify Engineering, 2025-11, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish `fetch_content`.
Spotify nêu hai phản mẫu là prompt quá chung khiến agent phải đoán ý và prompt quá chi tiết dễ vỡ khi gặp trường hợp ngoài dự kiến.
Bài khuyên nêu điều kiện tiên quyết và khi nào không hành động.
Bài khuyên dùng ví dụ code cụ thể để neo đầu ra.
Bài khuyên định nghĩa trạng thái cuối mong muốn, lý tưởng là dạng test để agent lặp dựa trên một mục tiêu kiểm chứng được.
Bài khuyên làm một thay đổi mỗi lần vì gộp nhiều thay đổi vào một prompt dễ làm cạn ngữ cảnh hoặc cho kết quả dở dang.
Bài khuyên hỏi lại agent sau session xem prompt thiếu gì để sửa các prompt sau.
Áp vào intake của Fanplay Studio thì khâu Chief trong chat planning là nơi hỏi lại để dựng issue, còn Builder headless chỉ nhận issue đã có trạng thái cuối dạng test và điều kiện dừng rõ.

> Do one change at a time.

> Define the desired end state, ideally in the form of tests.

### GitHub Copilot, issue đủ rõ để giao cho coding agent

Nguồn: [Best practices for using Copilot to work on tasks](https://docs.github.com/en/copilot/using-github-copilot/coding-agent/best-practices-for-using-copilot-to-work-on-tasks), GitHub Docs, không ghi ngày đọc tại chỗ, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish `fetch_content`.
GitHub nói Copilot cho kết quả tốt hơn khi được giao việc rõ và có phạm vi hẹp.
Một việc lý tưởng gồm mô tả rõ vấn đề cần giải quyết, tiêu chí chấp nhận đầy đủ về nghiệm tốt trông như thế nào và hướng dẫn file nào cần đổi.
GitHub khuyên nghĩ về issue gán cho Copilot như một prompt.
GitHub xếp việc mơ hồ vào nhóm nên tự làm thay vì gán cho agent gồm yêu cầu mơ hồ, việc mở và việc phải tự dò trong bất định để tìm lời giải.
GitHub cũng xếp việc phức tạp và phạm vi rộng, cần hiểu phụ thuộc và code cũ vào nhóm không nên gán ngay.
Áp vào Fanplay Studio thì cổng trước giao headless phải chặn việc mơ hồ và việc rộng thay vì để Builder tự đoán trong lúc chạy tốn phí.

> Copilot provides better results when assigned clear, well-scoped tasks.

> Tasks lacking clear definition: tasks with ambiguous requirements, open-ended tasks, tasks that require working through uncertainty to find a solution

### Nghiên cứu mức sẵn sàng của issue cho Copilot

Nguồn: [What Makes a GitHub Issue Ready for Copilot](https://arxiv.org/html/2512.21426v1), Mohammed Sayagh, arXiv 2512.21426, 2025-12-24, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish `fetch_content`.
Bài dựng ba mươi hai tiêu chí chi tiết để đo chất lượng issue cho AI agent.
Các PR được merged thường đến từ issue ngắn hơn, có phạm vi tốt, có hướng dẫn rõ về artifact liên quan và có hướng dẫn cách triển khai.
Issue nhắc hoàn cảnh ngoài như cấu hình, thiết lập ngữ cảnh, phụ thuộc ngoài hoặc API ngoài gắn với tỉ lệ merged thấp hơn.
Mô hình dự đoán trong bài đạt median AUC 72%, precision 69,1% và recall 77,4% nên chỉ nên dùng làm tín hiệu sàng lọc chứ không làm cổng duy nhất.
Áp vào Fanplay Studio thì một cổng chấm độ rõ bằng ba mươi hai tiêu chí máy học là quá nặng cho intake game nhỏ, nhưng nhóm dấu hiệu ngắn, tự chứa, có hướng dẫn triển khai và tách bước quản lý được là đủ để dựng checklist ngắn.

> issues that are well scoped, self-contained, avoid ambiguities, provide clear guidance on the relevant artifacts related to the issue, offer implementation guidance, and break down a task into manageable steps are associated with a higher merge rate

## Phương án

Mục này là tổng hợp của lượt này.
Mục này không có dòng `Nguồn:` và không được dùng làm bằng chứng.

### Ba thước cỡ issue thay thế cho cảm tính số dòng

| Phương án | Cách đo và giao việc | Bằng chứng ủng hộ | Bằng chứng phản đối |
| --- | --- | --- | --- |
| A. Lát dọc một mục tiêu cộng hợp đồng kiểm được đóng băng | Một issue gồm một lát dọc thấy được, một đến hai dòng tiêu chí, tên test chính, điều kiện đại diện, trường hợp âm hoặc biên, file phạm vi và bất biến từ issue trước phải giữ | Spotify khuyên một thay đổi mỗi lần và trạng thái cuối dạng test; GitHub yêu cầu mô tả rõ, tiêu chí chấp nhận đầy đủ và file cần đổi; v0.3 PR #97 nhỏ và qua lần đầu dù ôm nhiều tiêu chí hình thức | Chưa có benchmark theo model cho số lát hoặc số khẳng định tối ưu; issue khung chơi đầu vẫn là một lát gồm nhiều hành vi nên cần ngoại lệ có ghi rõ hoặc tách nhỏ hơn hiện tại |
| B. Ngân sách quyết định ngầm và rủi ro ngữ cảnh | Đo số file chạm, số chuyển trạng thái mới, số thay đổi hình học hoặc lưu dữ liệu, số điểm phải nhìn ở ba khung và ngân sách lượt sửa tối đa trước khi dừng hỏi | Cognition nói mỗi hành động mang quyết định ngầm và xung đột quyết định tạo kết quả tệ; Anthropic nói việc nhiều phụ thuộc và cần cùng ngữ cảnh không hợp song song; Spotify báo vòng một lần rối khi thay đổi lan nhiều file và hết lượt | Phải ước lượng thủ công trước khi chạy nên dễ chủ quan; archive v0.3 không lưu số quyết định ngầm theo issue để hiệu chỉnh ngưỡng |
| C. Mốc chơi được hai đến ba mốc mỗi game thay vì bốn đến sáu issue | Đo theo mốc người chơi thấy tiến triển và qua được một vòng lặp ngắn, còn issue con chỉ là bước trong mốc | Kế hoạch v0.3 đã ghi việc thử chia hai đến ba mốc chơi được bị hoãn để đo riêng (../archive/versions/v0.3/plan.md); phân tích v0.2 nói mốc dưới 300 dòng ép PR nhỏ tốn vòng điều phối (../archive/versions/v0.2/analysis.md) | Đổi đơn vị đo giữa các phiên bản làm mất so sánh trực tiếp theo issue; mốc to hơn có thể giấu nhiều quyết định ngầm và lặp lại lỗi của issue khung đầu |
| D. Giữ số dòng làm cảnh báo mềm chứ không làm thước chính | Đếm additions cộng deletions trong `games/<slug>` và báo khi vượt khoảng 300 hoặc khi issue đầu vượt gấp đôi kèm lý do | Số dòng đo được bằng máy và bắt được PR #46 vượt gấp đôi mốc (../archive/versions/v0.2/logs/incidents.md) | v0.3 có ba PR vượt mốc nhưng vòng sửa không tăng đơn điệu theo dòng; issue nhỏ nhất lại ôm nhiều tiêu chí nhất mà vẫn qua lần đầu |

Phương án mạnh nhất của lượt này là A.
Lý do chọn A là bằng chứng ngoài và dữ liệu trong repo cùng chĩa vào trạng thái cuối kiểm được, phạm vi hẹp và một thay đổi mỗi lần.
Số dòng chỉ nên giữ làm cảnh báo để hỏi lại khi vượt xa, không nên là điều kiện qua hay trượt.

### Ba mức cổng kiểm độ rõ trước khi giao headless

| Mức cổng | Việc kiểm | Ai chạy | Ngưỡng chặn |
| --- | --- | --- | --- |
| Mức 1. Máy tất định cấu trúc | Đếm TODO bằng không; đủ năm cột; mỗi issue trích một đến hai dòng tiêu chí; tên test tồn tại trong BRIEF; phụ thuộc phân giải được và không vòng; phạm vi chỉ trong `games/<slug>`; ngoài phạm vi khác rỗng | Script trong `factory` chạy trước khi tạo issue | Chặn tạo hoặc giao issue khi sai một mục máy kiểm được |
| Mức 2. Agent chấm rubric bằng ngữ cảnh mới | Chấm mục tiêu, đầu ra, công cụ và file, biên trách nhiệm, điều kiện tiên quyết, điều kiện đại diện, trường hợp âm, kết quả nhìn thấy và bất biến giữ qua issue theo thang ngắn | Reviewer hoặc một lượt chấm riêng bằng model khác Builder và không đọc thread làm việc của intake | Chặn và trả về planning khi còn mơ hồ về hành vi, điều kiện đo hoặc hình học, kể cả khi tổng điểm trung bình đạt |
| Mức 3. Người duyệt điểm mơ hồ hoặc rủi ro cao | Người trả lời câu hỏi mơ hồ trong chat planning; duyệt BRIEF nhanh; xác nhận ngoại lệ issue đầu có nhiều hành vi; xem thử test khung hoặc ảnh mẫu khi tiêu chí là hiển thị | Người vận hành trong luồng `[<slug>]` | Chỉ hỏi người khi mức hai còn cờ mơ hồ hoặc issue chạm lưu dữ liệu, va chạm, tốc độ mặc định hoặc bố cục ba khung |

Mức một rẻ và tất định nên là cổng bắt buộc.
Mức hai có ích để bắt mơ hồ nhưng không được thay cổng máy vì nghiên cứu arXiv cho độ chính xác dự đoán chưa đủ cao để làm quyết định duy nhất.
Mức ba giữ vai trò hỏi đáp thật của planning theo ADR-002 và không đưa người vào đường chuyển trạng thái cơ học.

### Intake phải đổi gì trước khi build

BRIEF mẫu cần thêm dòng điều kiện đại diện cho mỗi tiêu chí có thời gian, tốc độ, va chạm hoặc bố cục.
BRIEF mẫu cần tách kết quả nhìn thấy trên màn hình khỏi trường debug để test không chỉ đọc số nội bộ.
Mỗi issue cần thêm bất biến từ BRIEF và issue trước phải tiếp tục đúng sau PR này.
Mỗi issue cần thêm điều kiện không hành động và dấu hiệu dừng hỏi khi gặp mơ hồ ngoài dự kiến.
Quy trình chia issue cần phân giải số phụ thuộc bằng máy thay vì để Chief tự gõ số issue.
Việc giao Builder cần sinh cờ giao việc bằng code thay vì để model tự chọn cờ.
Số dòng nên đổi tên thành cảnh báo cỡ việc và ghi rõ phép đếm additions cộng deletions trong `games/<slug>` nếu còn dùng.
Issue đầu cần được phép là khung chơi được nhiều hành vi nhưng phải liệt kê từng hành vi và test tương ứng thay vì một dòng gộp.

## Chỗ thiếu dữ liệu

Archive v0.1 và v0.2 không lưu kích thước PR theo additions, deletions, changed_files và commits cho mọi issue.
Archive v0.3 chỉ có bốn incidents và ghi chưa có bằng chứng để điền số lỗi lọt playtest theo KPI-3 (../archive/versions/v0.3/logs/incidents.md).
Archive v0.3 ghi mười lăm hoạt động công cụ báo lỗi không tương đương mười lăm lỗi sản phẩm (../archive/versions/v0.3/logs/incidents.md).
Không có benchmark cùng bộ việc chạy lặp trên hai thước cỡ issue nên lượt này không khẳng định ngưỡng tối ưu cho model hiện tại.
Không có dữ liệu về số file chạm dự kiến lúc chia issue để đối chiếu với số file chạm thật lúc mở PR ngoài v0.3.
Không có nhãn nguyên nhân chính do người vận hành gắn tại thời điểm incident nên phân loại model và chia việc ở trên là gắn nhãn lại của lượt này.
