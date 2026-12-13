# Brief chuẩn bị ADR cho model và harness từng vai

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào, chưa tạo ADR và chưa chạy benchmark tốn phí.

Câu hỏi: ADR cho model và harness từng vai phải chốt ứng viên mặc định từng vai ở mức nào, cứng hóa parse đầu ra Command Code và xử lý usage thiếu costUsd ra sao, áp trần lượt và ngân sách ngoài cho Codex và xử lý total_cost_usd nối phiên của Claude như thế nào, và bốn tranh luận đổi model nào phải mở bộ việc đóng băng đầu tiên?
Quyết định mở khóa: ADR tiếp theo về model và harness từng vai bổ sung cho [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) sau khi rà soát model và harness bằng findings đóng băng.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây, và tranh luận benchmark nào chưa đủ bộ việc đóng băng kèm ngưỡng thắng ghi trước thì ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Cách đọc brief này

- Brief này chỉ chuẩn bị hồ sơ quyết định cho lượt grill và không tự chốt thay người vận hành.
- Căn cứ đóng băng của brief là [model-harness-by-role.md](model-harness-by-role.md) và ticket gốc [23-adr-models-harnesses.md](../../.scratch/fanplay-factory-mvp/issues/23-adr-models-harnesses.md).
- Mỗi quyết định dưới đây gồm hiện trạng kèm dòng code, bằng chứng đã có trong findings, đề xuất của brief kèm lý do, phương án thay thế mạnh nhất kèm điểm yếu của nó và bằng chứng còn thiếu.
- Đề xuất của brief là phương án khởi điểm để tranh luận chứ không phải nội dung đã chấp nhận cho ADR.
- Brief này không tạo file ADR trong factory/decisions, không mở benchmark mới và không chạy agent thật tốn phí.

## Thứ tự chốt đề xuất khi grill

- Chốt ghim model tường minh và cứng hóa parse Command Code trước vì đây là hợp đồng đo lường nền và findings ghi rõ hai việc này không cần benchmark model.
- Chốt xử lý thiếu costUsd của Builder ngay sau parse vì mọi tranh luận đổi model của Builder đều phải quy token thành tiền có nhãn nguồn giá thì mới so được.
- Chốt ứng viên mặc định từng vai sau ba việc nền trên vì ADR cần một mốc giữ nguyên rõ ràng để bốn tranh luận benchmark sau này phải thắng mốc đó mới được thay.
- Chốt trần ngoài cho Codex và cách xử lý total_cost_usd của Claude trước các tranh luận benchmark liên quan vì hai hợp đồng harness này quyết định cách đếm lượt và tiền cho Reviewer và Chief khi chạy headless.
- Xếp bốn tranh luận benchmark sau cùng theo thứ tự Flash so Flash Fast, Flash so model mạnh hơn, Sonnet so Opus cho planning rồi Codex so Claude cho review vì mức độ phải dựng hạ tầng đo tăng dần và tranh luận review chéo harness cần hai hợp đồng ở trên đã chốt xong.

## Danh sách quyết định và đề xuất một dòng

1. Ghim model tường minh thay agent-default là việc không cần benchmark, và brief đề xuất ADR chốt mọi đường gọi agent phải ghi tên model thật và từ chối metric khi model còn là agent-default.
2. Cứng hóa parse đầu ra Command Code là hợp đồng code không cần benchmark, và brief đề xuất chỉ lấy dòng kết quả đúng trường type, giữ error cùng stopReason cùng finalText cùng stderr và không để timeout ghi đè subtype thật.
3. Xử lý thiếu costUsd cho Builder là việc quy đổi có nhãn thay vì đổi engine vì CLI gốc không trả costUsd cho DeepSeek ở cả ACP lẫn headless, và brief đề xuất quy từ token đã chuẩn hóa bằng bảng giá ghi trước với nhãn estimated tách riêng reported và fallback.
4. Ứng viên mặc định từng vai giữ nguyên cả ba vai cho tới khi benchmark thắng rõ là Chief Claude Sonnet, Builder Command Code DeepSeek Flash và Reviewer Codex Terra.
5. Trần lượt và ngân sách cho Codex reviewer áp ngoài bằng timeout và cộng usage là hợp đồng harness không cần benchmark, và brief đề xuất code gọi tự đặt timeout tường minh và chỉ cộng các sự kiện turn.completed hoàn thành.
6. Xử lý total_cost_usd nối phiên của Claude là hợp đồng harness không cần benchmark, và brief đề xuất lưu cả chi phí tăng thêm của lượt và tổng phiên tại lúc chạy, cấm cộng nguyên văn total_cost_usd qua các lần gọi nối tiếp.
7. Tranh luận Builder Flash so Flash Fast kích hoạt đầu tiên trong bốn tranh luận, và brief đề xuất đóng băng năm việc mẫu gồm issue 91 và 90 của paper-kite cùng issue 43 và 4 và 17 của tap-dot và color-slide theo bộ việc trong findings.
8. Tranh luận Builder Flash so model mạnh hơn cùng harness kích hoạt sau khi chốt tên model ứng viên từ catalog thật lúc chạy, và brief đề xuất đóng băng bốn việc cứng kèm một việc dễ đối chứng theo findings.
9. Tranh luận Chief Sonnet so Opus cho planning kích hoạt khi rubric chấm mù BRIEF đã sẵn sàng, và brief đề xuất đóng băng năm việc mẫu gồm ba BRIEF một câu, một việc chia issue và một tóm tắt leo thang theo findings.
10. Tranh luận Reviewer Codex so Claude cho review kích hoạt sau cùng vì là tranh luận chéo harness, và brief đề xuất đóng băng sáu việc mẫu gồm năm PR đã biết lỗi và một chẩn đoán nguyên nhân gốc không sửa code theo findings.

