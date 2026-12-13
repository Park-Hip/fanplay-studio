# Chốt ADR cho CLI factory còn lại

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào và chưa tạo ADR.

Câu hỏi: ADR cho CLI factory còn lại phải chốt thời điểm bỏ vai điều phối của tick, cách chuyển nhắc gate quá hạn sang GitHub Actions, phạm vi chỉ đọc rồi bỏ hẳn của next, hợp đồng đầu vào mới của report, cách chuẩn hóa usage blueprint bền trên GitHub, mốc export-log rời đường đo chính và lõi docs-check giữ trong CI ra sao?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về blueprint tất định làm điều phối cho MVP và MausBot chỉ làm mặt planning.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây, và phần chờ chạy thật được ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Cách đọc brief này

- Brief này chỉ chuẩn bị hồ sơ quyết định cho lượt grill và không tự chốt thay người vận hành.
- Brief này không tạo ADR, không sửa code và không chạy tick thật hay docs-check.
- Ticket 18 đã đóng băng hướng đi tại `.scratch/fanplay-factory-mvp/issues/18-factory-cli-remaining.md:13-19` nên ADR còn thiếu các ngưỡng vận hành cụ thể mà ticket đó chưa định nghĩa.
- Các ngưỡng còn thiếu gồm số game MVP phải chứng minh, tần suất và ngưỡng quá hạn của gate, danh sách trường bắt buộc của report, schema usage và nơi lưu bền trên GitHub.
- Mỗi quyết định dưới đây gồm hiện trạng kèm dòng code, bằng chứng audit đã thu, đề xuất của brief, phương án thay thế và bằng chứng còn thiếu.
- Đề xuất của brief là phương án khởi điểm để tranh luận chứ không phải nội dung đã chấp nhận cho ADR.
- Hồ sơ audit dùng làm bằng chứng nằm ở [factory-cli-remaining-audit.md](factory-cli-remaining-audit.md).
- Link trong brief này không mang hậu tố số dòng trong ngoặc nên mọi tham chiếu dòng code đều là chữ thuần dễ tra bằng tìm kiếm.

## Danh sách quyết định và đề xuất một dòng

1. Thời điểm bỏ vai điều phối của tick là câu hỏi nền vì nó quyết định blueprint phải chứng minh trọn vòng tới đâu trước khi gỡ timer chat, và brief đề xuất chỉ gỡ tick khi blueprint chạy trọn một game MVP qua build, sửa PR, sửa CI, review, sửa review, chẩn đoán và đường ship hoặc leo thang trên GitHub Actions.
2. Nhắc gate quá hạn là câu hỏi nối việc gỡ tick với nhịp quét thay thế, và brief đề xuất chuyển nhắc gate sang lịch quét của GitHub Actions bằng comment bền có khóa khử trùng thay vì daemon giữ trạng thái riêng.
3. Next chuyển chỉ đọc rồi bỏ hẳn là câu hỏi quyết định tác dụng phụ nào phải gỡ ngay và mốc nào được gỡ cả lệnh, và brief đề xuất gỡ đóng issue, chờ dài và dispatch coordinate_bots trước rồi chỉ bỏ hẳn next khi trạng thái đọc được từ GitHub hoặc blueprint thay thế được kiểm trên GitHub thật.
4. Hợp đồng đầu vào mới của report là câu hỏi quyết định số đo nào bắt buộc trước khi công bố đạt điều kiện MVP, và brief đề xuất bắt buộc phút người theo gate, thời gian chờ gate, sổ lỗi lọt và phút Actions tính tiền tách nguồn token.
5. Chuẩn hóa usage blueprint bền trên GitHub là câu hỏi quyết định report đọc token và thời gian pha từ đâu khi artifact chỉ giữ bảy ngày, và brief đề xuất executor chuẩn hóa usage ngay tại lúc chạy rồi ghi bản ghi máy đọc được bền trên GitHub để khử trùng theo mã run và mã lượt agent.
6. Mốc export-log rời đường đo chính là câu hỏi quyết định khi nào log MausBot chỉ còn cho archive và planning, và brief đề xuất rời đường đo chính ngay khi report MVP đọc được usage blueprint bền còn bỏ hẳn export-log khỏi đường MVP khi exporter của blueprint thay thế được việc tái lập report.
7. Lõi docs-check giữ trong CI là câu hỏi quyết định phần nào giữ sau khi ticket máy kiểm vòng R&D chốt luật tài liệu, và brief đề xuất giữ kiểm link tương đối và tên lệnh suy từ usage trong CI còn phần luật vòng R&D chờ ticket riêng phân xử.

## Quyết định 1: Tick bỏ vai điều phối khi blueprint chứng minh trọn vòng tới đâu?

