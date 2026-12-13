# Chốt ADR cho verify và dựng sạch

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào và chưa tạo ADR.

Câu hỏi: Cổng verify cục bộ và pha verify dựng sạch của blueprint được tin ở mức nào khi report tự ghi được trong thư mục game, và ADR verify phải chốt mô hình đe dọa, đối chiếu commit và dirty, phạm vi băm, kiểm tra report và vai trò cổng server ra sao?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về yêu cầu từng cổng trên đường MVP phải qua rà soát riêng rồi chốt bằng ADR giữ, đổi hay bỏ.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây, và phần chờ chạy thật được ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Cách đọc brief này

- Brief này chỉ chuẩn bị hồ sơ quyết định cho lượt grill và không tự chốt thay người vận hành.
- Mỗi quyết định dưới đây gồm hiện trạng trong code, kết quả tấn công đã chứng minh, đề xuất của brief kèm lý do và mức bằng chứng.
- Đề xuất của brief là phương án khởi điểm để tranh luận chứ không phải nội dung đã chấp nhận cho ADR.
- Dòng có nhãn mức bằng chứng cho biết phần nào đã chạy thật cục bộ và phần nào chỉ suy luận từ cấu hình chưa chạy trên GitHub Actions.

## Danh sách quyết định và đề xuất một dòng

1. Mô hình đe dọa của cổng cục bộ là câu hỏi nền vì nó quyết định mọi đường lọt còn lại được chấp nhận hay phải bịt, và brief đề xuất tuyên bố cổng hiện chỉ chống sửa đổi tình cờ sau PASS chứ không chống kẻ ghi được cùng thư mục game.
2. Đối chiếu report.commit với HEAD tại lúc assert là câu hỏi nối report với SHA thật, và brief đề xuất đường ship và mở PR phải từ chối khi HEAD khác report.commit.
3. Xử lý cây bẩn và trường dirty là câu hỏi quyết định PASS chưa commit có được dùng để ship hay không, và brief đề xuất cấm dùng report bẩn cho đường mở PR và đóng gói ship.
4. Phạm vi băm mở rộng là câu hỏi quyết định lockfile gốc, cấu hình gốc và gói dùng chung có vào sourceHash hay không, và brief đề xuất ghi tường minh rủi ro chấp nhận khi HEAD sạch đã ghim các đầu vào tracked thay vì mặc định mở rộng băm vô hạn.
5. Kiểm tra tối thiểu cho steps, evidence, runId và log là câu hỏi quyết định report PASS tối giản có qua cổng hay không, và brief đề xuất chỉ kiểm tính nhất quán rẻ tiền như đủ sáu bước xanh, evidence tồn tại và runId cùng log có mặt.
6. Vai trò cổng server trên head SHA là câu hỏi quyết định bằng chứng nào là cứng khi merge qua PR, và brief đề xuất server xanh trên đúng head SHA là bằng chứng cứng duy nhất còn cổng cục bộ và job verify dựng sạch hiện tại chỉ là bằng chứng bổ sung.
7. Test tấn công hồi quy là câu hỏi quyết định đường lọt được chấp nhận nào được mã hóa thành test bền, và brief đề xuất biến tám kịch bản tấn công thành test trong tools/factory kèm test mới cho dirty, HEAD lệch và report tối giản.

## Quyết định 1: Mô hình đe dọa của cổng cục bộ là gì?