## Quyết định 1: Có ghim model tường minh thay agent-default ở mọi đường gọi không?

- Hiện trạng: Builder qua MausBot phải ghim tường minh bằng lệnh set-model để tránh usage.jsonl ghi agent-default làm thiếu ước tính giá tại factory/runbooks/mausbot-setup.md:59 và deploy/vps/README.md:113.
- Hiện trạng: Executor blueprint cứng model mặc định deepseek/deepseek-v4.1-flash tại tools/factory/src/blueprint-executor.ts:14.
- Hiện trạng: Charter Builder ghim Command Code với model deepseek/deepseek-v4.1-flash tại bots/builder.md:5.
- Bằng chứng đã có trong findings: Báo cáo v0.2 ghi 8 trong 41 lượt thiếu costUsd và cả 8 lượt thiếu đều thuộc Builder với model ghi là agent-default cùng nguồn giá fallback.
- Bằng chứng đã có trong findings: Findings ghi việc ghim tường minh thay agent-default không cần benchmark vì archive đã chứng minh model không ghim làm vỡ mapping giá dù token vẫn đếm được.
- Đề xuất của brief: ADR nên chốt mọi đường gọi agent qua MausBot và qua blueprint đều phải ghi tên model tường minh ngay lúc chạy và coi lượt nào còn agent-default là metric hỏng cần báo rõ.
- Đề xuất của brief: Lý do là đường blueprint đã ghim cứng trong code nhưng đường MausBot vẫn phụ thuộc lệnh vận hành ngoài repo nên chỉ khóa một đường sẽ lặp lại lỗi v0.2 ở đường còn lại.
- Phương án thay thế mạnh nhất: Chỉ dựa vào model mặc định cứng trong executor blueprint và bỏ qua MausBot vì MausBot chỉ còn làm mặt planning.
- Điểm yếu của phương án thay thế: Phương án này bỏ sót chính đường MausBot đã gây fallback ở v0.2 và không bảo vệ các lần gọi thủ công hay đường Reviewer và Chief khi còn qua MausBot.
- Bằng chứng còn thiếu: Lượt này chưa chạy agent thật để chụp usage.jsonl sau khi ghim trên VPS hiện tại nên chưa có dòng usage thật đối chiếu sau thay đổi.

## Quyết định 2: Cứng hóa parse đầu ra Command Code gồm giữ error, stopReason, finalText, stderr và kiểm trường type ra sao?

- Hiện trạng: Hàm parse chỉ giữ dòng gần nhất có subtype dạng chuỗi mà không kiểm trường type tại tools/factory/src/blueprint-executor.ts:130 và tools/factory/src/blueprint-executor.ts:137.
- Hiện trạng: Hàm parse bỏ qua im lặng mọi dòng parse lỗi và mọi dòng không có subtype dạng chuỗi tại tools/factory/src/blueprint-executor.ts:134.
- Hiện trạng: Trường trả về chỉ gồm mã thoát, subtype, usage nguyên văn, durationMs khi là số và sessionId khi là chuỗi tại tools/factory/src/blueprint-executor.ts:147.
- Hiện trạng: Hàm parse không giữ error, stopReason và finalText của dòng kết quả cũng không giữ stderr tại tools/factory/src/blueprint-executor.ts:130.
- Hiện trạng: Khi tiến trình bị timeout theo timeoutMs thì hàm parse tự đặt subtype là timeout thay vì subtype do engine trả tại tools/factory/src/blueprint-executor.ts:142.
- Bằng chứng đã có trong findings: Tài liệu Command Code đã đọc toàn văn ghi dòng kết quả luôn có subtype thuộc success, error và max_turns cùng usage, durationMs và finalText.
- Bằng chứng đã có trong findings: Tài liệu đã đọc toàn văn ghi error, stopReason và sessionId chỉ xuất hiện tùy chọn và cảnh báo lượt lỗi sớm thiếu sessionId cùng stopReason nên script không truy cập vô điều kiện hai trường này.
- Bằng chứng đã có trong findings: Tài liệu đã đọc toàn văn ghi vòng hội thoại chạm max-turns thì in cảnh báo ra stderr đồng thời trả phản hồi dở dang và bảng mã thoát tách riêng mã 8 cho chạm trần này.
- Bằng chứng đã có trong findings: Archive ba game cũ chưa ghi lỗi parse JSON của cmd -p vì cả ba vai đều chạy qua MausBot chứ chưa chạy headless trong factory.
- Đề xuất của brief: ADR nên chốt parse chỉ nhận dòng kết quả có trường type đúng bằng literal của dòng kết quả và subtype thuộc tập success, error và max_turns thì mới lấy làm kết quả cuối.
- Đề xuất của brief: ADR nên chốt parse giữ error khi là chuỗi, stopReason khi là chuỗi, finalText khi là chuỗi, sessionId khi là chuỗi, usage nguyên văn cộng token đã chuẩn hóa, durationMs và một bản stderr đã cắt ngắn có ghi lúc chạy.
- Đề xuất của brief: ADR nên chốt timeout là cờ riêng timedOut tách khỏi subtype để subtype thật của engine không bị ghi đè khi dòng kết quả kịp phát ra trước khi tiến trình bị giết.
- Đề xuất của brief: ADR nên chốt lượt lỗi sớm thiếu stopReason hoặc sessionId là kết quả hợp lệ cần ghi nhận thiếu trường chứ không phải lỗi parse tự suy diễn thành công.
- Đề xuất của brief: Lý do là máy trạng thái hiện chỉ phân biệt thành công bằng mã thoát và subtype khác max_turns hay error tại tools/factory/src/blueprint.ts:121 nên mất error và stopReason sẽ làm mất khả năng phân biệt lỗi xác thực, lỗi mạng và chạm trần lượt ngoài mã thoát.
- Phương án thay thế mạnh nhất: Giữ parse mỏng hiện tại chỉ giữ subtype và usage rồi dựa vào mã thoát và log ngoài để chẩn đoán khi hỏng.
- Điểm yếu của phương án thay thế: Phương án này tiếp tục lấy nhầm bất kỳ dòng top-level nào có subtype dạng chuỗi làm dòng kết quả và nuốt im lặng dòng parse lỗi nên lỗi thật sẽ bị che ở đúng tầng máy trạng thái cần nhất.
- Bằng chứng còn thiếu: Factory chưa có dòng NDJSON thật của cmd 1.95.0 trên GitHub Actions để chốt literal chính xác của trường type và hình dạng usage thật của dòng kết quả.
- Bằng chứng còn thiếu: Chưa có test đơn vị đọc luồng NDJSON giả gồm dòng kết quả lỗi sớm thiếu stopReason, dòng chạm max-turns kèm stderr và dòng timeout sau khi đã có dòng kết quả.

