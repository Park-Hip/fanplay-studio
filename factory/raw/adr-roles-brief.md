# Chốt ADR cho vai và tách nhiệm vụ

Ngày: 2026-12-12. Trạng thái: brief chuẩn bị grill; chưa chốt quyết định nào và chưa tạo ADR.

Câu hỏi: ADR cho vai và tách nhiệm vụ phải chốt định nghĩa từng worker gồm model ứng viên, công cụ được phép, phạm vi file và quyền GitHub theo từng vai, đầu vào ngữ cảnh sạch của Reviewer, biên planning của Chief với build headless khi blueprint chạy, và bộ lỗi đóng băng cùng điều kiện kích hoạt benchmark đối chứng khi tranh luận gộp hay bỏ vai ra sao?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) về việc MausBot thu hẹp thành mặt planning và mỗi thành phần trên đường MVP cần một ADR riêng sau spike.
Hạn giờ: 2 giờ.
Điều kiện dừng: Người vận hành chốt hoặc hoãn tường minh từng quyết định theo thứ tự đề xuất dưới đây, và phần chờ benchmark được ghi thành điều kiện mở lại thay vì ngầm coi là đã chứng minh.

## Cách đọc brief này

- Brief này chỉ chuẩn bị hồ sơ quyết định cho lượt grill và không tự chốt thay người vận hành.
- Mỗi quyết định dưới đây gồm hiện trạng kèm dòng charter, bằng chứng archive và ngoài đã thu, đề xuất của brief, phương án thay thế, và bằng chứng còn thiếu.
- Đề xuất của brief là phương án khởi điểm để tranh luận chứ không phải nội dung đã chấp nhận cho ADR.
- Bằng chứng archive lấy từ findings vai và tách nhiệm vụ đã tổng hợp incidents v0.1 đến v0.3 kèm report từng phiên bản.
- Bằng chứng ngoài chỉ gồm nguồn đã đọc toàn văn trong findings vai và tách nhiệm vụ và findings model và harness từng vai.
- Findings model và harness từng vai được dùng cho phần model ứng viên, trần lượt, định dạng đầu ra máy đọc được và usage theo harness.

## Danh sách quyết định và đề xuất một dòng

1. Định nghĩa worker Chief là câu hỏi nền vì planning là mặt người duy nhất còn giữ chat, và brief đề xuất Chief là worker planning-only trên Claude Sonnet với quyền ghi hẹp ở BRIEF và issue.
2. Định nghĩa worker Builder là câu hỏi chốt vai ghi duy nhất, và brief đề xuất Builder là vai ghi duy nhất trong games với hình dạng headless qua blueprint làm mặc định khi blueprint chạy.
3. Định nghĩa worker Reviewer là câu hỏi chốt khâu kiểm độc lập, và brief đề xuất Reviewer là worker đọc và chấm độc lập khác họ model với Builder mà không sửa code và không tự gộp.
4. Đầu vào ngữ cảnh sạch của Reviewer là câu hỏi quyết định Reviewer được đọc gì và cấm đọc gì từ hội thoại build, và brief đề xuất đọc từ diff, issue, BRIEF, CI và ảnh ba khung tại đúng SHA mà cấm hội thoại và vết suy luận của Builder.
5. Biên giữa planning của Chief với build headless khi blueprint chạy là câu hỏi quyết định điểm bàn giao từ chat sang GitHub, và brief đề xuất blueprint là đường điều phối duy nhất kể từ khi BRIEF đã duyệt và issue đã lên GitHub.
6. Bộ lỗi đóng băng là câu hỏi quyết định việc archive nào được dùng làm thước phân xử, và brief đề xuất đóng băng nhóm lỗi hành vi Reviewer bắt được cộng nhóm lỗi planning của Chief và nhóm cổng bằng chứng.
7. Điều kiện kích hoạt benchmark đối chứng là câu hỏi quyết định khi nào tranh luận gộp hay bỏ vai buộc phải có số, và brief đề xuất chỉ gộp hay bỏ một vai khi benchmark cùng commit và cùng model trên bộ đóng băng cho kết quả thắng theo ngưỡng ghi trước.

## Quyết định 1: Định nghĩa worker Chief gồm model, công cụ, phạm vi file và quyền GitHub ra sao?