- Hiện trạng: Cổng cục bộ chặn khi còn file verify.lock cạnh report theo verified-build.ts:13-17.
- Hiện trạng: Cổng cục bộ chặn khi trạng thái verify mới nhất chưa phải PASS theo verified-build.ts:18-23.
- Hiện trạng: Cổng cục bộ chặn khi thiếu report, verdict khác PASS hoặc mode khác full theo verified-build.ts:24-36.
- Hiện trạng: Cổng cục bộ so sourceHash và distHash hiện tại với report theo verified-build.ts:37-46.
- Hiện trạng: Report là file JSON thuần do verify tự ghi vào thư mục game theo verify.ts:340-344.
- Hiện trạng: Hàm đọc report chỉ parse JSON rồi ép kiểu sang VerifyReport theo verify.ts:346-349.
- Tấn công đã chứng minh: Kịch bản giả mạo toàn bộ report PASS với mode full và hai hash tính lại đúng hiện trạng đã lọt cổng theo verify-gate-attack.md:35.
- Tấn công đã chứng minh: Kết luận của lượt tấn công là cổng hiện là bằng chứng chống sửa đổi tình cờ sau PASS chứ chưa phải bằng chứng chống kẻ tấn công có quyền ghi cùng thư mục theo verify-gate-attack.md:15.
- Đề xuất của brief: ADR nên tuyên bố cổng cục bộ chỉ chống sửa đổi tình cờ, lệch trạng thái và sửa đổi đơn lẻ sau PASS, vì mọi hash đều công khai tất định và report nằm trong chính thư mục kẻ tấn công ghi được.
- Đề xuất của brief: Phương án ngược lại là đòi bằng chứng verify nằm ngoài thư mục game như artifact trên server hoặc chữ ký bằng khóa ngoài thư mục, và phương án này chỉ có ý nghĩa khi cổng server ở Quyết định 6 được ghim theo SHA.
- Mức bằng chứng: Giả mạo report đã chạy thật trên cổng cục bộ trong tám kịch bản tấn công.
- Mức bằng chứng: Hành vi tương ứng trên GitHub Actions runner chưa được chạy thật trong các lượt đã đọc.

## Quyết định 2: Có đối chiếu report.commit với HEAD tại lúc assert không?

- Hiện trạng: Verify ghi commit từ git rev-parse HEAD tại thư mục gốc repo vào lúc bắt đầu lượt chạy theo verify.ts:232.
- Hiện trạng: Toàn thân hàm assertVerifiedBuild tại verified-build.ts:12-48 không đọc git, không đọc HEAD và không so report.commit với giá trị nào từ kho.
- Hiện trạng: Trường commit và trường dirty chỉ được buildVersion dùng để đặt tên bản build theo verified-build.ts:51-55.
- Hiện trạng: Pha verify của blueprint chép SHA đầu vào vào kết quả tại blueprint.ts:192 mà không so HEAD theo blueprint.ts:173-193.
- Hiện trạng: Pha open-pr truyền SHA đầu vào xuống executor tại blueprint.ts:204 mà không so HEAD theo blueprint.ts:196-215.
- Tấn công đã chứng minh: Kịch bản report mang commit giả gồm bốn mươi ký tự một đã lọt cổng theo verify-gate-attack.md:36.
- Tấn công đã chứng minh: Mô phỏng nhánh đổi giữa build và verify cho thấy verify chứng thực cây HEAD-B mà kết quả vẫn mang SHA-A theo blueprint-runner-lifecycle.md:34.
- Đề xuất của brief: Assert trên đường ship và mở PR nên đọc HEAD hiện tại và từ chối khi HEAD khác report.commit, vì tên SHA trong report và trong kết quả blueprint hiện chỉ là lời tự khai.
- Đề xuất của brief: Blueprint nên checkout theo SHA đã ghim và khẳng định HEAD sau checkout trước khi chạy verify, vì verify job hiện checkout theo tên nhánh tại blueprint.yml:187 và pha verify không có bước khẳng định này.
- Đề xuất của brief: Trường hợp thư mục không có git như fixture tấn công nên bị coi là không đủ điều kiện ship, vì cổng không được suy ra HEAD từ report.
- Mức bằng chứng: Commit giả đã chạy thật trên assertVerifiedBuild cục bộ.
- Mức bằng chứng: Nhánh đổi giữa job đã chạy thật ở tầng git và blueprint cục bộ theo blueprint-runner-lifecycle.md:34.
- Mức bằng chứng: Việc checkout theo SHA và khẳng định HEAD trên GitHub Actions thật chưa được chạy, và thời điểm resolve ref tại đầu job là suy luận từ cấu hình theo blueprint-runner-lifecycle.md:24.

## Quyết định 3: Xử lý cây bẩn và trường dirty ra sao?

