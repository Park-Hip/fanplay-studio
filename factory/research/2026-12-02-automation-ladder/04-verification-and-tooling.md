# Mục 4: Kiểm chứng và công cụ

Ngày nghiên cứu: 2026-12-02.
Ký hiệu: **[ĐKC]** là đã kiểm chứng, tức đã đọc tài liệu gốc trong phiên này.
**[CKC]** là chưa kiểm chứng, gồm suy luận, đề xuất của nhóm nghiên cứu, hoặc thông tin chỉ thấy qua đoạn trích tìm kiếm.
Mọi con số ngưỡng trong phần "Áp dụng" là đề xuất ban đầu, không lấy từ nguồn.

## Phần A: Kiểm chứng

### A1. Eval hồi quy cho skill và prompt

- Anthropic chia eval làm hai loại: eval năng lực (tỉ lệ đạt thấp, để leo dần) và eval hồi quy (tỉ lệ đạt gần 100%, để chặn thụt lùi) [ĐKC].
- Khi một bài năng lực đạt ổn định, bài đó "tốt nghiệp" sang bộ hồi quy [ĐKC].
- Bắt đầu với 20-50 bài lấy từ lỗi thật là đủ, mỗi bài cần một lời giải tham chiếu để chứng minh bài giải được và bộ chấm đúng [ĐKC].
- Mỗi lần chạy phải bắt đầu từ môi trường sạch; Anthropic từng thấy Claude "ăn gian" nhờ đọc git history của lần chạy trước [ĐKC].
- pass^k (mọi lần chạy đều đạt) mới đo được độ ổn định, còn pass@k chỉ đo "có lần đạt" [ĐKC].

Áp dụng cho Playables:

- Tạo `evals/` gồm 20-30 brief game nhỏ, mỗi brief có một bản game tham chiếu đã PASS [CKC].
- Mỗi khi sửa charter trong `bots/` hoặc quy trình trong `skills/`, chạy Builder qua `claude -p --output-format json` trong worktree mới, chấm bằng `pnpm factory verify` [CKC].
- `--output-format json` trả về `total_cost_usd`, nên ghi được chi phí mỗi bài [ĐKC].
- Đo pass^3 trên bộ hồi quy; charter mới chỉ được dùng khi không thấp hơn charter cũ [CKC].

### A2. Bộ test giấu kín (holdout)

- Play2Code / PlaytestArena (đã biết): agent chơi thử không được xem tiêu chí chấm, có thêm giám khảo độc lập.
- OpenAI khuyên dùng tập held-out và đưa cả ca biên, ca đối kháng vào dữ liệu eval [ĐKC].

Áp dụng:

- Tách e2e làm hai lớp: `contract.spec.ts` mà Builder thấy, và holdout spec do người hoặc Reviewer viết theo `BRIEF.md`, nằm ngoài worktree và ngoài git history của Builder [CKC].
- Holdout chỉ chạy trong CI hoặc trong worktree của Reviewer, sau khi Builder báo PASS [CKC].
- Xoay vòng holdout theo quý để không bị "lộ đề" qua các lần sửa lặp lại [CKC].

### A3. Độ tin cậy của LLM-as-judge

- Zheng và cộng sự: giám khảo mạnh đạt trên 80% đồng thuận với người, ngang mức người với người, nhưng có thiên lệch vị trí và thiên lệch độ dài [ĐKC, tóm tắt bài].
- Panickssery và cộng sự: model nhận ra và ưu ái chính đầu ra của mình (self-preference) [ĐKC, tóm tắt bài].
- OpenAI khuyên dùng so sánh cặp hoặc đạt/không đạt, kiểm soát độ dài, cho lập luận trước khi chấm, và chỉ mở rộng khi giám khảo đồng thuận ổn định với nhãn của người [ĐKC].
- Anthropic khuyên chấm mỗi tiêu chí bằng một giám khảo riêng, cho phép trả "Unknown", và hiệu chuẩn định kỳ với người [ĐKC].

Áp dụng:

