# Đo phút người, lỗi lọt và chi phí

Ngày: 2026-12-12. Trạng thái: báo cáo rà soát cho spike S03 của v0.5, chưa sửa code đo và chưa đo trên game MVP.

Câu hỏi: Q-001 (đo factory) Phút người theo từng gate, lỗi lọt theo mức chặn chơi và chi phí token cộng Actions được đo bằng lệnh nào từ GitHub và artifact với thao tác ghi tay tối thiểu, sao cho số đo không bị méo vì tự khai sau?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) và spike S03 trong [kế hoạch v0.5](../versions/v0.5/plan.md).
Hạn giờ: 2 giờ.
Điều kiện dừng: đủ bằng chứng ủng hộ và phản đối cho ba phương án bắt phút người, thiết kế sổ lỗi lọt theo mức chặn chơi, cách cộng chi phí Actions vào chi phí token, và kết luận archive cũ khôi phục được phút người tới mức nào.

## Đọc nhanh

- Lệnh `pnpm factory report` đã đo được thời gian đồng hồ, thời gian bot hoạt động, độ trễ bàn giao, khoảng đứng im, thời gian từng issue và token theo bot, nhưng chưa có bất kỳ trường phút người nào.
- Chi phí USD trong `report` là quy đổi từ token theo bảng giá cứng trong code, tách rõ nguồn `reported`, `estimated` và `fallback`, và chưa cộng một phút Actions nào.
- JSON của blueprint chỉ giữ `usages` nguyên văn chưa chuẩn hóa, `totalDurationMs` của riêng lượt agent và số lượt gọi agent cùng số lượt verify, không giữ mốc bắt đầu hay kết thúc của từng pha.
- Archive ba game cũ khôi phục được số lượt chạm của người, thời gian chờ ở gate và thời gian bot chạy, nhưng không khôi phục được thời gian người thật sự ngồi làm trong từng khoảng chờ.
- Tự khai thời điểm cuối lượt đã bị nghiên cứu RCT của METR cho thấy lệch lớn so với thời gian đo bằng bản ghi màn hình, nên số phút người tự khai sau không được dùng làm số đo chính thức.
- Thiết kế chốt đề xuất là timestamp sự kiện GitHub làm xương sống bắt buộc, cộng một dòng xác nhận số phút ngay tại lúc đóng gate, và bác bỏ phương án người tự bấm giờ tay làm cách đo chính.

## Cách thu

- Lượt này đọc code thật của `report`, `blueprint`, `blueprint-executor`, `export-log`, `verify` và `verify-session` trong `tools/factory/src/` và đối chiếu từng số đo với file đã sinh trong archive.
- Lượt này phân tích lại `usage.jsonl`, `spans.jsonl`, `chat.md`, `incidents.md`, file báo cáo và snapshot `github.json` của ba game cũ bằng script đọc dữ liệu thô tại máy.
- Lượt này dùng TinyFish search trước để tìm nguồn ngoài rồi dùng TinyFish fetch_content đọc toàn văn từng URL được trích, không dùng snippet tìm kiếm làm bằng chứng.
- Mục tổng hợp và đề xuất ở cuối file là của lượt nghiên cứu này và không mang dòng `Nguồn:` nên không được dùng làm bằng chứng ngoài.

## Bề mặt đo hiện có

Phần này là phát hiện cấp A từ code và dữ liệu trong repo.

### Lệnh report đo thời gian, token và USD từ đâu