- Hiện trạng: Trường dirty trong report là kết quả của git status --porcelain áp cho thư mục game tại lúc bắt đầu verify theo verify.ts:233.
- Hiện trạng: Cổng assert không đọc report.dirty ở bất kỳ nhánh chặn nào theo verified-build.ts:12-48.
- Hiện trạng: buildVersion đổi sang tên theo sourceHash khi report bẩn theo verified-build.ts:51-55.
- Hiện trạng: Báo cáo người đọc chỉ hiển thị thêm cụm chưa commit khi report bẩn theo verify.ts:368.
- Hiện trạng: Lệnh git status ghi dirty chỉ áp cho thư mục game nên thay đổi ngoài thư mục game không làm trường này thành bẩn.
- Tấn công đã chứng minh: Chưa có kịch bản tấn công bẩn riêng được chạy trong lượt tấn công cổng.
- Đề xuất của brief: ADR nên cấm dùng report có dirty bằng true cho đường mở PR và đóng gói ship, vì PASS gắn với cây chưa commit không truy vết được tới một SHA duy nhất.
- Đề xuất của brief: Lượt verify cục bộ trong lúc sửa vẫn nên được ghi dirty để phản hồi sớm, nhưng cổng ship phải từ chối dùng lại PASS đó.
- Đề xuất của brief: Phương án nới lỏng là chấp nhận dirty khi đặt tên bản build theo sourceHash như buildVersion hiện làm, và ADR phải ghi rõ phương án này làm mất khả năng đối chiếu với HEAD ở Quyết định 2.
- Mức bằng chứng: Việc report dirty bằng true vẫn lọt cổng là suy luận từ code vì cổng không đọc trường dirty, chứ chưa phải kết quả chạy thật.
- Mức bằng chứng: Quyết định này phải kèm test tấn công mới ở Quyết định 7 trước khi được coi là đã chứng minh.

## Quyết định 4: Phạm vi băm mở rộng tới đầu vào nào ngoài thư mục game?

- Hiện trạng: hashSources băm đệ quy mọi file dưới thư mục game được truyền vào tại hash.ts:41-43.
- Hiện trạng: Tập loại trừ gồm node_modules, dist, test-results, playwright-report và .factory tại hash.ts:6.
- Hiện trạng: Phép lọc loại trừ áp theo từng segment đường dẫn ở mọi độ sâu tại hash.ts:20.
- Hiện trạng: listFiles chỉ liệt kê đệ quy dưới thư mục gốc được truyền vào tại hash.ts:9-22.
- Hiện trạng: dist được băm riêng không kèm tập loại trừ tại verified-build.ts:42.
- Hiện trạng: Các bước format và lint chạy ở thư mục gốc repo theo verify.ts:140-141.
- Hiện trạng: Các bước typecheck, build, readiness và e2e chạy trong thư mục game theo verify.ts:142-145.
- Tấn công đã chứng minh: Kịch bản sửa outside.txt ở thư mục cha của game và sửa node_modules/evil/index.js trong game đã làm hashSources giữ nguyên và cổng vẫn resolves theo verify-gate-attack.md:41.
- Tấn công đã chứng minh: Hệ quả tương ứng là lockfile gốc, cấu hình gốc và gói dùng chung ngoài thư mục game không nằm trong sourceHash hiện nay theo verify-gate-attack.md:51.
- Đề xuất của brief: Mức tối thiểu cho ADR là liệt kê tường minh mọi đầu vào ngoài phạm vi băm và ghi thành rủi ro chấp nhận kèm cổng server ở Quyết định 6.
- Đề xuất của brief: Khi Quyết định 2 và Quyết định 3 được chốt chặt theo HEAD sạch, ADR nên ghi rõ cây của HEAD đã ghim mọi file tracked gồm lockfile gốc và gói dùng chung nên không cần thêm externalHash cho phần tracked.
- Đề xuất của brief: Chỉ khi ADR chọn nới lỏng HEAD sạch thì mới nên bổ sung một hash đầu vào ngoài cho trạng thái chưa commit và trạng thái cài đặt, vì khi đó lockfile gốc, cấu hình gốc dùng bởi format và lint, cùng hai gói playables-kit và playables-e2e có thể đổi kết quả verify mà sourceHash không đổi.
- Đề xuất của brief: ADR nên không băm node_modules trong game mà dựa vào cài đặt frozen-lockfile từ cây đã ghim, vì node_modules là đầu ra cài đặt có thể dựng lại từ lockfile chứ không phải nguồn.
- Mức bằng chứng: Outside.txt và node_modules trong game đã chạy thật trong kịch bản tám.
- Mức bằng chứng: Tác động riêng của từng gói dùng chung, từng cấu hình gốc và lockfile gốc lên sourceHash chưa được chạy đối chứng từng đầu vào, và kết luận hiện tại suy từ giới hạn đệ quy của listFiles tại hash.ts:9-22.