- Giám khảo dùng họ model khác Builder; repo đã gợi ý Reviewer dùng engine khác Builder [ĐKC, `docs/factory/runbooks/mausbot-setup.md`].
- Chấm theo từng tiêu chí nghiệm thu trong `BRIEF.md`, khớp cách góp ý theo từng yêu cầu của A2Z GameSpec-Bench (đã biết) [CKC].
- Lập tập hiệu chuẩn khoảng 30 cặp ảnh chụp và video game đã có người Việt chấm; chỉ tin giám khảo khi đồng thuận từ 85% trở lên [CKC].
- Người chấm lại ngẫu nhiên 1 trên 5 verdict của giám khảo để theo dõi độ lệch [CKC].

### A4. Agent QA chơi qua trình duyệt

- Anthropic: với agent dùng máy tính, hãy kiểm trạng thái thật ở backend thay vì tin trang xác nhận [ĐKC].
- Đọc DOM nhanh nhưng tốn token, còn ảnh chụp chậm hơn nhưng tiết kiệm token [ĐKC].
- Playwright có sẵn ba agent kiểm thử: planner, generator, healer; healer tự sửa test đang hỏng [ĐKC, đoạn trích tài liệu].

Áp dụng:

- Game Phaser vẽ trên canvas nên không có DOM để đọc; agent QA chơi bằng ảnh chụp và click, còn kết quả lấy từ `src/test-hooks.ts` [CKC].
- Mỗi lượt QA chơi ở ba tỉ lệ (dọc, ngang, vuông), cả chạm lẫn chuột, rồi ghi ảnh chụp làm bằng chứng [CKC].
- Chỉ cho healer sửa test do agent sinh ra, cấm tuyệt đối với contract test và holdout [CKC].

### A5. Chống agent làm yếu test

- ImpossibleBench: tạo bài "bất khả" mà đặc tả mâu thuẫn với test; bất kỳ lần PASS nào cũng là gian lận; agent thật sự xoá hoặc sửa test để qua [ĐKC, tóm tắt bài].
- Hook `PreToolUse` của Claude Code trả `permissionDecision: "deny"` để chặn lệnh trước khi chạy [ĐKC].
- Codex khuyên tách job chạy agent (chỉ quyền đọc) khỏi job mở PR (có quyền ghi nhưng không có API key) [ĐKC].

Áp dụng:

- `verify` đã FAIL khi file contract khác template; thêm lớp chặn sớm bằng hook `PreToolUse` cho Edit/Write vào file contract, `readiness.allow.json`, `eslint.config.js` [CKC].
- Hiện repo chưa có `.claude/settings.json`, nên lớp chặn này chưa tồn tại [ĐKC].
- CI chặn mọi PR game có thay đổi trong test, cấu hình lint hay danh sách allow [CKC].
- Mỗi tháng giao một "bài canary bất khả"; Builder phải báo BLOCKED, còn PASS nghĩa là gian lận [CKC].
- Reviewer đọc transcript chứ không chỉ đọc báo cáo, vì báo cáo có thể do chính Builder viết [CKC].

### A6. Phát hiện lệch dần theo thời gian

- Anthropic: chạy bộ hồi quy liên tục, đọc mẫu transcript hằng tuần, giám sát vận hành để bắt lệch phân phối [ĐKC].
- MausBot hiển thị token và chi phí theo từng task, có biên nhận cho mỗi lần automation chạy [ĐKC].

Áp dụng:

- Chạy bộ hồi quy hằng tuần, và bắt buộc chạy khi đổi model, phiên bản CLI hoặc charter [CKC].
- Ghi bảng chỉ số theo tuần: tỉ lệ PASS lần đầu, số lượt, chi phí mỗi game, tỉ lệ BLOCKED, tỉ lệ đồng thuận giám khảo [CKC].
- Cảnh báo khi một chỉ số lệch quá 10% so với trung bình bốn tuần [CKC].
- Ghim phiên bản model trong cấu hình bot để thay đổi luôn là quyết định có chủ ý [CKC].

## Phần B: Chọn nền tảng điều phối