- Lệnh nằm ở `tools/factory/src/cli.ts:336` với các cờ `--mausbot-log`, `--pause` lặp được và `--json`.
- Hàm `runReport` trong `tools/factory/src/report.ts:49` tải dữ liệu GitHub trước rồi mới tính số đo.
- Khi không truyền `--mausbot-log` thì trường `cost` bị đặt là `null` và báo cáo chỉ còn số đo từ GitHub tại `tools/factory/src/report.ts:53`.
- Khi truyền đường dẫn log MausBot thì `parseMausbotLog` chạy trước và kết quả của nó đưa ngược vào `computeGameMetrics` để tính lại thời gian bot hoạt động và khoảng đứng im tại `tools/factory/src/report.ts:57`.
- Dữ liệu GitHub được tải trong `tools/factory/src/report-github.ts:83` gồm issue gắn nhãn `game:<slug>`, PR vào nhánh `game/<slug>`, PR ship vào `main`, comment, review gốc chỉ cho PR việc, commit của PR việc và lượt chạy CI theo từng nhánh tại `tools/factory/src/report-github.ts:74`.
- Người dùng GitHub chỉ được giữ lại ở các trường tác giả và người merge như `user.login` và `merged_by` trong `tools/factory/src/report-types.ts:39` và `tools/factory/src/report-types.ts:51`, và không có phép tổng hợp nào theo người.
- Trường tóm tắt trong `tools/factory/src/report-types.ts:181` chỉ có thời gian đồng hồ, thời gian chủ động sau khi trừ tạm dừng, thời gian bot hoạt động, số phút tạm dừng, tổng thời gian từng issue, độ trễ bàn giao và khoảng đứng im, và không có trường phút người.
- Thời gian đồng hồ là khoảng từ sự kiện GitHub đầu tiên tới sự kiện GitHub cuối cùng trong `tools/factory/src/report-metrics.ts:198`.
- Thời gian chủ động bằng thời gian đồng hồ trừ phần chồng với các cửa sổ tạm dừng do người tự khai tại `tools/factory/src/report-metrics.ts:242`.
- Cửa sổ tạm dừng do người truyền tay bằng cờ `--pause` dạng `<start-iso>..<end-iso>|<lý do>` và được phân tích ở `tools/factory/src/report-timeline.ts:55`.
- Thời gian từng issue tính từ mốc bắt đầu hiệu lực tới lúc đóng issue tại `tools/factory/src/report-metrics.ts:139`, trong đó mốc bắt đầu là giá trị lớn nhất của lúc mở issue, lúc đóng issue phụ thuộc và mốc tuần tự trước đó, rồi lấy nhỏ hơn với commit hoặc PR sớm nhất của chính issue đó.
- Tổng phút CI trong báo cáo là tổng của `updated_at` trừ `run_started_at` chỉ trên các lượt đã hoàn thành tại `tools/factory/src/report-metrics.ts:219`.
- Tổng phút CI ở trên là thời gian tường của cả lượt chạy nên gồm cả khoảng chờ giữa các job và chưa làm tròn theo từng job, và chưa được quy ra tiền ở bất kỳ chỗ nào trong `report`.
- Khoảng đứng im là khoảng giữa hai sự kiện liên tiếp lớn hơn 5 phút và không nằm trong cửa sổ CI, cửa sổ lượt bot hay cửa sổ tạm dừng tại `tools/factory/src/report-timeline.ts:360`.
- Độ trễ bàn giao đo từ lúc CI hoặc review hoặc chẩn đoán hoàn tất tới đầu lượt bot kế tiếp khi có log lượt tại `tools/factory/src/report-timeline.ts:384`, và rơi xuống ước lượng giữa các sự kiện GitHub khi không có log lượt.
- Verdict của Reviewer được bóc từ dòng đầu tiên của comment có mẫu `VERDICT:` tại `tools/factory/src/report-timeline.ts:153`.
- Chẩn đoán được bóc từ comment có mẫu `DIAGNOSIS:` tại `tools/factory/src/report-timeline.ts:211`.
- Token được đọc từ từng dòng JSON của log MausBot gồm input chưa cache, input đã cache, cache creation và output trong `tools/factory/src/report-mausbot.ts:284`.
- Cửa sổ lượt bot được dựng từ `startedAt` và `endedAt` hoặc suy từ `durationMs` gắn vào một mốc neo tại `tools/factory/src/report-mausbot.ts:142`.
- Giai đoạn của một lượt được lấy từ trường `phase` hoặc `stage` có sẵn, hoặc suy từ mốc thời gian so với cửa sổ issue, và rơi về nhãn chưa phân loại khi không suy được tại `tools/factory/src/report-mausbot.ts:336`.
- USD lấy từ trường `costUsd` có sẵn trong log và mang nhãn `reported` khi log không ghi nguồn khác tại `tools/factory/src/report-mausbot.ts:320`.
- Lượt thiếu `costUsd` bị tăng bộ đếm `nullCostTurns` và được quy đổi bằng bảng giá cứng `KNOWN_RATES` trong `tools/factory/src/report-mausbot.ts:21`.
- Bảng giá cứng gán nhãn `estimated` khi tên model khớp một họ đã biết và gán nhãn `fallback` theo vai bot khi model lạ hoặc thiếu tại `tools/factory/src/report-mausbot.ts:68`.
- Báo cáo tách tổng USD thành ba nhóm `reported`, `estimated` và `fallback` và ghi rõ hai nhóm ước tính chỉ là quy đổi tham khảo tại `tools/factory/src/report-format.ts:243`.
- Cảnh báo được sinh khi còn lượt thiếu `costUsd` và nêu rõ số USD của các lượt đó không phải chi phí đã xác nhận từ engine tại `tools/factory/src/report-mausbot.ts:413`.
- Trang [factory hiện hành](../factory.md) ghi thẳng phút người là chưa đo được vì ba lượt chạy đều không ghi và lỗi lọt là chưa đo được vì chưa có danh sách kiểm cố định.

### Blueprint JSON và verify giữ usage cùng thời gian nào

- Kết quả của một lượt blueprint gồm trạng thái, pha dừng, slug, số issue, nhánh, nhánh gốc, SHA, URL PR, số PR, số lượt gọi agent, số lượt verify, mảng `usages`, `totalDurationMs`, danh sách vi phạm và danh sách file đã đổi trong `tools/factory/src/blueprint.ts:62`.
- Mỗi lần gọi agent trả về mã thoát, `subtype` tùy chọn, `usage` nguyên văn không có kiểu, `durationMs` tùy chọn và `sessionId` tùy chọn trong `tools/factory/src/blueprint.ts:4`.
- Executor thật tìm dòng kết quả JSON cuối trong đầu ra của CLI agent rồi lấy `usage`, `durationMs` và `sessionId` nguyên văn từ dòng đó tại `tools/factory/src/blueprint-executor.ts:130`.
- Model mặc định của executor thật là `deepseek/deepseek-v4.1-flash` tại `tools/factory/src/blueprint-executor.ts:14`.
- `totalDurationMs` chỉ cộng `durationMs` do agent tự báo ở từng lần gọi tại `tools/factory/src/blueprint.ts:228`.
- Kết quả blueprint không có trường mốc bắt đầu hay mốc kết thúc cho cả lượt hoặc cho từng pha agent, verify, commit, push và mở PR.
- Thời gian của pha verify không nằm trong kết quả blueprint ngoài số đếm `verifyAttempts`, vì executor verify chỉ trả về trạng thái đạt và bản nén tóm tắt đầu ra tại `tools/factory/src/blueprint-executor.ts:308`.
- Chưa có code nào chuẩn hóa trường `usage` của Command Code thành token input, token output và USD như bộ phân tích log MausBot đang làm, nên mảng `usages` của blueprint hiện chỉ lưu để đối chiếu nguyên văn.
- Lệnh blueprint in kết quả dưới dạng JSON khi truyền cờ `--json` tại `tools/factory/src/cli.ts:157`.
- Workflow blueprint gồm ba job nối tiếp là build bằng agent, verify trên cây sạch và mở PR tại `.github/workflows/blueprint.yml:28`.
- Cả ba job của workflow đều tải artifact bằng chứng lên với thời gian lưu giữ 7 ngày tại `.github/workflows/blueprint.yml:165`.
- Báo cáo verify gồm verdict, chế độ, lý do, game, `verifiedAt`, commit, cờ bẩn, `sourceHash`, `distHash`, danh sách bước kèm thời gian từng bước, bằng chứng ảnh, `runId` và đường dẫn log trong `tools/factory/src/verify.ts:17`.
- Mốc `verifiedAt` được đóng dấu lúc bắt đầu dựng báo cáo ở `tools/factory/src/verify.ts:226` nên là mốc bắt đầu lượt verify chứ không phải mốc kết thúc.
- Trạng thái của một phiên verify giữ `startedAt`, `updatedAt`, bước hiện tại, `lastOutputAt` và `workerPid` trong `tools/factory/src/verify-session.ts:18`.
- Phiên verify tự ghi lại trạng thái xuống đĩa ở mỗi bước và mỗi lần kết thúc tại `tools/factory/src/verify-session.ts:104`.