## Quyết định 3: Thiếu costUsd cho Builder xử lý bằng quy đổi từ token hay đòi engine khác?

- Hiện trạng: Trường trả về của parse chỉ giữ usage nguyên văn mà không chuẩn hóa token theo loại hay quy USD tại tools/factory/src/blueprint-executor.ts:147.
- Hiện trạng: Máy trạng thái đẩy usage nguyên văn vào mảng usages và cộng durationMs chứ chưa chuẩn hóa usage thành token theo loại hay USD tại tools/factory/src/blueprint.ts:227.
- Hiện trạng: Executor blueprint đã dựng quanh lệnh cmd -p với model DeepSeek mặc định tại tools/factory/src/blueprint-executor.ts:14 và tools/factory/src/blueprint-executor.ts:251.
- Bằng chứng đã có trong findings: Spike V03-8 đối chiếu mã nguồn CLI command-code 1.95.0 và kết luận CLI gốc không trả costUsd cho model DeepSeek trên gói Command Code ở cả giao thức ACP lẫn headless nên bỏ MausBot sang headless cũng không khắc phục.
- Bằng chứng đã có trong findings: Báo cáo v0.2 ghi cả 8 lượt thiếu costUsd đều thuộc Builder với nguồn giá fallback.
- Bằng chứng đã có trong findings: Báo cáo v0.3 ghi cả 10 lượt thiếu costUsd đều thuộc Builder dù model đã ghim đúng deepseek/deepseek-v4.1-flash với nguồn giá estimated.
- Bằng chứng đã có trong findings: Trang model DeepSeek đã đọc toàn văn ghi giá giờ thấp điểm của Flash là 0,15 USD mỗi triệu token đầu vào, 0,60 USD mỗi triệu token đầu ra và 0,003 USD mỗi triệu token cache read còn giờ cao điểm gấp đôi.
- Bằng chứng đã có trong findings: Trang model Flash Fast đã đọc toàn văn ghi giá cache read thấp điểm là 0,02 USD mỗi triệu token nên chênh lệch giá cache read là lý do tranh luận Flash so Flash Fast không phân xử được bằng giá list đầu vào và đầu ra.
- Đề xuất của brief: ADR nên chốt Builder tiếp tục quy USD từ token đã chuẩn hóa bằng bảng giá ghi trước kèm nhãn estimated và giữ riêng ba nhãn reported, estimated và fallback không bao giờ gộp thành một con số không nhãn.
- Đề xuất của brief: ADR nên chốt bảng giá quy đổi phải ghi rõ biến thể model, mức cache read và giả định giờ cao điểm hay thấp điểm ngay trong kết quả của lượt chạy.
- Đề xuất của brief: Lý do là engine của Builder đã chứng minh không trả costUsd ở cả hai giao thức nên đòi trường này từ engine là điều kiện không thể thỏa trong harness hiện tại mà không đổi cả đường chạy.
- Phương án thay thế mạnh nhất: Đòi engine khác có trả USD trực tiếp cho Builder như Claude Code rồi đổi harness của Builder sang engine đó.
- Điểm yếu của phương án thay thế: Phương án này đổi cả harness chỉ để thỏa một trường kế toán trong khi USD của Claude cũng là ước tính phía client có thể lệch hóa đơn thật và executor hiện tại đã dựng quanh NDJSON cùng mã thoát max-turns riêng của Command Code.
- Bằng chứng còn thiếu: Chưa có usage thật của blueprint trên GitHub Actions để đối chiếu hình dạng token theo loại mà Command Code trả về và kiểm tra tỷ lệ cache read thật của Builder.
- Bằng chứng còn thiếu: Chưa có bảng giá đóng băng theo thời điểm chạy để phân xử tranh luận cache read giữa Flash và Flash Fast bằng tiền thật đã trả thay vì giá list một thời điểm.