- Hiện trạng: Lệnh tick ánh xạ BUILD_ISSUE, FIX_PR, FIX_CI và FIX_REVIEW cho Builder theo `tools/factory/src/tick.ts:86-92`.
- Hiện trạng: Lệnh tick ánh xạ REVIEW_PR và DIAGNOSE cho Reviewer theo `tools/factory/src/tick.ts:93-95`.
- Hiện trạng: Lệnh tick ánh xạ SHIP_GAME và ESCALATE_HUMAN cho Chief theo `tools/factory/src/tick.ts:96-99`.
- Hiện trạng: Lượt tick đọc trạng thái GitHub rồi gửi tin thật qua POST tới MausBot tại `tools/factory/src/tick.ts:334-359`.
- Hiện trạng: Giao diện executor của blueprint hiện chỉ có runAgent, verify, verifyQuick, assertVerified, commit, push và openPr tại `tools/factory/src/blueprint.ts:32-46`.
- Hiện trạng: Ý nghĩa pha của blueprint hiện chỉ là full, build, verify và open-pr tại `tools/factory/src/blueprint.ts:48`.
- Hiện trạng: Pha full hiện chạy agent rồi commit rồi verify rồi một vòng sửa hẹp khi verify hỏng rồi push và mở PR tại `tools/factory/src/blueprint.ts:219-326`.
- Hiện trạng: Vòng lặp agent của blueprint mặc định tối đa hai lượt gọi tại `tools/factory/src/blueprint.ts:83`.
- Bằng chứng audit: Audit ghi archive v0.1 cho thấy đội đứng im vì không bot nào theo dõi CI sau khi Builder mở PR tại `factory/raw/factory-cli-remaining-audit.md:59-61`.
- Bằng chứng audit: Audit ghi archive v0.2 cho thấy mention chain dừng vì vượt quá ba hop nên group im 76,8 phút tại `factory/raw/factory-cli-remaining-audit.md:62-63`.
- Bằng chứng audit: Audit đề xuất bỏ tick khi blueprint xử lý BUILD_ISSUE, FIX_PR, FIX_CI, FIX_REVIEW, REVIEW_PR và DIAGNOSE hoặc hành động thay thế tương đương trong Actions tại `factory/raw/factory-cli-remaining-audit.md:106-108`.
- Bằng chứng audit: Audit ghi điều kiện bỏ tick còn gồm đường chờ CI và chờ review không cần timer chat 60 giây tại `factory/raw/factory-cli-remaining-audit.md:108`.
- Bằng chứng audit: Audit ghi điều kiện bỏ tick còn gồm SHIP_GAME và ESCALATE_HUMAN chuyển thành sự kiện GitHub hoặc gate planning rõ ràng tại `factory/raw/factory-cli-remaining-audit.md:109`.
- Đề xuất của brief: ADR nên định nghĩa trọn vòng tối thiểu gồm build issue đầu tiên, sửa PR theo policy và thân PR, vòng sửa CI tới xanh, review gốc trên PR, vòng sửa review, chẩn đoán khi kẹt và đường ship hoặc leo thang bằng sự kiện GitHub.
- Đề xuất của brief: ADR nên đòi trọn vòng đó chạy trên một game MVP thật trên GitHub Actions chứ không chỉ qua test fake executor cục bộ.
- Đề xuất của brief: ADR nên giữ đường tick cũ mà không mở rộng tính năng điều phối mới cho tới khi trọn vòng trên đạt bằng chứng.
- Đề xuất của brief: ADR nên bắt mọi skill còn nhắc tick phải sửa cùng lúc với việc gỡ lệnh khỏi usage để skill build-issue, review-pr và wait-ci không còn trỏ vào lệnh đã chết.
- Phương án thay thế: ADR có thể bỏ tick ngay lập tức và chấp nhận người vận hành làm tay phần FIX_CI, FIX_REVIEW và ship chưa được blueprint chứng minh.
- Phương án thay thế: ADR có thể giữ tick song song vô thời hạn cho SHIP_GAME và ESCALATE_HUMAN trong khi chỉ gỡ đích Builder và Reviewer.
- Bằng chứng còn thiếu: Blueprint hiện chưa có pha FIX_PR, FIX_CI, REVIEW_PR, FIX_REVIEW, DIAGNOSE hay SHIP tương ứng trong code tại `tools/factory/src/blueprint.ts:32-48`.
- Bằng chứng còn thiếu: Chưa có lượt blueprint trọn vòng trên GitHub Actions cho một game MVP trong các hồ sơ đã đọc.
- Bằng chứng còn thiếu: Chưa có định nghĩa sự kiện GitHub thay thế cho SHIP_GAME và ESCALATE_HUMAN gửi cho Chief.