- Hiện trạng: Chief chạy Claude Code qua claudeAgent với model claude-sonnet-5-5 tại bots/chief.md:6.
- Hiện trạng: Chief dùng tài khoản GitHub parkhip-bot quyền Write không Admin tại bots/chief.md:7.
- Hiện trạng: Chief làm việc trong worktree chief tại bots/chief.md:8.
- Hiện trạng: Chief chỉ chạy ở bốn điểm gồm lập BRIEF tại bots/chief.md:17, chia issue tại bots/chief.md:18, phát hành SHIP_GAME tại bots/chief.md:19 và xử lý leo thang ESCALATE_HUMAN tại bots/chief.md:20.
- Hiện trạng: Chief không viết code game, không tự đọc code chẩn đoán thay Reviewer, không chạy coordinate_bots hay close_thread và không tự chạy gh pr merge tại bots/chief.md:31.
- Hiện trạng: Chief được dặn không chạy pnpm factory tick từ shell của bot tại bots/chief.md:22.
- Bằng chứng archive: Sau khi tick làm điều phối cơ học ở v0.3 thì Chief chỉ còn 4 lượt và 2,1 phút chạy trong report v0.3.
- Bằng chứng archive: Ở v0.2 thì 21 trong 25 lượt Chief là chuyển tin cơ học tốn phần lớn chi phí của vai trước khi tick thay thế phần đó.
- Bằng chứng archive: Ba lỗi planning của Chief gồm tiêu chí --workers=1 sai ở v0.1 S12, ghi nhầm phụ thuộc issue ở v0.2 S1 và giao việc với rework false ở v0.2 S13 đều không do chính Chief tự phát hiện tại khâu đặt tiêu chí.
- Bằng chứng ngoài: Anthropic mô tả lead agent cần mô tả việc, mục tiêu, định dạng đầu ra và biên trách nhiệm rất rõ cho subagent, và lỗi sớm gồm subagent trùng việc khi mô tả việc thiếu rõ ràng.
- Bằng chứng ngoài: Warp giữ người ở vai phê duyệt spec và gộp PR theo chính sách của repo trong khi factory tự động xử lý các stage trước bàn giao.
- Bằng chứng ngoài: Claude Code có trần lượt và trần tiền rõ ràng cùng total_cost_usd trong đầu ra JSON, nhưng tổng tiền của phiên nối tiếp gồm cả các lượt trước nên không cộng dồn nguyên văn được.
- Đề xuất của brief: ADR nên định nghĩa Chief là worker planning-only dùng Claude Code với claude-sonnet-5-5 làm mặc định cho tới khi benchmark Sonnet so với Opus cho số thắng rõ ràng.
- Đề xuất của brief: ADR nên giới hạn phạm vi file của Chief ở games/<slug>/BRIEF.md và việc tạo nhánh game/<slug> từ game-shell, và cấm Chief sửa code game ngoài BRIEF đó.
- Đề xuất của brief: ADR nên giới hạn công cụ của Chief ở đọc tài liệu, ghi BRIEF, tạo nhãn, tạo issue và đọc tiến độ bằng factory next ở chế độ chỉ đọc.
- Đề xuất của brief: ADR nên giữ tài khoản parkhip-bot quyền Write không Admin cho Chief chỉ để tạo nhánh, đẩy BRIEF và tạo issue, và ghi tường minh ngoại lệ này thay vì suy ra từ quyền dùng chung với Builder.
- Phương án thay thế: Giữ Chief đủ bốn điểm như charter hiện hành gồm cả SHIP_GAME tự mở PR phát hành vào main sẽ làm phạm vi quyền của Chief rộng hơn planning-only thuần túy.
- Phương án thay thế: Gộp Chief vào Builder thành vòng evaluator-optimizer trong một điều phối sẽ bỏ bot Chief riêng và cho Builder làm luôn BRIEF, chia issue, ship và leo thang.
- Bằng chứng còn thiếu: Lượt này chưa có benchmark Sonnet so với Opus trên bộ BRIEF đóng băng nên chưa có số để đổi model mặc định của Chief.
- Bằng chứng còn thiếu: Archive chưa tách được token và phút người cho riêng bước BRIEF, chia issue và ship nên chưa tính được giá planning của Chief theo từng điểm chạm.

## Quyết định 2: Định nghĩa worker Builder gồm model, công cụ, phạm vi file và quyền GitHub ra sao?