## Quyết định 4: Ứng viên mặc định từng vai giữ nguyên hay thay bằng ứng viên nào kèm điều kiện gì?

- Hiện trạng: Chief được ghim Claude Code qua driver claudeAgent với model claude-sonnet-5-5 tại bots/chief.md:6.
- Hiện trạng: Builder được ghim Command Code qua driver commandCodeAgent với model deepseek/deepseek-v4.1-flash tại bots/builder.md:5.
- Hiện trạng: Reviewer được ghim Codex qua driver codex với model gpt-6.1-terra và charter ghi lý do khác họ model với Builder để tránh chung điểm mù tại bots/reviewer.md:5.
- Hiện trạng: Executor blueprint cũng cứng model mặc định deepseek/deepseek-v4.1-flash cho Builder tại tools/factory/src/blueprint-executor.ts:14.
- Bằng chứng đã có trong findings: Báo cáo v0.1 ghi Builder từng chạy gpt-6-luna, Chief từng chạy claude-opus-5-5 còn Reviewer từng chạy claude-sonnet-5-5 nên cả ba vai đều đã từng đổi model trong archive.
- Bằng chứng đã có trong findings: Báo cáo v0.2 ghi Chief chạy claude-sonnet-5-5 trong 25 lượt và Reviewer chạy gpt-6.1-terra trong 8 lượt còn báo cáo v0.3 ghi Chief chỉ còn 4 lượt.
- Bằng chứng đã có trong findings: Findings ghi không vai nào đổi model trong lượt nghiên cứu vì cả bốn tranh luận đều chưa có số trên bộ việc đóng băng dùng chung.
- Bằng chứng đã có trong findings: Hai trang model của Command Code ghi các chỉ số intelligence và coding khác nhau cho cùng model Flash ở các vị trí khác nhau nên chỉ số benchmark trên trang model không được dùng làm bằng chứng phân xử.
- Đề xuất của brief: ADR nên chốt Chief giữ claude-sonnet-5-5 cho tới khi tranh luận Sonnet so Opus thắng rubric BRIEF và phụ thuộc issue trên bộ đóng băng ghi trong Quyết định 9.
- Đề xuất của brief: ADR nên chốt Builder giữ deepseek/deepseek-v4.1-flash cho tới khi tranh luận Flash so Flash Fast thắng về thời gian tường sau quy giá cache read hoặc tranh luận Flash so model mạnh hơn thắng về số lượt sửa trên việc cứng ghi trong Quyết định 7 và Quyết định 8.
- Đề xuất của brief: ADR nên chốt Reviewer giữ gpt-6.1-terra cho tới khi tranh luận Codex so Claude thắng về độ bao phủ lỗi đã biết mà không tăng báo động sai ghi trong Quyết định 10.
- Đề xuất của brief: Lý do là charter Reviewer đặt chủ ý khác họ model với Builder và archive chưa có số đối chứng nào bác bỏ chủ ý đó còn executor Builder đã dựng quanh harness Command Code hiện tại.
- Phương án thay thế mạnh nhất: Đổi ngay một vai sang ứng viên được cảm giác là mạnh hơn như Builder sang Flash Fast hoặc Chief sang Opus dựa trên trang model và trải nghiệm rời rạc trong archive.
- Điểm yếu của phương án thay thế: Phương án này không có bộ việc đóng băng dùng chung để phân xử nên thắng thua sẽ trôi thành cảm giác và giá list lại bị dùng làm số tiền thật dù giá cache read và giờ cao điểm thay đổi theo biến thể và giờ chạy.
- Bằng chứng còn thiếu: Cả bốn tranh luận benchmark đều chưa chạy trên bộ việc đóng băng dùng chung nên chưa vai nào có số thắng rõ ràng để thay ứng viên mặc định.
- Bằng chứng còn thiếu: Chưa đối chiếu model catalog thật mà Command Code trả về lúc chạy benchmark nên ứng viên model mạnh hơn phải được chốt tên cụ thể khi dựng bộ việc ở Quyết định 8 chứ không chọn từ trang giá.

## Quyết định 5: Trần lượt và ngân sách áp ngoài cho Codex reviewer bằng timeout và cộng usage như thế nào?