## Quyết định 2: Nhắc gate quá hạn chuyển sang lịch quét của GitHub Actions ra sao?

- Hiện trạng: Tick hiện là đường nhắc bằng cách đọc trạng thái GitHub trong từng lượt chạy tại `tools/factory/src/tick.ts:181-187`.
- Hiện trạng: Usage hiện mô tả tick là đối soát và gửi qua API MausBot cục bộ không chờ CI tại `tools/factory/src/cli-usage.ts:22-24`.
- Hiện trạng: Chưa có workflow lịch quét gate quá hạn trong thư mục workflow tại lúc rà soát brief này.
- Bằng chứng audit: Audit ghi systemd timer gọi tick mỗi 60 giây từ ngoài shell của bot tại `factory/raw/factory-cli-remaining-audit.md:41`.
- Bằng chứng audit: Audit ghi tick chỉ gửi SHIP_GAME và ESCALATE_HUMAN cho Chief trong các hành động hiện tại tại `factory/raw/factory-cli-remaining-audit.md:46`.
- Bằng chứng audit: Audit ghi phần gửi tin bot, lock theo tin nhắn và sendId mất lý do khi không còn đích Builder và Reviewer tại `factory/raw/factory-cli-remaining-audit.md:364`.
- Bằng chứng audit: Ticket 18 đã trả lời hướng chuyển nhắc gate quá hạn sang lịch quét của GitHub Actions thay vì daemon giữ trạng thái riêng tại `.scratch/fanplay-factory-mvp/issues/18-factory-cli-remaining.md:14`.
- Đề xuất của brief: ADR nên chốt một workflow lịch quét đọc issue và PR đang chờ gate của người rồi đăng hoặc cập nhật một nhắc bền duy nhất cho mỗi gate quá ngưỡng.
- Đề xuất của brief: ADR nên chốt khóa khử trùng của nhắc theo loại gate, đối tượng chờ, head SHA liên quan và mốc gate bắt đầu để lịch quét chạy lại không tạo nhắc trùng.
- Đề xuất của brief: ADR nên chốt tần suất quét ngắn hơn nhiều so với ngưỡng quá hạn của gate dài nhất để độ trễ nhắc do lịch quét gây ra không chiếm phần lớn ngưỡng.
- Đề xuất của brief: ADR nên chốt người nhận nhắc là comment trên issue hoặc PR và nhãn leo thang thay vì tin chat MausBot giữ trạng thái riêng.
- Phương án thay thế: ADR có thể dựa vào thông báo mặc định của GitHub và gate merge trên PR mà không có nhắc quá hạn chủ động.
- Phương án thay thế: ADR có thể giữ một phần tick chỉ để nhắc SHIP_GAME và ESCALATE_HUMAN cho tới khi lịch quét chứng minh độ trễ chấp nhận được trên GitHub thật.
- Bằng chứng còn thiếu: Chưa có ngưỡng quá hạn số giờ cho từng gate gồm duyệt BRIEF, leo thang planning, duyệt PR ship, chơi thử và nộp Portal.
- Bằng chứng còn thiếu: Chưa có bằng chứng độ trễ thật và giới hạn tần suất tối thiểu của lịch quét GitHub Actions cho repo này.
- Bằng chứng còn thiếu: Chưa có thiết kế nơi lưu khóa khử trùng của nhắc khi không còn thư mục trạng thái cục bộ của tick.

## Quyết định 3: Next chuyển chỉ đọc gồm bỏ tác dụng phụ nào và bỏ hẳn khi nào?