- Hiện trạng: Builder chạy Command Code qua commandCodeAgent với model deepseek/deepseek-v4.1-flash tại bots/builder.md:5.
- Hiện trạng: Builder dùng tài khoản GitHub parkhip-bot quyền Write không Admin tại bots/builder.md:6.
- Hiện trạng: Builder làm việc trong worktree builder tại bots/builder.md:7.
- Hiện trạng: Builder chỉ sửa trong games/<slug>/ với phạm vi khoảng dưới 300 dòng thay đổi và chỉ thêm pnpm-lock.yaml khi issue hoặc BRIEF yêu cầu rõ tại bots/builder.md:16 và bots/builder.md:21.
- Hiện trạng: Builder chạy verify đầy đủ trên commit cuối, tự xem ảnh PNG ba khung, sinh thân PR bằng pr-body, push rồi mở PR kèm auto-merge tại bots/builder.md:19.
- Hiện trạng: Builder không sửa ngoài games/<slug>/, không chạm wrapper contract hay readiness.allow.json, không tự gộp tay PR, không push thẳng vào main hay game/<slug> và không đóng issue tại bots/builder.md:31 và bots/builder.md:32.
- Hiện trạng: Đường headless trong blueprint dùng đúng deepseek/deepseek-v4.1-flash làm model mặc định tại tools/factory/src/blueprint-executor.ts:14.
- Hiện trạng: Môi trường của agent headless chỉ gồm COMMAND_CODE_API_KEY cộng danh sách biến hệ thống cho phép và không chứa token GitHub tại tools/factory/src/blueprint-executor.ts:99.
- Bằng chứng archive: Builder tự kiểm bằng verify và test của chính mình bắt được nhiều lỗi chạy lặp và hạ tầng trong lúc làm, nhưng bỏ sót các lỗi hành vi gồm v0.2 S7 sai chuỗi số bước, v0.3 S1 HUD che diều và v0.3 S3 hitbox lớn hơn hình vẽ.
- Bằng chứng archive: Incidents không đếm được số lỗi Builder đã bắt trước khi mở PR vì incidents chủ yếu ghi sự cố lọt hoặc kẹt.
- Bằng chứng ngoài: Anthropic mô tả vòng evaluator-optimizer hợp khi tiêu chí rõ ràng và việc tinh chỉnh lặp lại cho giá trị đo được, và phụ lục coding agent nói agent lặp lại dựa trên kết quả test tự động.
- Bằng chứng ngoài: Cognition khuyến cáo việc ghi giữ một luồng và các agent khác đóng góp trí tuệ thay vì tự ghi, vì hành động mang quyết định ngầm nên quyết định xung đột cho kết quả xấu.
- Bằng chứng ngoài: Stripe mô tả blueprint là máy trạng thái xen nút code tất định với nút agent cho việc hẹp, và nút tất định lo commit, kiểm tra và mở PR trong khi agent lo phần làm việc hẹp.
- Bằng chứng ngoài: Command Code headless trả dòng kết quả cuối luôn có subtype, usage, durationMs và finalText, và chỉ --yolo mới gỡ chặn công cụ sửa file và chạy shell trong headless.
- Đề xuất của brief: ADR nên định nghĩa Builder là vai ghi duy nhất dưới dạng headless qua blueprint khi blueprint chạy, với Command Code và deepseek/deepseek-v4.1-flash làm mặc định cho tới khi benchmark Flash so với Flash Fast hoặc model mạnh hơn cùng harness cho số thắng.
- Đề xuất của brief: ADR nên giới hạn tiến trình agent headless ở việc sửa file trong games/<slug>/ cộng pnpm-lock.yaml có điều kiện, và cấm agent giữ token GitHub, tự commit, tự push, tự mở PR hay tự gộp trong cùng tiến trình.
- Đề xuất của brief: ADR nên giao các bước tất định gồm commit, verify, push nhánh issue, mở PR và bật auto-merge kèm chốt SHA cho code bao quanh agent, vì các bước đó không cần suy luận của model.
- Đề xuất của brief: ADR nên giữ nguyên cấm sửa wrapper contract, cấm làm yếu test và cấm push thẳng vào main hay game/<slug> cho cả Builder chat lẫn Builder headless.
- Phương án thay thế: Giữ Builder chat qua MausBot như v0.3 với shell đầy đủ và tự chạy gh và git sẽ đơn giản khi chuyển đổi nhưng để quyền ghi nằm trong tiến trình agent.
- Phương án thay thế: Cho Builder tự review luôn thay đổi của chính mình theo mặc định của Warp sẽ bỏ khâu kiểm độc lập ở cuối vòng trừ khi quy trình chứng minh cần độc lập thật.
- Bằng chứng còn thiếu: Lượt này chưa có lượt blueprint thật trên GitHub Actions để đo usage, thời lượng và tỉ lệ đạt của Builder headless trong factory.
- Bằng chứng còn thiếu: Builder không có costUsd từ engine trong cả v0.2 và v0.3 nên mọi so sánh tiền của Builder chỉ là quy đổi ước tính theo bảng giá ngoài.
- Bằng chứng còn thiếu: Adapter parse hiện tại bỏ mất error, stopReason, finalText và stderr của dòng kết quả Command Code nên chưa phân biệt sạch lỗi xác thực, lỗi mạng và chạm trần lượt ngoài mã thoát.

## Quyết định 3: Định nghĩa worker Reviewer gồm model, công cụ, phạm vi file và quyền GitHub ra sao?