## Quyết định 5: report.steps, evidence, runId và log có cần kiểm tối thiểu không?

- Hiện trạng: Kiểu VerifyReport khai steps, evidence, runId và log tại verify.ts:35-39.
- Hiện trạng: Lượt verify thật thu steps khi từng bước kết thúc theo verify.ts:298.
- Hiện trạng: Lượt verify thật thu evidence từ danh sách file trong test-results khi e2e đã chạy theo verify.ts:317-320.
- Hiện trạng: Lượt verify thật ghi runId từ phiên verify và log theo đường dẫn tương đối tại verify.ts:235-236.
- Hiện trạng: Cổng assert không kiểm steps, evidence, runId hay log ở bất kỳ dòng nào tại verified-build.ts:27-46.
- Tấn công đã chứng minh: Chưa có kịch bản giả mạo steps hoặc evidence riêng được chạy trong lượt tấn công.
- Tấn công đã chứng minh: Kịch bản report PASS giả ở verify-gate-attack.md:35 cho thấy kẻ ghi được report sửa được cả các trường mà cổng không kiểm, dù lượt đó không ghi rõ nội dung steps đã giả.
- Đề xuất của brief: Kiểm tối thiểu theo tính nhất quán cho mode full nên gồm đủ sáu bước format, lint, typecheck, build, readiness và e2e đều có exitCode bằng 0 theo danh sách bước tại verify.ts:139-146.
- Đề xuất của brief: Evidence của mode full nên không rỗng và mọi đường dẫn phải tồn tại dưới thư mục game tại lúc assert cục bộ.
- Đề xuất của brief: runId và log nên bắt buộc có mặt trong report full, vì cả hai là dấu vết nối report với một lượt chạy cụ thể theo verify.ts:235-236.
- Đề xuất của brief: ADR nên ghi rõ các kiểm này chỉ chặn report PASS tối giản và giả mạo một phần, chứ không chống kẻ ghi được toàn bộ report nhất quán theo Quyết định 1.
- Mức bằng chứng: Chưa có test giả mạo steps, evidence, runId hay log chạy thật trên cổng.
- Mức bằng chứng: Sự tồn tại của file log sau khi artifact được tải xuống ở job open-pr chưa được kiểm trên GitHub Actions thật.

## Quyết định 6: Cổng server chạy lại trên head SHA giữ vai trò cứng ra sao so với cổng cục bộ?