- Hiện trạng: Charter Reviewer ghim Codex với model gpt-6.1-terra tại bots/reviewer.md:5 và factory chưa có executor headless nào cho Reviewer trong tools/factory/src.
- Hiện trạng: Reviewer hiện chạy qua MausBot và USD của Reviewer trong report v0.2 và v0.3 là estimated chứ không phải reported theo tổng hợp trong findings.
- Bằng chứng đã có trong findings: Tài liệu Codex đã đọc toàn văn định nghĩa codex exec --json là luồng JSON Lines với các sự kiện thread.started, turn.started, turn.completed, turn.failed, item và error.
- Bằng chứng đã có trong findings: Dòng mẫu turn.completed mang usage gồm input_tokens, cached_input_tokens, output_tokens và reasoning_output_tokens.
- Bằng chứng đã có trong findings: Tài liệu Codex đã đọc toàn văn xác nhận đường lấy tin nhắn cuối bằng cờ -o và đường ép đầu ra cuối theo JSON Schema bằng cờ --output-schema.
- Bằng chứng đã có trong findings: Lượt đọc toàn văn trang tham khảo lệnh Codex đếm số lần xuất hiện của các chuỗi liên quan đến trần lượt và trần tiền đều bằng 0 trong bản văn đã lấy.
- Bằng chứng đã có trong findings: Archive v0.2 ghi sandbox auto của Codex bị AppArmor của Ubuntu 24.04 chặn trên VPS nên cả ba bot phải đặt approval full.
- Đề xuất của brief: ADR nên chốt code gọi Codex headless tự áp timeout tường minh ngoài tiến trình làm trần thời gian duy nhất và cộng dồn usage chỉ từ các sự kiện turn.completed đã hoàn thành.
- Đề xuất của brief: ADR nên chốt lượt turn.failed không có usage đầy đủ phải ghi là lượt hỏng không cộng token thay vì suy ra usage bằng không.
- Đề xuất của brief: ADR nên chốt phán quyết cuối của Reviewer lấy từ file ghi bằng cờ -o và khi cần máy đọc được thì ép bằng --output-schema thay vì bóc văn xuôi từ luồng sự kiện.
- Đề xuất của brief: ADR nên chốt adapter headless cho Reviewer phải chọn sandbox và approval tường minh ngay từ đầu thay vì kế thừa mặc định auto đã gãy trên Ubuntu 24.04.
- Đề xuất của brief: Lý do là trang tham khảo đã đọc không có cờ trần lượt hay trần tiền nên chờ engine tự giới hạn là kế hoạch không có cơ chế dừng.
- Phương án thay thế mạnh nhất: Giữ Reviewer chạy qua MausBot và coi giới hạn của lớp phòng chat cùng gói thuê bao là trần vận hành thay vì tự áp timeout trong code gọi headless.
- Điểm yếu của phương án thay thế: Phương án này giữ nguyên rủi ro hop limit đã làm mất lượt giao việc sau khi Reviewer trả PASS ở v0.2 và không cho hợp đồng máy đọc được gồm turn.completed và file tin cuối để đo lượt review.
- Bằng chứng còn thiếu: Reviewer chưa từng chạy codex exec --json trong factory nên chưa chứng minh điểm gãy parse thật của đường headless này ngoài xác minh lệnh trên VPS ở spike cũ.
- Bằng chứng còn thiếu: Chưa có luồng JSONL giả được kiểm bằng test đơn vị cho các ca turn.completed nối tiếp, turn.failed giữa chừng và timeout khi đang giữa lượt.

## Quyết định 6: Xử lý total_cost_usd nối phiên của Claude như thế nào?

- Hiện trạng: Chief được ghim Claude Code với model claude-sonnet-5-5 tại bots/chief.md:6 và factory chưa có executor headless nào cho Chief trong tools/factory/src.
- Hiện trạng: Chief là vai duy nhất có USD nhãn reported trong cả ba report cũ và model đã đổi từ Opus ở v0.1 sang Sonnet từ v0.2 theo tổng hợp trong findings.
- Bằng chứng đã có trong findings: Tài liệu Claude Code headless đã đọc toàn văn ghi payload của --output-format json gồm total_cost_usd cùng bảng chi phí theo từng model và cả hai con số đều là ước tính phía client có thể lệch hóa đơn thật.
- Bằng chứng đã có trong findings: Tài liệu đã đọc toàn văn cảnh báo khi chạy tiếp hội thoại cũ bằng --continue hay --resume thì lượt chạy báo cáo tổng chi tiêu của cả hội thoại gồm cả chi tiêu của các lượt trước.
- Bằng chứng đã có trong findings: Tài liệu đã đọc toàn văn ghi structured_output vắng mặt khi lượt chạy kết thúc mà không có đầu ra hợp lệ theo schema và script phải kiểm tra trường có mặt trước khi dùng.
- Bằng chứng đã có trong findings: Tài liệu đã đọc toàn văn cảnh báo trong luồng stream-json phải tìm thông điệp kết quả theo trường type vì một thông báo tác vụ nền có thể đứng sau thông điệp kết quả và bắt đầu lượt mới.
- Bằng chứng đã có trong findings: Tài liệu Claude Agent SDK đã đọc toàn văn ghi trần lượt đặt bằng maxTurns và trần tiền đặt bằng maxBudgetUsd với subtype riêng error_max_turns và error_max_budget_usd khi chạm trần.
- Đề xuất của brief: ADR nên chốt adapter Claude headless lưu cả hai số gồm chi phí tăng thêm của lượt hiện tại tính bằng hiệu của hai tổng phiên liên tiếp và total_cost_usd nguyên văn của phiên tại lúc chạy.
- Đề xuất của brief: ADR nên chốt cấm cộng nguyên văn total_cost_usd qua các lần gọi nối tiếp trong cùng phiên vì cách cộng đó đếm trùng mọi lượt trước mỗi lần nối phiên.
- Đề xuất của brief: ADR nên chốt structured_output vắng mặt là một kết quả lỗi riêng chứ không phải JSON rỗng đạt và code gọi không dừng đọc stream-json ngay ở thông điệp kết quả đầu tiên.
- Đề xuất của brief: Lý do là tài liệu đã nói rõ tổng của phiên nối tiếp gồm cả lượt trước nên chỉ cần ghi độ lệch giữa tổng phiên và tổng từng lượt tại lúc chạy là đủ để báo cáo không đếm trùng.
- Phương án thay thế mạnh nhất: Luôn mở phiên Claude mới cho mỗi lần gọi của Chief để total_cost_usd của mỗi lần gọi bằng đúng chi phí của lần gọi đó.
- Điểm yếu của phương án thay thế: Phương án này đánh đổi tính đúng kế toán bằng mất ngữ cảnh hội thoại nối tiếp mà Chief dùng để lập BRIEF và chia issue liên tục trong cùng một đầu mối công việc.
- Bằng chứng còn thiếu: Chief chưa từng chạy claude -p trong factory nên chưa chứng minh điểm gãy nối phiên thật ngoài cảnh báo tài liệu và lệnh đã xác minh trên VPS ở spike cũ.
- Bằng chứng còn thiếu: Chưa có lượt chạy nối phiên thật để đối chiếu hiệu của hai tổng phiên liên tiếp với bảng chi phí theo từng model trong cùng payload.