- Hiện trạng: Reviewer chạy Codex qua driver codex với model gpt-6.1-terra khác họ model với Builder để tránh chung điểm mù tại bots/reviewer.md:5.
- Hiện trạng: Reviewer dùng tài khoản parkhip-bot-junior là Code Owner của games/** tại bots/reviewer.md:6.
- Hiện trạng: Reviewer làm việc trong worktree review tại bots/reviewer.md:7.
- Hiện trạng: Reviewer ở chế độ REVIEW_PR chạy pr-check, đối chiếu diff với issue và BRIEF tại đúng SHA, tải artifact e2e-evidence và mở trực tiếp PNG ba khung tại bots/reviewer.md:17 và bots/reviewer.md:19.
- Hiện trạng: Reviewer gửi gh pr review approve hoặc request-changes kèm SHA, CI run và đường dẫn PNG đã xem tại bots/reviewer.md:20.
- Hiện trạng: Reviewer ở chế độ DIAGNOSE checkout detach đúng SHA trong worktree review để tái hiện lỗi và đăng một comment DIAGNOSIS trên issue tại bots/reviewer.md:22 và bots/reviewer.md:23.
- Hiện trạng: Reviewer không sửa code, không commit hay push nhánh của Builder, không tự chạy gh pr merge, không đóng PR hay issue tại bots/reviewer.md:30 và bots/reviewer.md:32.
- Bằng chứng archive: Reviewer bắt được năm dòng incidents gồm v0.1 S3 xoá test, v0.1 S10 test chập chờn ngoài việc, v0.2 S7 sai chuỗi số bước, v0.3 S1 HUD che diều ở khung vuông và v0.3 S3 hitbox lớn hơn hình vẽ.
- Bằng chứng archive: Trong năm dòng đó thì ba dòng là lỗi hành vi sản phẩm chạy sai gồm v0.2 S7, v0.3 S1 và v0.3 S3, cộng thêm lỗi cạnh diều ở PR #93 bị bắt ngay lượt đầu ở v0.3.
- Bằng chứng archive: Giá Reviewer ở mẫu v0.3 là 11 lượt và 12,3 phút chạy khi Reviewer không còn chạy lại full verify thường lệ mà dùng bằng chứng CI.
- Bằng chứng ngoài: Cognition cập nhật báo cáo Devin Review bắt trung bình 2 lỗi mỗi PR trên các PR do Devin viết và khoảng 58% trong số đó là lỗi nặng.
- Bằng chứng ngoài: Warp nói chỉ gán worker review riêng khi quy trình đòi động review độc lập thật, và Reviewer ở stage review vẫn không tự phê duyệt hay tự gộp PR.
- Bằng chứng ngoài: Spotify Honk đặt các verifier độc lập trước khi mở PR và thêm LLM judge nhận diff và prompt gốc để chặn agent đi quá phạm vi prompt.
- Bằng chứng ngoài: Stripe Minions không có một LLM reviewer riêng làm cổng cuối mà dựa vào nút tất định, CI có giới hạn vòng lặp và người duyệt PR ở cuối.
- Đề xuất của brief: ADR nên định nghĩa Reviewer là worker kiểm độc lập chỉ đọc sản phẩm, dùng Codex với gpt-6.1-terra làm mặc định khác họ với Builder cho tới khi benchmark Codex so với reviewer khác họ cho số thắng trên tập review đóng băng.
- Đề xuất của brief: ADR nên giới hạn phạm vi file của Reviewer ở đọc diff, đọc BRIEF và issue tại đúng SHA, đọc PNG ba khung trong artifact và checkout detach để chẩn đoán, và cấm Reviewer sửa mọi file sản phẩm trong cả hai chế độ.
- Đề xuất của brief: ADR nên giới hạn công cụ của Reviewer ở pr-check, gh pr diff, tải artifact, mở PNG trực tiếp, gh pr review và comment DIAGNOSIS, và cấm chạy lại full verify cục bộ ở lượt REVIEW_PR thường lệ.
- Đề xuất của brief: ADR nên giữ quyền GitHub của Reviewer ở mức gửi review gốc và comment chẩn đoán dưới parkhip-bot-junior, và cấm Reviewer tự gộp PR, đóng PR hay đóng issue.
- Phương án thay thế: Bỏ Reviewer LLM và dựa vào verify tất định cộng người chơi thử sẽ chuyển chi phí từ token sang phút người và khớp mẫu Warp tự review và Stripe không reviewer riêng.
- Phương án thay thế: Thay Reviewer Codex bằng Claude khác họ sẽ cần chứng minh thắng về độ bao phủ lỗi đã biết mà không tăng báo động sai trên cùng tập đóng băng.
- Bằng chứng còn thiếu: Lượt này chưa có benchmark đối chứng trên cùng commit và cùng bộ lỗi đóng băng để đo Reviewer bắt thêm bao nhiêu lỗi so với một vòng tự kiểm mạnh hơn.
- Bằng chứng còn thiếu: Reviewer chưa từng chạy đường codex exec headless trong factory nên điểm gãy parse, trần lượt và cách cộng usage của đường đó mới ở mức tài liệu.
- Bằng chứng còn thiếu: Archive chưa đo được phút người khi Reviewer kẹt theo KPI-1 nên chưa tính được giá thật của khâu kiểm độc lập.

## Quyết định 4: Đầu vào ngữ cảnh sạch của Reviewer gồm những gì và cấm đưa gì từ hội thoại build?

- Hiện trạng: Reviewer đối chiếu issue, BRIEF.md trên đúng SHA và gh pr diff khi chấm PR tại bots/reviewer.md:18.
- Hiện trạng: Reviewer lấy run_id của lượt CI check xanh khớp đúng SHA 40 ký tự và tải artifact e2e-evidence của run đó tại bots/reviewer.md:17 và bots/reviewer.md:19.
- Hiện trạng: Reviewer xác nhận lại headRefOid bằng đúng SHA rồi mới gửi review gốc tại bots/reviewer.md:20.
- Hiện trạng: Charter hiện hành chưa cấm tường minh việc đọc hội thoại build, vết suy luận của Builder hay lời hứa đạt của Builder ngoài artifact, và các bot hiện còn chung nhóm chat Factory theo bots/README.md:25.
- Bằng chứng archive: Ba lỗi hành vi v0.2 S7, v0.3 S1 và v0.3 S3 đều lọt qua test tự viết của Builder vì test kiểm sai nguồn giả định, và Reviewer bắt được bằng cách suy ngược từ hành vi hiển thị thay vì tin vào giả định của test.
- Bằng chứng archive: Lỗi v0.1 S3 là Builder xoá 3 test mà không có test thay trong khi CI vẫn xanh, và chỉ Reviewer nhìn diff mới phát hiện việc xoá đó.
- Bằng chứng ngoài: Cognition cập nhật nói vòng review chạy tốt nhất khi agent viết và agent review không chia sẻ ngữ cảnh trước với nhau, vì ngữ cảnh sạch buộc reviewer suy ngược từ diff và tránh suy giảm chất lượng quyết định khi ngữ cảnh dài.
- Bằng chứng ngoài: Cognition năm 2025 nói chia sẻ ngữ cảnh và toàn bộ vết làm việc là nguyên tắc cho các agent cùng ghi, và bài đó phân biệt việc hợp tác cùng ghi với việc kiểm độc lập bằng ngữ cảnh sạch.
- Bằng chứng ngoài: Huang và cộng sự cho thấy model khó tự sửa suy luận khi không có phản hồi ngoài và đôi khi hiệu năng giảm đi sau tự sửa nội tại, nên tín hiệu kiểm phải đứng ngoài luồng suy luận của chính agent viết.
- Bằng chứng ngoài: Spotify mô tả LLM judge nhận diff và prompt gốc để bắt agent đi quá phạm vi prompt, và báo cáo judge phủ quyết khoảng một phần tư trong hàng nghìn phiên agent.
- Đề xuất của brief: ADR nên cho Reviewer đọc đúng sáu nhóm đầu vào sạch gồm nội dung issue gốc, BRIEF tại đúng SHA, diff của PR tại đúng SHA, kết quả CI check khớp SHA kèm run_id, artifact e2e-evidence gồm PNG ba khung, và comment DIAGNOSIS cũ liên quan khi ở chế độ chẩn đoán.
- Đề xuất của brief: ADR nên cấm đưa vào phiên chấm các đầu vào gồm hội thoại build trong nhóm chat, vết suy luận và lịch sử khám phá của Builder, lời biện minh trong thân PR, và tin nhắn giao việc cơ học giữa các bot.
- Đề xuất của brief: ADR nên yêu cầu mỗi lượt REVIEW_PR chạy trong một phiên mới không nối tiếp từ phiên build hay từ PR trước, và chỉ cho phép chế độ DIAGNOSE đọc thêm log CI lỗi và lịch sử BLOCKED liên quan.
- Đề xuất của brief: ADR nên ghi thân PR chỉ được dùng để lấy đường dẫn tới SHA và CI run, và không được dùng làm bằng chứng đạt thay cho diff, CI và PNG đã xem trực tiếp.
- Phương án thay thế: Chia sẻ toàn bộ vết làm việc của Builder cho Reviewer sẽ giúp Reviewer hiểu ý đồ nhanh hơn nhưng đánh đổi bằng nguy cơ mang theo giả định sai của chính agent viết.
- Phương án thay thế: Cho Reviewer đọc thêm toàn bộ lịch sử chat của luồng game sẽ tiện khi tra cứu nhưng làm mất tính sạch của ngữ cảnh và khó kiểm chứng đầu vào trong benchmark.
- Bằng chứng còn thiếu: Lượt này chưa có phép đo clean context so với dirty context trên cùng tập PR đóng băng trong factory nên chưa biết mức cải thiện bắt lỗi là bao nhiêu.
- Bằng chứng còn thiếu: Chưa có kiểm chứng trên MausBot sống rằng system prompt phòng chat cộng thêm vào mỗi lượt có làm nhiễm ngữ cảnh chấm của Reviewer hay không.
- Bằng chứng còn thiếu: Chưa có thiết kế phiên Reviewer headless tách hẳn khỏi phiên Builder trong blueprint nên chưa chứng minh được cách ly session bằng code.

## Quyết định 5: Biên giữa planning của Chief với build headless khi blueprint chạy nằm ở đâu?

- Hiện trạng: Mọi bước chuyển tiếp giữa Builder và Reviewer do pnpm factory tick điều phối trực tiếp mà không qua Chief tại bots/chief.md:4.
- Hiện trạng: Tick tự đóng issue sau auto-merge và giao trực tiếp BUILD_ISSUE, FIX_PR, FIX_CI, REVIEW_PR, FIX_REVIEW và DIAGNOSE cho Builder và Reviewer mà không qua Chief tại bots/chief.md:16.
- Hiện trạng: Chief kết thúc lượt sau khi báo danh sách issue cho người tại bước chia issue tại bots/chief.md:18.
- Hiện trạng: Chief vẫn giữ bước phát hành SHIP_GAME gồm đăng bản chơi thử, mở PR game vào main và gửi người link chơi thử, link PR, link CI và SHA tại bots/chief.md:19.
- Hiện trạng: Blueprint headless hiện chỉ có đường cho Builder qua executor với model DeepSeek mặc định và không có đường headless cho Chief hay Reviewer trong code đã đọc.
- Bằng chứng archive: Việc bỏ điều phối cơ học khỏi Chief bằng tick ở v0.3 làm Chief chỉ còn 4 lượt và 2,1 phút trong một game thay vì 25 lượt và 21,2 phút ở v0.2.
- Bằng chứng archive: Ba lỗi điều phối của lớp chat cũ gồm gọi close_thread 5 lần ở v0.1 S5, Reviewer trả PASS bị mất nhịp vì vượt MAX_GROUP_HOPS ở v0.2 S5 và Chief giao việc với rework false bị từ chối ở v0.2 S13 đều thuộc tầng bàn giao qua phòng chat.
- Bằng chứng ngoài: Stripe mô tả blueprint là máy trạng thái xen nút tất định với nút agent cho việc hẹp, và blueprint chuẩn chạy lint cục bộ trong vòng lặp rồi chạy tối đa hai vòng CI đầy đủ trước khi trả cho người vận hành.
- Bằng chứng ngoài: Warp mô tả review stage riêng nhận PR và head đã test rồi kiểm diff để trả phát hiện hoặc chấp nhận chính head đó, và tách stage cho phép đổi chỉ dẫn review mà không đổi quy trình implementation.
- Bằng chứng ngoài: Anthropic mô tả hệ lead và subagent tốt hơn agent đơn trên bộ thử nghiên cứu nội bộ nhưng dùng khoảng 15 lần token so với chat, và lĩnh vực cần mọi agent chia sẻ cùng một ngữ cảnh thì chưa hợp với hệ đa agent.
- Đề xuất của brief: ADR nên chốt biên cứng tại mốc BRIEF đã được người duyệt bằng ok và danh sách issue đã lên GitHub, và từ mốc đó blueprint trên GitHub là đường điều phối duy nhất cho build, verify, review, sửa và chẩn đoán.
- Đề xuất của brief: ADR nên quy định chat của Chief không giữ trạng thái việc, không giao BUILD hay REVIEW, không đọc code để chẩn đoán thay Reviewer, và chỉ trả lời tiến độ bằng dữ liệu GitHub khi người hỏi trực tiếp.
- Đề xuất của brief: ADR nên giữ SHIP_GAME và ESCALATE_HUMAN ở Chief như điểm mặt người để tóm tắt và trình người quyết định, trong khi hành động mở PR phát hành và mọi merge vào main vẫn chờ người vận hành.
- Đề xuất của brief: ADR nên quy định trạng thái của từng issue khi blueprint chạy nằm ở GitHub gồm issue, nhãn, PR, CI run và artifact, chứ không nằm trong trí nhớ hội thoại của Chief hay Builder.
- Phương án thay thế: Gộp planning vào Builder headless trong một lần gọi cho mỗi issue sẽ bỏ mốc duyệt BRIEF bằng ok hiện tại và làm người đặt tiêu chí trùng với người thực hiện.
- Phương án thay thế: Giữ tick và chat MausBot làm đường điều phối như v0.3 sẽ giữ nguyên cách bàn giao đã chạy qua ba game nhưng giữ cả điểm gãy hop limit và gọi công cụ cấm ở tầng phòng chat.
- Bằng chứng còn thiếu: Lượt này chưa có một lượt blueprint thật chạy từ BRIEF đã duyệt tới PR đã mở trên GitHub Actions để chứng minh điểm bàn giao không cần chat.
- Bằng chứng còn thiếu: Repo chưa có bằng chứng cấu hình sống trên VPS rằng Chief planning-only đã bị gỡ Builder và Reviewer khỏi nhóm chat hay đã khóa được mention bằng chữ.
- Bằng chứng còn thiếu: Chưa có số phút người cho mốc duyệt BRIEF và xử lý ESCALATE_HUMAN theo từng điểm chạm nên chưa tính được giá của biên planning hiện tại.

## Quyết định 6: Bộ lỗi đóng băng gồm việc nào từ archive?

- Hiện trạng: Bảng archive v0.1 đến v0.3 đếm được 35 dòng incidents theo cột ai phát hiện, và Reviewer phát hiện 2 dòng ở v0.1, 3 dòng ở v0.2 và 2 dòng ở v0.3.
- Hiện trạng: Năm dòng incidents do Reviewer bắt mà Builder tự kiểm bỏ sót gồm v0.1 S3, v0.1 S10, v0.2 S7, v0.3 S1 và v0.3 S3.
- Hiện trạng: Ba dòng trong nhóm đó là lỗi hành vi sản phẩm gồm v0.2 S7 màn thắng không hiện số bước, v0.3 S1 HUD che diều ở khung vuông và v0.3 S3 vùng va chạm lớn hơn hình vẽ.
- Hiện trạng: Dòng PR #93 ở v0.3 ghi Reviewer chặn lỗi va chạm ở cạnh diều ngay lượt đầu nhưng không có mã incident riêng nên không cộng vào tổng 35 dòng incidents.
- Hiện trạng: Ba lỗi planning của Chief gồm v0.1 S12 tiêu chí --workers=1 sai, v0.2 S1 ghi nhầm phụ thuộc issue thành #1-#3 thay vì #42-#44 và v0.2 S13 giao việc với rework false nên MausBot từ chối.
- Hiện trạng: Findings model và harness đã đề xuất tập review đóng băng gồm PR #94 về HUD che diều, PR #96 về hitbox, PR #50 về màn thắng sai trường số bước, PR #8 về xoá ba test và PR #54 về bằng chứng PNG không nằm trong test-results.
- Bằng chứng archive: Bất chấp CI xanh thì v0.2 S7 và v0.3 S1 cùng S3 vẫn là lỗi hành vi mà test tự viết của Builder không bắt được.
- Bằng chứng archive: Incidents v0.1 S1 ghi verify trên máy PASS trước đó nhưng CI đỏ vì Prettier nên verify sau đó được sửa để chạy thêm format và lint.
- Bằng chứng ngoài: Anthropic multi-agent nêu lỗi sớm gồm việc sinh 50 subagent cho truy vấn đơn giản và các subagent trùng việc khi mô tả thiếu biên trách nhiệm rõ ràng.
- Bằng chứng ngoài: Spotify xếp lỗi nặng nhất là PR qua CI nhưng sai chức năng vì lỗi đó khó thấy trong review và có thể phá production khi gộp.
- Đề xuất của brief: ADR nên đóng băng nhóm lỗi hành vi lõi gồm màn thắng sai trường số bước ở v0.2 S7, HUD che diều ở khung vuông ở v0.3 S1, hitbox lớn hơn hình vẽ ở v0.3 S3 và va chạm cạnh diều ở PR #93.
- Đề xuất của brief: ADR nên đóng băng nhóm lỗi cổng và phạm vi gồm xoá test không có test thay ở v0.1 S3, test chập chờn ngoài việc ở v0.1 S10 và bằng chứng PNG không nằm trong test-results ở v0.2 S12.
- Đề xuất của brief: ADR nên đóng băng nhóm lỗi planning gồm tiêu chí --workers=1 sai ở v0.1 S12, phụ thuộc issue sai ở v0.2 S1 và giao việc sai cờ rework ở v0.2 S13 để phân xử tranh luận gộp Chief.
- Đề xuất của brief: ADR nên đóng băng mỗi việc kèm prompt gốc từ issue và BRIEF tại SHA nền cố định, lệnh verify đầy đủ không đổi, checklist chấm ghi trước khi chạy và trần tối đa hai lần gọi agent cho mỗi việc.
- Đề xuất của brief: ADR nên thêm PR sạch đối chứng vào bộ đóng băng để đo báo động sai, vì bộ chỉ gồm lỗi đã biết sẽ không đo được chi phí chặn nhầm của Reviewer.
- Phương án thay thế: Chỉ đóng băng ba lỗi hành vi lõi sẽ gọn và rẻ khi chạy benchmark nhưng không phân xử được lỗi planning của Chief hay lỗi cổng bằng chứng.
- Phương án thay thế: Đóng băng toàn bộ 35 dòng incidents sẽ broad nhưng lẫn lỗi hạ tầng, lỗi chat và sự cố máy cá nhân không phân xử được vai trò sản phẩm của từng worker.
- Bằng chứng còn thiếu: Chưa có PR sạch đối chứng nào được chọn và đóng băng kèm rubric chấm báo động sai.
- Bằng chứng còn thiếu: Chưa có checklist playtest cố định đã chạy thật trên một game nên nhóm việc hành vi chưa có thước chấm sau CI.
- Bằng chứng còn thiếu: Dòng PR #93 va chạm cạnh diều chưa có mã incident riêng và chưa có artifact đóng băng kèm theo trong repo.

## Quyết định 7: Điều kiện nào kích hoạt benchmark đối chứng khi có tranh luận gộp hay bỏ vai?

- Hiện trạng: Archive chưa có lượt đối chứng nào chạy cùng một commit ở ba cấu hình vai khác nhau nên chưa đo được Reviewer bắt thêm bao nhiêu so với vòng tự kiểm mạnh hơn.
- Hiện trạng: Findings vai và tách nhiệm vụ đã ghi ba điều kiện kích hoạt riêng cho ba phương án gồm giữ ba vai đầy đủ, gộp Chief vào Builder và bỏ Reviewer dựa vào tất định cộng người chơi thử.
- Hiện trạng: Findings model và harness đã ghi bốn tranh luận đổi model phải dựng bộ việc đóng băng mới phân xử được gồm Builder Flash so với Flash Fast, Builder so với model mạnh hơn cùng harness, Reviewer Codex so với Claude khác họ và Chief Sonnet so với Opus.
- Hiện trạng: ADR-002 đã bác việc đo lại mốc Builder v0.3 trên bộ việc đóng băng làm việc bắt buộc, và bộ đóng băng chỉ dựng khi một tranh luận cụ thể cần số để phân xử.
- Bằng chứng archive: Người tự chẩn đoán lỗi game thực tế là 0 lần ở v0.2 và v0.3 đóng mà không playtest, nên chưa có số lỗi lọt playtest theo KPI-3 để thay thế Reviewer.
- Bằng chứng archive: Ba lỗi planning của Chief đều do chính người đặt tiêu chí bỏ sót, và archive không có lượt Builder gộp planning để đối chứng lỗi phụ thuộc và lỗi tiêu chí.
- Bằng chứng ngoài: Anthropic khuyên tìm giải pháp đơn giản nhất trước và chỉ thêm độ phức tạp khi nó cải thiện kết quả đo được.
- Bằng chứng ngoài: Cognition cập nhật báo cáo Devin Review bắt trung bình 2 lỗi mỗi PR trong điều kiện ngữ cảnh sạch, và số đo đó mới có ý nghĩa khi so trên cùng tập PR với cấu hình không có reviewer sạch.
- Bằng chứng ngoài: Spotify báo cáo judge phủ quyết khoảng một phần tư trong hàng nghìn phiên nhưng nói thẳng họ chưa đầu tư eval cho judge nên số phủ quyết chưa phải thước đo chất lượng đã kiểm chứng.
- Đề xuất của brief: ADR nên kích hoạt benchmark giữ hay bỏ Reviewer khi có tranh luận bỏ Reviewer, với cùng commit và cùng model ở cấu hình có Reviewer cộng playtest so với cấu hình không Reviewer cộng playtest trên bộ đóng băng ở Quyết định 6.
- Đề xuất của brief: ADR nên kích hoạt benchmark gộp Chief khi có tranh luận gộp Chief vào Builder, với cùng một BRIEF mẫu chạy bằng Chief riêng và bằng Builder gộp rồi chấm lỗi phụ thuộc, lỗi tiêu chí và số lần phải hỏi lại người bằng checklist cố định.
- Đề xuất của brief: ADR nên kích hoạt benchmark đổi model hoặc đổi harness khi có tranh luận đổi model tường minh kèm bộ việc đóng băng và ngưỡng thắng ghi trước, và cấm đổi model vì điểm benchmark của hãng hay giá list của một thời điểm.
- Đề xuất của brief: ADR nên yêu cầu mọi lượt benchmark ghi lỗi lọt qua playtest cố định, báo động sai trên PR sạch đối chứng, phút người theo vai và token đã chuẩn hóa theo loại ngay tại lúc chạy.
- Đề xuất của brief: ADR nên yêu cầu giữ nguyên model, công cụ, lệnh verify và người chấm checklist ở cả hai cấu hình so sánh, và chỉ thay đúng biến vai đang tranh luận.
- Phương án thay thế: Chốt gộp hay bỏ vai chỉ bằng suy luận từ charter và nguồn ngoài sẽ rẻ và nhanh nhưng lặp lại lỗi chốt trước thước đo mà ADR-002 đã ghi.
- Phương án thay thế: Đo mốc Builder v0.3 bắt buộc trước mọi thay đổi vai sẽ cho số nền sạch nhưng giữ chi phí bàn giao qua chat trong lúc đo và bị ADR-002 bác làm mặc định.
- Bằng chứng còn thiếu: Chưa có checklist playtest cố định đã chạy thật ít nhất một game kèm phút người theo KPI-1 nên điều kiện kích hoạt benchmark bỏ Reviewer chưa đủ đầu vào.
- Bằng chứng còn thiếu: Chưa có hợp đồng chuẩn hóa token và nhãn nguồn giá ngay tại lúc chạy cho cả ba harness nên số tiền theo vai chưa so trực tiếp được.
- Bằng chứng còn thiếu: Chưa có ngưỡng thắng bằng số cho từng tranh luận như tỉ lệ lỗi lọt, số báo động sai hay phút người tiết kiệm tối thiểu để chấp nhận gộp hay bỏ một vai.

## Thứ tự chốt đề xuất khi grill

1. Chốt định nghĩa Chief ở Quyết định 1 trước vì planning là biên người duy nhất còn giữ chat sau khi blueprint chạy.
2. Chốt định nghĩa Builder ở Quyết định 2 ngay sau đó vì Builder là vai ghi duy nhất mà Reviewer và blueprint phải khớp theo.
3. Chốt định nghĩa Reviewer ở Quyết định 3 vì khâu kiểm độc lập quyết định Reviewer còn tồn tại hay phải benchmark để bỏ.
4. Chốt ngữ cảnh sạch của Reviewer ở Quyết định 4 sau khi đã biết Reviewer là worker đọc và chấm chứ không sửa.
5. Chốt biên planning với build headless ở Quyết định 5 vì biên này nối quyết định của Chief với đường chạy của Builder.
6. Chốt bộ lỗi đóng băng ở Quyết định 6 sau khi mọi vai đã có định nghĩa để chọn đúng việc phân xử từng tranh luận.
7. Chốt điều kiện kích hoạt benchmark ở Quyết định 7 sau cùng vì ngưỡng thắng chỉ có ý nghĩa khi bộ việc và thước đo đã chốt.

## Phần đủ điều kiện ghi thẳng vào ADR ngay

- Chief hiện chỉ chạy ở lập BRIEF, chia issue, ship và leo thang, và tick đã giao việc build cùng review trực tiếp cho Builder và Reviewer.
- Builder hiện là vai ghi duy nhất trong games/<slug>/ và tự kiểm bằng verify đã bắt được nhiều lỗi lặp nhưng bỏ sót ba lỗi hành vi đã ghi ở archive.
- Reviewer hiện khác họ model với Builder, chỉ đọc diff và chấm bằng review gốc, và không sửa code hay tự gộp trong cả hai chế độ.
- Ba lỗi hành vi do Reviewer bắt trong khi CI xanh gồm v0.2 S7, v0.3 S1 và v0.3 S3 đã có trong archive với mã incident rõ ràng.
- Ba lỗi planning của Chief gồm v0.1 S12, v0.2 S1 và v0.2 S13 đã có trong archive và cùng thuộc nhóm lỗi đặt tiêu chí và chia việc.
- Model mặc định hiện hành của ba vai là Chief trên Claude Sonnet, Builder trên DeepSeek Flash và Reviewer trên Codex Terra, và chưa tranh luận đổi model nào có số đối chứng để thay.

## Phần chờ benchmark chạy thật

- Benchmark ba cấu hình trên bộ lỗi đóng băng có cho thấy Reviewer bắt thêm lỗi hành vi thật sau khi trừ đi lỗi verify và CI đã bắt hay không.
- Benchmark planning có cho thấy Builder gộp làm BRIEF và chia issue đúng hơn Chief riêng trên cùng đầu vào hay không.
- Benchmark model có cho thấy Flash Fast, model Builder mạnh hơn, Reviewer khác họ hoặc Chief Opus thắng trên bộ việc đóng băng tương ứng hay không.
- Số đo headless trên GitHub Actions có khớp hình dạng usage, subtype và thời lượng mà tài liệu harness hứa hay không.
- Checklist playtest cố định có bắt được cùng nhóm lỗi hành vi mà Reviewer đã bắt trong archive hay không.