- Hiện trạng: Next mặc định chờ CI tới hai mươi phút với khoảng poll hai mươi giây tại `tools/factory/src/next.ts:19-20`.
- Hiện trạng: Next đóng issue còn mở khi PR của issue đã merged vào nhánh game tại `tools/factory/src/next.ts:190-195`.
- Hiện trạng: Next chờ CI bằng pollCi khi có đúng một PR đang mở hợp lệ tại `tools/factory/src/next.ts:221-229`.
- Hiện trạng: Next chờ auto-merge rồi đóng issue sau khi merged tại `tools/factory/src/next.ts:267-287`.
- Hiện trạng: Next dựng dispatch và output chữ từ quyết định tại `tools/factory/src/next.ts:344-348`.
- Hiện trạng: Dispatch của next mang công cụ coordinate_bots cho hành động worker tại `tools/factory/src/next-dispatch.ts:69-87`.
- Hiện trạng: Output chữ của next in chỉ dẫn gọi coordinate_bots kèm JSON khi bước tiếp thuộc worker tại `tools/factory/src/next-dispatch.ts:90-101`.
- Bằng chứng audit: Audit ghi archive v0.2 cho thấy next sinh JSON coordinate_bots để giao lại việc sau khi mention chain bị dừng tại `factory/raw/factory-cli-remaining-audit.md:136`.
- Bằng chứng audit: Audit ghi archive v0.2 cũng cho thấy next chờ CI không tốn token làm giảm nhịp chờ so với phương án cũ tại `factory/raw/factory-cli-remaining-audit.md:138`.
- Bằng chứng audit: Audit ghi coordinate_bots đã nằm trong toolScope.deny nên chỉ dẫn in ra là đường chết ở tầng công cụ tại `factory/raw/factory-cli-remaining-audit.md:144-146`.
- Bằng chứng audit: Audit ghi Chief dùng next như đọc tiến độ nhưng next có quyền đóng issue nên tên gọi tra cứu gây hiểu lầm là chỉ đọc tại `factory/raw/factory-cli-remaining-audit.md:147`.
- Đề xuất của brief: ADR nên bỏ cả hai điểm đóng issue trong next gồm đóng bù khi PR đã merged và đóng issue sau chờ auto-merge.
- Đề xuất của brief: ADR nên bỏ chờ CI dài và chờ auto-merge trong chế độ tra cứu tiến độ và chỉ báo trạng thái CI tại thời điểm đọc.
- Đề xuất của brief: ADR nên bỏ khối dispatch coordinate_bots khỏi output và chỉ giữ action, bằng chứng GitHub và handoff cho Chief hoặc người đọc.
- Đề xuất của brief: ADR nên giữ lõi decideNextStep ở dạng chỉ đọc cho planning cho tới khi đường đọc trạng thái thay thế được kiểm trên GitHub thật.
- Đề xuất của brief: ADR nên bỏ hẳn next khi Chief và người vận hành đọc được trạng thái từ nhãn, PR, sự kiện GitHub hoặc trạng thái blueprint mà không cần decideNextStep nữa.
- Đề xuất của brief: ADR nên bắt skill wait-ci và charter của Chief sửa cùng lúc với mốc bỏ hẳn next để không còn caller mặc định chờ hai mươi phút.
- Phương án thay thế: ADR có thể bỏ hẳn next ngay lập tức vì dispatch hiện tại đã là đường chết và chấp nhận người đọc GitHub trực tiếp trong giai đoạn chuyển tiếp.
- Phương án thay thế: ADR có thể giữ next chỉ đọc vô thời hạn như công cụ chẩn đoán tiến độ thay vì đặt mốc bỏ hẳn.
- Bằng chứng còn thiếu: Chưa có bề mặt đọc trạng thái thay thế đã được kiểm trên GitHub thật cho câu hỏi planning thường gặp.
- Bằng chứng còn thiếu: Chưa có rà soát caller hiện tại của next trong skill và charter sau các chốt planning-only trong lượt rà soát này.
- Bằng chứng còn thiếu: Chưa có test khẳng định next chỉ đọc không còn gọi đóng issue, poll chờ dài hay dispatch sau khi thu hẹp.

## Quyết định 4: Hợp đồng đầu vào mới của report gồm những trường bắt buộc nào?