- Hiện trạng: Job verify dựng sạch chạy trên runner riêng và cần job build theo blueprint.yml:176-178.
- Hiện trạng: Job verify dựng sạch checkout theo tên nhánh tại blueprint.yml:187 rồi gọi pha verify với SHA của build tại blueprint.yml:211.
- Hiện trạng: Job open-pr cần job verify theo blueprint.yml:231 và checkout lại theo tên nhánh tại blueprint.yml:240.
- Hiện trạng: Job open-pr tải artifact verify-evidence xuống thư mục game tại blueprint.yml:244-248 rồi gọi pha open-pr với SHA của build tại blueprint.yml:267-271.
- Hiện trạng: CI trên pull request checkout bản PR rồi chạy format, lint, typecheck, test, build và readiness tại ci.yml:41-52.
- Hiện trạng: CI chạy ci-scope với base SHA và head SHA của pull request tại ci.yml:58-62 rồi bắt buộc có PNG trong test-results tại ci.yml:63-66.
- Hiện trạng: Job policy lấy workflow từ nhánh mặc định theo policy.yml:21-24 và checkout đầu nhánh mặc định tại policy.yml:41-45.
- Hiện trạng: Job policy chỉ fetch base và head của PR dưới dạng git object tại policy.yml:60-71 rồi chạy pr-policy tại policy.yml:77.
- Hiện trạng: Comment của CI tự ghi bản pr-policy trong job check chỉ là phản hồi sớm vì PR có thể làm yếu chính bản sao đó theo ci.yml:45-47.
- Tấn công đã chứng minh: Mô phỏng cục bộ cho thấy verify chứng thực cây nó tự checkout chứ không chứng thực SHA đầu vào theo blueprint-runner-lifecycle.md:34.
- Tấn công đã chứng minh: Mô phỏng cục bộ cho thấy open-pr chỉ bị sourceHash chặn khi đầu nhánh lại đổi lần nữa, còn khi khớp cây verify thì SHA cũ chỉ lộ ở chốt match-head-commit sau khi PR đã tạo theo blueprint-runner-lifecycle.md:35.
- Tấn công đã chứng minh: Lượt tấn công cổng khuyến nghị ADR quyết định cổng cục bộ có được tin một mình hay luôn cần cổng server chạy lại trên head SHA làm bằng chứng cứng theo verify-gate-attack.md:66.
- Đề xuất của brief: Cổng server xanh trên đúng head SHA nên là bằng chứng cứng duy nhất cho phép merge qua PR, vì report cục bộ tự ghi được trong thư mục game theo Quyết định 1.
- Đề xuất của brief: Job verify dựng sạch của blueprint nên chỉ là bằng chứng bổ sung cho tới khi nó ghim checkout theo SHA, khẳng định HEAD và dùng cùng một snapshot definition cho cả run.
- Đề xuất của brief: match-head-commit nên chỉ là chốt cuối sau khi HEAD, SHA của build và report đã khớp ba chiều, vì chốt này hiện chạy sau bước tạo PR trong thứ tự lệnh đã ghi tại blueprint-runner-lifecycle.md:35.
- Đề xuất của brief: ADR nên cấm dựa riêng vào cổng cục bộ để đóng gói ship từ máy cá nhân khi chưa có head SHA đã được server chạy lại, và mọi ngoại lệ phải được người vận hành chấp nhận tường minh nếu chọn.
- Mức bằng chứng: Các ngữ nghĩa hủy job, concurrency, outputs chưa khai và thứ tự resolve ref trên GitHub Actions là suy luận từ cấu hình chứ chưa phải lượt chạy thật theo blueprint-runner-lifecycle.md:24.
- Mức bằng chứng: Trạng thái required thật của các check trên GitHub và ruleset chưa được kiểm trong lượt này nên vai trò cứng ở trên là đề xuất để chốt bằng ADR dựa vào cấu hình workflow.

## Quyết định 7: Test tấn công hồi quy nào bắt buộc cho từng đường lọt được chấp nhận?

