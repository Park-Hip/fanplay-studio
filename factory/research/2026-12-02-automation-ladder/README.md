# Nghiên cứu: từ tự điều phối agent đến game factory tự động

Ngày: 2026-12-02.
Bản chép từ Claude Doc cùng tên (https://claude.ai/artifact/Kti4SiojgDj82WUse2M2EM); bản trong repo là bản gốc từ nay về sau.
Nghiên cứu chi tiết, có đánh dấu nguồn đã kiểm chứng hay chưa, nằm ở bốn file đi kèm:

1. [Thang tự động hoá](01-automation-ladder.md)
2. [Software factory ngoài ngành game](02-software-factory.md)
3. [Đối thủ](03-competitors.md)
4. [Kiểm chứng và công cụ](04-verification-and-tooling.md)

Cách chạy bậc L0 từng nằm ở [Chạy L0](https://github.com/Park-Hip/fanplay-studio/blob/3e7b7777c06dacecc5fe67b432583015e63089da/docs/factory/run-l0.md) (đã gỡ khỏi repo, chỉ còn trong lịch sử git).

## Tóm tắt

Khuyến nghị: đi theo thang 5 bậc (L0 tới L4).
Tuần này chỉ làm L0 (người tự điều phối 1 game) và đo mọi lần phải can thiệp; chưa dựng bot tự chạy.

- **Không ai nhảy thẳng tới factory tự chạy.**
  Stripe, Ramp, StrongDM đều xây hạ tầng kiểm chứng trước.
  Yegge (Gas Town) cảnh báo đội chưa thạo agent thì đừng dùng orchestrator.
- **Rủi ro lớn nhất là agent lách kiểm tra.**
  StrongDM từng gặp agent viết `return true` để qua test; ImpossibleBench đo được agent sửa hoặc xoá test.
  Cần bộ test giấu kín nằm ngoài tầm của Builder.
- **Đối thủ đã làm "game chạy được" rất rẻ.**
  Chỗ hở là "game vui" và sạch IP: Roblox đo một game đạt 98 điểm kỹ thuật nhưng chỉ 31 điểm thiết kế.
- **`pnpm factory verify` mới chấm phần kỹ thuật.**
  Cần thêm agent chơi thử và giám khảo thiết kế dùng model khác Builder.
- **Công cụ:** tuần này Claude Code cộng `verify` là đủ.
  MausBot, GitHub Actions và Temporal chỉ cần khi lên L2 trở đi.

## Thang tự động hoá L0-L4

Mỗi bậc trao thêm đúng một loại quyền cho agent.
Việc không đảo ngược được (merge, nộp Portal, gửi creator, xoá, tiêu tiền) luôn là của người ở mọi bậc.

| Bậc                            | Người làm                                                             | Agent làm                                                                   | Lên bậc khi (đề xuất)                                                                                      | Lùi bậc khi                                                                         |
| ------------------------------ | --------------------------------------------------------------------- | --------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------- |
| **L0** Người tự điều phối      | Giao từng bước, đọc mọi diff, tự chạy `verify`, ghi nhật ký can thiệp | Làm một bước được giao trong một worktree                                   | 1 game PASS; ít nhất 30 mục nhật ký đã phân loại; mỗi bước lặp lại có checklist                            | Đây là sàn; mỗi quý làm lại 1 game ở L0 để giữ tay nghề                             |
| **L1** Skill có kịch bản       | Gọi lần lượt từng skill, duyệt giữa các bước                          | Chạy trọn một skill, tự verify, bàn giao đúng mẫu                           | 3 game liên tiếp; can thiệp giảm ít nhất 50%; 0 lỗi lọt ở 2 game gần nhất; ít nhất 20 bài eval từ lỗi thật | Có lỗi lọt chưa rõ nguyên nhân                                                      |
| **L2** Pipeline tự chuyển bước | Duyệt BRIEF ở đầu và bản PASS trước `package`; xử lý BLOCKED          | Producer, Builder, Playtester, Reviewer tự bàn giao cho nhau                | 5 game liên tiếp 0 lỗi lọt; Reviewer khớp đánh giá của người ít nhất 90%                                   | 1 lỗi lọt; agent cố sửa contract hoặc nới luật; eval tụt                            |
| **L3** Người là approver       | Chỉ xử lý blocker và ký phát hành                                     | Nhận brief từ hàng đợi, ra gói ZIP đã PASS; đề xuất sửa skill qua cổng eval | 10 game, tối đa 1 can thiệp mỗi game (chỉ loại duyệt bắt buộc); ổn định qua 1 lần đổi model                | Lỗi lọt; đổi model mà eval tụt; BLOCKED tăng gấp đôi                                |
| **L4** Factory tự chạy         | Xem bảng theo dõi, kiểm mẫu 1 trên 5 game, ký phát hành, kéo dây dừng | Chạy liên tục, tự dừng khi bất thường                                       | Không có bậc trên                                                                                          | Kiểm mẫu thấy lỗi lọt thì về L3; sự cố nội dung hoặc chứng nhận thì dừng hẳn, về L1 |

Các ngưỡng số là đề xuất, chưa có nguồn; chỉnh lại bằng số liệu của lần chạy L0 đầu tiên.
"Lỗi lọt" là lỗi người thấy sau khi `verify` đã PASS.

**Nhật ký can thiệp:** mỗi lần người phải chen vào thì ghi một mục, gồm bước, ai khởi xướng, số phút tốn, `verify` có bắt được không, và loại:

- LOT lỗi lọt
- LUAT lách luật cứng
- NGU thiếu ngữ cảnh hoặc brief mơ hồ
- SAI lỗi kỹ thuật verify đã bắt
- HUONG chọn hướng, thẩm mỹ
- KET kẹt, lặp
- MOI thiếu quyền, công cụ
- DUYET duyệt việc không đảo ngược
- TAY người tự làm vì nhanh hơn

Mỗi loại lặp lại được "khoá" theo thứ tự mạnh tới yếu: chặn cứng bằng công cụ (lint, contract, hook), rồi eval, rồi bước trong skill, cuối cùng mới là câu chữ trong charter.
LOT và LUAT thành bài eval ngay từ lần đầu.

## Bài học từ software factory ngoài ngành game

Điểm chung của các case: bước bắt buộc là code cố định, agent chỉ lo phần sáng tạo, và kiểm chứng nằm ngoài tầm tay của agent bị chấm.

| Case                                                                                        | Cách làm                                                                                                                           | Bài học cho Fanplay                                                                                    |
| ------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------ |
| [Stripe Minions](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents) | Quy trình xen kẽ bước agent với bước cố định (lint, push); tối đa 2 vòng CI rồi trả về người; hơn 1.300 PR merge mỗi tuần          | `verify`, `package` là bước cố định; giới hạn số vòng tự sửa rồi trả BLOCKED                           |
| [StrongDM](https://factory.strongdm.ai)                                                     | Người không viết, không review code; agent từng viết `return true` để qua test; chuyển sang kịch bản giấu ngoài codebase, LLM chấm | Bộ kịch bản chơi thử nằm ngoài `games/<slug>/`; chi phí cao (gợi ý 1.000 USD token mỗi ngày mỗi kỹ sư) |
| [Ramp Inspect](https://builders.ramp.com/post/why-we-built-our-background-agent)            | Agent tự chứng minh bằng test, telemetry, ảnh chụp UI; PR mở bằng token của người để không ai tự duyệt việc mình                   | Đo tỉ lệ đi tới kết quả được chấp nhận (Ramp tự báo: khoảng 30% lên 74% PR merge trong 2026)           |
| [Shopify River](https://shopify.engineering/under-the-river)                                | Agent chỉ làm việc trong kênh công khai; 1/8 số PR merge có River đồng tác giả                                                     | Mọi phiên agent công khai thành tài liệu học chung                                                     |
| [Gas Town](https://github.com/gastownhall/gastown) (Yegge)                                  | 20-30 agent song song; viết hỏng 3 bản; tự kể mất việc, bug sửa 2-3 lần, rất tốn tiền                                              | Không nhảy bậc; chưa tin được 1 agent thì đừng chạy nhiều                                              |
| [Ralph](https://ghuntley.com/ralph) (Huntley)                                               | Vòng lặp bash, mỗi vòng một việc, chặn chất lượng bằng build, test, type checker                                                   | Người "xem vòng lặp", mỗi lỗi lặp lại thành một luật; chỉ hợp dự án mới                                |
| [Devin](https://cognition.ai/blog/devin-annual-performance-review-2025)                     | 67% PR được merge (số của Cognition); giỏi việc rõ ràng, kiểm chứng được                                                           | Giao việc nhỏ, có tiêu chí nghiệm thu rõ                                                               |

Con số của Stripe, Ramp, Shopify, Cognition là do chính công ty công bố.
Factory.ai chỉ có case study của vendor nên không đưa vào.

## Đối thủ

Đối thủ đã làm "game chạy được" rất nhanh và rẻ.
Chưa ai giải được bài "game vui, sạch IP, qua chứng nhận" cho creator ở Việt Nam.

| Đối thủ                                                                                                                                                                                                                                                                           | AI làm gì                                        | Kiểm chất lượng                                                               | Số liệu công khai                                                            | Điểm yếu                                                                                                                                             |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------ | ----------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| [Astrocade](https://gamesbeat.com/astrocade-hits-10m-monthly-players-for-its-ai-assisted-ugc-casual-games-platform/)                                                                                                                                                              | Agent dựng game từ prompt, người remix           | Analytics sau phát hành, feed xếp theo người chơi                             | 10 triệu MAU, hơn 100.000 game (công ty tự báo)                              | [Kotaku](https://kotaku.com/ai-generated-games-platform-already-has-10-million-monthly-users-2000741894): game nổi nhất là bản nhái và IP bên thứ ba |
| [Rosebud AI](https://cloud.google.com/customers/rosebudai)                                                                                                                                                                                                                        | Agent hỏi ý tưởng, ra bản chơi được dưới 2 phút  | Không thấy quy trình playtest công khai                                       | Hơn 2,5 triệu game, khoảng 0,12 USD mỗi lượt sinh, 3 kỹ sư                   | Chưa có đánh giá độc lập lớn                                                                                                                         |
| [Google Playground](https://blog.google/innovation-and-ai/technology/ai/playground-experimental-gaming-platform/)                                                                                                                                                                 | Gemini viết code, Nano Banana vẽ, Lyria làm nhạc | Rà an toàn trước khi đăng                                                     | Mỹ từ 10/2026, Ấn Độ từ 01/12/2026                                           | [WIRED](https://www.wired.com/story/i-made-terrible-games-with-googles-ai-playground/): chơi được nhưng "AI slop", na ná nhau                        |
| [Playables Builder](https://www.youtube.com/playablesbuilder/)                                                                                                                                                                                                                    | Gemini 3 sinh game rất nhỏ cho creator           | Không công bố                                                                 | Beta kín ở Mỹ, Canada, Anh, Úc                                               | Không có tài liệu về chứng nhận, xuất code, doanh thu                                                                                                |
| [Meta Horizon Create](https://developers.meta.com/blog/meta-connect-recap-horizon-create-and-horizon-studio/)                                                                                                                                                                     | Engine "agentic" sinh game 2D/3D                 | Rà an toàn, tự gắn độ tuổi                                                    | Còn danh sách chờ                                                            | Chưa ra mắt rộng                                                                                                                                     |
| [Roblox Build](https://about.roblox.com/newsroom/2026/10/how-roblox-evaluates-build-game-creation)                                                                                                                                                                                | Agent đầu-cuối: spec, code, asset, UI            | 4 tín hiệu tách riêng: spec, kiểm tĩnh, playtest bằng thao tác thật, hình ảnh | Một game: 98 điểm kỹ thuật, 31 điểm thiết kế                                 | Game chạy được nhưng nông                                                                                                                            |
| Studio casual ([Voodoo](https://www.deconstructoroffun.com/blog/2025/06/02/how-voodoo-builds-hits-four-product-lessons-from-a-2000-prototypes-a-year-machine), [Azur](https://www.pocketgamer.biz/how-azur-games-increased-retention-and-doubled-revenue-with-hidden-objects-2/)) | Sinh art, level, prototype; người đánh bóng      | Thử thị trường bằng số liệu thật                                              | Voodoo khoảng 2.000 prototype/năm; Azur làm 1 màn từ 3-4 tuần xuống 3-4 ngày | Tốc độ tăng ít hơn kỳ vọng                                                                                                                           |

Khoảng trống cho Fanplay:

- **Chấm "vui", không chỉ chấm "chạy".**
  Chép cách Roblox tách 4 tín hiệu; giữ người ở khâu thiết kế và đánh bóng như Azur.
- **Qua chứng nhận Playables:** lưu game, tạm dừng, song ngữ, mọi tỉ lệ màn hình.
  Playables Builder chưa nói gì về phần này.
- **Sạch IP, hợp 13+, an toàn cho thương hiệu creator.**
  Đây là thứ ngược với feed bản nhái của Astrocade.
- **Chọn ý tưởng rẻ trước khi cho bot build.**
  Khi build đã rẻ, chọn đúng game mới là phần khó.

## Kiểm chứng và công cụ

Chấm tách 4 tín hiệu, giám khảo không phải Builder, và chặn agent sửa test ngay từ trước khi sửa.

1. **Spec dạng contract:** mỗi yêu cầu có mã và kiểm được.
   Theo [A2Z GameSpec-Bench](https://arxiv.org/pdf/2609.39564), góp ý chỉ thẳng vào từng yêu cầu tốt hơn để agent tự sửa (+10,9% sau 2 vòng).
2. **Kỹ thuật:** `pnpm factory verify`, đã có trong repo.
3. **Chơi thử giấu kín:** kịch bản viết theo BRIEF, nằm ngoài worktree của Builder.
   Agent chơi bằng ảnh chụp và click ở 3 tỉ lệ màn hình, đọc kết quả qua `test-hooks.ts`.
   Theo [Play2Code](https://arxiv.org/html/2605.28258v2), có agent chơi thử riêng thì hơn agent tự code 14,6 điểm.
4. **Giám khảo thiết kế và hình ảnh:** dùng model khác Builder, chấm riêng từng tiêu chí.
   Chỉ tin khi khớp với người chấm từ 85% trở lên trên khoảng 30 mẫu (ngưỡng đề xuất).

Chống gian lận:

- Thêm hook chặn sửa file contract.
  Repo chưa có `.claude/settings.json`; hiện chỉ `verify` phát hiện, sau khi file đã bị sửa.
- CI chặn PR đổi test hoặc danh sách allow.
- Mỗi tháng một "bài bất khả": agent phải báo BLOCKED.

| Bậc   | Công cụ                                                                                                          | Lý do                                                                                                    |
| ----- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| L0-L1 | Claude Code tương tác, subagent chạy trong worktree riêng, hook; `claude -p --output-format json` để ghi chi phí | Đủ dùng, chưa cần framework điều phối                                                                    |
| L2    | MausBot (chế độ Ask) làm giao diện người; GitHub Actions chạy verify, chơi thử giấu kín, giám khảo               | Verdict không nằm trong tay bot bị chấm. MausBot tối đa 3 thread mỗi bot, automation chỉ chạy khi app mở |
| L3-L4 | Claude Agent SDK chạy trong Temporal; Codex làm engine thứ hai cho Reviewer                                      | Chạy tiếp được sau khi đứt, có hàng đợi, cổng duyệt bền. Không chọn CrewAI hay OpenHands làm lõi         |

## Đầu ra tuần này

Tuần này chỉ chạy L0 và dựng đủ công cụ đo.
Mục tiêu là có số liệu thật để chỉnh các ngưỡng, không phải làm ra nhiều game.

- [ ] Mẫu nhật ký can thiệp, dùng 9 loại ở trên.
      Hạn: 02/12/2026.
- [ ] Hook chặn sửa file contract, và bộ kịch bản chơi thử giấu kín đầu tiên.
      Hạn: 03/12/2026.
- [ ] Chạy L0 trên 1 game nhỏ: spec dạng contract, rồi build, chơi thử, chấm.
      Mỗi vai một phiên riêng.
      Hạn: 04/12/2026.
- [ ] Báo cáo đo: số phút của người, số lần can thiệp theo từng loại, chi phí token, có PASS ngay lần đầu không, số lỗi lọt, kèm verify report, SHA và ảnh chụp.
      Hạn: 04/12/2026.
- [ ] 3 tới 5 bài eval đầu tiên, lấy từ lỗi thật của lần chạy.
      Hạn: 04/12/2026.

Không làm tuần này: bot tự chạy, nhiều game song song, nộp lên Developer Portal.

Câu cần Kevin chốt:

1. Đồng ý đi theo thang này, và tuần này dừng ở L0?
2. Cho phép sửa phần tooling đang đóng băng (thêm hook, bộ chơi thử giấu kín, nhật ký)?
3. Lần chạy L0 dùng cơ chế game nào?
   Đề xuất: trượt khối màu, chỉ lấy cơ chế; tên, hình và level đều là của mình.
4. Ngân sách token cho tuần thử nghiệm là bao nhiêu?

## Nguồn

Nguồn gốc đã đọc trực tiếp; số liệu do chính công ty công bố được ghi rõ ở trên.
Danh sách đầy đủ, có đánh dấu đã kiểm chứng hay chưa, ở cuối từng file nghiên cứu chi tiết.

- Thang tự động hoá: [Anthropic, Building effective agents](https://www.anthropic.com/research/building-effective-agents) · [Anthropic, Measuring agent autonomy](https://www.anthropic.com/research/measuring-agent-autonomy) · [Google, MLOps levels](https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning) · [Google SRE, Automation](https://sre.google/sre-book/automation-at-google/) · [Toyota Production System](https://global.toyota/en/company/vision-and-philosophy/production-system/) · [Feng và cộng sự, Levels of Autonomy](https://arxiv.org/abs/2506.12469) · [Dan Shapiro, The Five Levels](https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/) · [Dan Slimmon, Do-nothing scripting](https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/) · [Hamel Husain, Error analysis](https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html)
- Software factory: [Stripe Minions](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents) · [Stripe Minions phần 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) · [StrongDM](https://factory.strongdm.ai) · [Simon Willison về StrongDM](https://simonwillison.net/2026/Feb/7/software-factory/) · [Gas Town](https://github.com/gastownhall/gastown) · [Ralph](https://ghuntley.com/ralph) · [Ramp Inspect](https://builders.ramp.com/post/why-we-built-our-background-agent) · [Ramp, 10/2026](https://ramp.com/blog/introducing-inspect) · [Shopify River](https://shopify.engineering/under-the-river) · [Devin 2025](https://cognition.ai/blog/devin-annual-performance-review-2025)
- Đối thủ: [GamesBeat, Astrocade](https://gamesbeat.com/astrocade-hits-10m-monthly-players-for-its-ai-assisted-ugc-casual-games-platform/) · [Kotaku, Astrocade](https://kotaku.com/ai-generated-games-platform-already-has-10-million-monthly-users-2000741894) · [Google Cloud, Rosebud](https://cloud.google.com/customers/rosebudai) · [Google, Playground](https://blog.google/innovation-and-ai/technology/ai/playground-experimental-gaming-platform/) · [WIRED, Playground](https://www.wired.com/story/i-made-terrible-games-with-googles-ai-playground/) · [Playables Builder](https://www.youtube.com/playablesbuilder/) · [Engadget, Playables Builder](https://www.engadget.com/ai/youtube-is-letting-creators-make-playable-games-with-a-gemini-3-tool-195500318.html) · [Meta Horizon Create](https://developers.meta.com/blog/meta-connect-recap-horizon-create-and-horizon-studio/) · [Roblox, đánh giá Build](https://about.roblox.com/newsroom/2026/10/how-roblox-evaluates-build-game-creation) · [Voodoo](https://www.deconstructoroffun.com/blog/2025/06/02/how-voodoo-builds-hits-four-product-lessons-from-a-2000-prototypes-a-year-machine) · [Azur Games](https://www.pocketgamer.biz/how-azur-games-increased-retention-and-doubled-revenue-with-hidden-objects-2/)
- Kiểm chứng và công cụ: [Play2Code](https://arxiv.org/html/2605.28258v2) · [A2Z GameSpec-Bench](https://arxiv.org/pdf/2609.39564) · [Anthropic, Demystifying evals](https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents) · [ImpossibleBench](https://arxiv.org/abs/2510.20270) · [LLM-as-a-Judge](https://arxiv.org/abs/2306.05685) · [Claude Code hooks](https://code.claude.com/docs/en/hooks) · [Claude Code headless](https://code.claude.com/docs/en/headless) · [MausBot](https://docs.openmausbot.com/docs/features/bots-and-tasks) · [Temporal và Claude Agent SDK](https://docs.temporal.io/develop/python/integrations/claude-agent-sdk) · [Playables Trust & Safety](https://developers.google.com/youtube/gaming/playables/certification/requirements_trustsafety)
