# Model và harness từng vai

Ngày: 2026-12-12. Trạng thái: nghiên cứu cho ticket wayfinder số 10, chưa chạy agent thật và chưa đổi model nào.

Câu hỏi: Tài liệu và số đo sẵn có của từng harness cho biết rào cản độ tin cậy nào cho đầu ra máy đọc được và usage, và tranh luận đổi model nào phải dựng bộ việc đóng băng để phân xử?
Quyết định mở khóa: ADR tiếp theo về model và harness từng vai trong [quyết định](../decisions/README.md), bổ sung cho [ADR-001](../decisions/adr-001-blueprint-github-actions.md) và [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md).
Hạn giờ: 2 giờ.
Điều kiện dừng: mỗi harness có bảng tín hiệu máy đọc được, usage đo được tới đâu và điểm gãy đã chứng minh, và mỗi tranh luận đổi model ghi rõ bộ việc đóng băng mẫu hoặc ghi rõ không cần benchmark kèm lý do.

## Đọc nhanh

- Ứng viên mặc định giữ nguyên cả ba vai là Chief trên Claude Code với `claude-sonnet-5-5`, Builder trên Command Code với `deepseek/deepseek-v4.1-flash`, và Reviewer trên Codex với `gpt-6.1-terra`, vì chưa tranh luận nào có số đối chứng để thay.
- Điểm gãy usage đã chứng minh mạnh nhất là Builder không có `costUsd` từ engine trong cả hai lượt v0.2 và v0.3, nên USD của Builder chỉ là quy đổi ước tính từ token.
- Điểm gãy máy đọc được đã chứng minh mạnh nhất nằm ở lớp điều phối MausBot trong v0.2, gồm giới hạn hop làm mất lượt giao việc sau khi Reviewer trả PASS, lệnh `coordinate_bots` bị từ chối vì sai cờ `rework`, và bot tự gọi `close_thread` trái luật.
- Executor blueprint hiện chỉ có đường headless cho Builder, và cách parse hiện tại bỏ mất trường lỗi cùng văn bản cuối của dòng kết quả Command Code.
- Codex không có cờ giới hạn lượt hay ngân sách trong tài liệu tham khảo lệnh đã mở toàn văn, nên trần lượt cho Reviewer headless phải do code gọi tự áp bằng timeout và cộng dồn usage.
- Claude Code cho trần lượt và trần tiền rõ ràng cùng `total_cost_usd` trong đầu ra JSON, nhưng tổng tiền của phiên nối tiếp gồm cả các lượt trước nên không cộng dồn nguyên văn được.
- Bốn tranh luận đổi model phải dựng bộ việc đóng băng mới phân xử được là Builder Flash so với Flash Fast, Builder Flash so với model mạnh hơn cùng harness, Reviewer Codex so với Claude, và Chief Sonnet so với Opus.

## Cách thu

- Lượt này đọc code thật của executor và máy trạng thái blueprint trong `tools/factory/src/`, charter ba vai trong `bots/`, cách MausBot gọi từng engine trong `factory/runbooks/mausbot-setup.md` và `deploy/vps/README.md`, cùng ba report và nhật ký sự cố trong `factory/archive/`.
- Lượt này gọi Skill tool với id `tinyfish-websearch` trước khi tìm ngoài.
- Lượt này dùng TinyFish search trước trên ba truy vấn về Command Code headless, Codex `codex exec --json`, và Claude Code headless rồi mới dùng TinyFish fetch_content đọc toàn văn.
- Lượt này fetch toàn văn thêm trang cấu hình giới hạn của Claude Agent SDK, trang tham khảo lệnh của Codex và hai trang model DeepSeek của Command Code.
- Chỉ nguồn đã đọc toàn văn mới dùng làm bằng chứng ngoài, và các đầu mối chỉ thấy trong kết quả tìm kiếm không tính là bằng chứng.
- Tài liệu của chính hãng làm ra mang cấp B theo thang trong [quyết định của vòng](../decisions/README.md), còn code và log trong repo mang cấp A.
- Mục tổng hợp và đề xuất ở cuối file không mang dòng `Nguồn:` và không được dùng làm bằng chứng.

## Bằng chứng cấp A trong repo

Phần này là phát hiện cấp A từ code, charter và archive trong repo.

### Executor Command Code của blueprint

Nguồn: [blueprint-executor.ts](../../tools/factory/src/blueprint-executor.ts) và [blueprint.ts](../../tools/factory/src/blueprint.ts), mã nguồn trong repo, cấp bằng chứng A.