- Hiện trạng: File test tấn công tạm đã bị xóa sau phiên chạy theo verify-gate-attack.md:22.
- Hiện trạng: Kết quả phiên chạy tạm là chín test đạt trên cổng thật theo verify-gate-attack.md:24-25.
- Hiện trạng: Năm nhóm chặn đã chứng minh gồm sửa source, sửa dist, report fast, khóa hoặc trạng thái chưa PASS và thiếu report theo verify-gate-attack.md:12.
- Đề xuất của brief: Tám kịch bản tấn công nên thành test bền trong tools/factory và test tạm không nên là bằng chứng hồi quy duy nhất.
- Đề xuất của brief: ADR nên giữ test cho năm nhóm chặn đã chứng minh gồm sửa source, sửa dist, mode fast, verify.lock hoặc status chưa PASS và thiếu report.
- Đề xuất của brief: ADR nên thêm test cho report PASS giả toàn bộ để mã hóa quyết định ở Quyết định 1, kể cả khi kỳ vọng hiện tại là cổng vẫn lọt.
- Đề xuất của brief: ADR nên thêm test cho report.commit giả và HEAD lệch report.commit để mã hóa Quyết định 2.
- Đề xuất của brief: ADR nên thêm test cho report có dirty bằng true để mã hóa Quyết định 3.
- Đề xuất của brief: ADR nên thêm test cho sửa đổi ngoài thư mục game, lockfile gốc, cấu hình gốc và node_modules để mã hóa Quyết định 4.
- Đề xuất của brief: ADR nên thêm test cho steps rỗng, evidence rỗng, evidence trỏ file không tồn tại và thiếu runId hoặc log để mã hóa Quyết định 5.
- Đề xuất của brief: ADR nên thêm test nhánh đổi giữa verify và open-pr để mã hóa Quyết định 6 ở tầng blueprint.
- Đề xuất của brief: Mỗi đường lọt được chấp nhận nên có test ghi kỳ vọng lọt kèm tên quyết định trong ADR, để khi cổng được làm chặt thì test đổi kỳ vọng thay vì bị xóa lặng.
- Mức bằng chứng: Các test bền kể trên chưa tồn tại, vì vậy chưa có bằng chứng hồi quy lâu dài cho cổng verify.
- Mức bằng chứng: Test nhánh đổi giữa job đã chạy thật cục bộ một lần theo blueprint-runner-lifecycle.md:34 nhưng chưa thành test bền trong repo.

## Thứ tự chốt đề xuất khi grill

1. Chốt mô hình đe dọa ở Quyết định 1 trước vì mọi quyết định khác chỉ có ý nghĩa theo kẻ tấn công được chấp nhận.
2. Chốt vai trò cổng server ở Quyết định 6 ngay sau đó vì quyết định này giữ hay mở rộng các đường lọt của cổng cục bộ.
3. Chốt đối chiếu commit ở Quyết định 2 vì đây là khớp nối giữa report cục bộ, SHA của build và head SHA trên server.
4. Chốt dirty ở Quyết định 3 cùng Quyết định 2 vì cây sạch là điều kiện để SHA trong report truy vết được.
5. Chốt phạm vi băm ở Quyết định 4 sau khi đã biết cây có sạch và HEAD có được ghim hay không.
6. Chốt kiểm tối thiểu cho steps, evidence, runId và log ở Quyết định 5 sau cùng trong nhóm cấu trúc report.
7. Chốt danh sách test tấn công hồi quy ở Quyết định 7 sau khi mọi đường lọt chấp nhận đã có tên.

## Phần đủ điều kiện ghi thẳng vào ADR ngay

- Mô hình đe dọa hiện tại của cổng cục bộ là chống sửa đổi tình cờ sau PASS.
- Năm nhóm chặn đã chứng minh và phải giữ nguyên khi sửa cổng.
- Việc cổng không đối chiếu report.commit và report.dirty với HEAD tại lúc assert.
- Phạm vi sourceHash hiện chỉ gồm các file dưới thư mục game trừ năm segment bị loại.
- Việc report tự ghi trong thư mục game và không có chữ ký hay khóa nằm ngoài thư mục.
- Việc pha verify và pha open-pr hiện chép SHA đầu vào mà không khẳng định HEAD trong code blueprint.

## Phần chờ lượt chạy thật đầu trên GitHub

- Checkout theo SHA và khẳng định HEAD trên GitHub Actions có chặn được nhánh đổi giữa job hay không.
- Job outputs còn thiếu number, definition đổi giữa run và artifact evidence hoặc log còn nguyên sau tải xuống có xảy ra trên lượt blueprint thật hay không.
- Hủy lượt, concurrency và match-head-commit hoạt động trên GitHub thật có khớp suy luận từ cấu hình hay không.
- Các check trên head SHA có đang là required check thật trên GitHub theo ruleset đang bật hay không.
- Server chạy lại trên head SHA có bắt được report cục bộ giả mạo trong một lượt PR thật hay không.