- Hiện trạng: CLI report hiện chỉ nhận slug, đường dẫn log MausBot tùy chọn và cửa sổ tạm dừng do người khai tại `tools/factory/src/cli.ts:336-345`.
- Hiện trạng: Tùy chọn của report hiện chỉ có mausbotLogPath và pause tại `tools/factory/src/report.ts:8-12`.
- Hiện trạng: Report đặt cost bằng null khi không truyền log MausBot tại `tools/factory/src/report.ts:53-55`.
- Hiện trạng: Summary hiện không có trường phút người theo gate trong kiểu dữ liệu tại `tools/factory/src/report-types.ts:181-205`.
- Hiện trạng: CiSummary hiện chỉ có tổng phút tường của workflow run tại `tools/factory/src/report-types.ts:173-179`.
- Hiện trạng: Tổng phút CI hiện cộng thời gian từ lúc run bắt đầu tới updated_at của cả run tại `tools/factory/src/report-metrics.ts:226-233`.
- Hiện trạng: Cost hiện chỉ nối log MausBot cho token theo bot và theo giai đoạn tại `tools/factory/src/report-types.ts:226-246`.
- Bằng chứng audit: Audit ghi archive v0.3 dùng report trên snapshot GitHub và usage đã xuất để dựng timeline tại `factory/raw/factory-cli-remaining-audit.md:191`.
- Bằng chứng audit: Audit ghi phân tích v0.2 từng ghi report thiếu cachedInput nên token và khoảng đứng im bị tính sai trước khi sửa tại `factory/raw/factory-cli-remaining-audit.md:195`.
- Bằng chứng audit: Audit ghi report cần phút người chạm thật theo từng gate duyệt BRIEF, leo thang planning, duyệt PR ship, chơi thử và nộp Portal tại `factory/raw/factory-cli-remaining-audit.md:221`.
- Bằng chứng audit: Audit ghi report cần in lead time, tổng thời gian chờ gate và tổng phút người khai cạnh nhau tại `factory/raw/factory-cli-remaining-audit.md:222`.
- Bằng chứng audit: Audit ghi report cần sổ lỗi lọt theo ba mức chặn chơi với cổng sâu nhất lỗi đã lọt qua và cổng phát hiện lỗi tại `factory/raw/factory-cli-remaining-audit.md:224`.
- Bằng chứng audit: Audit ghi report cần phút Actions tính tiền theo từng job với làm tròn lên phút nguyên gần nhất tại `factory/raw/factory-cli-remaining-audit.md:225`.
- Bằng chứng audit: Audit ghi report cần tách USD token và USD Actions thành hai nguồn không gộp chung âm thầm tại `factory/raw/factory-cli-remaining-audit.md:228`.
- Đề xuất của brief: ADR nên bắt buộc phút người theo từng gate gồm duyệt BRIEF, leo thang planning, duyệt PR ship, chơi thử và nộp Portal.
- Đề xuất của brief: ADR nên bắt buộc thời gian chờ gate tách khỏi thời gian chạm của người và in cạnh lead time trong cùng một báo cáo.
- Đề xuất của brief: ADR nên bắt buộc số lượt chạm của người theo từng gate cộng lượt chạm ngoài gate gắn với incidents.
- Đề xuất của brief: ADR nên bắt buộc sổ lỗi lọt ghi mức chặn chơi, cổng sâu nhất lỗi đã lọt qua và cổng phát hiện lỗi cho từng lỗi.
- Đề xuất của brief: ADR nên bắt buộc phút Actions tính tiền theo từng job đã làm tròn lên, đã loại khoảng chờ giữa các job nối tiếp và kèm khẩu hình runner cùng giả định công khai hay riêng tư của kho.
- Đề xuất của brief: ADR nên bắt buộc USD token và USD Actions xuất hiện như hai nguồn tách riêng kèm nhãn reported, estimated hoặc fallback như cost hiện tại đang phân biệt.
- Đề xuất của brief: ADR nên quy định report thiếu trường bắt buộc của MVP thì báo thiếu tường minh thay vì lặng lẽ đặt cost bằng null như đường log tùy chọn hiện nay.
- Phương án thay thế: ADR có thể giữ log MausBot làm đầu vào cộng thêm từ blueprint thay vì đổi nguồn chính sang blueprint cộng GitHub.
- Phương án thay thế: ADR có thể chỉ bắt buộc phút Actions và token cho MVP rồi hoãn sổ lỗi lọt và phút người theo gate sang mốc đo sau.
- Bằng chứng còn thiếu: Chưa có schema sự kiện gate của người trên GitHub để tính phút chạm và thời gian chờ gate tách nhau.
- Bằng chứng còn thiếu: Dữ liệu workflow run hiện tại ở tầng run nên chưa đủ để tính phút tính tiền theo từng job.
- Bằng chứng còn thiếu: Chưa có nguồn phân loại lỗi lọt theo mức chặn chơi được ghi bền trong lúc chạy thay vì phân loại lại cuối game.

## Quyết định 5: Chuẩn hóa usage blueprint bền trên GitHub ra sao?