- Model mặc định cứng trong executor là `deepseek/deepseek-v4.1-flash` tại `tools/factory/src/blueprint-executor.ts:14`.
- Lượt agent chạy lệnh `cmd -p --yolo -m <model> --max-turns <n> --output-format json` trên Windows dùng `cmdc` và truyền prompt qua stdin tại `tools/factory/src/blueprint-executor.ts:251`.
- Môi trường của agent chỉ gồm `COMMAND_CODE_API_KEY` cộng danh sách biến hệ thống cho phép, và không chứa token GitHub tại `tools/factory/src/blueprint-executor.ts:99`.
- Hàm parse duyệt từng dòng stdout, chỉ xét dòng đã trim bắt đầu bằng `{`, thử JSON parse từng dòng rồi giữ dòng gần nhất có trường `subtype` dạng chuỗi tại `tools/factory/src/blueprint-executor.ts:130`.
- Hàm parse bỏ qua im lặng mọi dòng parse lỗi và mọi dòng không có `subtype` dạng chuỗi tại `tools/factory/src/blueprint-executor.ts:134`.
- Hàm parse không kiểm tra trường `type` của dòng kết quả, nên bất kỳ dòng top-level nào có `subtype` dạng chuỗi cũng có thể bị lấy làm dòng kết quả tại `tools/factory/src/blueprint-executor.ts:137`.
- Trường trả về chỉ gồm mã thoát, `subtype`, `usage` nguyên văn, `durationMs` khi là số và `sessionId` khi là chuỗi tại `tools/factory/src/blueprint-executor.ts:147`.
- Hàm parse không giữ các trường `error`, `stopReason` và `finalText` của dòng kết quả, cũng không giữ stderr của tiến trình agent tại `tools/factory/src/blueprint-executor.ts:130`.
- Khi tiến trình bị timeout theo `timeoutMs`, hàm parse tự đặt `subtype` là `timeout` thay vì subtype do engine trả tại `tools/factory/src/blueprint-executor.ts:142`.
- Máy trạng thái đặt mặc định 100 lượt cho một lần gọi agent, trần 90 phút cho một lần gọi và tối đa hai lần gọi agent cho một issue tại `tools/factory/src/blueprint.ts:81`.
- Một lần gọi agent chỉ được coi là thành công khi mã thoát bằng 0 và subtype không phải `max_turns` hay `error` tại `tools/factory/src/blueprint.ts:121`.
- Máy trạng thái đẩy `usage` nguyên văn vào mảng `usages` và cộng `durationMs` vào tổng thời gian, chứ chưa chuẩn hóa usage thành token theo loại hay USD tại `tools/factory/src/blueprint.ts:227`.
- Test của executor xác nhận argv chứa `--yolo` và `--max-turns`, prompt đi qua stdin và môi trường không chứa `GH_TOKEN` hay `GITHUB_TOKEN` tại `tools/factory/src/blueprint-executor.test.ts:100`.

### Charter ba vai và cách MausBot gọi engine

Nguồn: [chief.md](../../bots/chief.md), [builder.md](../../bots/builder.md), [reviewer.md](../../bots/reviewer.md), [mausbot-setup.md](../runbooks/mausbot-setup.md) và [deploy/vps/README.md](../../deploy/vps/README.md), hồ sơ trong repo, cấp bằng chứng A.

- Chief được ghim Claude Code qua driver `claudeAgent` với model `claude-sonnet-5-5` tại `bots/chief.md:6`.
- Builder được ghim Command Code qua driver `commandCodeAgent` với model `deepseek/deepseek-v4.1-flash` tại `bots/builder.md:5`.
- Reviewer được ghim Codex qua driver `codex` với model `gpt-6.1-terra` và charter ghi lý do khác họ model với Builder là để tránh chung điểm mù tại `bots/reviewer.md:5`.
- MausBot giữ vai trò chạy ba engine, cổng chat cho người và nguồn log `usage.jsonl`, `spans.jsonl` cùng `messages.db` cho lệnh `report` và `export-log` theo spike V03-8 tại `factory/archive/versions/v0.3/spike-mausbot.md:8`.
- Từ v0.3, `pnpm factory tick` gọi thẳng HTTP loopback của MausBot để giao việc vào đúng thread mà không đánh thức Chief ở các bước cơ học theo `factory/runbooks/mausbot-setup.md:65`.
- Cả ba bot trên VPS đều bị khóa cứng `toolScope.deny` cho `close_thread` và `coordinate_bots` tại `factory/runbooks/mausbot-setup.md:59`.
- Model của Builder phải được ghim tường minh bằng `openmausbot set-model Builder --model commandCode/deepseek/deepseek-v4.1-flash` để tránh `usage.jsonl` ghi `agent-default` làm thiếu ước tính giá tại `deploy/vps/README.md:113`.
- Cả ba bot đều đặt `approval: full` trên VPS vì Codex ở chế độ `auto` gọi sandbox `bwrap` và bị AppArmor của Ubuntu 24.04 chặn tại `deploy/vps/README.md:112`.
- Spike V03-8 xác minh trên VPS lúc khảo sát rằng `cmd 1.95.0` xuất dòng NDJSON kết quả có `usage` và `durationMs` nhưng không có `costUsd`, `codex 0.174.0` xuất JSONL và không tự quy đổi `costUsd` của gói thuê bao, còn `claude 2.1.337` xuất JSON kèm token, thời lượng và chi phí ước tính từ SDK tại `factory/archive/versions/v0.3/spike-mausbot.md:61`.
- Spike V03-8 ghi nhận MausBot ghép thêm khoảng 18 đến 19 KB system prompt quản trị phòng chat vào mỗi lượt và đặt tiến trình engine tại thư mục workspace của bot thay vì tại worktree của vai tại `factory/archive/versions/v0.3/spike-mausbot.md:225`.

### Archive ba game cũ cho thấy usage và điểm gãy theo vai

Nguồn: [report-tap-dot.md](../archive/versions/v0.1/report-tap-dot.md), [report-color-slide.md](../archive/versions/v0.2/report-color-slide.md), [report-paper-kite.md](../archive/versions/v0.3/report-paper-kite.md), ba file nhật ký sự cố tương ứng và [spike-mausbot.md](../archive/versions/v0.3/spike-mausbot.md), hồ sơ trong repo, cấp bằng chứng A.

