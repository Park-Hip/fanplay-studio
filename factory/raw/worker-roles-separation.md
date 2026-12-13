# Vai và tách nhiệm vụ

Ngày: 2026-12-12. Trạng thái: hoàn thành lượt nghiên cứu cho ticket 06; chờ người vận hành quyết định giữ, gộp hay bỏ từng vai.

## Câu hỏi của lượt

Câu hỏi: Ba vai Chief, Builder, Reviewer có thật sự bắt được lỗi mà một agent tự làm tự chấm bỏ sót không, bằng chứng nào phân xử, và vai nào bỏ được nếu có?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md), trong đó MausBot bị thu hẹp thành mặt planning và mỗi thành phần trên đường MVP cần một ADR riêng sau spike.
Hạn giờ: 2 giờ cho lượt rà soát này.
Điều kiện dừng: Đủ cả năm góc ngoài đã đọc toàn văn, bảng archive v0.1 đến v0.3 đếm được theo vai phát hiện, và chi phí từng vai tính được từ report cũ; chỗ nào không đếm được thì ghi rõ không có dữ liệu.

## Cách thu

Lượt này gọi Skill tool với id `tinyfish-websearch` trước mọi tìm kiếm ngoài.
TinyFish `search` chạy trước `fetch_content` cho cả năm góc.
Chỉ nguồn đã đọc toàn văn qua `fetch_content` mới vào mục bằng chứng ngoài cấp B.
Snippet kết quả tìm kiếm chỉ dùng làm đầu mối và không tính là bằng chứng.
Phần trong repo là bằng chứng cấp A từ charter, incidents, analysis và report đã lưu trong repo.
Lượt này không chạy agent thật tốn phí.
Lượt này không sửa file nào ngoài file findings này.

## Bằng chứng ngoài

### Anthropic, Building effective agents và vòng evaluator-optimizer