- Hiện trạng: Kết quả blueprint giữ usages là mảng giá trị chưa chuẩn hóa tại `tools/factory/src/blueprint.ts:62-79`.
- Hiện trạng: Blueprint chỉ đẩy usage nguyên văn của agent và cộng durationMs tự báo vào kết quả tại `tools/factory/src/blueprint.ts:226-228`.
- Hiện trạng: Executor chỉ chép usage nguyên văn từ dòng kết quả của agent tại `tools/factory/src/blueprint-executor.ts:150`.
- Hiện trạng: Giao diện agent result có sessionId và durationMs nhưng bản ghi usage hiện không bắt buộc các trường đó tại `tools/factory/src/blueprint.ts:4-10`.
- Bằng chứng audit: Audit ghi report hiện chỉ nối log MausBot nên không đọc usage đã chuẩn hóa của blueprint tại `factory/raw/factory-cli-remaining-audit.md:208`.
- Bằng chứng audit: Audit ghi blueprint hiện không giữ mốc bắt đầu hay kết thúc của từng pha agent, verify, commit, push và mở PR tại `factory/raw/factory-cli-remaining-audit.md:210`.
- Bằng chứng audit: Audit ghi artifact của blueprint chỉ giữ bảy ngày nên báo cáo muộn sẽ mất đầu vào token tại `factory/raw/factory-cli-remaining-audit.md:211`.
- Bằng chứng audit: Audit ghi report cần nhận usage đã chuẩn hóa từ blueprint và khử trùng theo mã run Actions cùng mã lượt agent tại `factory/raw/factory-cli-remaining-audit.md:229`.
- Bằng chứng audit: Audit ghi report cần một bản ghi usage bền trên GitHub để không phụ thuộc artifact bảy ngày tại `factory/raw/factory-cli-remaining-audit.md:230`.
- Đề xuất của brief: ADR nên chốt schema usage tối thiểu gồm mã run Actions, mã lượt agent hoặc session, slug, issue, pha, model, mốc bắt đầu, mốc kết thúc hoặc durationMs, token đầu vào chưa cache, token cache, token đầu ra, costUsd và nguồn giá.
- Đề xuất của brief: ADR nên bắt executor chuẩn hóa usage ngay tại lúc chạy và ghi bản ghi bền lên GitHub trước khi coi lượt blueprint là đo đủ cho MVP.
- Đề xuất của brief: ADR nên chọn nơi lưu bền là comment máy đọc được trên issue của việc build vì issue tồn tại trước PR và sống lâu hơn artifact bảy ngày.
- Đề xuất của brief: ADR nên bắt report khử trùng bản ghi theo cặp mã run Actions và mã lượt agent để chạy lại workflow không nhân đôi token.
- Đề xuất của brief: ADR nên cấm coi tổng durationMs tự báo là thời gian pha chính thức khi chưa có mốc bắt đầu và kết thúc do executor ghi.
- Phương án thay thế: ADR có thể chọn trường máy đọc được trên PR thay vì comment trên issue và chấp nhận lượt build trước PR phải chờ tới lúc mở PR mới ghi usage.
- Phương án thay thế: ADR có thể chỉ dùng artifact bảy ngày cộng job summary của Actions và chấp nhận báo cáo muộn phải chạy lại từ snapshot GitHub thay vì token gốc.
- Phương án thay thế: ADR có thể commit file usage vào cây làm việc trước khi mở PR và chấp nhận phải đối chiếu lại hash sau khi ghi file đo lường.
- Bằng chứng còn thiếu: Chưa có schema usage chuẩn hóa trong code blueprint hiện tại.
- Bằng chứng còn thiếu: Chưa có writer ghi usage bền lên GitHub trong executor hoặc workflow hiện tại.
- Bằng chứng còn thiếu: Chưa có test khử trùng khi cùng một lượt agent được ghi lại hai lần.
- Bằng chứng còn thiếu: Chưa có bằng chứng artifact của từng job blueprint còn đọc được sau bảy ngày hay đã đúng là mất tại Quyết định này.

## Quyết định 6: Export-log rời khỏi đường đo chính khi nào?

- Hiện trạng: Export-log đọc usage, spans và messages.db của MausBot rồi ghi usage.jsonl, spans.jsonl và chat.md xuống thư mục logs tại `tools/factory/src/export-log.ts:194-327`.
- Hiện trạng: Chat xuất ra chỉ giữ giờ dạng HH:MM:SS cho từng mục tại `tools/factory/src/export-log.ts:91-102`.
- Hiện trạng: Span đầu ra cắt detail tối đa 240 ký tự tại `tools/factory/src/export-log.ts:281-289`.
- Hiện trạng: Sender của chat suy từ các trường phẳng tại `tools/factory/src/export-log.ts:131-133`.
- Hiện trạng: Usage của lệnh vẫn mô tả export-log là xuất và che log MausBot cho usage, spans và chat tại `tools/factory/src/cli-usage.ts:29-30`.
- Bằng chứng audit: Audit ghi archive v0.3 giữ 24 tin user, 331 tin bot và 680 hoạt động công cụ sau khi xuất và chuẩn hóa tại `factory/raw/factory-cli-remaining-audit.md:270`.
- Bằng chứng audit: Audit ghi gói log v0.3 cho phép đo timeline paper-kite và đối chiếu report với snapshot GitHub tại `factory/raw/factory-cli-remaining-audit.md:272`.
- Bằng chứng audit: Audit ghi export-log trực tiếp từng làm trống hoạt động công cụ và gán nhãn Người cho tin bot tại `factory/raw/factory-cli-remaining-audit.md:274`.
- Bằng chứng audit: Audit đề xuất export-log thành công cụ lưu trữ archive và planning khi blueprint có exporter riêng cho artifact, usage đã chuẩn hóa và ảnh bằng chứng bền trên GitHub tại `factory/raw/factory-cli-remaining-audit.md:298-301`.
- Đề xuất của brief: ADR nên chốt mốc rời đường đo chính là khi report MVP tính đủ trường bắt buộc ở Quyết định 4 từ blueprint cộng GitHub mà không cần mausbotLogPath.
- Đề xuất của brief: ADR nên giữ export-log cho archive ba game cũ và chat planning cho BRIEF sau mốc rời đường đo chính thay vì xóa parser cũ ngay.
- Đề xuất của brief: ADR nên chỉ bỏ hẳn export-log khỏi đường MVP khi exporter của blueprint thay thế được cả việc tái lập report trên một game MVP chạy trọn.
- Đề xuất của brief: ADR nên ghi rõ trong usage rằng export-log không còn là nguồn đo chính của MVP ngay khi mốc đầu tiên đạt.
- Phương án thay thế: ADR có thể bỏ hẳn export-log ngay và chấp nhận archive cũ chỉ tái lập được qua script chuẩn hóa ngoài repo như audit đã ghi.
- Phương án thay thế: ADR có thể giữ export-log như nguồn đo song song vô thời hạn để đối chiếu blueprint với MausBot ở mọi game MVP.
- Bằng chứng còn thiếu: Chưa có exporter của blueprint cho artifact, usage đã chuẩn hóa và ảnh bằng chứng bền trên GitHub.
- Bằng chứng còn thiếu: Chưa có lượt chạy MVP chứng minh exporter của blueprint thay thế được việc tái lập report như gói log v0.3 từng làm.
- Bằng chứng còn thiếu: Chưa có quyết định chat planning nhiều ngày có cần mốc tuyệt đối trong chat xuất ra hay dựa vào usage và GitHub như hiện nay.