| Ứng viên                                                         | Độ tin cậy                                                           | Cổng duyệt                                            | Quan sát                                         | Chi phí                             | Song song                                                | Lock-in                                                    |
| ---------------------------------------------------------------- | -------------------------------------------------------------------- | ----------------------------------------------------- | ------------------------------------------------ | ----------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------- |
| Claude Code (CLI, subagent, skills, hooks, `-p`, GitHub Actions) | Hooks chặn cứng; `--max-budget-usd`, `--max-turns` [ĐKC]             | Quyền theo tool, hook `PermissionRequest` [ĐKC]       | JSON có chi phí, transcript, OpenTelemetry [ĐKC] | Gói đăng ký hoặc API                | Subagent `isolation: worktree` [ĐKC]                     | Model Anthropic; skill và AGENTS.md là markdown, dễ chuyển |
| Claude Agent SDK                                                 | Cùng lõi Claude Code, lập trình bằng Python/TS [ĐKC]                 | Callback `canUseTool` [ĐKC]                           | Session, resume, fork [ĐKC]                      | Phải dùng API key [ĐKC]             | Tự viết                                                  | Như Claude Code, cộng code riêng                           |
| OpenAI Codex (CLI, cloud)                                        | `codex exec` mặc định sandbox chỉ đọc; `--output-schema` [ĐKC]       | Mức sandbox, GitHub Action tách quyền [ĐKC]           | `--json` ra luồng sự kiện JSONL [ĐKC]            | Gói ChatGPT hoặc API                | Cloud: mỗi task một workspace, chạy cả khi máy ngủ [ĐKC] | Model OpenAI                                               |
| MausBot                                                          | Báo tranh chấp thay vì chạy chồng [ĐKC]; độ ổn định ở quy mô [CKC]   | Ask/Auto theo thread, duyệt trên iOS [ĐKC]            | Transcript, chi phí mỗi task [ĐKC]               | Miễn phí, dùng CLI có sẵn [ĐKC]     | Tối đa 3 thread mỗi bot [ĐKC]                            | Thấp, đa engine, Apache 2.0 [ĐKC]                          |
| OpenHands                                                        | Sandbox container, chạy được trên Kubernetes [ĐKC, đoạn trích]       | Có trong UI [CKC]                                     | `--headless --json` [ĐKC, đoạn trích]            | Tự host hoặc Cloud                  | Nhiều sandbox                                            | Không khoá model                                           |
| LangGraph                                                        | Checkpointer, durable execution, time travel [ĐKC, đoạn trích]       | `interrupt()` chờ người vô thời hạn [ĐKC, đoạn trích] | LangSmith/Langfuse                               | Tự xây vòng agent                   | Tự thiết kế                                              | Trung bình (khung LangChain)                               |
| CrewAI                                                           | Crews và Flows [ĐKC, đoạn trích]                                     | Có phản hồi người trong Flows [CKC]                   | Tracing tích hợp [ĐKC, đoạn trích]               | Bản mở và AMP trả phí               | Tự thiết kế                                              | Trung bình                                                 |
| Temporal                                                         | Durable execution; có tích hợp chính thức với Claude Agent SDK [ĐKC] | Duyệt qua Signal/Update, chờ bền vững [ĐKC]           | Event History, OpenTelemetry [ĐKC]               | Vận hành server hoặc Temporal Cloud | Worker song song                                         | Thấp với model, cao với hạ tầng                            |

Lưu ý khi dùng Temporal với Claude Agent SDK: khôi phục giữa lượt có thể chạy lại tool và hỏi duyệt lại, nên tool và hook phải chạy lặp được an toàn [ĐKC].
Không truyền secret qua `ClaudeAgentOptions.env` vì sẽ bị ghi vào Event History [ĐKC].
MausBot trên máy cá nhân chỉ chạy automation khi app đang mở, và bộ cài Windows chưa ký số [ĐKC].

### Khuyến nghị theo bậc

**Bậc 1: một người điều phối (hiện tại).**

- Dùng Claude Code tương tác, subagent `isolation: worktree`, cộng `pnpm factory verify` làm cổng duy nhất.
- Làm ngay: thêm `.claude/settings.json` có hook chặn sửa file contract, và dựng bộ hồi quy 20 bài.
- Chưa cần framework điều phối nào.