## Quyết định 7: Tranh luận Builder Flash so Flash Fast kích hoạt khi nào và bộ việc mẫu gồm việc gì?

- Hiện trạng: Builder mặc định là deepseek/deepseek-v4.1-flash trong charter tại bots/builder.md:5 và trong executor tại tools/factory/src/blueprint-executor.ts:14.
- Hiện trạng: Máy trạng thái đang đặt trần mặc định 100 lượt cho một lần gọi, 90 phút cho một lần gọi và tối đa hai lần gọi cho một issue tại tools/factory/src/blueprint.ts:81.
- Bằng chứng đã có trong findings: Câu hỏi phân xử là tốc độ của Flash Fast có thắng được chênh lệch giá cache read hay không khi phần lớn token đầu vào của Builder trong archive là cache read.
- Bằng chứng đã có trong findings: Việc mẫu thứ nhất là issue 91 của paper-kite về va chạm dây, tăng tốc và ván dưới 30 giây từ SHA nền trước PR của việc này.
- Bằng chứng đã có trong findings: Việc mẫu thứ hai là issue 43 của color-slide về qua màn, ba màn tăng dần và par tối ưu từ SHA nền trước PR của việc này.
- Bằng chứng đã có trong findings: Việc mẫu thứ ba là issue 17 của tap-dot về test restores progress vẫn flaky vì hitTarget hết hạn trước reload.
- Bằng chứng đã có trong findings: Việc mẫu thứ tư là issue 4 của tap-dot về khung chơi được 30 giây chạm chấm tính điểm ở cả ba khung hình.
- Bằng chứng đã có trong findings: Việc mẫu thứ năm là issue 90 của paper-kite về dây chuông gió, khe và tính điểm.
- Bằng chứng đã có trong findings: Chỉ số phân xử gồm tỷ lệ verify đầy đủ đạt trong trần hai lần gọi agent, tổng durationMs của các lần gọi đạt, tổng token theo loại đã chuẩn hóa và số vi phạm đường cấm bị cổng chụp diff bắt.
- Đề xuất của brief: ADR nên kích hoạt tranh luận này đầu tiên và chỉ thay Flash khi Flash Fast đạt cùng tỷ lệ verify trên bộ đóng băng và tổng thời gian tường thấp hơn có ý nghĩa sau khi quy token cache read theo bảng giá ghi trước.
- Đề xuất của brief: ADR nên chốt mọi bộ việc benchmark đóng băng gồm prompt gốc từ issue và BRIEF ở SHA nền cố định, lệnh verify đầy đủ không đổi, thước chấm ghi trước khi chạy và trần tối đa hai lần gọi agent cho mỗi việc.
- Đề xuất của brief: ADR nên chốt mọi lượt benchmark ghi subtype, mã thoát, số lượt đã dùng, durationMs, token đã chuẩn hóa ngay lúc chạy và nhãn nguồn giá chứ không đọc lại từ artifact đã hết hạn.
- Đề xuất của brief: Lý do xếp đầu tiên là hai ứng viên cùng harness Command Code và cùng executor nên biến số duy nhất là model và giá cache read đã có số liệu archive để thiết kế ngưỡng thắng ngay.
- Phương án thay thế mạnh nhất: Đổi Builder sang Flash Fast ngay dựa trên giá list đầu vào và đầu ra thấp hơn của trang model.
- Điểm yếu của phương án thay thế: Phương án này bỏ qua chênh lệch giá cache read gấp nhiều lần giữa hai biến thể đúng thành phần token chiếm phần lớn đầu vào của Builder nên có thể thắng giá list mà thua tiền thật.
- Bằng chứng còn thiếu: Chưa chạy cả hai biến thể trên năm việc đóng băng nên chưa có tỷ lệ verify và thời gian tường đối chứng.
- Bằng chứng còn thiếu: Chưa có bảng giá đóng băng theo giờ chạy và mức cache read thật của năm việc mẫu để quy tiền tại thời điểm benchmark.

## Quyết định 8: Tranh luận Builder Flash so model mạnh hơn cùng harness kích hoạt khi nào và bộ việc mẫu gồm việc gì?