- Báo cáo v0.1 ghi Builder chạy model `gpt-6-luna` trong 12 lượt với chi phí ước tính, Chief chạy `claude-opus-5-5` trong 23 lượt với chi phí được báo từ engine, và Reviewer chạy `claude-sonnet-5-5` trong 11 lượt với chi phí được báo từ engine tại `factory/archive/versions/v0.1/report-tap-dot.md:61`.
- Báo cáo v0.2 cảnh báo 8 trong 41 lượt thiếu `costUsd` và cả 8 lượt thiếu đều thuộc Builder với model ghi là `agent-default` cùng nguồn giá `fallback` tại `factory/archive/versions/v0.2/report-color-slide.md:56`.
- Báo cáo v0.2 tách token theo vai với Builder 8 lượt và 252,1 phút chạy, Reviewer `gpt-6.1-terra` 8 lượt và 27,8 phút chạy, còn Chief `claude-sonnet-5-5` 25 lượt và 21,2 phút chạy tại `factory/archive/versions/v0.2/report-color-slide.md:62`.
- Báo cáo v0.3 cảnh báo 10 trong 25 lượt thiếu `costUsd` và cả 10 lượt thiếu đều thuộc Builder dù model đã được ghim đúng là `deepseek/deepseek-v4.1-flash`, với nguồn giá là `estimated` tại `factory/archive/versions/v0.3/report-paper-kite.md:49`.
- Báo cáo v0.3 tách token theo vai với Builder 10 lượt và 326,6 phút chạy, Reviewer 11 lượt và 12,3 phút chạy, còn Chief 4 lượt và 2,1 phút chạy tại `factory/archive/versions/v0.3/report-paper-kite.md:53`.
- Spike V03-8 đối chiếu mã nguồn CLI `command-code 1.95.0` và kết luận chính CLI gốc không trả `costUsd` cho model DeepSeek trên gói Command Code ở cả giao thức ACP lẫn headless, nên bỏ MausBot sang headless cũng không khắc phục được thiếu `costUsd` tại `factory/archive/versions/v0.3/spike-mausbot.md:206`.
- Sự cố v0.1 ghi Builder gọi `close_thread` 5 lần trong group tại `factory/archive/versions/v0.1/logs/incidents.md:15`.
- Sự cố v0.1 ghi Builder gọi sai tên `@Chief` hai lần khiến cả đội đứng im tại `factory/archive/versions/v0.1/logs/incidents.md:17`.
- Sự cố v0.2 ghi Reviewer gọi `close_thread` khi kết thúc lượt tại `factory/archive/versions/v0.2/logs/incidents.md:14`.
- Sự cố v0.2 ghi Reviewer trả PASS và gọi `@Chief` nhưng vượt `MAX_GROUP_HOPS = 3` nên Chief không chạy và group im 76,8 phút tại `factory/archive/versions/v0.2/logs/incidents.md:15`.
- Sự cố v0.2 ghi Chief giao issue bằng `coordinate_bots` với `rework: false` và MausBot từ chối vì Builder vừa hoàn thành assignment trước đó tại `factory/archive/versions/v0.2/logs/incidents.md:23`.
- Sự cố v0.2 ghi lượt verify của Builder vượt giới hạn 10 phút của công cụ shell, bị cắt giữa chừng và để lại tiến trình Vite preview giữ khóa cho lượt sau tại `factory/archive/versions/v0.2/logs/incidents.md:18`.
- Sự cố v0.2 ghi thân PR chỉ có đường dẫn tạm `/tmp/...` không theo mẫu PR và lệnh `factory next` không có đường tự sửa mà trả thẳng leo thang cho người tại `factory/archive/versions/v0.2/logs/incidents.md:24`.
- Sự cố v0.3 chỉ ghi hai lỗi lọt do Reviewer chẩn đoán trên PR đã xanh CI là HUD có thể che diều ở khung vuông và vùng va chạm lớn hơn hình vẽ, chứ không ghi lỗi parse JSON của engine tại `factory/archive/versions/v0.3/logs/incidents.md:9`.
- Không nhật ký sự cố nào trong ba lượt ghi nhận lỗi parse đầu ra JSON của `cmd -p`, `codex exec --json` hay `claude -p`, vì cả ba vai đều chạy qua MausBot chứ chưa chạy headless trong factory.

## Bằng chứng cấp B đã đọc toàn văn

Mỗi mục dưới đây là một nguồn đã đọc toàn văn bằng TinyFish fetch_content trong lượt này và mang cấp B.

### Command Code headless cho định dạng kết quả và mã thoát rõ ràng