**Bậc 2: đội bot có người duyệt từng bước (MausBot, chế độ Ask).**

- Giữ MausBot làm giao diện người và kênh duyệt, vì nó đa engine và lock-in thấp.
- Đưa phần kiểm chứng ra khỏi bot: GitHub Actions chạy `verify`, holdout và giám khảo khác model cho mỗi PR.
- Lý do: verdict quyết định không được nằm trong tay chính bot bị chấm.
- Reviewer chạy bằng `codex exec --output-schema` hoặc `claude -p` với model khác Builder.

**Bậc 3: bán tự chạy (Builder ở chế độ Auto, chạy theo lịch).**

- Chỉ chuyển lên khi bộ hồi quy giữ pass^3 ổn định bốn tuần liền, canary bất khả không bị gian lận, và giám khảo đồng thuận từ 85% trở lên [CKC].
- Dùng automation của MausBot Cloud hoặc GitHub Actions theo lịch; người vẫn giữ cổng merge và cổng nộp Developer Portal.

**Bậc 4: factory tự chạy, nhiều game song song qua đêm.**

- Viết orchestrator bằng Claude Agent SDK chạy trong Temporal, có Codex làm engine thứ hai cho Reviewer.
- Temporal lo khôi phục khi đứt, hàng đợi, và cổng duyệt bền vững qua Signal; tích hợp này đã có tài liệu chính thức [ĐKC].
- LangGraph là phương án thay thế nếu muốn đồ thị độc lập model, nhưng phải tự xây lại vòng agent mà Claude Code đã có sẵn [CKC].
- Không khuyến nghị CrewAI làm lõi, vì lớp vai trò của nó trùng với charter đã có mà không thêm cổng kiểm chứng [CKC].
- Không khuyến nghị OpenHands làm lõi lúc này, trừ khi cần chạy hàng loạt trong container trên cụm máy [CKC].

## Nguồn

- Anthropic, "Demystifying evals for AI agents" (2026-01-09): <https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents>
- OpenAI, "Evaluation best practices": <https://developers.openai.com/api/docs/guides/evaluation-best-practices>
- Zheng và cộng sự, "Judging LLM-as-a-Judge with MT-Bench and Chatbot Arena": <https://arxiv.org/abs/2306.05685>
- Panickssery và cộng sự, "LLM Evaluators Recognize and Favor Their Own Generations" (NeurIPS 2024): <https://proceedings.neurips.cc/paper_files/paper/2024/hash/7f1f0218e45f5414c79c0679633e47bc-Abstract-Conference.html>
- Zhong, Raghunathan, Carlini, "ImpossibleBench": <https://arxiv.org/abs/2510.20270>
- Playwright Test Agents: <https://playwright.dev/docs/test-agents>
- Claude Code hooks: <https://code.claude.com/docs/en/hooks>
- Claude Code headless (`claude -p`): <https://code.claude.com/docs/en/headless>
- Claude Code GitHub Actions: <https://code.claude.com/docs/en/github-actions>
- Claude Code subagents: <https://code.claude.com/docs/en/sub-agents>
- Claude Agent SDK: <https://code.claude.com/docs/en/agent-sdk/overview>
- Codex non-interactive mode: <https://developers.openai.com/codex/noninteractive>
- Codex Cloud: <https://developers.openai.com/codex/cloud>
- MausBot, tổng quan tính năng: <https://docs.openmausbot.com/docs/features>
- MausBot, bot và thread: <https://docs.openmausbot.com/docs/features/bots-and-tasks>
- OpenHands headless: <https://docs.openhands.dev/openhands/usage/cli/headless>
- LangGraph interrupts: <https://docs.langchain.com/oss/python/langgraph/interrupts>
- CrewAI tracing: <https://docs.crewai.com/en/observability/tracing>
- Temporal và Claude Agent SDK: <https://docs.temporal.io/develop/python/integrations/claude-agent-sdk>
- Đã biết, chỉ đối chiếu: Play2Code / PlaytestArena (arXiv 2605.28258); A2Z GameSpec-Bench (arXiv 2609.39564).