### Export-log giữ timestamp nào

- Lệnh export-log đọc các file `usage.jsonl` trong thư mục `usage` của MausBot, các file span trong thư mục con `spans` và bảng `messages` trong SQLite tại `tools/factory/src/export-log.ts:194`.
- Lệnh lọc theo `threadId` và slug rồi chèn lại trường `role` đã suy từ tên bot hoặc vai tại `tools/factory/src/export-log.ts:250`.
- File usage đầu ra giữ nguyên các trường thời gian gốc của MausBot và chỉ che thông tin nhạy cảm tại `tools/factory/src/export-log.ts:257`.
- File span đầu ra chỉ cắt trường `detail` xuống tối đa 240 ký tự và giữ nguyên mốc bắt đầu cùng kết thúc của từng span tại `tools/factory/src/export-log.ts:281`.
- File chat đầu ra định dạng giờ của mỗi tin chỉ còn `HH:MM:SS` tại `tools/factory/src/export-log.ts:91`.
- Ngày của từng tin trong `chat.md` chỉ nằm ở tiêu đề mục theo ngày khi có nhiều ngày và có thể vắng mặt trong lượt chạy một ngày, nên `chat.md` một mình không mang mốc tuyệt đối cho từng tin.
- Đầu ra mặc định ghi xuống thư mục `.factory/logs` trong thư mục game tại `tools/factory/src/export-log.ts:189`.

### Ba game trong archive cho khôi phục tới đâu

- Thư mục archive giữ cho mỗi game một bộ gồm `usage.jsonl`, `spans.jsonl`, `chat.md`, `incidents.md` và một file báo cáo do `report` sinh tại `factory/archive/versions/v0.3/logs/README.md`.
- Riêng v0.3 còn giữ snapshot `github.json` gồm issue, PR và lượt CI với mốc `created_at`, `closed_at`, `merged_at`, `run_started_at` và `updated_at` tại `factory/archive/versions/v0.3/logs/github.json`.
- Kế hoạch v0.3 định nghĩa KPI-1 là phút người tách ba loại gồm gỡ kẹt, duyệt sản phẩm và sửa công cụ giữa lượt, nhưng quan sát áp cho v0.2 chỉ đếm được tin chat, thao tác GitHub và PR sửa công cụ chứ chưa ghi phút nào tại `factory/archive/versions/v0.3/plan.md:33`.
- Kế hoạch v0.3 định nghĩa KPI-3 là số lỗi người playtest tìm thấy theo checklist cố định gồm khởi chạy và hiển thị, điều khiển, vòng đời ván, lưu tiến độ và âm thanh, cùng ngôn ngữ `en` và `vi` tại `factory/archive/versions/v0.3/plan.md:53`.
- File incidents của v0.3 ghi thẳng là chưa có số phút can thiệp do người vận hành ghi nhận và cấm suy thời gian người từ thời lượng giữa các tin tại `factory/archive/versions/v0.3/logs/incidents.md:5`.
- File incidents của v0.3 cũng ghi thẳng là chưa có bằng chứng để điền số lỗi lọt playtest theo KPI-3 tại `factory/archive/versions/v0.3/logs/incidents.md:16`.
- File incidents của v0.1 tự khai là dựng lại sau ngày chạy từ log chat và case study tại `factory/archive/versions/v0.1/logs/incidents.md:5`.
- File incidents của v0.2 tự khai là dựng lại đầy đủ một ngày sau từ `chat.md`, `usage.jsonl`, `spans.jsonl` và GitHub tại `factory/archive/versions/v0.2/logs/incidents.md:5`.
- Khung incidents hiện hành trong [vòng R&D](../README.md) bắt mỗi sự cố khai mốc, ảnh hưởng gồm phút người và phút đứng im và lỗi lọt, nguyên nhân góp phần không đổ lỗi, cùng bảng việc tiếp theo có loại và số issue.
- Thư mục v0.4 hiện không có file `logs/incidents.md`, và [kế hoạch v0.4](../versions/v0.4/plan.md) mới chỉ đặt trước năm tiêu chí ghi sự cố gồm người can thiệp giữa lượt, lượt quá 90 phút, agent sửa test hoặc file ngoài phạm vi, phải sửa công cụ giữa loạt chạy và lượt báo đạt nhưng người kiểm thấy lỗi đã biết vẫn còn.
- Nhiều sự cố trong archive là lỗi lọt qua cổng Builder và CI nhưng bị Reviewer bắt trước khi merge, như HUD có thể che diều ở khung vuông dù CI xanh trong `factory/archive/versions/v0.3/logs/incidents.md:10` và vùng va chạm lớn hơn hình vẽ dù CI xanh ở cùng file tại dòng 12.
- File incidents của v0.3 ghi rõ hai ca trên là lỗi do Reviewer chẩn đoán chứ chưa phải lỗi do người tìm thấy sau khi duyệt.

#### Dựng lại đường timeline của paper-kite

Đoạn dưới dựng lại đúng một game cũ là `paper-kite` ở v0.3 từ `usage.jsonl`, `chat.md`, `github.json` và file báo cáo đã sinh cùng ngày.