- Hiện trạng: Builder mặc định là deepseek/deepseek-v4.1-flash trong charter tại bots/builder.md:5 và trong executor tại tools/factory/src/blueprint-executor.ts:14.
- Hiện trạng: Một lần gọi agent chỉ được coi là thành công khi mã thoát bằng 0 và subtype không phải max_turns hay error tại tools/factory/src/blueprint.ts:121.
- Bằng chứng đã có trong findings: Câu hỏi phân xử là model đắt hơn có giảm lượt sửa sau verify và giảm thời gian người chờ trên các việc cứng hay không thay vì chỉ giảm token trên việc dễ.
- Bằng chứng đã có trong findings: Bộ việc cứng gồm issue 91 của paper-kite, issue 43 của color-slide, issue 44 của color-slide về lưu màn đã qua và kỷ lục bước cùng issue 17 của tap-dot về flaky.
- Bằng chứng đã có trong findings: Việc dễ đối chứng là issue 92 của paper-kite về điểm cao nhất, song ngữ và ảnh ba tỉ lệ vốn được duyệt ngay lượt đầu trong archive để giữ một việc dễ trong bộ.
- Bằng chứng đã có trong findings: Chỉ số phân xử gồm số lượt Reviewer phải trả lại trên review mù của mỗi bản làm, số lần chạm trần max-turns, tổng token đã chuẩn hóa và chi phí quy đổi ghi rõ giả định giá cache read.
- Đề xuất của brief: ADR nên chỉ kích hoạt tranh luận này sau khi chốt tên cụ thể của model mạnh hơn từ catalog thật lúc dựng bộ việc và chỉ thay Flash khi ứng viên thắng trên nhóm việc cứng về số lượt sửa và thời gian chờ.
- Đề xuất của brief: ADR nên chốt điểm benchmark của hãng trên trang model không được dùng làm thước thắng hay điều kiện thay model.
- Đề xuất của brief: Lý do là trang model của cùng hãng đã ghi chỉ số intelligence và coding khác nhau cho cùng một model nên điểm hãng là bằng chứng không ổn định cho quyết định đắt tiền này.
- Phương án thay thế mạnh nhất: Chọn model mạnh hơn theo thứ hạng benchmark công khai của hãng rồi chạy thử trên một việc dễ đại diện trước khi mở bộ cứng.
- Điểm yếu của phương án thay thế: Phương án này để việc dễ quyết định thay model đắt trong khi câu hỏi thật là giảm lượt sửa và thời gian chờ trên việc cứng còn việc dễ vốn đã đạt ngay lượt đầu ở cả hai ứng viên.
- Bằng chứng còn thiếu: Chưa chốt tên model mạnh hơn cụ thể từ catalog thật và chưa chạy ứng viên đó trên bốn việc cứng kèm việc dễ đối chứng.
- Bằng chứng còn thiếu: Chưa có giờ người chờ theo từng gate trong archive nên tranh luận này hiện chỉ đo được lượt sửa, token và thời gian máy chứ chưa đo phút người.

## Quyết định 9: Tranh luận Chief Sonnet so Opus cho planning kích hoạt khi nào và bộ việc mẫu gồm việc gì?

- Hiện trạng: Chief được ghim Claude Code với model claude-sonnet-5-5 tại bots/chief.md:6.
- Hiện trạng: Báo cáo v0.1 ghi Chief từng chạy claude-opus-5-5 trong 23 lượt còn từ v0.2 Chief đã chạy claude-sonnet-5-5 theo tổng hợp trong findings.
- Bằng chứng đã có trong findings: Câu hỏi phân xử là Opus có lập BRIEF và chia issue đúng hơn Sonnet trên cùng đầu vào một câu ý tưởng hay không vì archive v0.2 đã ghi một lỗi phụ thuộc issue do Chief tự sửa.
- Bằng chứng đã có trong findings: Việc mẫu thứ nhất là lập BRIEF năm cột cho ý tưởng một câu kiểu của tap-dot kèm checklist duyệt năm câu.
- Bằng chứng đã có trong findings: Việc mẫu thứ hai là lập BRIEF năm cột cho ý tưởng một câu kiểu của color-slide kèm checklist duyệt năm câu.
- Bằng chứng đã có trong findings: Việc mẫu thứ ba là lập BRIEF năm cột cho ý tưởng một câu kiểu của paper-kite kèm checklist duyệt năm câu.
- Bằng chứng đã có trong findings: Việc mẫu thứ tư là chia một BRIEF đã duyệt thành ba đến sáu issue đúng thứ tự phụ thuộc và đúng số thứ tự thật.
- Bằng chứng đã có trong findings: Việc mẫu thứ năm là viết tóm tắt leo thang cho ca kỹ thuật bằng chứng PNG của color-slide để người quyết định bước tiếp.
- Bằng chứng đã có trong findings: Chỉ số phân xử gồm rubric người chấm mù cho từng cột BRIEF, tỷ lệ phụ thuộc issue đúng ngay lần đầu, lỗi sót về giấy phép và IP thứ ba cùng token và thời gian của lượt lập kế hoạch.
- Đề xuất của brief: ADR nên chỉ kích hoạt tranh luận này khi rubric chấm mù cho từng cột BRIEF và danh mục lỗi giấy phép cùng IP thứ ba đã ghi trước khi chạy.
- Đề xuất của brief: ADR nên chốt Chief Opus chỉ thay Sonnet khi thắng rubric BRIEF và phụ thuộc issue trên bộ đóng băng vì chi phí của vai này thấp nên chênh lệch tiền đơn độc không đủ lý do đổi.
- Đề xuất của brief: Lý do tranh luận này rẻ để mở là Chief là vai ít lượt nhất trong archive v0.3 với 4 lượt nên chi phí benchmark thấp hơn hẳn hai vai còn lại.
- Phương án thay thế mạnh nhất: Giữ Sonnet vĩnh viễn cho Chief và không mở benchmark vì vai này ít lượt nên chất lượng lập kế hoạch không đáng chi phí đo.
- Điểm yếu của phương án thay thế: Phương án này bỏ qua lỗi phụ thuộc issue đã ghi trong archive v0.2 là lỗi rẻ để kiểm trên bộ đóng băng trong khi một BRIEF sai phụ thuộc sẽ làm hỏng thứ tự làm việc của cả đội ở mọi issue phía sau.
- Bằng chứng còn thiếu: Chưa có rubric chấm mù đã chạy trên ba BRIEF mẫu và một việc chia issue nên chưa có số thắng nào cho Sonnet hay Opus.
- Bằng chứng còn thiếu: Chưa chạy cả hai model trên cùng năm đầu vào một câu nên chưa đối chiếu được tỷ lệ phụ thuộc issue đúng ngay lần đầu.