Nguồn: [Building effective agents](https://www.anthropic.com/research/building-effective-agents), Erik Schluntz và Barry Zhang, Anthropic, 2024-12-19, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish fetch_content.

Bài định nghĩa evaluator-optimizer là một lời gọi LLM sinh đáp án và một lời gọi khác đưa đánh giá cùng phản hồi trong vòng lặp.
Bài nói vòng này đặc biệt hiệu quả khi tiêu chí đánh giá rõ ràng và việc tinh chỉnh lặp lại cho giá trị đo được.
Hai dấu hiệu cho thấy vòng này hợp là đáp án của LLM tốt lên rõ rệt khi người đưa phản hồi và LLM cũng đưa được phản hồi như thế.
Bài khuyên tìm giải pháp đơn giản nhất trước và chỉ thêm độ phức tạp khi nó cải thiện kết quả đo được.
Phụ lục về coding agent nói code kiểm chứng được bằng test tự động và agent lặp lại dựa trên kết quả test.
Phụ lục đó cũng nói review của người vẫn quan trọng để đáp án khớp các yêu cầu rộng hơn của hệ thống.
Với factory, hai điều kiện hợp của vòng evaluator-optimizer là tiêu chí nghiệm thu viết rõ trước và phản hồi kiểm được bằng test, ảnh hoặc checklist.

> In the evaluator-optimizer workflow, one LLM call generates a response while another provides evaluation and feedback in a loop.

> you should consider adding complexity only when it demonstrably improves outcomes

### Anthropic, hệ multi-agent research gồm lead agent và subagent

Nguồn: [How we built our multi-agent research system](https://www.anthropic.com/research/multi-agent-research-system), Jeremy Hadfield và cộng sự, Anthropic, 2025-06-13, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish fetch_content.

Hệ này dùng một lead agent lập kế hoạch rồi sinh các subagent song song với cửa sổ ngữ cảnh riêng.
Đánh giá nội bộ của Anthropic cho hệ lead và subagent tốt hơn agent đơn thêm 90,2% trên bộ thử nghiên cứu nội bộ.
Bài phân tích rằng lượng token tự nó giải thích 80% biến thiên hiệu năng trên BrowseComp.
Bài báo cáo hệ đa agent dùng khoảng 15 lần token so với chat trong dữ liệu của họ.
Điều kiện kinh tế bài đưa ra là việc phải có giá trị đủ cao để trả cho hiệu năng thêm.
Bài nói lĩnh vực cần mọi agent chia sẻ cùng một ngữ cảnh hoặc có nhiều phụ thuộc lẫn nhau thì chưa hợp với hệ đa agent hôm nay.
Bài nói phần lớn việc viết code có ít phần song song thật hơn nghiên cứu.
Bài cũng nói agent chưa giỏi điều phối và giao việc cho nhau theo thời gian thực.
Lỗi sớm gồm sinh 50 subagent cho truy vấn đơn giản và các subagent trùng việc khi mô tả thiếu mục tiêu, định dạng đầu ra, hướng dẫn công cụ và biên trách nhiệm rõ ràng.
Người đánh giá thủ công bắt được lỗi tự động bỏ sót, trong đó có việc agent sớm chọn trang nội dung tối ưu SEO thay vì nguồn ít hạng hơn nhưng có thẩm quyền hơn.

> some domains that require all agents to share the same context or involve many dependencies between agents are not a good fit for multi-agent systems today

> most coding tasks involve fewer truly parallelizable tasks than research

> multi-agent systems use about 15× more tokens than chats

### Cognition, Don't Build Multi-Agents

Nguồn: [Don't Build Multi-Agents](https://cognition.com/blog/dont-build-multi-agents), Walden Yan, Cognition, 2025-06-12, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish fetch_content.

Bài lấy ví dụ chia một game Flappy Bird cho hai subagent rồi phần ghép lại lệch nhau vì mỗi bên hiểu việc và phong cách khác nhau.
Nguyên tắc thứ nhất của bài là chia sẻ ngữ cảnh và toàn bộ vết làm việc, không chỉ chia sẻ từng tin nhắn.
Nguyên tắc thứ hai của bài là hành động mang quyết định ngầm nên quyết định xung đột cho kết quả xấu.
Bài khuyên mặc định loại bỏ kiến trúc không tuân thủ hai nguyên tắc đó.
Cách đơn giản nhất tuân thủ hai nguyên tắc là một agent chạy tuyến tính một luồng với ngữ cảnh liên tục.
Với việc rất dài, bài đề xuất thêm một model chuyên nén lịch sử hành động và hội thoại thành chi tiết, sự kiện và quyết định chính.
Bài nói việc để các agent nói chuyện với nhau giải quyết xung đột hôm nay vẫn cho hệ thống dễ vỡ vì quyết định bị phân tán và ngữ cảnh không chia sẻ đủ.
Bài phân tích rằng subagent của Claude Code khi đó không làm việc song song với agent chính và thường chỉ trả lời câu hỏi chứ không viết code.

> Share context, and share full agent traces, not just individual messages

> Actions carry implicit decisions, and conflicting decisions carry bad results

> running multiple agents in collaboration only results in fragile systems

### Cognition cập nhật, Multi-Agents: What's Actually Working

Nguồn: [Multi-Agents: What's Actually Working](https://cognition.com/blog/multi-agents-working), Walden Yan, Cognition, bài cập nhật sau bài năm 2025, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish fetch_content.

Bài cập nhật nói hệ đa agent chạy được trong thực tế ở dạng hẹp hơn khi việc ghi giữ một luồng và các agent khác góp trí tuệ quanh luồng ghi đó.
Bài báo cáo Devin Review bắt trung bình 2 lỗi mỗi PR trên các PR do Devin viết và khoảng 58% trong số đó là lỗi nặng.
Bài nói vòng lặp review này chạy tốt nhất khi agent viết và agent review không chia sẻ ngữ cảnh trước với nhau.
Lý do bài đưa ra là ngữ cảnh sạch buộc reviewer suy ngược từ diff và tránh suy giảm chất lượng quyết định khi ngữ cảnh dài.
Bài chốt rằng hệ đa agent hôm nay chạy tốt nhất khi việc ghi giữ một luồng và agent thêm đóng góp trí tuệ thay vì tự ghi.

> multi-agent systems work best today when writes stay single-threaded and the additional agents contribute intelligence rather than actions

> clean context leads to a notable improvement in capabilities when using a generator-verifier loop

### Warp Factories, worker mặc định tự review

Nguồn: [Factory Workers](https://docs.warp.dev/factories/factory-agents), Warp, trang tài liệu không ghi ngày công bố, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish fetch_content.

Worker lifecycle mặc định mang một thay đổi qua triage, planning, implementation và review trong một hội thoại.
Trang nói các stage là trách nhiệm của công việc chứ không bắt buộc tạo một worker riêng cho từng stage.
Trang nói worker lifecycle mặc định tự review thay đổi của chính nó.
Trang nói chỉ gán worker review riêng khi quy trình đòi động review độc lập thật.
Trang cũng nói một stage có thể dùng cùng worker ở nhiều stage hoặc tách riêng phần cần công cụ khác hay review độc lập.
Reviewer ở stage review vẫn không tự phê duyệt và không tự gộp PR trong mô hình này.

> The default lifecycle worker reviews its own change; assign a separate worker when your workflow requires independent review.

### Warp Factories, stage review tách riêng trong SDLC

Nguồn: [Defining blueprint stages](https://docs.warp.dev/factories/blueprints/stages), Warp, trang tài liệu không ghi ngày công bố, cấp bằng chứng B.
Nguồn: [Automating the software development lifecycle with your factory](https://docs.warp.dev/factories/use-cases/end-to-end-sdlc-automation), Warp, trang tài liệu không ghi ngày công bố, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish fetch_content cho cả hai trang.

Trang stages nói một review stage riêng nhận PR và head đã test rồi kiểm diff để trả phát hiện hoặc chấp nhận chính head đó.
Trang stages nói tách stage cho phép đổi chỉ dẫn review hoặc gán reviewer khác mà không đổi quy trình implementation.
Trang SDLC liệt kê review là khâu kiểm độc lập thay đổi trước bước bàn giao.
Trang SDLC giữ người ở vai phê duyệt spec và gộp PR theo chính sách của repo.

> Separating the stages lets you change review's instructions or assign a different reviewer without changing the implementation procedure.

### Huang và cộng sự, giới hạn của tự sửa lỗi suy luận

Nguồn: [Large Language Models Cannot Self-Correct Reasoning Yet, bản PDF ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/file/8b4add8b0aa8749d80a34ca5d941c355-Paper-Conference.pdf), Jie Huang và Xinyun Chen cùng cộng sự, Google DeepMind và UIUC, ICLR 2024, cấp bằng chứng B.
Nguồn đối chiếu: [trang abstract ICLR 2024](https://proceedings.iclr.cc/paper_files/paper/2024/hash/8b4add8b0aa8749d80a34ca5d941c355-Abstract-Conference.html), cùng paper, cấp bằng chứng B.
Đọc bởi: ta, toàn văn bản PDF qua TinyFish fetch_content.

Paper định nghĩa tự sửa nội tại là model tự sửa đáp án chỉ bằng năng lực sẵn có mà không có phản hồi ngoài.
Kết quả chính của paper là model khó tự sửa suy luận khi không có phản hồi ngoài.
Paper nói hiệu năng đôi khi giảm đi sau tự sửa nội tại.
Paper nói cải thiện trong các nghiên cứu trước biến mất khi không dùng nhãn oracle chỉ đúng sai để dẫn đường quá trình tự sửa.
Paper nói tranh luận đa agent không tốt hơn tự nhất quán khi so trên cùng số lượng đáp án.
Paper phân biệt phản hồi nội tại với phản hồi từ người, model khác và công cụ ngoài.

> LLMs struggle to self-correct their responses without external feedback, and at times, their performance even degrades after self-correction

### Spotify Honk, verifier tách riêng trong vòng lặp

Nguồn: [Background Coding Agents: Predictable Results Through Strong Feedback Loops](https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3), Max Charas và Marc Bruggmann, Spotify Engineering, cấp bằng chứng B.
Nguồn: [Spotify's Journey with Our Background Coding Agent Part 1](https://engineering.atspotify.com/2025/11/spotifys-background-coding-agent-part-1), Max Charas và Marc Bruggmann, Spotify Engineering, cấp bằng chứng B.
Đọc bởi: ta, toàn văn cả hai bài qua TinyFish fetch_content.

Phần 3 nói Honk chạy các verifier độc lập tự động trước khi mở PR.
Phần 3 nói PR không được mở nếu một verifier trượt khi chạy ở stop hook.
Phần 3 nói các verifier tất định lo định dạng, build và test để agent nhận phản hồi tăng dần ngay trong lúc làm.
Trên lớp tất định, Honk thêm một LLM judge nhận diff và prompt gốc.
Bài nói judge này bắt các agent đi quá phạm vi prompt như tự refactor thêm hoặc tắt test chập chờn.
Spotify báo cáo judge phủ quyết khoảng một phần tư trong hàng nghìn phiên agent.
Spotify báo cáo agent sửa đúng hướng khoảng một nửa số lần bị judge phủ quyết.
Spotify nói thẳng họ chưa đầu tư eval cho judge nên số phủ quyết chưa phải thước đo chất lượng đã kiểm chứng.
Bài xếp lỗi nặng nhất là PR qua CI nhưng sai chức năng vì lỗi đó khó thấy trong review và có thể phá production khi gộp.
Phần 1 báo cáo hơn 1.500 PR do agent của Spotify sinh đã được các đội gộp vào production.

> The verification loop consists of one or more independent verifiers.

> the judge vetoes about a quarter of them

### Stripe Minions, nút tất định cộng người duyệt ở cuối

Nguồn: [Minions: Stripe's one-shot, end-to-end coding agents Part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2), Alistair Gray, Stripe, 2026-02-19, cấp bằng chứng B.
Đọc bởi: ta, toàn văn qua TinyFish fetch_content.

Phần 2 nói blueprint của Minions là một máy trạng thái xen nút code tất định với nút agent cho việc hẹp.
Bài nói việc viết code tất định cho quyết định nhỏ đoán trước được giúp tiết kiệm token và giảm chỗ cho agent làm sai.
Bài nói blueprint chuẩn của Minions chạy lint cục bộ trong vòng lặp rồi chạy tối đa hai vòng CI đầy đủ trước khi trả cho người vận hành.
Bài báo cáo hơn 1.300 PR mỗi tuần do Minions viết toàn bộ và được người duyệt dù không có dòng code nào do người viết.
Mô hình này không có một LLM reviewer riêng làm cổng cuối mà dựa vào nút tất định, CI có giới hạn vòng lặp và người duyệt PR.

> putting LLMs into contained boxes compounds into system-wide reliability upside

## Bằng chứng trong repo

### Charter ba vai hiện hành

Nguồn: [bots/chief.md](../../bots/chief.md), [bots/builder.md](../../bots/builder.md), [bots/reviewer.md](../../bots/reviewer.md), [bots/README.md](../../bots/README.md), cấp bằng chứng A cho cả bốn file.
Đọc bởi: ta, toàn văn trong repo.

| Vai | Engine và model | Tài khoản | Worktree | Sở hữu theo charter |
| --- | --- | --- | --- | --- |
| Chief | Claude Code (`claudeAgent`), `claude-sonnet-5-5` ([chief.md:6](../../bots/chief.md)) | `@parkhip-bot` ([chief.md:7](../../bots/chief.md)) | `chief` ([chief.md:8](../../bots/chief.md)) | Chỉ lập BRIEF, chia issue, ship và xử lý leo thang; `tick` giao BUILD, FIX và REVIEW trực tiếp cho Builder và Reviewer mà không qua Chief ([chief.md:16](../../bots/chief.md)) |
| Builder | Command Code (`commandCodeAgent`), `deepseek/deepseek-v4.1-flash` ([builder.md:5](../../bots/builder.md)) | `@parkhip-bot` ([builder.md:6](../../bots/builder.md)) | `builder` ([builder.md:7](../../bots/builder.md)) | Hiện thực từng issue thành PR đạt `pr-policy`, chạy đủ một lượt `verify` trên commit cuối, tự xem ảnh 3 khung rồi bật auto-merge ([builder.md:19](../../bots/builder.md)) |
| Reviewer | Codex (`codex`), `gpt-6.1-terra` khác họ model với Builder để tránh chung điểm mù ([reviewer.md:5](../../bots/reviewer.md)) | `@parkhip-bot-junior` là Code Owner của `games/**` ([reviewer.md:6](../../bots/reviewer.md)) | `review` ([reviewer.md:7](../../bots/reviewer.md)) | Chấm PR từ diff và bằng chứng CI, xem trực tiếp PNG 3 khung và gửi review gốc; khi kẹt thì viết `DIAGNOSIS:` mà không sửa code ([reviewer.md:16](../../bots/reviewer.md)) |

### Quy tắc đếm bảng archive

Bảng dưới đếm theo cột Ai phát hiện trong [incidents v0.1](../archive/versions/v0.1/logs/incidents.md), [incidents v0.2](../archive/versions/v0.2/logs/incidents.md) và [incidents v0.3](../archive/versions/v0.3/logs/incidents.md).
Một sự cố ghi hai vai phát hiện được đếm ở cả hai vai trong bảng tổng nên tổng theo vai có thể lớn hơn tổng số sự cố.
V0.3 chỉ có 4 sự cố có bằng chứng theo lời mở đầu của file incidents nên không so tỉ lệ trực tiếp được với v0.1 và v0.2.
Incidents chủ yếu ghi sự cố lọt hoặc kẹt nên không phải mẫu số của mọi lỗi mà Builder tự kiểm đã bắt trước khi mở PR.

### Bảng archive từng lỗi theo vai bắt lỗi

| Phiên bản | Mã | Lỗi hoặc sự cố thật | Ai hoặc cổng được ghi là phát hiện | Builder tự kiểm bằng verify và test của chính mình đã bắt chưa |
| --- | --- | --- | --- | --- |
| v0.1 | S1 | CI của PR #8 đỏ vì Prettier sau khi `verify` trên máy đã PASS | Người, trên tín hiệu CI | Chưa, vì `verify` lúc đó chưa chạy format và lint như CI |
| v0.1 | S2 | Builder không biết CI đã xanh | Người báo thay | Không áp dụng cho lỗi bàn giao |
| v0.1 | S3 | Builder xoá 3 test mà không có test thay trong khi CI vẫn xanh | Reviewer | Chưa, CI xanh vẫn qua |
| v0.1 | S4 | Test chờ ván 30 giây với timeout 30 giây nên trượt ở khung vuông trên CI | Người chỉ nguyên nhân race theo đồng hồ thật | Chưa, và lúc đó chưa có vai được giao chẩn đoán |
| v0.1 | S5 | Builder gọi `close_thread` 5 lần | Log | Không áp dụng cho lỗi sản phẩm |
| v0.1 | S6 | Người gộp 5 PR vào `game/tap-dot` thay Chief | Người vận hành | Không áp dụng cho lỗi sản phẩm |
| v0.1 | S7 | Builder gọi sai tên `@Chief` nên Chief không nhận việc | Chief | Không áp dụng cho lỗi sản phẩm |
| v0.1 | S8 | Builder lặp cùng một lệnh 5 lần và bị cảnh báo đứng im | MausBot qua log | Builder dừng theo luật hai lần sửa không qua, nhưng cảnh báo đến từ runtime |
| v0.1 | S9 | Builder dừng sau hai lần sửa và gọi sai tên `@Chief` | Người chỉ cách sửa đoạn poll sau resume | Chưa tự chẩn đoán được nguyên nhân gốc |
| v0.1 | S10 | Test `restores progress` không thuộc việc đang chấm bị trượt rồi qua khi chạy lại | Reviewer | Chưa, và Reviewer tách thành việc riêng thay vì chấm lẫn vào PR đang duyệt |
| v0.1 | S11 | Kiểm cuối trên cả game trượt khi chuẩn bị ship | Chief | Chưa, kiểm cuối lúc ship mới lộ |
| v0.1 | S12 | Builder qua 480 lượt test nhưng `verify` trên commit vẫn trượt vì issue yêu cầu `--workers=1` | Builder qua `verify` | Có bắt được bằng `verify` trên commit, nhưng bằng chứng 480 lượt là sai điều kiện do tiêu chí của Chief đặt |
| v0.1 | S13 | Máy cá nhân tắt giữa lượt Builder | Người vận hành | Không áp dụng cho lỗi sản phẩm |
| v0.1 | S14 | Test đua với hoạt ảnh co của chấm nên chạm hụt khi máy bận | Người chỉ hướng tất định bằng hook | Chưa tự sửa được trong đêm |
| v0.1 | S15 | Cần ba tin của người mới đánh thức được Builder bị giữ | Người vận hành | Không áp dụng cho lỗi sản phẩm |
| v0.1 | S16 | GitHub Actions gặp sự cố nên CI không chạy 18 phút | Chief ghi nhận và chờ | Không áp dụng cho lỗi sản phẩm |
| v0.2 | S1 | Chief ghi nhầm phụ thuộc của 4 issue thành #1-#3 thay vì #42-#44 | Chief tự sửa | Không áp dụng, đây là lỗi lập kế hoạch của Chief |
| v0.2 | S2 | `pnpm install` đổi quyền file trong worktree Builder | Builder | Có, Builder bỏ qua thay đổi hai lần |
| v0.2 | S3 | PR #46 thay đổi +605/-249 dòng, gấp đôi mốc khoảng 300 dòng | Builder tự báo | Có tự báo, Reviewer chấp nhận vì là việc dựng khung đầu tiên |
| v0.2 | S4 | Reviewer gọi `close_thread` khi kết thúc lượt | Log | Không áp dụng cho lỗi sản phẩm |
| v0.2 | S5 | Reviewer trả PASS và gọi `@Chief` nhưng vượt `MAX_GROUP_HOPS = 3` nên nhóm đứng im 76,8 phút | Người | Không áp dụng cho lỗi sản phẩm |
| v0.2 | S6 | PR #46 được gộp bằng tài khoản bot khi không có lượt bot nào chạy | Đối chiếu log và usage | Không áp dụng cho lỗi sản phẩm |
| v0.2 | S7 | Màn thắng không hiện số bước vì `wonDetail` truyền `values.total` thay vì `values.moves`, trong khi test chỉ đọc `moves` trong debug state | Reviewer bằng `VERDICT: FAIL` | Chưa, vì test tự viết kiểm sai nguồn chữ hiển thị |
| v0.2 | S8 | `verify` vượt giới hạn 10 phút của shell và để lại tiến trình giữ khoá | Builder | Có, Builder tự dọn tiến trình và chạy lại |
| v0.2 | S9 | VPS 2 vCPU quá tải và CPU steal 55 đến 73,8% nên `verify` chậm và treo | Builder và Người | Có một phần, nhưng khoanh vùng hạ tầng cần người dừng 7 container khác |
| v0.2 | S10 | Lượt Builder kết thúc im lặng và nhánh game bị lệch | Người và GitHub | Chưa tự phục hồi được, người gộp nhánh game vào nhánh issue |
| v0.2 | S11 | Lượt `verify` hết deadline vẫn để sót một tiến trình `vite preview` mồ côi | Builder và Người | Có, Builder dọn theo PID cụ thể rồi lượt sau PASS |
| v0.2 | S12 | `game.evidence(...)` chỉ gắn PNG vào báo cáo HTML nên Reviewer không thấy ảnh panel trong `test-results/` | Reviewer bằng `VERDICT: BLOCKED` | Chưa, đây là lỗi công cụ bằng chứng chứ không phải lỗi game |
| v0.2 | S13 | Chief giao issue #44 bằng `coordinate_bots` với `rework: false` nên MausBot từ chối | Chief | Không áp dụng, đây là lỗi điều phối của Chief và Chief tự gọi lại |
| v0.2 | S14 | Thân PR #54 chỉ chứa đường dẫn tạm `/tmp/...` thay vì mẫu PR | Cổng tất định `factory next` | Cổng bắt được và trả `ESCALATE_HUMAN` thay vì cho Builder tự sửa thân PR |
| v0.2 | S15 | Người gộp tay PR #54 trước verdict và trước khi CI xong nên vòng quy trình kẹt 68,5 phút | Chief và Reviewer | Không áp dụng, đây là lỗi quy trình do người gộp sớm gây ra |
| v0.3 | S1 | Test cộng điểm chỉ kiểm tọa độ ngang nên HUD có thể che diều ở khung vuông dù CI xanh | Reviewer bằng `DIAGNOSIS` trên issue #90 | Chưa, vì test tự viết không lái diều qua khe và không kiểm chồng hình ở khung vuông |
| v0.3 | S2 | Có khoảng đứng im 41,3 phút và một bản sửa công cụ chọn CI bị huỷ do concurrency | Report và PR #95, chưa quy rõ nguyên nhân | Không có dữ liệu để gắn cho một vai |
| v0.3 | S3 | Vùng va chạm dây và hạt lớn hơn hình vẽ nên có thể xử thua khi chưa chạm dù CI xanh | Reviewer bằng `DIAGNOSIS` trên issue #91 | Chưa, vì phép kiểm tự viết dùng hình chữ nhật bao thay vì hình vẽ thật |
| v0.3 | S4 | Lệnh xuất log trực tiếp làm trống hoạt động công cụ và gán nhãn Người cho tin bot | Người vận hành khi xuất log qua script chuẩn hoá | Không áp dụng cho lỗi sản phẩm |

Một dòng ngoài bảng incidents cần ghi riêng để không đếm trùng.
Report v0.3 ghi PR #93 nhận `CHANGES_REQUESTED` ở lượt đầu với lỗi va chạm ở cạnh diều.
Log chat v0.3 ghi Builder đọc review đó rồi sửa `PR #93` theo nhận xét trong cùng một vòng.
Dòng PR #93 này không có mã incident riêng trong incidents v0.3 nên lượt này không cộng nó vào tổng 35 dòng incidents ở trên.

### Đếm nhanh theo vai phát hiện trong incidents

| Nhóm đếm | v0.1, 16 dòng | v0.2, 15 dòng | v0.3, 4 dòng có bằng chứng |
| --- | --- | --- | --- |
| Người vận hành | 8 dòng gồm S1, S2, S4, S6, S9, S13, S14, S15 | 4 dòng ghi Người gồm S5, S9, S10, S11 | 1 dòng S4 khi xuất log |
| Builder tự phát hiện hoặc tự báo | 1 dòng gồm S12 | 5 dòng ghi Builder gồm S2, S3, S8, S9, S11 | 0 dòng |
| Reviewer | 2 dòng gồm S3, S10 | 3 dòng ghi Reviewer gồm S7, S12, S15 | 2 dòng gồm S1, S3 |
| Chief | 3 dòng gồm S7, S11, S16 | 3 dòng ghi Chief gồm S1, S13, S15 | 0 dòng |
| Log, runtime hoặc đối chiếu log | 2 dòng gồm S5, S8 | 2 dòng gồm S4, S6 | 0 dòng |
| Cổng tất định hoặc công cụ đo | 0 dòng | 1 dòng gồm S14 qua `factory next` | 1 dòng S2 qua report nhưng chưa rõ nguyên nhân |

Ba nhóm nhỏ cần tách riêng khỏi bảng tổng trên.
Nhóm thứ nhất là lỗi Reviewer bắt mà Builder tự kiểm đã bỏ sót gồm 5 dòng incidents là v0.1 S3 xoá test, v0.1 S10 test chập chờn ngoài việc, v0.2 S7 sai chuỗi số bước trên màn thắng, v0.3 S1 HUD che diều ở khung vuông và v0.3 S3 hitbox lớn hơn hình vẽ.
Trong năm dòng đó, ba dòng là lỗi hành vi sản phẩm chạy sai gồm v0.2 S7, v0.3 S1 và v0.3 S3.
Dòng PR #93 ở v0.3 là lỗi hành vi thứ tư do Reviewer bắt ở lượt đầu nhưng không có mã incident riêng.
Nhóm thứ hai là lỗi do người bắt sau Reviewer đã duyệt thì đếm được 0 dòng trong cả ba file incidents.
File incidents v0.3 ghi rõ S1 và S3 là lỗi Reviewer chẩn đoán và chưa phải lỗi do người tìm thấy sau khi duyệt.
Analysis v0.2 ghi người tự chẩn đoán lỗi game thực tế là 0 lần.
Số 0 này không chứng minh playtest thay được Reviewer vì v0.3 đóng mà không playtest và chưa có bằng chứng để điền số lỗi lọt playtest theo KPI-3.
Nhóm thứ ba là lỗi do Chief mắc phải ở khâu lập kế hoạch, chia issue hoặc điều phối gồm v0.1 S12 khi Chief đặt tiêu chí `--workers=1` cho issue sửa test chập chờn, v0.2 S1 khi Chief ghi nhầm phụ thuộc issue và v0.2 S13 khi Chief giao việc với `rework: false`.
Analysis v0.1 mục A7 ghi tiêu chí `--workers=1` làm 480 lượt qua vẫn là câu trả lời đúng cho câu hỏi sai.
Đây là lỗi tiêu chí của Chief chứ không phải lỗi được Chief bắt được.

CI và verify tất định có vai trò thật nhưng có điểm mù được ghi rõ trong archive.
Report v0.1 ghi 13 lượt CI gồm 10 xanh, 2 đỏ và 1 khác.
Incidents v0.1 S1 ghi `verify` trên máy PASS trước đó nhưng CI đỏ vì Prettier nên sau đó `verify` được sửa để chạy thêm format và lint.
Report v0.2 ghi 9 lượt CI đều xanh.
Report v0.3 ghi 15 lượt CI gồm 10 xanh, 0 đỏ và 5 khác.
Bất chấp CI xanh, v0.2 S7 và v0.3 S1 cùng S3 vẫn là lỗi hành vi mà test tự viết của Builder không bắt được.
Builder tự kiểm bằng `verify` và test của chính mình bắt được nhiều lỗi chạy lặp và hạ tầng trong lúc làm.
Incidents không đếm được số lỗi Builder đã bắt trước khi mở PR vì incidents chỉ ghi sự cố lọt hoặc kẹt.
Không có dữ liệu trong archive để tính tỉ lệ bắt lỗi của Builder tự kiểm trên tổng số lỗi.

### Chi phí từng vai từ report cũ

| Phiên bản | Vai | Lượt | Thời gian chạy ghi trong report | Token chính ghi trong report | Chi phí USD và nguồn giá |
| --- | --- | --- | --- | --- | --- |
| v0.1 | Chief | 23 | 57,3 phút | 547.714 input chưa cache, 4.532.629 input đã cache, 46.592 output | $6,22, chiếm 73,6%, nguồn reported |
| v0.1 | Builder | 12 | 118,2 phút | 1.007.689 input chưa cache, 24.292.864 input đã cache, 118.328 output | $0,40, chiếm 4,8%, nguồn estimated |
| v0.1 | Reviewer | 11 | 23,7 phút | 331.839 input chưa cache, 2.600.013 input đã cache, 24.255 output | $1,83, chiếm 21,6%, nguồn reported |
| v0.2 | Chief | 25 | 21,2 phút | 424.998 input chưa cache, 3.207.667 input đã cache, 33.118 output | $2,37, chiếm 58,2%, nguồn reported |
| v0.2 | Builder | 8 | 252,1 phút | 1.736.180 input chưa cache, 51.521.664 input đã cache, 478.916 output | $0,93 quy đổi, chiếm 22,8%, nguồn fallback |
| v0.2 | Reviewer | 8 | 27,8 phút | 354.650 input chưa cache, 6.863.616 input đã cache, 14.368 output | $0,77, chiếm 18,9%, nguồn estimated |
| v0.3 | Chief | 4 | 2,1 phút | 64.558 input chưa cache, 386.420 input đã cache, 9.436 output | $0,39, chiếm 8%, nguồn reported |
| v0.3 | Builder | 10 | 326,6 phút | 2.122.200 input chưa cache, 219.366.912 input đã cache, 1.749.924 output | $3,86, chiếm 78,4%, nguồn estimated |
| v0.3 | Reviewer | 11 | 12,3 phút | 430.071 input chưa cache, 3.373.056 input đã cache, 14.175 output | $0,67, chiếm 13,6%, nguồn estimated |

Report v0.2 cảnh báo 8 trên 41 lượt thiếu `costUsd` và toàn bộ 8 lượt Builder dùng nguồn giá fallback.
Report v0.3 cảnh báo 10 trên 25 lượt thiếu `costUsd` và toàn bộ 10 lượt Builder dùng nguồn giá estimated.
Analysis v0.2 ghi trong $2,37 của Chief ở v0.2 có $1,96 là 21 lượt chuyển tin cơ học.
Sau khi `tick` tất định chạy ở v0.3, Chief chỉ còn 4 lượt và 2,1 phút trong report.
Reviewer ở v0.3 có 11 lượt nhưng chỉ 12,3 phút chạy vì Reviewer không còn chạy lại full `verify` thường lệ mà dùng bằng chứng CI theo [plan v0.3](../archive/versions/v0.3/plan.md).
Ở v0.2, Reviewer còn chạy lại `verify` 5 lần với tổng 22,4 phút theo analysis v0.2.
Giá của tách vai ở mẫu v0.3 là 11 lượt Reviewer và 4 lượt Chief cộng với một lượt bàn giao qua GitHub cho mỗi PR.
Giá đó chưa gồm phút người khi Reviewer và Chief cùng kẹt vì KPI-1 chưa ghi đủ phút người theo từng vai ở cả ba phiên bản.
Không có dữ liệu tách token cho riêng bước BRIEF, chia issue và ship trong mọi phiên bản ngoài tổng theo giai đoạn đã có trong report.

## Phương án

Mục phương án này là tổng hợp của lượt nghiên cứu này, không phải bằng chứng.
Ba phương án dưới đây dùng các nguồn cấp A và cấp B đã dẫn ở trên để lập luận và đều cần benchmark đối chứng trước khi thành quyết định.

### Phương án 1, giữ ba vai đầy đủ theo charter v0.3

Phương án này giữ Chief ở bốn điểm cần phán đoán, Builder là vai ghi duy nhất và Reviewer độc lập khác họ model chỉ đọc diff, bằng chứng CI và ảnh ba khung.
Bằng chứng ủng hộ thứ nhất là archive có ba lỗi hành vi do Reviewer bắt trong khi CI xanh gồm v0.2 S7, v0.3 S1 và v0.3 S3, cộng thêm lỗi cạnh diều ở PR #93 bị bắt ngay lượt đầu.
Bằng chứng ủng hộ thứ hai là Huang cho thấy tự sửa nội tại không có phản hồi ngoài có thể làm tệ đi nên cùng một model tự chấm không thay được tín hiệu độc lập.
Bằng chứng ủng hộ thứ ba là Cognition cập nhật báo cáo Devin Review bắt trung bình 2 lỗi mỗi PR với ngữ cảnh sạch và giữ việc ghi một luồng.
Bằng chứng ủng hộ thứ tư là Warp nói tách worker review riêng khi quy trình đòi review độc lập thật và giữ review không tự phê duyệt hay tự gộp.
Bằng chứng ủng hộ thứ năm là Spotify Honk đặt verifier và LLM judge ngoài agent viết để chặn PR sai phạm vi trước khi mở PR.
Điểm phản đối thứ nhất là Cognition năm 2025 cảnh báo phân mảnh ngữ cảnh và quyết định xung đột khi nhiều agent cùng ghi hoặc cùng quyết.
Điểm phản đối này được giảm trong charter v0.3 vì Builder là vai ghi duy nhất và Reviewer không sửa code.
Điểm phản đối thứ hai là Anthropic cho thấy hệ đa agent tốn thêm rất nhiều token nên tách vai phải trả bằng lượt và thời gian chờ.
Mẫu v0.3 cho thấy giá Reviewer là 11 lượt và 12,3 phút chạy cho một game nhưng đây là một mẫu duy nhất nên không suy ra tỉ lệ chung được.
Điểm phản đối thứ ba là archive chưa có đối chứng bỏ Reviewer nên chưa đo được Reviewer bắt thêm bao nhiêu so với một vòng tự kiểm mạnh hơn.
Điều kiện kích hoạt benchmark để phân xử phương án này là dựng một bộ việc đóng băng từ các lỗi archive gồm xoá test, sai chuỗi số bước, HUD che diều và hitbox lớn hơn hình vẽ.
Benchmark phải chạy cùng commit và cùng model ở ba cấu hình chỉ khác cấu hình vai rồi đo lỗi lọt qua playtest cố định, phút người và token theo bot.

### Phương án 2, gộp Chief vào Builder thành vòng evaluator-optimizer trong một điều phối

Phương án này bỏ bot Chief riêng và cho Builder làm luôn khâu lập BRIEF, chia issue, ship và leo thang trong cùng một điều phối, còn vòng tự đánh giá dùng `verify`, test của chính mình và ảnh ba khung làm phản hồi.
Phương án này vẫn giữ Reviewer riêng ở cuối vòng để bảo toàn khâu kiểm độc lập.
Bằng chứng ủng hộ thứ nhất là v0.3 đã bỏ phần điều phối cơ học khỏi Chief bằng `tick` nên Chief chỉ còn 4 lượt và 2,1 phút trong một game.
Bằng chứng ủng hộ thứ hai là Anthropic mô tả evaluator-optimizer hợp khi tiêu chí rõ và phản hồi làm đáp án tốt lên đo được, và factory đã có tiêu chí đó ở BRIEF, issue và checklist ảnh.
Bằng chứng ủng hộ thứ ba là Cognition năm 2025 khuyên một luồng liên tục cho việc dài có nhiều quyết định ngầm để tránh lệch khi chuyển ngữ cảnh giữa các vai.
Bằng chứng ủng hộ thứ tư là analysis v0.2 đã nêu hướng thu gọn Chief thành Planner chỉ chạy khi được gọi sau khi `tick` đã làm điều phối.
Điểm phản đối thứ nhất là lỗi lập kế hoạch của Chief trong archive gồm tiêu chí `--workers=1` sai ở v0.1 S12 và ghi nhầm phụ thuộc ở v0.2 S1 đều là lỗi mà chính người đặt tiêu chí không tự thấy.
Điểm phản đối thứ hai là Huang cho thấy tự sửa không có phản hồi ngoài có thể làm tệ đi nên gộp người đặt tiêu chí và người thực hiện làm yếu tín hiệu kiểm ở khâu planning.
Điểm phản đối thứ ba là charters hiện tại giữ cổng người duyệt BRIEF bằng chữ `ok` trước khi chia issue, và gộp vai dễ làm mất điểm dừng rõ ràng đó nếu không viết lại cổng.
Điểm phản đối thứ tư là Anthropic multi-agent nêu lead agent cần mô tả việc rất rõ cho subagent, và gộp planning vào Builder không tự giải quyết lỗi mô tả việc của lead.
Điều kiện kích hoạt benchmark để phân xử phương án này là chạy cùng một BRIEF mẫu bằng Chief riêng và bằng Builder gộp rồi chấm lỗi phụ thuộc, lỗi tiêu chí và số lần phải hỏi lại người bằng một checklist cố định.
Benchmark chỉ phân xử được khi giữ nguyên model, công cụ và người chấm checklist ở cả hai lượt chạy.

### Phương án 3, bỏ Reviewer LLM và dựa vào verify tất định cộng người chơi thử

Phương án này bỏ bot Reviewer riêng và cho PR đi qua `verify`, contract, monkey test, CI, `pr-policy` và readiness rồi mới tới người chơi thử bằng checklist cố định.
Bằng chứng ủng hộ thứ nhất là Warp đặt worker lifecycle tự review làm mặc định và chỉ tách reviewer khi cần độc lập thật.
Bằng chứng ủng hộ thứ hai là Stripe Minions đã phát hành ở quy mô hơn 1.300 PR mỗi tuần bằng nút tất định, tối đa hai vòng CI và người duyệt PR ở cuối thay vì một LLM reviewer riêng.
Bằng chứng ủng hộ thứ ba là Spotify Honk cho thấy lớp tất định làm phần lớn việc chặn lỗi build, lint và test còn LLM judge chưa có eval nên bằng chứng cho judge còn yếu.
Bằng chứng ủng hộ thứ tư là Cognition năm 2025 cho thấy một agent một luồng cộng nén ngữ cảnh tránh được phân mảnh quyết định và rẻ hơn khi việc không cần song song thật.
Điểm phản đối thứ nhất là ba lỗi hành vi trong archive là v0.2 S7, v0.3 S1 và v0.3 S3 đều lọt qua test tự viết của Builder vì test kiểm sai nguồn giả định.
Điểm phản đối thứ hai là người chơi thử chưa được đo thay thế được Reviewer trong archive vì v0.2 ghi người tự chẩn đoán lỗi game là 0 lần và v0.3 đóng mà không playtest.
Điểm phản đối thứ ba là bỏ Reviewer chuyển chi phí từ token sang phút người, trong khi KPI-1 chưa đo đủ ở cả ba phiên bản để tính giá thật.
Điểm phản đối thứ tư là Devin Review của Cognition cho thấy reviewer ngữ cảnh sạch bắt thêm lỗi nặng trên PR nguyên nhân là agent viết mang ngữ cảnh dài và giả định ngầm của chính nó.
Điều kiện kích hoạt benchmark để phân xử phương án này là phải có checklist playtest cố định đã chạy thật ít nhất một game và đã ghi phút người theo KPI-1.
Benchmark phải so trên cùng commit giữa cấu hình không Reviewer cộng playtest và cấu hình có Reviewer cộng playtest rồi đo lỗi lọt sau playtest, phút người và token.

### Kết luận tổng hợp của lượt này

Mục kết luận này là tổng hợp của lượt nghiên cứu này, không phải bằng chứng.
Phần điều phối cơ học của Chief đã có đủ bằng chứng trong archive để bỏ khỏi vai trò con người hoá vì v0.3 chạy với `tick` tất định và Chief chỉ còn 4 lượt.
Phần planning còn lại của Chief gồm lập BRIEF, chia issue, ship và leo thang chưa đủ bằng chứng để giữ nguyên hay gộp hẳn vào Builder vì archive chỉ có ba lỗi planning tự sửa được và không có lượt đối chứng nào.
Vai Reviewer chưa đủ bằng chứng để bỏ vì archive ghi ba lỗi hành vi CI xanh do Reviewer bắt và chưa có đo playtest thay thế trực tiếp nào.
Vai Reviewer cũng chưa đủ bằng chứng để khẳng định giữ vĩnh viễn vì chưa có benchmark đối chứng trên cùng commit và cùng bộ lỗi đóng băng.
Vai Builder không có phương án nào trong lượt này đề xuất bỏ vì Builder là vai ghi duy nhất và cả ba nguồn ngoài cùng archive đều không cho thấy nhiều vai cùng ghi là tốt hơn.
Câu hỏi phân xử còn mở là benchmark ba cấu hình trên bộ lỗi archive đóng băng có cho thấy Reviewer bắt thêm lỗi hành vi thật sau khi trừ đi lỗi `verify` và CI đã bắt hay không.