## Quyết định 7: Lõi docs-check giữ trong CI sau khi ticket máy kiểm vòng R&D chốt ra sao?

- Hiện trạng: Lệnh docs-check gọi checkDocs trên gốc repo rồi trả mã thoát theo số issue tại `tools/factory/src/cli.ts:229-235`.
- Hiện trạng: checkDocs hiện ghép kiểm link tương đối, kiểm tên lệnh và kiểm luật vòng R&D vào một báo cáo duy nhất tại `tools/factory/src/docs-check.ts:52-67`.
- Hiện trạng: Kiểm link hiện chỉ xác nhận file đích tồn tại và không trỏ ra ngoài gốc repo tại `tools/factory/src/docs-check.ts:93-102`.
- Hiện trạng: Tập lệnh hợp lệ suy từ usage text của CLI tại `tools/factory/src/docs-check.ts:47-50`.
- Hiện trạng: Kiểm lệnh hiện chỉ áp cho tài liệu sống gồm AGENTS gốc, bots, skills, AGENTS của template và một phần factory tại `tools/factory/src/docs-check.ts:104-124`.
- Hiện trạng: Kiểm luật vòng R&D nằm trong rd-loop-check và phủ các file factory trừ archive và runbooks tại `tools/factory/src/rd-loop-check.ts:189-207`.
- Bằng chứng audit: Audit ghi test của docs-check chứng minh link thiếu file và lệnh lạ trong AGENTS và bots bị bắt thành lỗi tại `factory/raw/factory-cli-remaining-audit.md:326-330`.
- Bằng chứng audit: Audit ghi lượt rà soát verify-gate đã ghi docs-check PASS trên 97 file Markdown tại `factory/raw/factory-cli-remaining-audit.md:331`.
- Bằng chứng audit: Audit ghi archive đã đọc không có bằng chứng docs-check chặn một link hỏng thật trên repo ngoài các fixture test tại `factory/raw/factory-cli-remaining-audit.md:332`.
- Bằng chứng audit: Audit ghi kiểm vòng R&D chiếm phần lớn bề mặt của docs-check và thuộc tranh luận riêng của ticket máy kiểm vòng R&D tại `factory/raw/factory-cli-remaining-audit.md:339`.
- Bằng chứng audit: Audit ghi khi tick và next bị gỡ khỏi usage thì docs-check là lưới bắt các skill còn nhắc lệnh đã chết tại `factory/raw/factory-cli-remaining-audit.md:347`.
- Đề xuất của brief: ADR nên giữ lõi kiểm link tương đối và tên lệnh suy từ usage trong cổng CI hiện hành sau khi ticket máy kiểm vòng R&D chốt phần luật tài liệu.
- Đề xuất của brief: ADR nên tách quyết định giữ lõi link và lệnh khỏi quyết định giữ hay bỏ kiểm luật vòng R&D để ticket R&D không cuốn theo lõi đang giữ tài liệu sống khớp CLI.
- Đề xuất của brief: ADR nên bắt phạm vi tài liệu sống phải mở rộng hoặc ghi rõ vùng cố ý không kiểm khi tick, next, report và export-log đổi usage.
- Đề xuất của brief: ADR nên chỉ cho phép bỏ lõi docs-check khi có cổng CI thay thế kiểm link, anchor và tên lệnh với phạm vi tương đương đã chạy thật.
- Phương án thay thế: ADR có thể giữ nguyên toàn bộ docs-check hiện tại gồm cả luật vòng R&D cho tới khi ticket máy kiểm vòng R&D đóng băng rồi mới tách lõi.
- Phương án thay thế: ADR có thể bỏ docs-check khỏi CI và chỉ giữ lệnh kiểm thủ công trước khi push như phản hồi sớm.
- Bằng chứng còn thiếu: Ticket máy kiểm vòng R&D chưa chốt phần luật tài liệu trong các hồ sơ brief này được dựa vào nên ranh giới tách lõi chưa có phán quyết nguồn.
- Bằng chứng còn thiếu: Kiểm link ngoài vòng R&D chưa kiểm anchor cho mọi file nên lõi giữ lại chưa tương đương kiểm tài liệu đầy đủ.
- Bằng chứng còn thiếu: Chưa có bằng chứng docs-check chặn link hỏng thật trên repo ngoài fixture nên giá trị lõi chủ yếu là lưới bắt lệnh chết khi CLI đổi.