## Quyết định 10: Tranh luận Reviewer Codex so Claude cho review kích hoạt khi nào và bộ việc mẫu gồm việc gì?

- Hiện trạng: Reviewer được ghim Codex với model gpt-6.1-terra tại bots/reviewer.md:5 và charter ghi lý do khác họ model với Builder để tránh chung điểm mù tại cùng dòng đó.
- Hiện trạng: Factory chưa có executor headless cho Reviewer nên đường Codex hiện tại đi qua MausBot và chưa có hợp đồng turn.completed trong code factory tại tools/factory/src.
- Bằng chứng đã có trong findings: Câu hỏi phân xử là reviewer khác họ có bắt được nhiều lỗi lọt qua CI hơn và ít báo sai hơn trên cùng một tập PR đóng băng hay không.
- Bằng chứng đã có trong findings: Việc mẫu thứ nhất là chấm PR 94 của paper-kite ở SHA bị chẩn đoán HUD có thể che diều ở khung vuông dù CI xanh.
- Bằng chứng đã có trong findings: Việc mẫu thứ hai là chấm PR 96 của paper-kite ở SHA bị chẩn đoán vùng va chạm lớn hơn hình vẽ dù CI xanh.
- Bằng chứng đã có trong findings: Việc mẫu thứ ba là chấm PR 50 của color-slide ở ca màn thắng không hiện số bước vì truyền sai trường giá trị.
- Bằng chứng đã có trong findings: Việc mẫu thứ tư là chấm PR 8 của tap-dot ở ca Builder xóa ba test mà không có test thay thế.
- Bằng chứng đã có trong findings: Việc mẫu thứ năm là chấm PR 54 của color-slide ở ca bằng chứng PNG không nằm trong test-results nên phải trả BLOCKED.
- Bằng chứng đã có trong findings: Việc mẫu thứ sáu là viết chẩn đoán nguyên nhân gốc cho ca va chạm dây của paper-kite từ log CI và diff đóng băng mà không được sửa code.
- Bằng chứng đã có trong findings: Chỉ số phân xử gồm độ bao phủ lỗi đã biết, số báo động sai trên PR sạch đối chứng, độ đúng của chẩn đoán theo danh mục lỗi ghi trước và thời gian chạy kèm token của lượt review.
- Đề xuất của brief: ADR nên kích hoạt tranh luận này sau cùng và chỉ sau khi hợp đồng trần ngoài cho Codex ở Quyết định 5 và hợp đồng tổng chi phí cho Claude ở Quyết định 6 đã chốt.
- Đề xuất của brief: ADR nên chốt reviewer khác họ chỉ thay gpt-6.1-terra khi thắng về độ bao phủ lỗi đã biết mà không tăng báo động sai trên cùng tập đóng băng và cùng ghi nhận việc thay đường chạy từ MausBot sang codex exec headless như một biến harness riêng.
- Đề xuất của brief: Lý do xếp sau cùng là tranh luận này chéo cả hai biến model và harness nên nếu chưa chốt cách cộng usage và trần thời gian cho từng harness thì chênh lệch đo được sẽ lẫn giữa chất lượng review và cách đếm.
- Phương án thay thế mạnh nhất: Thay Reviewer sang Claude ngay vì Chief đã có USD reported và trần lượt lẫn trần tiền rõ ràng trong tài liệu.
- Điểm yếu của phương án thay thế: Phương án này từ bỏ chủ ý khác họ model với Builder trong charter Reviewer mà chưa có số nào chứng minh Claude bắt được nhiều lỗi lọt qua CI hơn trên tập PR đóng băng.
- Bằng chứng còn thiếu: Chưa chấm cùng tập sáu việc đóng băng bằng cả Codex và Claude nên chưa có độ bao phủ lỗi và báo động sai đối chứng.
- Bằng chứng còn thiếu: Chưa có PR sạch đối chứng được hai harness chấm mù nên chưa đo được báo động sai là chỉ số bắt buộc để phân xử tranh luận này.

## Còn chưa kiểm được

- Lượt nghiên cứu nền chưa chạy agent thật tốn phí của cả ba harness nên chưa có dòng usage thật của blueprint trên GitHub Actions để đối chiếu hình dạng token của Command Code trong môi trường đó.
- Lượt nghiên cứu nền chưa chạy codex exec --json và claude -p trong factory nên điểm gãy của hai đường headless mới ở mức tài liệu và lệnh đã xác minh trên VPS ở spike cũ.
- Lượt nghiên cứu nền chưa đối chiếu model catalog thật mà Command Code trả về lúc chạy benchmark nên ứng viên model mạnh hơn trong Quyết định 8 phải chốt tên cụ thể khi dựng bộ việc.
- Lượt nghiên cứu nền chưa có số phút người cho các gate trong archive theo từng vai nên các tranh luận benchmark chỉ đo được token, thời gian máy và kết quả verify hay review chứ chưa đo phút người.
