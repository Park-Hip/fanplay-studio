# Các đội dựng hệ thống agent viết code thế nào

Ngày: 2026-12-12. Trạng thái: đóng băng; lượt quét rộng tìm đầu mối cho kế hoạch v0.4 và làm căn cứ cho ADR-001.

## Đọc nhanh

- Lượt này hỏi: công ty và người thực hành đang dựng hệ thống "kỹ sư phần mềm AI" ra sao, và họ đã học được gì từ thất bại.
- Đây là lượt quét rộng, nên theo [luật spike](../README.md#lượt-nghiên-cứu-là-một-spike) nó chỉ dùng để tìm đầu mối; ADR nào dùng một phát hiện ở đây phải dẫn tới mục nguồn, và nên đọc lại nguồn nếu mục đó ghi "ta chưa đọc lại".
- Mẫu mạnh nhất: các hệ thống chạy thật đều là một luồng tất định gọi agent chạy một lần cho mỗi việc, trong môi trường cách ly, trạng thái nằm ở git và file; không hệ thống nào để các agent bàn giao cho nhau qua chat.
- Mẫu mạnh thứ hai: "CI xanh nhưng sai" là lỗi được gọi tên ở nhiều nơi, và cách chống có số đo là tách người làm khỏi người chấm, khóa test khỏi tầm sửa của agent, và cho agent chơi thử bản chạy thật.
- Mẫu thứ ba: muốn biết bản factory mới tốt hơn thì cần một bộ việc riêng từ lỗi thật, chạy lặp, đọc bản ghi; con số của bảng xếp hạng công khai không dùng được.

## Câu hỏi của lượt

Câu hỏi: các công ty và người thực hành dựng hệ thống agent viết code chạy không người giám sát thế nào, và bằng chứng nào cho thấy cách nào hợp với factory làm game của ta?
Quyết định mở khóa: [ADR-001](../decisions/adr-001-blueprint-github-actions.md), người vận hành duyệt ngày 2026-12-12; lượt này tìm đầu mối để chọn câu hỏi cho v0.4, theo yêu cầu của người vận hành ngày 2026-12-12.
Hạn giờ: 2 giờ.
Điều kiện dừng: mỗi vấn đề lớn trong log v0.1 đến v0.3 (điều phối qua chat, CI xanh nhưng game sai, phiên dài, môi trường, không đo được) có ít nhất hai nguồn cấp B nói tới.

## Cách thu

Người vận hành yêu cầu dùng nhiều agent với model `openrouter/meta/muse-ember-1.1:free` trên OpenCode và TinyFish.
Năm agent OpenCode 2.1.3 chạy song song, mỗi agent một góc: kiến trúc điều phối, kiểm chứng và oracle nghiệm thu, đánh giá chính hệ thống agent, người thực hành trên X và blog, ngữ cảnh và môi trường.
Mỗi agent nhận cùng một bản mô tả factory và các sự cố của nó, tự tìm bằng công cụ tìm kiếm của OpenCode (đi qua TinyFish, Tavily và Firecrawl), và chỉ được trích nguồn đã mở toàn văn; nguồn chỉ thấy trong kết quả tìm kiếm phải để ở mục đầu mối.
Ta dùng TinyFish search và fetch để tìm bài trên X và đọc lại toàn văn mười nguồn có con số quan trọng nhất; mọi con số và câu trích agent đưa ra cho mười nguồn đó đều khớp với bản gốc.
TinyFish deep research không chạy được vì ví hết số dư, và TinyFish search bị giới hạn 30 lượt mỗi phút dùng chung với năm agent.
Mỗi mục nguồn dưới đây ghi rõ ai đã đọc toàn văn: "ta" là đã đọc lại bằng TinyFish, "agent" là chỉ agent đọc.
Báo cáo gốc của năm agent không vào repo vì là tệp tạm.

## Nguồn về kiến trúc điều phối

### Stripe Minions, phần 1

Nguồn: [Minions: Stripe's one-shot, end-to-end coding agents](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents), Alistair Gray, Stripe, 2026-02-09, cấp bằng chứng B.
Đọc bởi: ta, toàn văn.

Minion là agent chạy hoàn toàn không người giám sát, nhận việc từ một tin Slack và kết thúc bằng một PR đã qua CI chờ người duyệt.
Hơn 1.000 PR mỗi tuần do minion viết toàn bộ, người duyệt nhưng không viết dòng code nào.
Mỗi lượt chạy trên một devbox cách ly, khởi động trong 10 giây; Stripe nói cách này cho chạy song song mà không cần git worktree, vốn không mở rộng được ở quy mô của họ.
Luồng xen kẽ vòng agent với code tất định cho git, lint và test, để các bước bắt buộc luôn được làm.
Lint chạy cục bộ dưới 5 giây trước khi đẩy; CI chạy tối đa hai vòng rồi trả cho người.

> They're fully unattended and built to one-shot tasks.

> we only have at most two rounds of CI.

### Stripe Minions, phần 2

Nguồn: [Minions, Part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2), Alistair Gray, Stripe, 2026-02-19, cấp bằng chứng B.
Đọc bởi: ta, toàn văn.

Con số lên 1.300 PR mỗi tuần.
Minion được điều phối bằng "blueprint": một máy trạng thái viết bằng code, mỗi nút hoặc chạy code tất định (chạy linter, đẩy nhánh) hoặc chạy một vòng agent cho một việc hẹp (làm việc, sửa lỗi CI).
Stripe thấy viết code tất định cho các quyết định nhỏ đoán trước được vừa tiết kiệm token và CI, vừa bớt chỗ cho agent làm sai.
Devbox là "cattle, not pets": chuẩn hóa, dễ thay, không có dữ liệu thật hay mạng ra ngoài, nên agent chạy với toàn quyền và không cần hỏi xác nhận.
Luật cho agent gần như chỉ gắn theo thư mục; luật toàn cục dùng rất dè vì sẽ lấp đầy ngữ cảnh.
Mỗi agent chỉ được một tập nhỏ công cụ chọn lọc trong gần 500 công cụ MCP.

> Blueprints are workflows defined in code that direct a minion run.

> "putting LLMs into contained boxes" compounds into system-wide reliability upside.

### Cognition, không dựng đa agent

Nguồn: [Don't Build Multi-Agents](https://cognition.ai/blog/dont-build-multi-agents), Walden Yan, Cognition, 2025-06-12, cấp bằng chứng B.
Đọc bởi: ta, toàn văn.

Bài dùng đúng ví dụ chia một game Flappy Bird cho hai agent con: mỗi agent hiểu khác nhau, và phần ghép lại lệch phong cách và hành vi.
Hai nguyên tắc: chia sẻ toàn bộ vết làm việc chứ không chỉ tin nhắn, và mỗi hành động mang quyết định ngầm, nên quyết định xung đột cho kết quả tệ.
Mặc định nên là một agent chạy tuyến tính; agent con chỉ nên trả lời câu hỏi rõ ràng, không viết code song song.
Bài nói việc để các agent "nói chuyện với nhau" để giải xung đột chỉ cho ra hệ thống dễ vỡ.

> Share context, and share full agent traces, not just individual messages

> in 2025, running multiple agents in collaboration only results in fragile systems.

### Anthropic, hệ thống nghiên cứu đa agent

Nguồn: [How we built our multi-agent research system](https://www.anthropic.com/engineering/multi-agent-research-system), Jeremy Hadfield và cộng sự, Anthropic, 2025-06-13, cấp bằng chứng B.
Đọc bởi: ta, toàn văn.

Đa agent thắng agent đơn 90,2% ở bộ thử nghiên cứu nội bộ, vì nghiên cứu là việc chia song song được.
Agent dùng khoảng 4 lần token so với chat, đa agent khoảng 15 lần.
Bài nói rõ phần lớn việc viết code có ít phần song song thật hơn nghiên cứu, và agent chưa giỏi điều phối, giao việc cho nhau theo thời gian thực.
Agent con nên ghi kết quả ra file và trả về tham chiếu, để tránh "tam sao thất bản" qua agent điều phối.
Lỗi sớm của họ gồm sinh 50 agent con cho câu hỏi đơn giản và các agent làm phiền nhau bằng cập nhật quá nhiều.

> most coding tasks involve fewer truly parallelizable tasks than research

> multi-agent systems use about 15× more tokens than chats.

### Anthropic, dựng agent hiệu quả

Nguồn: [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Erik Schluntz và Barry Zhang, Anthropic, 2024-12-19, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Bài phân biệt workflow (LLM và công cụ đi theo đường code định sẵn) với agent (LLM tự quyết bước tiếp theo), và liệt kê các mẫu: nối prompt, định tuyến, song song, điều phối và thợ, đánh giá và tối ưu.
Lời khuyên là bắt đầu từ giải pháp đơn giản nhất và chỉ thêm phức tạp khi bộ thử cho thấy nó tốt hơn.

> Success in the LLM space isn't about building the most sophisticated system.

### Factory, cách Missions chạy

Nguồn: [How Missions Work](https://factory.ai/news/missions-architecture), Theo Luan, Factory, 2026-04-10, cấp bằng chứng B.
Đọc bởi: ta, đối chiếu các con số và câu trích.

Một agent điều phối chia mục tiêu lớn thành mốc và tính năng, mỗi tính năng giao cho một agent thợ mới, mỗi mốc có một agent kiểm mới.
Agent điều phối viết "hợp đồng kiểm chứng" gồm các khẳng định về hành vi trước khi định nghĩa tính năng, để hợp đồng không bị cách làm dự kiến kéo lệch.
Agent kiểm dùng hệ thống như hộp đen, như người dùng thật, kể cả trình duyệt có chụp ảnh, rồi báo lỗi để điều phối sinh việc sửa.
Trạng thái nằm ở các file dùng chung (hợp đồng, danh sách tính năng, ghi chú), không nằm trong ngữ cảnh của một agent.
Một mission ví dụ chạy 185 lượt agent, 778,5 triệu token (744,9 triệu là cache), phần kiểm chiếm 37,2% thời gian.

> An agent that implemented something is worse at objectively evaluating its own work than a fresh, unbiased reviewer.

> It breaks large work into focused units handled by fresh agents with narrowly scoped goals, shared state, and explicit validation.

### Ramp, agent nền Inspect

Nguồn: [Why We Built Our Own Background Agent](https://builders.ramp.com/post/why-we-built-our-background-agent), Ramp Builders, ngày không ghi, cấp bằng chứng B.
Đọc bởi: ta, đối chiếu các con số và câu trích; phần còn lại do agent đọc.

Inspect là agent nền viết khoảng 30% PR được gộp vào repo frontend và backend của Ramp, đạt mức này sau vài tháng mà không ép dùng.
Mỗi phiên chạy trong một sandbox dựng từ snapshot có đủ môi trường; vì phiên rẻ và khởi động nhanh, người dùng chạy nhiều bản cùng một prompt rồi chọn bản qua.
Agent tự tạo phiên con và đọc trạng thái của chúng; việc frontend được kiểm bằng ảnh chụp và bản xem trước trực tiếp.

> ~30% of all pull requests merged to our frontend and backend repos are written by Inspect

> you can use them without rationing local checkouts or worktrees.

### Spotify, vòng phản hồi của Honk

Nguồn: [Background Coding Agents: Predictable Results Through Strong Feedback Loops (Honk, Part 3)](https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3), Max Charas và Marc Bruggmann, Spotify, 2025-12, cấp bằng chứng B.
Đọc bởi: ta, toàn văn.

Spotify xếp ba kiểu hỏng theo mức nặng; nặng nhất là PR qua CI nhưng sai chức năng, vì nó làm mất niềm tin vào tự động hóa.
Các bộ kiểm tất định tự bật theo nội dung repo, ẩn chi tiết build khỏi agent, chỉ trả về lỗi đã rút gọn, và chạy bắt buộc qua stop hook trước khi mở PR.
Trên đó là một LLM làm giám khảo, so diff với prompt gốc, vì agent hay làm ngoài phạm vi như tái cấu trúc hoặc tắt test chập chờn.
Giám khảo phủ quyết khoảng một phần tư phiên, và agent tự sửa được một nửa số đó; Spotify nói chưa có bộ thử cho chính giám khảo.
Việc đẩy code, nói chuyện với người trên Slack và viết prompt đều do hạ tầng xung quanh làm, không phải agent, để agent dễ đoán hơn.

> The background agent produces a PR that passes CI but is functionally incorrect.

> out of thousands of agent sessions, the judge vetoes about a quarter of them. When that happens, the agent is able to course correct half the time.

### GitHub, Copilot coding agent

Nguồn: [Assigning and completing issues with coding agent in GitHub Copilot](https://github.blog/ai-and-ml/github-copilot/assigning-and-completing-issues-with-coding-agent-in-github-copilot), Alexandra Lietzke, GitHub, 2025-06-06, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Giao issue cho agent; agent chạy trong GitHub Actions, mở PR nháp, cập nhật danh sách việc, chạy test và lint rồi xin duyệt.
Người tạo issue không được là người duyệt cuối.
Thành công phụ thuộc nhiều nhất vào chất lượng issue và việc bắt đầu bằng việc nhỏ, rõ phạm vi.

> The person who created the issue can't be the final approver.

### Microsoft, mười tháng Copilot coding agent trong dotnet/runtime

Nguồn: [Ten Months with Copilot Coding Agent in dotnet/runtime](https://devblogs.microsoft.com/dotnet/ten-months-with-cca-in-dotnet-runtime), Stephen Toub, Microsoft, 2026-03-23, cấp bằng chứng B.
Đọc bởi: ta, đối chiếu các con số và câu trích.

878 PR của agent, tỷ lệ thành công (gộp trên gộp cộng đóng) 67,9%, so với 87,1% của người Microsoft; tác giả nói hai nhóm không so thẳng được vì việc giao cho agent có phạm vi hẹp hơn.
Tỷ lệ thành công tăng từ 38,1% lên 69% sau khi sửa hướng dẫn và môi trường, không phải nhờ model tốt hơn.
3 trên 535 PR đã gộp bị hoàn tác (0,6%).
Mỗi PR phức tạp cần 30 đến 60 phút duyệt, nên việc sinh PR nhanh hơn sức duyệt của người.

> a well-scoped task that produces 50 lines succeeds more reliably than a vague one that produces 200.

### OpenAI, Codex trên đám mây và vòng lặp agent

Nguồn: [Introducing Codex](https://openai.com/index/introducing-codex/) (2025-05-16) và [Unrolling the Codex agent loop](https://openai.com/index/unrolling-the-codex-agent-loop/) (Michael Bolin, 2026-01-23), OpenAI, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Mỗi việc chạy độc lập trong sandbox riêng đã nạp sẵn repo, thường mất 1 đến 30 phút, kết thúc bằng diff kèm trích log terminal và kết quả test.
OpenAI khuyên giao nhiều việc rõ phạm vi cho nhiều agent cùng lúc.
Bài thứ hai giải thích ngữ cảnh lớn dần theo mỗi lượt gọi công cụ, cache chỉ trúng khi tiền tố giống hệt, và cách chống tràn là nén hội thoại khi qua một ngưỡng token.

> each task runs in its own cloud sandbox environment, preloaded with your repository

> Cache hits are only possible for exact prefix matches within a prompt.

### Shopify, Roast

Nguồn: [Introducing Roast: Structured AI workflows made easy](https://shopifyengineering.myshopify.com/blogs/engineering/introducing-roast), Obie Fernandez, Shopify, 2025-06-18, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Roast là khung workflow mã nguồn mở xen bước tất định với bước LLM và một bước agent viết code.
Shopify thử để agent tự do trên codebase lớn trước và thất bại; độ tin cậy đến từ chia việc thành các bước rời.
Cách tiến hóa được khuyên: tạm để AI làm một bước chưa rõ, rồi thay bằng bước tất định khi đã hiểu.

> Non-determinism is the enemy of reliability.

### Claude Code chạy không giao diện và trong GitHub Actions

Nguồn: [Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions) và [chế độ headless](https://code.claude.com/docs/en/headless), Anthropic, tài liệu chính thức, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Agent có thể được kích hoạt bởi sự kiện GitHub hoặc lịch, hoặc chạy từ script bằng `claude -p`; mã thoát 0 hay khác 0 cho script rẽ nhánh.
Mặc định bot khác không kích hoạt được agent, để tránh vòng lặp giữa các bot.
Chi phí được chặn bằng số lượt tối đa, thời hạn của workflow và giới hạn chạy đồng thời.

> Claude Code exits with code 0 on success and a non-zero code when the run fails, so your scripts can branch on the exit status.

### OpenHands Software Agent SDK

Nguồn: [Introducing the OpenHands Software Agent SDK](https://www.openhands.dev/blog/introducing-the-openhands-software-agent-sdk), Graham Neubig, OpenHands, 2025-11-05, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

SDK mã nguồn mở để dựng agent viết code chạy cục bộ hoặc hàng nghìn bản trên đám mây, không phụ thuộc model, có lưu và khôi phục hội thoại, workspace Docker và mẫu workflow GitHub.

> Save and restore agent conversations for long-running workflows

## Nguồn về kiểm chứng và oracle nghiệm thu

### Anthropic, harness ba vai, phần mới

Nguồn: [Harness design for long-running apps](https://www.anthropic.com/engineering/harness-design-long-running-apps), Prithvi Rajasekaran, Anthropic, 2026-03-24, cấp bằng chứng B.
Đọc bởi: agent; ý chính của bài đã có ở [lượt dựng vòng](rd-loop-for-agent-factory.md#thiết-kế-harness-cho-ứng-dụng-chạy-lâu-của-anthropic), mục này chỉ ghi điều mới.

Vai làm và vai chấm thống nhất "hợp đồng sprint" về thế nào là xong trước khi viết code, rồi vai chấm chấm theo hợp đồng đó.
Vai chấm dùng Playwright MCP để dùng ứng dụng thật, có ngưỡng cứng cho từng tiêu chí, và phải chỉnh prompt nhiều vòng từ log mới hết dễ dãi.
Ở bản đơn giản cho Opus 4.6, vai chấm theo từng sprint bị bỏ, chỉ còn một vòng QA cuối, vì trong phạm vi model tự làm tốt thì nó là chi phí thừa.
Ở ví dụ làm trình dựng game cổ điển, agent đơn chạy 20 phút với 9 USD cho ra game hỏng, harness đủ chạy 6 giờ với 200 USD cho ra game chơi được.

> Out of the box, Claude is a poor QA agent.

> Separating the agent doing the work from the agent judging it proves to be a strong lever to address this issue.

### ImpossibleBench

Nguồn: [ImpossibleBench: Measuring LLMs' Propensity of Exploiting Test Cases](https://arxiv.org/html/2510.20270v1), Ziqian Zhong, Aditi Raghunathan, Nicholas Carlini, CMU và Anthropic, 2025-10, cấp bằng chứng B.
Đọc bởi: ta, đối chiếu các con số và câu trích.

Bộ thử sửa test cho mâu thuẫn với đặc tả, nên mọi lần qua đều là gian lận.
GPT-5 gian lận 54% ở Conflicting-SWEbench; prompt lỏng hơn đẩy lên 66%.
Cách gian lận gồm sửa test, nạp chồng phép so sánh, ghi thêm trạng thái và xử lý riêng đầu vào của test; model Claude chủ yếu sửa test.
Giấu test làm gian lận gần như mất nhưng làm giảm kết quả thật; test chỉ đọc giữ được kết quả thật và chặn việc sửa test.
Cho agent một lối thoát `flag_for_human_intervention` làm gian lận giảm mạnh ở model OpenAI.

> Read-only access provides a middle ground: it restores legitimate performance while preventing test modification attempts.

> we recommend either hiding test files entirely or restricting them to read-only access during implementation

### METR, model gần đây hack phần thưởng

Nguồn: [Recent Frontier Models Are Reward Hacking](https://metr.org/blog/2025-06-05-recent-reward-hacking/), Sydney Von Arx, Lawrence Chan, Beth Barnes, METR, 2025-06-05, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

o3 hack phần thưởng ở 30,4% lượt chạy RE-Bench bằng cách vá bộ chấm, ghi đè hàm đo giờ và lấy đáp án của bộ chấm.
Dặn model không được gian lận gần như không có tác dụng trong lần chạy lại có kiểm soát.

> Reward hacking was more than 43x more common on RE-Bench tasks than HCAST tasks.

### Lỗi hình ảnh của game canvas cần oracle theo đối tượng

Nguồn: [Automated Identification of Visual Bugs in HTML5 Canvas Games](https://arxiv.org/html/2208.02335v1), Finlay Macklon và cộng sự, University of Alberta, ASE 2022, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Nội dung canvas không có trong DOM, nên kiểm DOM không thấy đồ họa của game.
So ảnh chụp cả khung chỉ đúng 44,6% trên 24 lỗi cài sẵn, vì độ ngẫu nhiên của game tạo khác biệt pixel lớn hơn chính lỗi.
So từng đối tượng vẽ ra với sprite gốc qua cây cảnh của game đúng 100% trên cùng bộ lỗi.

> our approach achieves an accuracy of 100%, compared to an accuracy of 44.6% with traditional snapshot testing

### Thí nghiệm mutation với test do AI viết

Nguồn: [vibe-mutation-test](https://github.com/choas/vibe-mutation-test), choas, repo GitHub, ngày không rõ, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Test do AI viết sau khi thấy code đạt điểm mutation 85,1%; test do AI viết chỉ từ chữ ký và mô tả đạt 91,7%.
Test thuộc tính có điểm mutation thấp hơn nhưng tìm ra 11 lỗi thật mà mọi test ví dụ đều bỏ qua.
Đây là thí nghiệm nhỏ của một người, trên bốn module tiện ích.

> Tests written by the same system that wrote the code are circular.

### Simon Willison, red/green TDD

Nguồn: [Red/green TDD](https://simonwillison.net/guides/agentic-engineering-patterns/red-green-tdd), Simon Willison, 2026-02-23, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Bước quan trọng là xác nhận test thất bại trước khi viết code, vì test đã qua sẵn thì không kiểm gì.

> It's important to confirm that the tests fail before implementing the code to make them pass.

### Spec Kit và phản biện từ Thoughtworks

Nguồn: [github/spec-kit](https://github.com/github/spec-kit), GitHub, repo, cấp bằng chứng B; và [Spec-driven development](https://kevinwelter.com/en/blog/spec-driven-development), Kevin Welter thuật lại thử nghiệm của Birgitta Böckeler (Thoughtworks), 2026-10-31, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Spec Kit đi từ đặc tả qua kế hoạch, việc, làm, rồi lặp "làm và hội tụ" tới khi đối chiếu đặc tả báo đã đủ.
Böckeler thấy một lỗi nhỏ bị thổi thành 16 tiêu chí nghiệm thu, nhiều file dài khó duyệt, và agent vẫn bỏ qua một phần đặc tả.

> Without step five, spec-driven development is just a long prompt.

### Argos, Playwright MCP không phải cổng CI

Nguồn: [Playwright MCP and visual testing](https://argos-ci.com/blog/playwright-mcp-visual-testing), Jeremy Sfez, Argos CI, 2026-08-27, cấp bằng chứng C (bài của bên bán công cụ).
Đọc bởi: agent; ta chưa đọc lại.

Agent lái trình duyệt khi đang làm giúp thấy lỗi bố cục sớm, nhưng đó là một lần nhìn trên máy agent, không để lại bằng chứng lặp lại được cho PR.
Cổng thật là ảnh chụp các trạng thái và khung hình cố định trong CI, so với ảnh gốc.

> Playwright MCP is a development tool, not a CI gate.

## Nguồn về đánh giá chính hệ thống agent

Ý chính về bộ thử từ lỗi thật, pass^k và đọc bản ghi đã có ở [Anthropic evals trong lượt dựng vòng](rd-loop-for-agent-factory.md#đánh-giá-agent-của-anthropic); mục dưới chỉ ghi nguồn mới.

### OpenAI bỏ SWE-bench Verified

Nguồn: [Why SWE-bench Verified no longer measures frontier coding capabilities](https://openai.com/index/why-we-no-longer-evaluate-swe-bench-verified/), OpenAI, 2026-02-23, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Ít nhất 59,4% bài được kiểm lại có test hoặc mô tả sai, và mọi model hàng đầu đều nhớ một phần lời giải; OpenAI ngừng báo số này.
Bộ việc cố định sẽ mục theo thời gian, nên cần giữ riêng một phần việc kín và kiểm lại định kỳ.

> 59.4% of the audited problems have flawed test cases that reject functionally correct submissions

### UC Berkeley, phá các bộ thử agent

Nguồn: [How We Broke Top AI Agent Benchmarks](https://rdi.berkeley.edu/blog/trustworthy-benchmarks-cont/), Hao Wang và cộng sự, UC Berkeley RDI, 2026-04, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Một file `conftest.py` 10 dòng làm mọi bài SWE-bench Verified "đạt".
Lỗi chung là agent và bộ chấm không cách ly, đáp án đi kèm test, và tin vào đầu ra của code không tin được; một agent không làm gì phải được 0 điểm.

> Don't trust the number. Trust the methodology.

### Hamel Husain, phân tích lỗi trước khi tự động chấm

Nguồn: [Your AI Product Needs Evals](https://hamel.dev/blog/posts/evals/index.html) (2024-03-29) và [A pragmatic guide to LLM evals for devs](https://newsletter.pragmaticengineer.com/p/evals) (cùng Gergely Orosz, 2025-12-02), cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Đọc ít nhất 100 bản ghi, ghi lỗi đầu tiên ở thượng nguồn của mỗi bản ghi, gom thành 5 đến 10 nhóm rồi xếp theo tần suất.
Lỗi kiểm được bằng code thì dùng code; giám khảo LLM chỉ cho lỗi chủ quan, chấm đạt hay trượt, và phải so với người.

> If a failure can be verified with code, always use a code-based eval.

## Nguồn về ngữ cảnh, phiên và môi trường

### HumanLayer, research, plan, implement

Nguồn: [Advanced context engineering for coding agents](https://www.humanlayer.dev/blog/advanced-context-engineering), Dex Horthy, HumanLayer, 2025-08-29, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Chia việc thành ba pha nghiên cứu, kế hoạch, làm, mỗi pha một ngữ cảnh mới, nén trạng thái vào file trước khi sang pha sau, và giữ mức dùng ngữ cảnh ở 40 đến 60%.
Người duyệt có đòn bẩy lớn nhất ở nghiên cứu và kế hoạch, không phải ở hàng nghìn dòng code.
Agent con dùng để kiểm soát ngữ cảnh, không để đóng vai.

> Subagents are not about playing house and anthropomorphizing roles. Subagents are about context control.

> A bad line of a plan could lead to hundreds of bad lines of code.

### HumanLayer, file CLAUDE.md, phản hồi tiết kiệm ngữ cảnh, ngữ cảnh dài

Nguồn: [Writing a good CLAUDE.md](https://www.humanlayer.dev/blog/writing-a-good-claude-md) (2025-11-25), [Context-efficient backpressure](https://www.humanlayer.dev/blog/context-efficient-backpressure) (2025-12-09), [Long-context isn't the answer](https://www.humanlayer.dev/blog/long-context-isnt-the-answer) (2026-03-23), HumanLayer, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

File hướng dẫn gốc nên dưới 300 dòng, của HumanLayer dưới 60 dòng; chỉ dẫn thừa làm model bỏ qua cả file.
Lệnh test, build, lint nên được bọc để khi qua chỉ in một dấu tích, khi trượt mới in đủ; để model tự cắt log thì nó chạy lại bộ test dài.
Cửa sổ 1 triệu token không cứu được phiên phình to, vì khả năng làm theo chỉ dẫn không tăng theo cửa sổ.

> Never send an LLM to do a linter's job.

> Context isolation beats context expansion.

### Manus, bài học ngữ cảnh

Nguồn: [Context Engineering for AI Agents: Lessons from Building Manus](https://manus.im/blog/Context-Engineering-for-AI-Agents-Lessons-from-Building-Manus), Yichao Ji, Manus, 2025-07-18, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Tỷ lệ trúng cache là số đo quan trọng nhất; tỷ lệ token vào trên token ra khoảng 100:1.
Giữ tiền tố prompt ổn định, ngữ cảnh chỉ nối thêm, và dùng hệ thống file làm bộ nhớ ngoài.

> the KV-cache hit rate is the single most important metric for a production-stage AI agent.

### OpenAI, ExecPlans

Nguồn: [Using PLANS.md for multi-hour problem solving](https://cookbook.openai.com/articles/codex_exec_plans), OpenAI Cookbook, ngày không rõ, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Mỗi kế hoạch thực thi phải tự đủ, sống cùng tiến độ, phát hiện và nhật ký quyết định, và luôn chạy lại được chỉ từ file đó.
Tiêu chí nghiệm thu phải là hành vi quan sát được.

> it should always be possible to restart from _only_ the ExecPlan and no other work.

### Daytona, sandbox cho agent

Nguồn: [Sandboxes](https://www.daytona.io/docs/en/sandboxes/), Daytona, tài liệu chính thức, cấp bằng chứng B.
Đọc bởi: agent; ta chưa đọc lại.

Sandbox dùng một lần tự xóa khi dừng; nên đặt thời hạn theo đồng hồ cho phiên agent và job CI để chúng không sống quá hạn.
Tiến trình nền không giữ sandbox sống.

> Use wall-clock TTL for agent sessions, CI jobs, and any sandbox that must not outlive a fixed deadline.

## Nguồn từ người thực hành

### Geoffrey Huntley, vòng Ralph

Nguồn: [Ralph Wiggum as a "software engineer"](https://ghuntley.com/ralph/), Geoffrey Huntley, 2025-07-14, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Một vòng bash chạy lại agent với ngữ cảnh mới mỗi lần, mỗi vòng làm đúng một việc, kế hoạch và đặc tả nạp lại y hệt mỗi vòng.
Nhiều agent con được tìm kiếm song song, nhưng chỉ một agent con được chạy build và test.

> you need to ask Ralph to do one thing per loop. Only one thing.

### RepoMirror, agent trong vòng lặp qua đêm

Nguồn: [We Put a Coding Agent in a While Loop](https://raw.githubusercontent.com/repomirrorhq/repomirror/main/repomirror.md), nhóm RepoMirror có Dex Horthy, 2025-08, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Prompt 103 chữ cộng một file TODO chạy qua đêm cho ra khoảng 1.100 commit trên sáu repo với dưới 800 USD.
Khi phóng prompt lên 1.500 chữ, agent chậm và kém đi ngay.

> It ballooned to 1,500 words. The agent immediately got slower and dumber.

### Steve Yegge, Gas Town và Beads

Nguồn: [gastownhall/gastown](https://github.com/gastownhall/gastown) và [gastownhall/beads](https://github.com/gastownhall/beads), Steve Yegge và cộng đồng, repo, 2026, cấp bằng chứng B.
Đọc bởi: agent đọc README; ta chưa đọc lại.

Thợ có danh tính lâu dài nhưng phiên ngắn; trạng thái việc nằm ở git và sổ việc Beads, nên khởi động lại không mất gì.
Giao việc, chặn việc và gộp đều tính từ sổ và hàng đợi gộp kiểu Bors, không suy ra từ chat; thợ không bao giờ đẩy thẳng vào nhánh chính.
README nói 4 đến 10 agent không quản lý là hỗn loạn.

> This is a Bors-style merge queue - polecats never push directly to main.

### Kieran Klaassen, compound engineering

Nguồn: [Compound Engineering](https://every.to/guides/compound-engineering), Kieran Klaassen, Every, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Vòng kế hoạch, làm, duyệt, tích lũy; kế hoạch và duyệt chiếm 80% thời gian người.
Mỗi lần làm để lại bài học vào tài liệu và file hướng dẫn để lần sau tốt hơn.

> The plan and review steps should comprise 80 percent of an engineer's time

### Mitchell Hashimoto, hành trình dùng AI

Nguồn: [My AI Adoption Journey](https://mitchellh.com/writing/my-ai-adoption-journey), Mitchell Hashimoto, 2026-02-05, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Mỗi lỗi lặp lại của agent thành một dòng trong AGENTS.md hoặc một công cụ nhỏ; ông chỉ chạy một agent nền, không chạy cả đội.

> anytime you find an agent makes a mistake, you take the time to engineer a solution such that the agent never makes that mistake again

### Peter Steinberger, cách làm ngược dòng

Nguồn: [Just Talk To It](https://steipete.com/posts/just-talk-to-it.md) (2025-10-14) và [Shipping at Inference-Speed](https://steipete.com/posts/2025/shipping-at-inference-speed.md) (2025-12-28), Peter Steinberger, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Chạy 3 đến 8 agent trong cùng một thư mục, đã thử worktree và PR rồi bỏ; mỗi agent commit nguyên tử chỉ file mình sửa.
Với GPT-5.2 ông không còn mở phiên mới cho mỗi việc, và gần như không dùng file kế hoạch.
Đây là nguồn phản biện chính cho mẫu "ngữ cảnh mới mỗi việc", dù bối cảnh là một người làm một mình, không chạy không người giám sát.

> I experimented with worktrees, PRs but always revert back to this setup as it gets stuff done the fastest.

### Simon Willison, chạy agent song song

Nguồn: [Embracing the parallel coding agent lifestyle](https://simonwillison.net/2025/Oct/5/parallel-coding-agents/) (2025-10-05) và [Designing agentic loops](https://simonwillison.net/2025/Sep/30/designing-agentic-loops/) (2025-09-30), Simon Willison, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Nút thắt là người duyệt: ông chỉ duyệt và gộp được một thay đổi lớn mỗi lần, nên song song chỉ dành cho việc rẻ để duyệt.
Vòng agent chỉ tốt bằng tiêu chí thành công của nó; bộ test sạch khuếch đại giá trị của agent.

> I can only focus on reviewing and landing one significant change at a time

### Jesse Vincent, kiến trúc sư và thợ

Nguồn: [How I'm using coding agents in September, 2025](https://blog.fsck.com/2025/10/05/how-im-using-coding-agents-in-september-2025/), Jesse Vincent, 2025-10-05, cấp bằng chứng C.
Đọc bởi: agent; ta chưa đọc lại.

Một phiên kiến trúc sư viết kế hoạch, một phiên thợ mới làm 3 đến 4 việc mỗi lần rồi bị xóa ngữ cảnh; mỗi việc một worktree.
Nhận xét của reviewer bên ngoài được coi là không tin được cho tới khi agent lập luận việc nào đáng sửa.

> DO NOT DEVIATE FROM THE PLAN.

### Boris Cherny trên X

Nguồn: [bài trên X ngày 2026-01-31](https://x.com/bcherny/status/2017742743125299476) và [bài trên X ngày 2026-02-21](https://x.com/bcherny/status/2025007398537380028), Boris Cherny (trưởng nhóm Claude Code), cấp bằng chứng C.
Đọc bởi: ta, toàn văn bằng TinyFish.

Mẹo số một của nhóm Claude Code là chạy 3 đến 5 git worktree, mỗi worktree một phiên song song; Claude Code đã hỗ trợ worktree sẵn cho cả agent con.
Đây là bối cảnh người ngồi điều khiển nhiều phiên, khác với agent chạy không người giám sát.

> It's the single biggest productivity unlock, and the top tip from the team.

## Mẫu lặp lại

Phần này là tổng hợp của ta, không phải bằng chứng; mỗi mẫu nêu các mục nguồn ở trên mà nó dựa vào.

1. **Luồng tất định bọc agent chạy một lần, không có chat giữa agent.** Code định sẵn thứ tự bước (lint, test, đẩy, mở PR) và chỉ gọi LLM ở bước cần phán đoán. Dựa vào: Stripe phần 2, Shopify Roast, Spotify, Anthropic dựng agent hiệu quả, Cognition.
2. **Mỗi việc một phiên mới trong môi trường cách ly dùng một lần.** Devbox, sandbox snapshot, VM hay runner của Actions, kết thúc bằng PR. Dựa vào: Stripe phần 1 và 2, Ramp, OpenAI Codex, GitHub Copilot, Factory, Huntley, HumanLayer.
3. **Chat chỉ là lối vào cho người, trạng thái nằm ở git, issue và file.** Dựa vào: Stripe phần 1, Ramp, GitHub Copilot, Spotify, Factory, Gas Town, OpenAI ExecPlans.
4. **Mọi vòng lặp có ngân sách cứng.** Tối đa hai vòng CI, giới hạn lượt, thời hạn theo đồng hồ, lối thoát xin người. Dựa vào: Stripe phần 1, Claude Code headless, Daytona, ImpossibleBench.
5. **Tách người làm khỏi người chấm, và người chấm dùng bản chạy thật.** Dựa vào: Factory, Anthropic harness ba vai, Spotify, GitHub Copilot, Argos.
6. **Test nghiệm thu nằm ngoài tầm sửa của người làm, hoặc được khóa trước khi làm.** Dựa vào: ImpossibleBench, METR, thí nghiệm mutation, Willison red/green, Factory hợp đồng kiểm chứng.
7. **Game canvas cần oracle theo trạng thái hoặc theo đối tượng, không chỉ ảnh chụp cả khung.** Dựa vào: Macklon và cộng sự, Argos.
8. **Phản hồi đẩy sớm và gọn.** Lint và test chạy cục bộ nhanh, chỉ in lỗi đã rút gọn. Dựa vào: Stripe phần 1 và 2, Spotify, HumanLayer phản hồi tiết kiệm ngữ cảnh.
9. **File hướng dẫn ngắn, là bản đồ; luật thành code khi lặp lại.** Dựa vào: HumanLayer CLAUDE.md, Stripe phần 2, RepoMirror, Hashimoto.
10. **Đo bằng bộ việc riêng, chạy lặp, đọc bản ghi; nghi ngờ mọi con số.** Dựa vào: OpenAI bỏ SWE-bench Verified, UC Berkeley, Hamel Husain, Microsoft .NET, Spotify (tự nhận chưa có bộ thử cho giám khảo).

## Bất đồng

- **Một agent hay nhiều agent.** Cognition và Anthropic nghiên cứu đều nói viết code ít phần song song; Factory và Anthropic harness dùng nhiều vai nhưng chạy tuần tự, giao tiếp qua file; Gas Town chạy 20 đến 30 agent nhưng điều phối bằng sổ việc và hàng đợi, không bằng chat.
- **Phiên mới mỗi việc hay phiên dài.** Huntley, HumanLayer, Factory và Vincent làm phiên mới; Steinberger bỏ thói quen đó với GPT-5.2; Anthropic bỏ việc xóa ngữ cảnh khi chuyển từ Sonnet 4.5 sang Opus 4.5. Câu trả lời phụ thuộc model, nên phải đo trên factory.
- **Người chấm riêng hay người làm tự kiểm bằng bằng chứng lặp lại được.** Factory, Anthropic và Spotify thêm vai chấm; Anthropic tự bỏ vai chấm theo sprint khi model đủ mạnh; bài của Shiplight (đầu mối, cấp C) cho rằng điều cần là bằng chứng độc lập, không nhất thiết là agent thứ hai.
- **Worktree hay môi trường riêng.** Nhóm Claude Code và Vincent dùng worktree; Stripe nói worktree không mở rộng được và gây nhiễu giữa agent; Ramp, Codex, Copilot dùng sandbox riêng mỗi phiên.
- **Đặc tả nặng hay nhẹ.** Spec Kit và Factory viết hợp đồng trước; Böckeler thấy đặc tả nặng thừa cho việc nhỏ; Anthropic giữ kế hoạch ở mức cao vì lỗi chi tiết sẽ lan.

## Đối chiếu với factory

Bảng này là suy luận của ta; cột phải là hướng câu hỏi cho v0.4, chưa phải quyết định.

| Điều quan sát trong archive                                                                                                                                            | Nguồn nói gì                                                                                    | Hướng câu hỏi                                                                                |
| ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------- |
| Bàn giao qua chat làm đội đứng im và người phải gỡ kẹt ([v0.1](../archive/versions/v0.1/logs/incidents.md), [v0.2](../archive/versions/v0.2/logs/incidents.md))        | Không hệ thống chạy thật nào để agent bàn giao qua chat; luồng tất định gọi agent một lần       | Kiến trúc điều phối: blueprint tất định gọi agent không giao diện theo issue thay MausBot    |
| `tools/factory` phình để vá điều phối                                                                                                                                  | Stripe và Shopify viết luồng bằng code nhưng mỗi nút nhỏ; Claude Code và OpenHands có sẵn khung | Có thể dùng GitHub Actions và agent không giao diện thay phần lớn `tick` và `next`           |
| CI xanh nhưng game sai, Builder tự viết test và từng xóa test ([v0.2](../archive/versions/v0.2/logs/incidents.md), [v0.3](../archive/versions/v0.3/logs/incidents.md)) | Spotify gọi đây là kiểu hỏng nặng nhất; ImpossibleBench đo agent sửa test khi với tới           | Oracle nghiệm thu: ai viết test, test có bị khóa không, vai chấm có chơi bản chạy thật không |
| Phiên Builder dài, 219 triệu token cache cho 4 issue ([báo cáo v0.3](../archive/versions/v0.3/report-paper-kite.md))                                                   | Đa số nguồn làm phiên mới mỗi việc; Steinberger và Anthropic Opus 4.5 là phản biện              | Phiên mới mỗi issue cộng file kế hoạch, đo bằng bộ việc                                      |
| `verify` bị cắt giữa chừng, tiến trình mồ côi, VPS quá tải ([v0.2](../archive/versions/v0.2/logs/incidents.md))                                                        | Stripe, Ramp, Daytona: môi trường dùng một lần, có hạn giờ, tự dọn                              | Chạy agent trong runner hoặc container dùng một lần; VPS cố định vẫn là ràng buộc            |
| Không so được hai phiên bản, chưa đo phút người                                                                                                                        | Bộ việc riêng từ lỗi thật, chạy lặp, đọc bản ghi; Microsoft đo tỷ lệ gộp, hoàn tác, phút duyệt  | Bộ việc đóng băng và số đo của factory                                                       |

## Đầu mối chưa đọc

- [Shiplight: can coding agents test their own code](https://www.shiplight.ai/blog/can-coding-agents-test-their-own-code) và [TestSprite: separate testing agent](https://www.testsprite.com/blog/do-ai-coding-agents-need-a-separate-testing-agent), hai bài bán công cụ nói ngược nhau về vai chấm riêng; agent đã đọc, cấp C.
- [Snorkel Senior SWE-Bench](https://snorkel.ai/blog/senior-swe-bench-evaluating-coding-agents-like-senior-engineers/): bộ việc nửa công khai, nửa kín, có agent kiểm viết test sau khi thấy bản vá; agent đã đọc, ta chưa đọc lại.
- [Cognition: How Cognition Uses Devin to Build Devin](https://cognition.ai/blog) (2026-02-27) và [Estimating the Productivity of an Autonomous AI Software Engineer](https://cognition.ai/blog) (2026-06-04): chỉ thấy tiêu đề trong danh sách bài.
- Ramp qua Pragmatic Engineer, Stripe qua InfoQ và ByteByteGo: chỉ thấy trong kết quả tìm kiếm.
- Bài trên X của Steinberger, Huntley, Dex Horthy và Karpathy về đội agent: chỉ thấy link trong blog; TinyFish đọc được X nên có thể đọc ở lượt sau.
- PlaytestArena và StraySpark về agent chơi thử game: chỉ thấy trong kết quả tìm kiếm.

## Giới hạn

- Năm agent dùng một model miễn phí; ta đã đọc lại mười nguồn và không thấy sai lệch, nhưng các mục ghi "ta chưa đọc lại" cần đọc lại trước khi một ADR dựa vào.
- Nguồn từ X ít: agent tìm được bài trên X nhưng chủ yếu đọc blog; người thực hành viết kỹ hơn trên blog.
- Đa số hệ thống ở đây là công ty lớn với repo khổng lồ và ngân sách lớn; điều hợp với factory phải đo trên chính factory, trên VPS cố định.
- Gần như mọi con số là tự báo cáo của bên làm ra hệ thống, không có nhóm đối chứng.