## Thứ tự chốt đề xuất khi grill

1. Chốt phạm vi trọn vòng của blueprint ở Quyết định 1 trước vì mọi mốc gỡ tick, next và export-log đều phụ thuộc bằng chứng trọn vòng đó.
2. Chốt schema và nơi lưu bền của usage ở Quyết định 5 ngay sau đó vì report ở Quyết định 4 không đọc được token bền khi chưa có schema này.
3. Chốt trường bắt buộc của report ở Quyết định 4 sau khi đã biết usage bền chứa gì và thiếu trường nào phải ghi thêm ở gate.
4. Chốt lịch quét gate quá hạn ở Quyết định 2 sau khi đã biết tick chỉ gỡ khi blueprint trọn vòng đạt và gate nào cần nhắc chủ động.
5. Chốt thu hẹp rồi bỏ hẳn next ở Quyết định 3 sau khi usage và skill đã đổi để caller của next có đường đọc thay thế rõ ràng.
6. Chốt mốc export-log rời đường đo chính ở Quyết định 6 sau khi report MVP không còn cần log MausBot để đạt trường bắt buộc.
7. Chốt lõi docs-check ở Quyết định 7 sau cùng vì lõi này là lưới bắt skill và tài liệu còn nhắc lệnh đã gỡ sau mọi thay đổi usage ở trên.

## Phần đủ điều kiện ghi thẳng vào ADR ngay

- Tick hiện gửi BUILD_ISSUE, FIX_PR, FIX_CI, FIX_REVIEW, REVIEW_PR và DIAGNOSE qua chat MausBot thay vì qua blueprint.
- Blueprint hiện chỉ có agent, verify, commit, push và openPr trong executor nên chưa tự nó chứng minh trọn vòng sửa CI, sửa review và ship.
- Next hiện có tác dụng phụ đóng issue, chờ CI dài, chờ auto-merge và in dispatch coordinate_bots.
- Report hiện đặt cost bằng null khi thiếu log MausBot và chưa có trường phút người theo gate trong summary.
- Tổng phút CI hiện tại là thời gian tường của cả run chứ chưa phải phút tính tiền theo từng job.
- Usage của blueprint hiện là giá trị nguyên văn chưa chuẩn hóa trong kết quả của lượt chạy blueprint.
- Export-log hiện là đường xuất log MausBot với chat chỉ giữ giờ trong ngày và detail bị cắt ở 240 ký tự.
- Docs-check hiện ghép kiểm link, kiểm lệnh và kiểm luật vòng R&D vào một cổng duy nhất.

## Phần chờ lượt chạy thật đầu trên GitHub

- Blueprint chạy trọn vòng build, sửa PR, sửa CI, review, sửa review, chẩn đoán và ship hoặc leo thang cho một game MVP trên GitHub Actions.
- Lịch quét gate quá hạn chạy đúng tần suất và không tạo nhắc trùng khi quét lại cùng một gate.
- Bề mặt đọc trạng thái thay thế next trả lời đúng các câu hỏi planning thường gặp trên GitHub thật.
- Report tái lập đủ trường bắt buộc của MVP cho một game chạy bằng blueprint mà không cần log MausBot.
- Usage bền trên GitHub bị khử trùng đúng khi workflow chạy lặp lại cùng một lượt agent.
- Exporter của blueprint thay thế được việc tái lập report mà gói log cũ từng làm cho paper-kite.
- Lõi docs-check bắt được skill còn nhắc tick hoặc next sau khi các lệnh đó bị gỡ khỏi usage.