Nguồn: [Headless Mode](https://commandcode.ai/docs/headless) (cấp B).

- Tài liệu định nghĩa `--output-format json` là luồng NDJSON gồm frame sự kiện và đúng một dòng kết quả cuối luôn đứng cuối luồng.
- Dòng kết quả luôn có `subtype` với ba giá trị `success`, `error` và `max_turns`, luôn có `usage` là tổng token của lượt, luôn có `durationMs` và luôn có `finalText`.
- Dòng kết quả chỉ có tùy chọn các trường `sessionId`, `stopReason` và `error`, và tài liệu cảnh báo lượt lỗi sớm thiếu `sessionId` cùng `stopReason` nên script không được truy cập vô điều kiện hai trường này.
- Tài liệu trích nguyên văn phần cảnh báo là lượt lỗi sớm phát ra subtype error mà không có hai trường tùy chọn đó.
- Vòng hội thoại headless chạy tối đa 100 lượt theo mặc định và nâng hay hạ bằng `--max-turns`, và chạm giới hạn thì in cảnh báo ra stderr đồng thời trả phản hồi dở dang.
- Bảng mã thoát tách riêng mã 8 cho chạm max-turns khỏi mã 0 cho thành công, mã 1 cho lỗi chung, mã 3 cho chưa xác thực, mã 5 cho giới hạn tốc độ, mã 6 cho lỗi mạng, mã 7 cho lỗi máy chủ, mã 9 cho model không trả lời và mã 10 cho thiếu credit.
- Tài liệu ghi mặc định headless chặn công cụ sửa file và chạy shell, và chỉ `--yolo` mới gỡ chặn này chứ `--permission-mode yolo` không gỡ được chặn trong headless.

### Trang model DeepSeek của Command Code cho thấy giá USD nhạy với cache và giờ cao điểm

Nguồn: [DeepSeek V4.1 Flash](https://commandcode.ai/models/deepseek-v4-1-flash) và [DeepSeek V4.1 Flash Fast](https://commandcode.ai/models/deepseek-v4-1-flash-fast) (cấp B).

- Trang của Flash ghi giá list giờ thấp điểm là 0,15 USD mỗi triệu token đầu vào, 0,60 USD mỗi triệu token đầu ra và 0,003 USD mỗi triệu token cache read, còn giờ cao điểm gấp đôi các mức này.
- Trang của Flash Fast ghi giá list giờ thấp điểm là 0,16 USD mỗi triệu token đầu vào, 0,58 USD mỗi triệu token đầu ra và 0,02 USD mỗi triệu token cache read, còn giờ cao điểm cũng gấp đôi.
- Chênh lệch giá cache read giữa hai biến thể là lý do tranh luận Flash so với Flash Fast không phân xử được bằng giá list đầu vào và đầu ra.
- Hai trang model của cùng hãng ghi các chỉ số intelligence và coding khác nhau cho cùng model Flash ở các vị trí khác nhau trên trang, nên các chỉ số benchmark trên trang model không được dùng làm bằng chứng phân xử trong lượt này.
- Cả hai trang đều không ghi trường `costUsd` trong đầu ra headless, và lượt này cũng không suy ra quy định của trường đó từ trang giá.

### Codex non-interactive cho JSONL theo lượt và usage trong turn.completed

Nguồn: [Non-interactive mode](https://learn.chatgpt.com/docs/non-interactive-mode) (cấp B).

- Tài liệu định nghĩa `codex exec` là chế độ không tương tác cho script và CI, với tiến trình chạy chảy ra stderr và chỉ tin nhắn cuối của agent chảy ra stdout theo mặc định.
- Tài liệu định nghĩa `--json` biến stdout thành luồng JSON Lines với các loại sự kiện gồm `thread.started`, `turn.started`, `turn.completed`, `turn.failed`, các sự kiện `item.*` và `error`.
- Dòng mẫu `turn.completed` mang usage gồm `input_tokens`, `cached_input_tokens`, `output_tokens` và `reasoning_output_tokens`.
- Tài liệu cho đường lấy tin nhắn cuối bằng `-o` hay `--output-last-message` và đường ép đầu ra cuối theo JSON Schema bằng `--output-schema`.
- Mặc định `codex exec` chạy trong sandbox chỉ đọc, và nâng quyền sửa file phải đặt `--sandbox workspace-write` hoặc rộng hơn.

### Codex developer commands không có cờ trần lượt hay trần tiền trong bản tham khảo đã đọc

Nguồn: [Developer commands](https://learn.chatgpt.com/docs/developer-commands) (cấp B).

- Lượt này fetch toàn văn trang tham khảo lệnh và đếm số lần xuất hiện của các chuỗi liên quan đến trần lượt và trần tiền đều bằng 0 trong toàn bộ bản văn đã lấy.
- Trang tham khảo xác nhận `codex exec` hỗ trợ `--json` để in sự kiện JSON theo dòng, `-o` để ghi tin nhắn cuối xuống file và `--output-schema` để ép phản hồi cuối theo JSON Schema.
- Kết luận absence ở đây chỉ áp cho trang tham khảo đã đọc toàn văn, chứ không khẳng định mọi phiên bản Codex tương lai đều không có cờ trần.

### Claude Code headless cho JSON kèm total_cost_usd và các bẫy nối phiên

Nguồn: [Run Claude Code programmatically](https://code.claude.com/docs/en/headless) (cấp B).

- Tài liệu định nghĩa `claude -p` là chạy không tương tác, thoát mã 0 khi thành công và thoát mã khác 0 khi lượt chạy hỏng, với lỗi trong lượt chạy được in thành kết quả trên stdout.
- Tài liệu định nghĩa `--output-format json` trả về một đối tượng JSON cấu trúc gồm kết quả, session ID và metadata, còn `stream-json` trả về JSON từng dòng cho streaming.
- Tài liệu ghi payload của `--output-format json` gồm `total_cost_usd` cùng bảng chi phí theo từng model để script theo dõi chi tiêu mà không cần tra bảng điều khiển usage, đồng thời ghi cả hai con số đều là ước tính phía client có thể lệch với hóa đơn thật.
- Tài liệu cảnh báo khi chạy tiếp một hội thoại cũ bằng `--continue` hay `--resume`, lượt chạy báo cáo tổng chi tiêu của cả hội thoại gồm cả chi tiêu của các lượt trước.
- Tài liệu ghi với đầu ra có cấu trúc theo schema, trường `structured_output` vắng mặt khi lượt chạy kết thúc mà không có đầu ra hợp lệ theo schema, và script phải kiểm tra trường có mặt trước khi dùng.
- Tài liệu cảnh báo trong luồng stream-json phải tìm thông điệp kết quả theo trường `type`, vì một thông báo tác vụ nền có thể đứng sau thông điệp kết quả và bắt đầu một lượt mới.
- Tài liệu ghi dừng lượt `claude -p` bằng SIGTERM thì tiến trình thoát mã 143 và không ghi kết quả cho lượt đang dở.

### Claude Agent SDK cho trần lượt và trần tiền tách bạch

Nguồn: [Configure your agent](https://code.claude.com/docs/en/agent-sdk/configuration) (cấp B).

- Tài liệu ghi trần lượt đặt bằng `maxTurns` hay `max_turns` và trần tiền đặt bằng `maxBudgetUsd` hay `max_budget_usd`, và cả hai trần đều tắt khi không đặt.
- Tài liệu ghi khi chạm trần lượt thì lượt chạy kết thúc bằng thông điệp kết quả có subtype là `error_max_turns`, còn chạm trần tiền thì subtype là `error_max_budget_usd`.
- Tài liệu ghi đặt trần lượt bằng 0 nghĩa là không giới hạn lượt như khi bỏ trống, còn đặt trần tiền bằng 0 bị CLI từ chối ngay lúc khởi động.
- Trang cấu hình SDK là bằng chứng cho các options của SDK, và trang headless đã đọc xác nhận CLI cũng nhận cờ `--max-budget-usd` khi chạy `-p`.

## Bảng đối chiếu từng harness

Mục này là tổng hợp của lượt nghiên cứu và không mang dòng `Nguồn:`.

| Harness và vai hiện tại | Tín hiệu máy đọc được | Usage đo được tới đâu | Điểm gãy đã chứng minh |
| --- | --- | --- | --- |
| Command Code qua MausBot cho Builder trước blueprint | Chat và thao tác công cụ trong phòng, bàn giao bằng khối văn 6 dòng và hành động trên GitHub | `usage.jsonl` tách được token chưa cache, đã cache và output theo lượt, nhưng `costUsd` thiếu ở mọi lượt Builder trong v0.2 và v0.3 | Model không ghim ghi `agent-default` làm USD rơi xuống `fallback` ở v0.2; timeout shell 10 phút cắt verify và để sót tiến trình ở v0.2 |
| Command Code headless `cmd -p` cho Builder trong blueprint | NDJSON frame sự kiện cộng một dòng kết quả cuối có `subtype`, `usage`, `durationMs`, `finalText`, mã thoát tách riêng cho max-turns | Executor giữ `usage` nguyên văn cùng `durationMs` và `sessionId` tùy chọn, máy trạng thái chưa chuẩn hóa token theo loại và chưa có USD | Parse hiện tại không kiểm `type` của dòng kết quả, bỏ `error` cùng `stopReason` cùng `finalText` và stderr, nuốt mọi dòng parse lỗi; timeout tự đặt subtype `timeout` |
| Codex qua MausBot cho Reviewer | Chat trong phòng cộng review gốc trên GitHub và comment chẩn đoán có mẫu | `usage.jsonl` tách được token theo lượt, nhưng USD của Reviewer là `estimated` trong report v0.2 và v0.3 chứ không phải `reported` | Sandbox auto của Codex bị AppArmor chặn trên Ubuntu 24.04 nên VPS phải đặt `approval: full`; REVIEWER trả PASS bị mất nhịp trong phòng vì chạm `MAX_GROUP_HOPS` ở v0.2 |
| Codex headless `codex exec --json` cho Reviewer nếu thay MausBot | JSONL sự kiện theo lượt gồm `turn.completed` và `turn.failed`, tin nhắn cuối ghi bằng `-o`, đầu ra cuối ép được theo JSON Schema | Mỗi `turn.completed` mang bốn trường token gồm cả reasoning, nhưng trang tham khảo đã đọc không có cờ trần lượt hay trần tiền và không có USD trong sự kiện usage | Lượt này chưa chứng minh điểm gãy parse của `codex exec` trong factory vì Reviewer chưa từng chạy đường này trong archive, chỉ mới xác minh lệnh trên VPS ở spike V03-8 |
| Claude Code qua MausBot cho Chief | Chat trong phòng cộng hành động trên GitHub cho BRIEF, chia issue, phát hành và leo thang | Chief là vai duy nhất có USD nhãn `reported` trong cả ba report, với model đổi từ Opus ở v0.1 sang Sonnet từ v0.2 | Chief làm relay cơ học 21 trong 25 lượt ở v0.2 tốn phần lớn chi phí của vai; `coordinate_bots` sai cờ `rework` bị từ chối ở v0.2 |
| Claude Code headless `claude -p` cho Chief nếu thay MausBot | Một JSON khi dùng `--output-format json`, NDJSON khi dùng `stream-json`, và `structured_output` chỉ khi kết quả khớp schema | Payload JSON gồm usage và `total_cost_usd` theo từng model, nhưng chi phí là ước tính phía client và tổng của phiên nối tiếp gồm cả lượt trước | Lượt này chưa chứng minh điểm gãy parse của `claude -p` trong factory vì Chief chưa từng chạy đường này trong archive, chỉ có cảnh báo tài liệu về `structured_output` vắng mặt và kết quả bị lượt mới đứng sau trong stream |

## Đọc các điểm gãy theo vai

Mục này là tổng hợp của lượt nghiên cứu và không mang dòng `Nguồn:`.

### Builder trên Command Code

- Rào cản tin cậy thứ nhất của Builder là USD không đo trực tiếp được vì engine không trả `costUsd`, nên mọi sắp xếp theo tiền phải qua bảng giá ngoài và nhãn nguồn giá phải giữ riêng `reported`, `estimated` hay `fallback`.
- Rào cản tin cậy thứ hai là giá cache read chi phối tổng tiền khi phần lớn đầu vào là cache read, và giá cache read khác nhau theo biến thể model và theo giờ cao điểm hay thấp điểm trên trang model đã đọc.
- Rào cản tin cậy thứ ba là adapter parse của blueprint hiện mỏng hơn tài liệu, vì tài liệu hứa `error` và `stopReason` ở một số kết quả lỗi nhưng code không giữ hai trường này để máy trạng thái phân biệt lỗi xác thực, lỗi mạng và chạm trần lượt ngoài mã thoát.
- Rào cản tin cậy thứ tư là timeout của code gọi ghi đè subtype thành `timeout`, làm mất subtype thật của engine nếu tiến trình kịp phát dòng kết quả trước khi bị giết.
- Điểm mạnh đã có của đường headless là mã thoát tách riêng cho max-turns và dòng kết quả luôn có usage cùng duration, nên trần lượt và thời gian tường đo được mà không cần bóc chat.

### Reviewer trên Codex

- Rào cản tin cậy thứ nhất của Reviewer headless là không có cờ trần lượt hay trần tiền trong trang tham khảo đã đọc, nên một lượt review chạy dài chỉ dừng khi code gọi áp timeout ngoài và tự cộng dồn usage từ các sự kiện `turn.completed`.
- Rào cản tin cậy thứ hai là usage nằm rải theo từng sự kiện `turn.completed`, nên code gọi phải cộng đúng các lượt hoàn thành và phân biệt lượt `turn.failed` không có usage đầy đủ.
- Rào cản tin cậy thứ ba là đường MausBot hiện tại đã chứng minh sandbox mặc định của Codex gãy trên Ubuntu 24.04 vì AppArmor, nên adapter headless cho Reviewer phải chọn sandbox và approval tường minh ngay từ đầu.
- Điểm mạnh đã có của đường headless là `-o` ghi tin nhắn cuối xuống file tách hẳn khỏi luồng sự kiện, và `--output-schema` ép được phán quyết cuối của Reviewer thành JSON khớp schema thay vì bóc văn xuôi.

### Chief trên Claude Code

- Rào cản tin cậy thứ nhất của Chief headless là `total_cost_usd` của phiên nối tiếp gồm cả lượt trước, nên báo cáo cộng dồn chi phí theo lượt sẽ đếm trùng nếu lấy nguyên văn trường này cho từng lần gọi nối tiếp.
- Rào cản tin cậy thứ hai là `structured_output` có thể vắng mặt khi lượt chạy kết thúc không hợp lệ theo schema, nên code gọi phải coi vắng mặt là một kết quả lỗi riêng chứ không phải JSON rỗng đạt.
- Rào cản tin cậy thứ ba là luồng stream-json có thể có lượt mới bắt đầu sau thông điệp kết quả của lượt trước, nên code gọi không được dừng đọc luồng ngay ở kết quả đầu tiên.
- Điểm mạnh đã có của Claude so với hai harness còn lại là có cả trần lượt lẫn trần tiền bằng cờ của CLI và SDK, cùng subtype riêng cho từng loại chạm trần.
- Chief là vai ít lượt nhất trong archive v0.3 với 4 lượt nên chi phí benchmark đổi model cho Chief thấp hơn hẳn hai vai còn lại.

### Lớp MausBot dùng chung cho cả ba vai

- Bằng chứng archive cho thấy phần lớn điểm gãy máy đọc được đã chứng minh thuộc lớp điều phối trong phòng chat chứ không thuộc engine, gồm hop limit, assignment lifecycle của `coordinate_bots`, gọi công cụ cấm và nhắc tên bot sai.
- Lớp `tick` cộng `toolScope.deny` đã xử lý đúng các điểm gãy đó ở tầng máy chủ, nên tranh luận giữ hay bỏ MausBot cho planning không cần benchmark model mới.
- Chi phí cố hữu còn lại của MausBot là system prompt phòng chat cộng vào mỗi lượt và tiến trình không chạy thẳng tại worktree của vai, nên đường headless của blueprint chỉ thay Builder và Reviewer khi `tick` không còn cần mặt chat cho hai vai đó.

## Ứng viên mặc định từng vai

Mục này là đề xuất của lượt nghiên cứu và không mang dòng `Nguồn:`.

- Chief giữ Claude Code với `claude-sonnet-5-5` làm mặc định cho BRIEF, chia issue, phát hành và leo thang, vì archive cho thấy vai này ít lượt và là vai duy nhất có USD được báo trực tiếp từ engine.
- Builder giữ Command Code với `deepseek/deepseek-v4.1-flash` làm mặc định cho blueprint, vì executor hiện tại đã dựng quanh dòng kết quả NDJSON và mã thoát max-turns của đúng harness này.
- Reviewer giữ Codex với `gpt-6.1-terra` làm mặc định, vì charter đặt chủ ý khác họ model với Builder để tránh điểm mù chung và archive chưa có số đối chứng nào bác bỏ chủ ý đó.
- Không vai nào đổi model trong lượt nghiên cứu này, vì cả bốn tranh luận bên dưới đều chưa có số trên bộ việc đóng băng dùng chung.

## Tranh luận phải dựng bộ việc đóng băng mới phân xử được

Mục này là đề xuất của lượt nghiên cứu và không mang dòng `Nguồn:`.

- Mọi bộ việc bên dưới đóng băng gồm prompt gốc lấy từ issue và BRIEF ở SHA nền cố định, lệnh verify đầy đủ không đổi, thước chấm ghi trước khi chạy và trần tối đa hai lần gọi agent cho mỗi việc.
- Mọi lượt chạy benchmark phải ghi subtype, mã thoát, số lượt đã dùng, `durationMs`, token đã chuẩn hóa ngay lúc chạy và nhãn nguồn giá, chứ không đọc lại từ artifact đã hết hạn.

### Tranh luận 1: Builder Flash đổi sang Flash Fast trong cùng Command Code

- Câu hỏi phân xử là tốc độ của Flash Fast có thắng được chênh lệch giá cache read hay không khi phần lớn token đầu vào của Builder trong archive là cache read.
- Việc mẫu thứ nhất là làm issue #91 của `paper-kite` về va chạm dây, tăng tốc và ván dưới 30 giây từ SHA nền trước PR của việc này.
- Việc mẫu thứ hai là làm issue #43 của `color-slide` về qua màn, ba màn tăng dần và par tối ưu từ SHA nền trước PR của việc này.
- Việc mẫu thứ ba là làm issue #17 của `tap-dot` về test `restores progress` vẫn flaky vì `hitTarget` hết hạn trước reload.
- Việc mẫu thứ tư là làm issue #4 của `tap-dot` về khung chơi được 30 giây chạm chấm tính điểm ở cả ba khung hình.
- Việc mẫu thứ năm là làm issue #90 của `paper-kite` về dây chuông gió, khe và tính điểm.
- Chỉ số phân xử gồm tỷ lệ verify đầy đủ đạt trong trần hai lần gọi agent, tổng `durationMs` của các lần gọi đạt, tổng token theo loại đã chuẩn hóa và số vi phạm đường cấm bị cổng chụp diff bắt.
- Flash Fast chỉ thay được Flash khi đạt cùng tỷ lệ verify trên bộ đóng băng và tổng thời gian tường thấp hơn có ý nghĩa sau khi quy token cache read theo bảng giá ghi trước.

### Tranh luận 2: Builder Flash đổi sang model mạnh hơn cùng harness Command Code

- Câu hỏi phân xử là model đắt hơn có giảm lượt sửa sau verify và giảm thời gian người chờ trên các việc cứng hay không, thay vì chỉ giảm token trên việc dễ.
- Bộ việc đóng băng dùng bốn việc cứng là issue #91 của `paper-kite`, issue #43 của `color-slide`, issue #44 của `color-slide` về lưu màn đã qua và kỷ lục bước, cùng issue #17 của `tap-dot` về flaky.
- Việc mẫu đối chứng dễ là issue #92 của `paper-kite` về điểm cao nhất, song ngữ và ảnh ba tỉ lệ, vốn được duyệt ngay lượt đầu trong archive để giữ một việc dễ trong bộ.
- Chỉ số phân xử gồm số lượt Reviewer phải trả lại trên review mù của mỗi bản làm, số lần chạm trần max-turns, tổng token đã chuẩn hóa và chi phí quy đổi ghi rõ giả định giá cache read.
- Model mạnh hơn chỉ thay được Flash khi thắng trên nhóm việc cứng về số lượt sửa và thời gian chờ, chứ không thắng bằng điểm benchmark của hãng trên trang model.

### Tranh luận 3: Reviewer Codex đổi sang Claude khác họ

- Câu hỏi phân xử là reviewer khác họ có bắt được nhiều lỗi lọt qua CI hơn và ít báo sai hơn trên cùng một tập PR đóng băng hay không.
- Việc mẫu thứ nhất là chấm PR #94 của `paper-kite` ở SHA bị chẩn đoán HUD có thể che diều ở khung vuông dù CI xanh.
- Việc mẫu thứ hai là chấm PR #96 của `paper-kite` ở SHA bị chẩn đoán vùng va chạm lớn hơn hình vẽ dù CI xanh.
- Việc mẫu thứ ba là chấm PR #50 của `color-slide` ở ca màn thắng không hiện số bước vì truyền sai trường giá trị.
- Việc mẫu thứ tư là chấm PR #8 của `tap-dot` ở ca Builder xóa ba test mà không có test thay thế.
- Việc mẫu thứ năm là chấm PR #54 của `color-slide` ở ca bằng chứng PNG không nằm trong `test-results/` nên phải trả BLOCKED.
- Việc mẫu thứ sáu là viết chẩn đoán nguyên nhân gốc cho ca va chạm dây của `paper-kite` từ log CI và diff đóng băng mà không được sửa code.
- Chỉ số phân xử gồm độ bao phủ lỗi đã biết, số báo động sai trên PR sạch đối chứng, độ đúng của chẩn đoán theo danh mục lỗi ghi trước và thời gian chạy kèm token của lượt review.
- Reviewer khác họ chỉ thay được `gpt-6.1-terra` khi thắng về độ bao phủ lỗi đã biết mà không tăng báo động sai trên cùng tập đóng băng.

### Tranh luận 4: Chief Sonnet đổi sang Opus

- Câu hỏi phân xử là Opus có lập BRIEF và chia issue đúng hơn Sonnet trên cùng đầu vào một câu ý tưởng hay không, vì archive v0.2 đã ghi một lỗi phụ thuộc issue do Chief tự sửa.
- Việc mẫu thứ nhất là lập BRIEF năm cột cho ý tưởng một câu kiểu của `tap-dot` kèm checklist duyệt năm câu.
- Việc mẫu thứ hai là lập BRIEF năm cột cho ý tưởng một câu kiểu của `color-slide` kèm checklist duyệt năm câu.
- Việc mẫu thứ ba là lập BRIEF năm cột cho ý tưởng một câu kiểu của `paper-kite` kèm checklist duyệt năm câu.
- Việc mẫu thứ tư là chia một BRIEF đã duyệt thành ba đến sáu issue đúng thứ tự phụ thuộc và đúng số thứ tự thật.
- Việc mẫu thứ năm là viết tóm tắt leo thang cho ca kỹ thuật bằng chứng PNG của `color-slide` để người quyết định bước tiếp.
- Chỉ số phân xử gồm rubric người chấm mù cho từng cột BRIEF, tỷ lệ phụ thuộc issue đúng ngay lần đầu, lỗi sót về giấy phép và IP thứ ba, cùng token và thời gian của lượt lập kế hoạch.
- Chief Opus chỉ thay được Sonnet khi thắng rubric BRIEF và phụ thuộc issue trên bộ đóng băng, vì chi phí của vai này thấp nên chênh lệch tiền đơn độc không đủ lý do đổi.

## Tranh luận không cần benchmark

Mục này là tổng hợp của lượt nghiên cứu và không mang dòng `Nguồn:`.

- Việc ghim tường minh model của Builder thay vì để `agent-default` không cần benchmark, vì archive đã chứng minh model không ghim làm vỡ mapping giá dù token vẫn đếm được.
- Việc cứng hóa adapter parse của Command Code không cần benchmark model, vì đây là việc code xử lý các trường tài liệu đã hứa gồm kiểm tra dòng kết quả đúng loại, giữ `error`, `stopReason`, `finalText` và stderr, cùng kịch bản NDJSON giả trong test đơn vị.
- Việc áp trần lượt và ngân sách ngoài cho Codex không cần benchmark model, vì trang tham khảo đã đọc không có cờ trần và code gọi chỉ cần timeout cộng dồn usage từ `turn.completed` được kiểm bằng luồng giả.
- Việc xử lý `total_cost_usd` của Claude không cần benchmark model, vì tài liệu đã nói rõ tổng của phiên nối tiếp gồm cả lượt trước và adapter chỉ cần ghi độ lệch giữa tổng phiên và tổng từng lượt tại lúc chạy.
- Việc giữ `toolScope.deny` và `tick` thay `coordinate_bots` không cần benchmark model, vì các sự cố v0.2 đã chứng minh đường điều phối cũ gãy ở tầng phòng chat và đường mới đã khóa được bằng cổng kỹ thuật.
- Việc chuẩn hóa usage thành token theo loại ngay lúc chạy agent không cần benchmark model, vì đây là điều kiện tiên quyết để mọi tranh luận ở trên đo được thay vì lưu `usage` nguyên văn chưa hiểu cấu trúc.

## Khuyến nghị cho ADR sau

Mục này là đề xuất của lượt nghiên cứu và không mang dòng `Nguồn:`.

- ADR tiếp theo nên chốt mặc định từng vai là Chief Claude Sonnet, Builder Command Code DeepSeek Flash và Reviewer Codex Terra cho tới khi một trong bốn tranh luận đóng băng ở trên có số thắng rõ ràng.
- ADR nên chốt hợp đồng đo dùng chung là mọi lần gọi agent ghi subtype, mã thoát, token theo loại, thời gian tường và nhãn nguồn giá ngay tại lúc chạy, và cấm gộp USD `reported`, `estimated` và `fallback` thành một con số không nhãn.
- ADR nên chốt trần theo từng harness gồm `--max-turns` cho Command Code và Claude, `--max-budget-usd` cho Claude khi chạy headless, và timeout ngoài cộng dồn usage cho Codex.
- ADR nên chốt hợp đồng parse theo harness gồm chỉ lấy dòng kết quả đúng loại của Command Code, cộng dồn `turn.completed` và lấy tin cuối bằng file của Codex, và kiểm tra trường cấu trúc có mặt trước khi dùng của Claude.
- ADR nên ghi điều kiện mở benchmark là tranh luận đổi model được nêu thành câu hỏi cụ thể kèm bộ việc đóng băng và ngưỡng thắng ghi trước, thay vì đổi model vì cảm giác hay điểm benchmark của hãng.
- ADR nên ghi riêng tranh luận thay đường chạy của Reviewer từ MausBot sang `codex exec` headless là tranh luận harness cần phép đo tương đương trên tập review đóng băng, không phải tranh luận model thuần túy.
- ADR nên bác dùng giá list của một thời điểm làm số tiền thật của Builder, vì giá cache read và giá giờ cao điểm thay đổi theo biến thể model và theo giờ chạy.

## Còn chưa kiểm được

- Lượt này chưa chạy agent thật tốn phí của cả ba harness, nên chưa có dòng usage thật của blueprint trên GitHub Actions để đối chiếu hình dạng token mà Command Code trả về trong môi trường đó.
- Lượt này chưa chạy `codex exec --json` và `claude -p` trong factory, nên các điểm gãy của hai đường headless này mới ở mức tài liệu và lệnh đã xác minh trên VPS ở spike cũ.
- Lượt này chưa đối chiếu model catalog thật mà Command Code trả về lúc chạy benchmark, nên ứng viên model mạnh hơn trong tranh luận hai phải được chốt tên cụ thể khi dựng bộ việc chứ không chọn từ trang giá.
- Lượt này chưa có số phút người cho các gate trong archive theo từng vai, nên các tranh luận trên chỉ đo token, thời gian máy và kết quả verify hay review chứ chưa đo phút người.