| Đoạn | Có timestamp | Đoạn mù với phút người |
| --- | --- | --- |
| Người gửi ý tưởng và duyệt BRIEF | Tin đầu lúc 06:51:26Z trùng giây bắt đầu của lượt Chief, lượt Chief kết thúc lúc 06:52:19Z và tin `ok` của người lúc 06:53:44Z | Thời điểm người bắt đầu đọc BRIEF không có mốc, nên khoảng 85 giây giữa lúc Chief kết thúc và lúc người trả lời chỉ là chặn trên của việc đọc và trả lời nếu người ngồi canh liên tục |
| Chief mở bốn issue | Bốn issue có mốc tạo vào 06:53:58Z đến 06:54:03Z trong snapshot GitHub | Người đọc bản chia issue trong lượt Chief không để lại mốc bắt đầu hay kết thúc riêng |
| Người chuyển giao cho Builder ở issue 89 | Tin chuyển giao của người lúc 06:59:55Z trùng giây bắt đầu lượt Builder trong usage | Khoảng trống từ 06:54:17Z tới 06:59:55Z là thời gian chờ không phải thời gian chạm, và phần đọc đầu ra của Chief nằm lẫn trong khoảng chờ đó không tách được |
| Các lượt Builder và Reviewer của bốn issue | 24 trong 25 lượt usage có cặp `startedAt` và `endedAt`, 24 tin của người trong chat và mọi mốc mở, đóng, merge PR cùng lượt CI trong snapshot GitHub | Số phút người đọc diff, đọc ảnh bằng chứng và đọc nhật ký verify trước mỗi tin chuyển giao không có mốc riêng |
| Các vòng relay cho Reviewer | Khoảng từ lượt bot kết thúc tới tin người kế tiếp phần lớn nằm trong khoảng 0,1 đến 6,3 phút và khoảng đứng im dài nhất là 41,3 phút từ 08:53Z tới 09:34Z | Các khoảng ngắn chủ yếu là dán lại khối chuyển giao có sẵn nên không suy ra được thời gian nghĩ, và khoảng 41,3 phút là đứng im không phải công người |
| Chơi thử cuối và nộp Portal | PR ship 98 còn mở trong snapshot và không có sự kiện đóng gate cuối trong bộ log | Toàn bộ thời gian chơi thử trên máy và thao tác nộp Portal ngoài GitHub không có timestamp nào trong archive |
| Chi phí token và thời gian bot | Báo cáo v0.3 chốt thời gian đồng hồ 423,6 phút, thời gian bot hoạt động 340,9 phút và token theo bot với cảnh báo 10 trong 25 lượt thiếu `costUsd` | Giá USD của 10 lượt Builder là quy đổi ước tính theo bảng giá cứng chứ không phải số đo từ engine |

- Timeline trên cho thấy mốc chờ ở gate khôi phục rất tốt từ GitHub và usage, còn thời gian chạm thật của người chỉ bị chặn trên bởi khoảng trống trước tin người kế tiếp trong các đoạn người đang canh màn hình.
- Các đoạn người không canh màn hình như khoảng 41,3 phút và khoảng qua đêm ở các game cũ làm chặn trên vô dụng, vì toàn bộ khoảng trống bị tính nhầm thành công người nếu suy theo cách đó.
- Archive vì vậy đủ để suy trần số lượt chạm và trần thời gian chờ ở gate cho game đầu của MVP, nhưng không đủ để suy trần phút chạm thật mà không ghi rõ là suy yếu.
- Thiếu tín hiệu quyết định trong archive gồm mốc người bắt đầu đọc, mốc người kết thúc đọc, thời lượng chơi thử, thao tác ngoài GitHub và một trường phút người được ghi ngay tại gate.

## Bằng chứng ngoài

Mỗi mục dưới đây là một nguồn đã đọc toàn văn bằng TinyFish fetch_content trong lượt này và mang cấp B.

### Warp đo autonomy bằng chỉ số không chạm tay người trên PR đã merge

Nguồn: [Measure and improve a factory](https://docs.warp.dev/factories/measure-and-improve/) (cấp B).

- Warp định nghĩa autonomy trên dashboard là tỉ trọng PR đã merge của factory không cần người đẩy code trước khi merge.
- Warp tính việc mở PR là một lần đẩy code nên PR do người mở rồi factory sửa lại không được tính là tự chủ.
- Warp không tính comment, review, yêu cầu thay đổi và thao tác merge là lần đẩy code.
- Warp định nghĩa PR cycle time là thời gian trung vị từ lúc khởi động run tới lúc mở PR, qua review đầu và tới merge, kèm trung vị riêng cho từng stage.
- Warp định nghĩa cost per PR là chi phí trung vị của các PR mở trong khoảng chọn, cộng chi phí của các run con và chia đều trên các PR của run đó.
- Warp ghi rõ cost per PR là chỉ số để so sánh chứ không phải số tiền hóa đơn và có thể lệch do ước tính lịch sử cùng độ phủ thiếu của inference bên ngoài.

### Warp dashboard lặp lại định nghĩa autonomy theo lần đẩy code

Nguồn: [Factory dashboard](https://docs.warp.dev/factories/factory-dashboard/) (cấp B).

- Trang dashboard của Warp lặp lại đúng định nghĩa autonomy là tỉ trọng PR đã merge không cần người đẩy code trước khi merge.
- Trang này cũng định nghĩa PR cycle time bằng trung vị từ khởi động run tới merge kèm trung vị từng stage và lưu ý các trung vị theo stage không cộng lại thành tổng.
- Trang này cũng ghi cost per PR là ước tính chứ không phải tổng hóa đơn.

### Warp Talks nói về số lượt chạm của người trên mỗi PR

Nguồn: [Adapting for a world of software factories](https://warp.dev/blog/adapting-for-a-world-of-software-factories) (cấp B).

- Bài viết của Warp nói Warp đo số lượt chạm của người trên mỗi PR và kỳ vọng số này giảm theo thời gian.
- Bài viết đếm lượt chạm gồm prompt đầu tiên, việc cung cấp ngữ cảnh như bản mẫu, các vòng lặp với agent trên đặc tả, và lần người nhìn lại kèm có thể phải review code tay.
- Hai định nghĩa của Warp lệch nhau ở chỗ tài liệu dashboard đo tỉ trọng PR không chạm tay người còn bài viết đo số lượt chạm trung bình trên mỗi PR, nên cùng từ autonomy không mang cùng một số.
- Nhịp đo của Warp vì vậy chỉ dùng được khi chốt một định nghĩa và đóng băng nó cho mọi game, thay vì trộn số đếm lượt chạm với tỉ trọng không chạm.

### Anthropic chấm kết quả cuối và ghi token cùng độ trễ theo nhiệm vụ

Nguồn: [Demystifying evals for AI agents](https://www.anthropic.com/research/demystifying-evals-for-ai-agents) (cấp B).

- Anthropic định nghĩa outcome là trạng thái cuối trong môi trường vào cuối lượt chạy chứ không phải lời agent tự tuyên bố là đã xong.
- Anthropic khuyến nghị chấm outcome trước rồi mới chấm transcript khi cần, vì việc bắt đúng thứ tự từng bước gọi công cụ sẽ phạt cả cách làm hợp lệ mà người thiết kế không lường trước.
- Anthropic liệt kê phân tích transcript gồm số lượt và token usage là một loại grader dựa trên code có ưu điểm nhanh, rẻ, khách quan và tái lập được.
- Anthropic cho ví dụ một nhiệm vụ coding có grader tất định, grader theo rubric, phân tích tĩnh, kiểm tra trạng thái, kiểm tra lời gọi công cụ, cùng chỉ số theo dõi gồm số lượt, số lời gọi công cụ, tổng token và độ trễ từ token đầu tiên tới token cuối cùng.
- Anthropic nói khi đã có eval thì độ trễ, token usage, chi phí trên mỗi nhiệm vụ và tỉ lệ lỗi được theo dõi trên cùng một ngân hàng việc đóng băng.
- Anthropic khuyến nghị cho điểm từng phần để thấy chuỗi thành công liên tục thay vì chỉ có đạt và trượt nhị phân.
- Anthropic nói grader cần chống đường tắt và việc đọc transcript là bắt buộc để biết điểm số có đo đúng việc thật hay đang phạt nghiệm đúng.
- Anthropic xếp grader người là chuẩn vàng về chất lượng nhưng đắt và chậm, nên chỉ dùng tiết chế để hiệu chuẩn.

### Anthropic đo autonomy bằng nhật ký lượt chạy thay vì tự khai

Nguồn: [Measuring AI agent autonomy in practice](https://www.anthropic.com/research/measuring-agent-autonomy) (cấp B).

- Anthropic đo thời lượng một lượt là thời gian agent làm việc từ lúc bắt đầu tới lúc dừng vì xong việc, hỏi lại người hoặc bị người ngắt, tính trực tiếp từ nhật ký sản phẩm.
- Anthropic đo số lần người can thiệp trên một phiên từ nhật ký và báo cáo số này giảm từ 5,4 xuống 3,3 ở nhóm người dùng nội bộ trong cùng khoảng thời gian tỉ lệ thành công tăng.
- Anthropic tách việc người tự động duyệt khỏi việc người ngắt giữa chừng và thấy người có kinh nghiệm tăng cả hai hành vi vì chuyển từ duyệt từng bước sang canh và can thiệp khi cần.
- Anthropic tách các lần agent tự dừng để hỏi làm rõ khỏi các lần người ngắt và đếm riêng hai loại dừng này từ nhật ký.
- Anthropic cảnh báo thời lượng lượt là chỉ proxy không hoàn hảo vì độ khó việc, tốc độ model và thói quen người dùng cùng thay đổi theo thời gian.
- Anthropic kết luận việc giám sát hiệu quả không đòi duyệt từng hành động mà đòi người ở vị trí nhìn thấy việc đang diễn ra và can thiệp được đúng lúc.

### METR cho thấy tự khai tốc độ lệch ngược dấu với thời gian đo thật

Nguồn: [Measuring the Impact of Early 2025 AI on Experienced Open-Source Developer Productivity](https://metr.org/blog/2025-07-10-early-2025-ai-experienced-os-dev-study/) (cấp B).

- METR chạy thử nghiệm ngẫu nhiên có đối chứng trên 16 lập trình viên giàu kinh nghiệm với 246 việc thật trên kho mã của chính họ và chia ngẫu nhiên việc được dùng AI hay không.
- METR ghi màn hình của người làm để đo thời gian triển khai và thu thêm ước lượng tự khai của người làm về tốc độ của chính mình.
- METR đo được việc tốn thêm 19 phần trăm thời gian khi được dùng AI trong bối cảnh nghiên cứu đó.
- Người làm dự đoán AI sẽ làm nhanh hơn 24 phần trăm và sau khi làm xong vẫn tin rằng AI làm nhanh hơn 20 phần trăm, tức tự khai lệch ngược dấu với thời gian đo được.
- METR kết luận bằng chứng từ cảm nhận và tự khai tốc độ có thể rất không chính xác và cần đo bằng bản ghi hành vi thay vì hỏi lại người làm.
- Trang của METR tự gắn nhãn kết quả này là đã cũ và đã có dữ liệu mới hơn vào tháng 2 năm 2026, nên độ lớn 19 phần trăm không chuyển nguyên sang factory, còn bài học về độ lệch tự khai vẫn đứng.

### Scrum Alliance tách thời gian chờ, thời gian làm và thời gian đầu cuối

Nguồn: [Value Stream Mapping Guide](https://resources.scrumalliance.org/Article/value-stream-mapping-guide) (cấp B).

- Scrum Alliance định nghĩa cycle time là thời gian hoàn thành một đơn vị việc kể từ lúc có người thật sự bắt đầu việc đó.
- Scrum Alliance định nghĩa wait time là thời gian việc ngồi trong hàng chờ trước khi một bước bắt đầu.
- Scrum Alliance định nghĩa lead time là tổng thời gian từ lúc yêu cầu vào hệ thống tới lúc giao xong, gồm thời gian làm ở mọi bước cộng mọi thời gian chờ ở giữa.
- Scrum Alliance nói lead time thường dài hơn cycle time vì lead time chứa thời gian xếp hàng còn cycle time thì không.
- Scrum Alliance nói việc thường chỉ được chạm vào trong một phần nhỏ của lead time và các bước có thời gian chờ dài phía trước là chỗ phải nhìn đầu tiên.
- Bài học áp sang factory là ba số lead time, gate wait và touch time có ba câu hỏi khác nhau và không số nào thay được số còn lại.

### GitHub làm tròn phút Actions theo từng job và bán theo phút runner

Nguồn: [Actions runner pricing](https://docs.github.com/en/billing/reference/actions-runner-pricing) (cấp B).

- GitHub làm tròn phút và phần phút của mỗi job lên phút nguyên gần nhất.
- GitHub tính runner Linux 2 lõi tiêu chuẩn ở mức 0,006 USD mỗi phút trong bảng giá đã đọc toàn văn.
- GitHub ghi runner lớn hơn không miễn phí cho kho công khai nên trạng thái công khai của kho và hạn mức gồm sẵn quyết định phần tiền mặt thật phải trả.

### GitHub API timing cho phút tính tiền theo job nhưng đang báo đóng cửa

Nguồn: [REST API endpoints for workflow runs](https://docs.github.com/en/rest/actions/workflow-runs) (cấp B).

- GitHub mô tả endpoint timing là lấy số phút tính tiền và tổng thời gian chạy của một workflow run, tính theo từng hệ điều hành runner bằng mili giây và gồm cả các lần chạy lại job.
- GitHub ghi số của endpoint timing không gồm hệ số nhân cho runner macOS và Windows và không làm tròn lên phút nguyên.
- GitHub gắn cảnh báo endpoint này đang trong quá trình đóng cửa và trỏ tới thông báo thay thế, nên thiết kế lâu dài không dựa vào endpoint này làm nguồn duy nhất.
- Thời gian tường của cả workflow run trong danh sách run gồm khoảng xếp hàng chờ runner và khoảng chờ giữa các job nối tiếp, nên không dùng thay được phút tính tiền theo job mà không trừ các khoảng chờ đó.

## Phương án thiết kế

Mục này là đề xuất của lượt nghiên cứu và không phải bằng chứng.

### Ba cách bắt phút người ở gate

Ba gate đầu trong MVP là duyệt BRIEF kèm checklist, trả lời leo thang quyết định sản phẩm trong planning và duyệt PR phát hành vào `main`, cộng hai gate cuối là chơi thử và nộp Portal theo [kế hoạch v0.5](../versions/v0.5/plan.md).

Mọi lần người chạm ngoài các gate đã khai báo như gỡ kẹt hay sửa công cụ giữa lượt đều phải đếm thành chạm ngoài gate và gắn với một sự cố, thay vì biến mất trong tổng phút người.

#### Phương án A chỉ dùng timestamp sự kiện GitHub

- Cách làm là khai báo cho mỗi gate một sự kiện mở gate trên GitHub và một sự kiện đóng gate do người thực hiện, rồi lệnh `report` tính thời gian chờ ở gate và đếm số lượt chạm của người trên mỗi PR và mỗi game.
- Sự kiện mở gate là các mốc máy đọc được như nhãn sẵn sàng cho người, yêu cầu review được tạo, PR mở vào `main` hoặc comment leo thang có mẫu cố định.
- Sự kiện đóng gate là các mốc do người thực hiện như comment duyệt có mẫu cố định, review gốc được duyệt, thao tác merge, đóng nhãn gate hoặc comment xác nhận chơi thử.
- Bằng chứng ủng hộ thứ nhất là Warp đo autonomy và cycle time hoàn toàn từ sự kiện PR và lần đẩy code nên không cần người tự khai phút nào.
- Bằng chứng ủng hộ thứ hai là Anthropic đo lượt can thiệp và lượt tự dừng hỏi lại từ nhật ký sản phẩm nên số đếm sự kiện có thể tái lập bằng lệnh như các chỉ số handoff và idle gap `report` đã làm.
- Bằng chứng phản đối thứ nhất là khoảng giữa mở gate và đóng gate là thời gian chờ chứ không phải thời gian chạm, và Scrum Alliance tách rõ wait time khỏi thời gian làm thật.
- Bằng chứng phản đối thứ hai là người có thể đọc tài liệu và chơi thử ngoài GitHub trước khi bấm đóng gate, nên cách này mù hoàn toàn với công nằm ngoài GitHub trừ khi ép mọi đóng gate thành hành động trên GitHub kèm bằng chứng.
- Cách này vì vậy không tự nó trả lời phút người, dù nó là xương sống rẻ nhất và đáng tin duy nhất cho thời gian chờ ở gate và số lượt chạm.

#### Phương án B dùng timestamp kèm người xác nhận và sửa số phút tại gate

- Cách làm là mở gate bằng timestamp GitHub như phương án A, nhưng ngay lúc đóng gate người xác nhận hoặc sửa một số phút đã làm cho đúng gate đó trong một comment có mẫu máy đọc được.
- Số phút người khai được lưu nguyên văn cùng với thời gian chờ tính từ timestamp, và báo cáo in cả hai số cùng độ lệch giữa chúng thay vì ghi đè số này bằng số kia.
- Bằng chứng ủng hộ thứ nhất là cách này bắt được việc đọc BRIEF và chơi thử ngoài GitHub mà timestamp không nhìn thấy, với một thao tác duy nhất nằm ngay tại hành động đóng gate.
- Bằng chứng ủng hộ thứ hai là việc khai ngay tại gate tránh phải nhớ lại cuối ngày hay cuối game, và comment có mốc thời gian, tác giả cùng nội dung nằm vĩnh viễn trên GitHub để lệnh đối chiếu sau này.
- Bằng chứng phản đối thứ nhất là số phút vẫn là tự khai nên mang độ lệch đã đo ở nghiên cứu METR, trong đó người làm tin mình nhanh hơn 20 phần trăm trong khi đo thật chậm hơn 19 phần trăm ở bối cảnh đó.
- Bằng chứng phản đối thứ hai là trần phút người trong điều kiện MVP tạo động cơ khai thấp, nên số tự khai một mình không được dùng làm cổng đạt hay trượt mà không có kiểm chứng chéo.
- Bằng chứng phản đối thứ ba là khoảng chờ qua đêm neo xấu việc nhớ, vì người mở màn hình thấy khoảng chờ vài giờ sẽ dễ khai theo khoảng chờ thay vì thời gian chạm thật.
- Cách này chỉ giảm méo khi tách bạch khai báo với khoảng chờ, bắt khai ngay tại gate và công bố phân phối độ lệch như một chỉ số chất lượng đo lường.

#### Phương án C người tự bấm giờ tay cho từng phiên làm ở gate

- Cách làm là người vận hành bấm bắt đầu ghi giờ khi ngồi vào một gate, bấm dừng khi rời gate và lặp lại cho mỗi phiên rời rạc, rồi các khoảng ghi giờ được cộng thành phút người theo gate.
- Bằng chứng ủng hộ duy nhất là cách này tiến gần nhất tới định nghĩa thời gian chạm thật và bắt được việc làm ngắt quãng nhiều phiên trên cùng một gate.
- Bằng chứng phản đối thứ nhất là cách này đặt gánh nặng ghi nhớ lên một người duy nhất và một gate quên bấm giờ sẽ cho dữ liệu thiếu không phân biệt được với không làm việc gì.
- Bằng chứng phản đối thứ hai là đồng hồ chạy tiếp trong lúc bị gián đoạn và người dễ bấm dừng trễ, nên số đo tự nó vẫn bị méo theo thói quen bấm giờ.
- Bằng chứng phản đối thứ ba là METR phải dùng bản ghi màn hình thay vì tin giờ tự ghi để đo thời gian làm thật, cho thấy bấm giờ tay không phải chuẩn vàng.
- Cách này bị bác làm cách đo chính và chỉ nên dùng trong một thí nghiệm hiệu chuẩn ngắn ở gate chơi thử để so với số khai ở phương án B.

#### Đối chiếu ba phương án

| Tiêu chí | A chỉ timestamp GitHub | B timestamp kèm xác nhận phút | C tự bấm giờ tay |
| --- | --- | --- | --- |
| Trả lời thời gian chờ ở gate | Có, trực tiếp từ GitHub | Có, lấy từ nhánh timestamp của phương án A | Không tự nó trả lời được nếu thiếu mốc mở và đóng gate |
| Trả lời phút chạm thật | Không, chỉ đếm được lượt chạm và chặn trên của khoảng chờ | Ước lượng được với độ lệch tự khai đã biết hướng | Gần nhất về khái niệm nhưng phụ thuộc kỷ luật bấm giờ |
| Thao tác tay tối thiểu | Gần như bằng không ngoài việc đóng gate trên GitHub | Một dòng khai số phút ngay tại mỗi lần đóng gate | Bấm giờ đầu và cuối mỗi phiên làm |
| Kháng tự khai sau | Cao nhất vì không có số tự khai | Trung bình và phải công bố độ lệch với khoảng chờ | Thấp nhất khi quên phiên hoặc khai bù cuối ngày |
| Bắt việc ngoài GitHub như chơi thử | Không, trừ khi ép bằng chứng lên GitHub | Có, qua số người khai tại gate chơi thử | Có, nếu người nhớ bấm giờ cả lúc chơi thử |
| Rủi ro chính | Nhầm thời gian chờ thành thời gian chạm | Động cơ khai thấp trước trần MVP và neo theo khoảng chờ qua đêm | Thiếu dữ liệu âm thầm và thời gian gián đoạn bị tính thành việc |

### Thiết kế sổ lỗi lọt theo mức chặn chơi

- Mỗi lỗi lọt là một dòng máy đọc được trong `logs/incidents.md` của vòng kèm một comment bằng chứng trên GitHub, thay vì chỉ là câu văn kể lại trong bản phân tích.
- Dòng lỗi lọt ghi tối thiểu mã lỗi, slug game, SHA hoặc PR liên quan, mức chặn chơi, cổng phát hiện lỗi, cổng sâu nhất lỗi đã lọt qua, mục checklist nghiệm thu tương ứng và liên kết bằng chứng ảnh hoặc comment.
- Mức chặn chơi gồm ba mức là chặn chơi, sai BRIEF không chặn chơi và nhỏ không đổi cách chơi, với mức chặn chơi gồm không khởi chạy được, màn trắng, không qua được màn, kẹt trạng thái không chơi lại được, chữ tràn chồng không đọc được ở bất kỳ khung nào và sai lệch chết người so với BRIEF.
- Hai mức còn lại là sai BRIEF không chặn như hiển thị sai điểm số hay thiếu âm thanh và lỗi nhỏ như lệch hình không đổi luật chơi hay chữ, và cả hai mức vẫn ghi vào sổ dù không làm trượt MVP.
- Cổng phát hiện lỗi ghi đúng nơi tìm thấy lỗi trong các cổng là Builder và verify cục bộ, CI trên PR, Reviewer, người chơi thử ở gate cuối và sau khi nộp Portal.
- Số lỗi lọt chính mà MVP đếm là lỗi do người chơi thử tìm thấy từ gate chơi thử trở đi ở mức chặn chơi, vì định nghĩa này khớp với lỗi lọt sau Reviewer trong [factory hiện hành](../factory.md).
- Các lỗi ở mức chặn chơi bị Reviewer tìm trước khi merge vẫn được ghi như lỗi lọt qua Builder và CI để chẩn đoán cổng, nhưng không đếm vào số lỗi lọt chính của MVP.
- Số lỗi được `report` đếm riêng theo từng mức chặn chơi và theo từng cổng phát hiện, và cấm chỉ báo một tổng lỗi lọt gộp.
- Người ở gate chơi thử là người nộp lỗi lọt chính bằng một comment có mẫu máy đọc được kèm ảnh cho từng lỗi, còn bot chỉ đề xuất mức và cổng cho các lỗi tìm trước merge để người xác nhận tại gate chơi thử.
- Lỗi tìm thấy sau khi nộp Portal vẫn bổ sung vào sổ và mở lại kết luận của game đó, nên việc nộp sớm không xóa được lỗi bằng cách giấu sau mốc nộp.

### Cách cộng chi phí token với Actions

- Chỉ số chính của chi phí vẫn là token tách theo input chưa cache, input đã cache, cache creation và output theo từng vai và từng giai đoạn, như `report` đang tách nguồn giá USD thành `reported`, `estimated` và `fallback`.
- Lệnh `report` sau này phải nhận thêm đầu vào từ artifact của blueprint là file JSON kết quả của từng pha và JSON tóm tắt usage đã trích trong artifact thay vì chỉ nhận log MausBot.
- Trường `usage` nguyên văn của Command Code phải được chuẩn hóa trong executor thành số token theo từng loại ngay tại lúc chạy, vì artifact chỉ lưu 7 ngày và không còn đọc lại được khi báo cáo muộn hơn.
- Tóm tắt usage đã chuẩn hóa phải được ghi bền trên GitHub, cụ thể là một comment có mẫu máy đọc được trên PR của issue hoặc một trường trong thân PR, để `report` đọc lại được sau khi artifact hết hạn.
- Lệnh `report` phải khử trùng theo mã run của Actions và mã lượt agent để giai đoạn chuyển đổi không cộng trùng token giữa log MausBot và artifact blueprint của cùng một việc.
- Phút Actions tính tiền được tính theo từng job bằng cách lấy thời gian kết thúc trừ thời gian bắt đầu của job rồi làm tròn lên phút nguyên gần nhất, vì GitHub làm tròn theo từng job chứ không theo cả workflow.
- Phút tính tiền trong khoảng chờ giữa các job nối tiếp như chờ verify xong mới mở PR không được tính, vì runner không chạy trong khoảng chờ đó và workflow blueprint gồm ba job nối tiếp tại `.github/workflows/blueprint.yml:28`.
- Giá phút mặc định cho runner Linux 2 lõi của blueprint là 0,006 USD mỗi phút theo bảng giá chính thức đã đọc toàn văn, và khẩu hình runner phải in trong báo cáo để đổi giá không âm thầm đổi kết quả cũ.
- Tổng tiền Actions của một game là tổng trên các workflow đã chạm nhánh game, PR việc và PR ship của game đó, tách riêng theo workflow CI và workflow blueprint.
- Báo cáo phải ghi rõ giả định công khai hay riêng tư của kho cùng hạn mức gồm sẵn, vì runner tiêu chuẩn trên kho công khai được miễn trong khi runner lớn hơn thì không.
- Số phút Actions và số token luôn in cạnh số USD ước tính, và phần USD của Actions không bao giờ gộp chung với phần USD token thành một con số duy nhất mà không tách nguồn.

### Đề xuất chốt cho spike S03

- Chốt phương án A làm xương sống bắt buộc cho mọi gate, với một sự kiện mở gate và một sự kiện đóng gate đều là hành động trên GitHub để `report` tính thời gian chờ ở gate và đếm lượt chạm theo từng PR và từng game.
- Chốt phương án B làm lớp mỏng duy nhất ghi số phút chạm, với đúng một dòng khai số phút ngay tại lúc đóng gate và báo cáo luôn in kèm thời gian chờ cùng độ lệch giữa hai số.
- Bác phương án C làm cách đo chính và chỉ cho phép dùng bấm giờ tay trong một thí nghiệm hiệu chuẩn ngắn ở gate chơi thử nếu tranh luận về độ lệch của phương án B cần số phân xử.
- Ba số thời gian phải luôn xuất hiện cạnh nhau trong báo cáo gồm lead time từ lúc mở game tới lúc nộp Portal được tiếp nhận, tổng thời gian chờ ở các gate và tổng phút chạm do người khai tại gate.
- Lượt chạm ngoài gate được `report` tự đếm từ các sự kiện GitHub của tài khoản người vận hành nằm ngoài mọi cửa sổ gate và bắt buộc gắn với một mục incidents trước khi game được tính là đạt điều kiện lặp lại.
- Trần phút người cho game đầu của MVP được đặt trước khi chạy bằng cách suy từ số lượt chạm và thời gian chờ ở gate trong archive rồi ghi rõ cách suy này là yếu, còn trần cho game thứ hai được chốt lại từ số phút chạm đo thật của game đầu như [kế hoạch v0.5](../versions/v0.5/plan.md) đã đặt cho chi phí.
- Sổ lỗi lọt theo ba mức chặn chơi ở trên là thiết kế tối thiểu để thay cho cột kể chuyện trong incidents của archive, và việc cài các mẫu comment máy đọc được cho gate và lỗi lọt là việc code riêng sau spike này.

## Còn chưa kiểm được

- Lượt này chưa chạy `pnpm factory report` trên một game thật để đối chiếu đầu ra với code đã đọc, mà chỉ đối chiếu với các file báo cáo đã sinh sẵn trong archive.
- Lượt này chưa có lượt blueprint thật trên GitHub Actions để kiểm hình dạng thật của trường `usage` do Command Code trả về, nên phần chuẩn hóa usage vẫn là việc phải kiểm ở lượt chạy đầu.
- Lượt này chưa kiểm trạng thái công khai của kho và hạn mức Actions gồm sẵn của tài khoản đang trả tiền, nên tiền mặt thật của Actions chưa chốt được ngoài số phút tính tiền.
- Lượt này chưa dựng được đường timeline của v0.1 và v0.2 ở mức tin người như paper-kite, vì chat của hai game đó chỉ còn giờ trong ngày và incidents được dựng lại sau một ngày.
- Lượt này chưa đo được độ lệch thực tế giữa số phút người khai ở phương án B và thời gian chạm thật trong factory, và con số này chỉ có được từ một game MVP chạy với cả hai lớp timestamp và khai báo.
