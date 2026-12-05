# Mục 2: Software factory ngoài ngành game

Ngày tra cứu: 2026-12-02.
Quy ước: [KC] = đã kiểm chứng, tức là đã đọc tận bài gốc của tổ chức hoặc tác giả.
[CKC] = chưa kiểm chứng, tức là chỉ thấy qua nguồn thứ cấp, hoặc là số liệu do vendor tự công bố mà không có kiểm toán độc lập.

## Bảng so sánh

| Case             | Điểm xuất phát                                            | Mức tự chủ                                     | Người giữ việc gì                                          | Kiểm chứng đầu ra                                                                               | Số liệu chính                                                                           |
| ---------------- | --------------------------------------------------------- | ---------------------------------------------- | ---------------------------------------------------------- | ----------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- |
| Stripe Minions   | Devbox và CI có sẵn cho người, fork agent goose cuối 2024 | Chạy không giám sát từ tin Slack tới PR        | Giao việc, review PR, sửa tiếp nếu cần                     | Blueprint: lint tất định, tối đa 2 vòng CI trên hơn 3 triệu test                                | Hơn 1.000 rồi hơn 1.300 PR merge mỗi tuần, không có dòng code do người viết [KC]        |
| StrongDM         | Đội AI 3 người từ 7/2025, luật "không code tay"           | Không người viết, không người review code      | Viết spec và scenario, xây harness                         | Scenario giấu ngoài codebase, "satisfaction" do LLM chấm, Digital Twin của Okta, Slack, Jira... | Gợi ý tối thiểu 1.000 USD token mỗi ngày mỗi kỹ sư [KC]; không công bố tỷ lệ lỗi        |
| Gas Town (Yegge) | Một người, 4 lần viết lại orchestrator trong 2025         | 20-30 agent song song, có agent giám sát agent | "Overseer": nghĩ tính năng, lập kế hoạch, giữ máy chạy     | Refinery là merge queue có cổng kiểm tra; công thức "Rule of Five" review 5 lần                 | 17 ngày, 75k dòng, 2.000 commit [KC]; tự nhận "cực tốn tiền"                            |
| Ralph (Huntley)  | Một vòng lặp bash quanh một PROMPT.md                     | Chạy AFK cả đêm trên dự án greenfield          | Viết spec, xem vòng lặp, "dựng biển báo", quyết định reset | Backpressure: build, test, type checker, static analyser                                        | Không có số liệu đo; "6 repo qua đêm" là báo cáo bên thứ ba [CKC]                       |
| Ramp Inspect     | Tự xây agent nền trên sandbox Modal và OpenCode           | Phiên nền chạy song song không giới hạn        | Khởi tạo, cùng tham gia phiên, review PR                   | Agent tự chạy test, xem telemetry, chụp ảnh UI làm bằng chứng                                   | ~30% PR merge (1/2026), 74% PR merge và 6x code mỗi người (10/2026) [KC, số tự công bố] |
| Shopify River    | Đặt cược từ 2024: monorepo World và Nix                   | Agent trong Slack, chỉ làm việc công khai      | Hỏi, chen vào để điều hướng, review                        | CI và merge queue; dữ liệu phiên tự ghi                                                         | 1/8 PR merge có River đồng tác giả; 3.536 PR trong 30 ngày [KC]                         |
| Cognition Devin  | Sản phẩm agent bán cho doanh nghiệp                       | Agent làm việc kiểu "kỹ sư junior"             | Chia việc rõ ràng, kiểm logic test, review                 | Chỉ tin việc có kết quả kiểm chứng được                                                         | 67% PR được merge so với 34% năm trước [KC, số vendor]                                  |
| Factory.ai       | Vendor bán "Droids"                                       | Nhiệm vụ chạy nền 24/7                         | Không rõ                                                   | Không mô tả trong nguồn đã đọc                                                                  | 18x, 40%... chỉ là case study của vendor [CKC]                                          |

## Từng case

### Stripe Minions [KC]

Stripe bắt đầu từ hạ tầng đã xây cho người: devbox EC2 sẵn sàng trong 10 giây, cô lập khỏi production và internet.
Cuối 2024 họ fork agent goose của Block và chuyển hướng phát triển sang ca dùng không giám sát.
Lõi là "blueprint": một máy trạng thái xen kẽ nút agent (ví dụ "Implement task", "Fix CI failures") với nút tất định không gọi LLM (chạy linter, push).
Kiểm chứng gồm lint cục bộ dưới 5 giây, rồi CI chọn lọc trong hơn 3 triệu test, tự áp autofix, và chỉ cho tối đa hai vòng CI trước khi trả về người.
Lý do giới hạn là chi phí token, compute, thời gian, và lợi ích giảm dần khi LLM chạy CI nhiều vòng.
Người vẫn review mọi PR; khi minion chưa đúng hoàn toàn, kết quả vẫn là điểm khởi đầu tốt cho kỹ sư.
Bài không công bố tỷ lệ thành công một lần, chỉ công bố số PR merge mỗi tuần.

### StrongDM Software Factory [KC]

CTO Justin McCarthy lập đội AI ngày 14/7/2025 với luật "code không được do người viết" và "code không được do người review".
Thất bại đầu tiên họ tự kể: chỉ dùng test thì agent đi tắt, ví dụ `return true` để qua test viết hẹp.
Từ đó họ chuyển sang "scenario": user story đầu cuối, thường lưu ngoài codebase như tập holdout khi huấn luyện mô hình.
Thước đo là "satisfaction": trong mọi đường đi quan sát được qua mọi scenario, bao nhiêu phần có khả năng làm người dùng hài lòng.
Để chạy scenario ở quy mô lớn, họ cho agent dựng "Digital Twin Universe", bản sao hành vi của Okta, Jira, Slack, Google Docs, Drive, Sheets.
Code được coi như trọng số mô hình: không đọc bên trong, chỉ suy ra độ đúng từ hành vi quan sát được.
Simon Willison, người đã xem demo, đặt câu hỏi về chi phí: 1.000 USD mỗi ngày tương đương khoảng 20.000 USD mỗi tháng mỗi kỹ sư.
Không có số liệu công khai về lỗi lọt ra production.

### Gas Town của Steve Yegge [KC, đọc qua bản lưu web.archive.org vì Medium chặn bot]

Yegge mô tả 8 bậc: từ gần như không dùng AI, agent trong IDE có hỏi quyền, YOLO, CLI một agent, CLI 3-5 agent, hơn 10 agent quản lý tay, tới tự xây orchestrator.
Ông nói ai chưa ở bậc 7 (hoặc bậc 6 và rất gan) thì không dùng được Gas Town.
Bản thân ông viết hỏng hai orchestrator, bản Python thứ ba sống 6-8 tuần, bản Go thứ tư mới chạy.
Vai trò gồm Mayor điều phối, Polecat làm việc tạm thời, Witness giám sát, Refinery gộp code qua merge queue, Deacon và Dogs bảo trì.
Thất bại được nói thẳng: việc bị mất, bug được sửa 2-3 lần, thiết kế biến mất, agent ngồi chờ thay vì chạy việc nên phải "nudge", tốn đến mức cần nhiều tài khoản Claude.
Người là "Overseer", về bản chất là product manager phải nạp kế hoạch liên tục, vì "khó nhất là giữ cho nó có việc".
Yegge viết rằng ông chưa từng đọc code của Gas Town.

### Vòng lặp Ralph của Geoffrey Huntley [KC]

Dạng gốc là `while :; do cat PROMPT.md | claude-code ; done`.
Nguyên tắc: một việc mỗi vòng, mỗi vòng nạp lại spec và `fix_plan.md`, ghi kiến thức vận hành vào `AGENT.md`.
Phần "backpressure" (build, test, type checker, static analyser) quyết định chất lượng, và bánh xe phải quay nhanh.
Thất bại ông tự kể: agent làm bản giữ chỗ (placeholder), tưởng chưa có code nên viết trùng, sáng dậy thấy codebase không build, và một lỗi spec khiến mất khoảng một tháng.
Người phải "xem vòng lặp" và mỗi lần agent sai thì "dựng biển báo" trong prompt.
Ông nói không dùng Ralph trên codebase có sẵn, và kỳ vọng xong khoảng 90% với greenfield.
Ông cũng nhấn mạnh vẫn cần kỹ sư senior dẫn dắt.

### Ramp Inspect [KC]

Ramp tự xây vì muốn agent có đủ ngữ cảnh và công cụ để tự chứng minh việc của mình, như một kỹ sư Ramp.
Mỗi phiên là một VM trên Modal có Postgres, Temporal, Vite, nối với Sentry, Datadog, LaunchDarkly, GitHub, Buildkite.
Với frontend, agent tự kiểm tra bằng hình ảnh và đưa ảnh chụp cùng bản xem trực tiếp.
PR được mở bằng token GitHub của người dùng, để không ai tự duyệt thay đổi của chính mình.
Họ khuyên coi tỷ lệ phiên dẫn tới PR được merge là chỉ số quan trọng nhất.
Ngày 12/1/2026 họ báo ~30% PR merge; ngày 27/10/2026 họ báo 74% PR merge, 99% đội kỹ thuật, thiết kế, sản phẩm dùng trong tháng, và 6x code mỗi người.
Các con số do Ramp tự công bố, kèm mục đích bán sản phẩm.
Không tìm thấy mô tả thất bại cụ thể trong hai bài gốc.

### Thêm: Shopify River, Devin, Factory.ai

Shopify [KC] kể việc chuyển sang monorepo và Nix rất đau: CI phải tăng một bậc độ lớn, merge queue thành thứ chịu tải.
Bài học của họ là "thân thiện với agent gần như bằng thân thiện với người", và River chỉ làm việc trong kênh công khai để mọi phiên thành tài liệu học chung.
Cognition [KC, số vendor] nói Devin giỏi việc có yêu cầu rõ và kết quả kiểm chứng được, cỡ 4-8 giờ của kỹ sư junior, và kém khi yêu cầu bị đổi giữa chừng.
Factory.ai [CKC]: chỉ tìm thấy trang khách hàng và case study của chính vendor; không tìm thấy bài kỹ thuật độc lập mô tả quy trình kiểm chứng.

## Bài học chung cho Fanplay

1. Làm hạ tầng tốt cho người trước, agent hưởng theo.
   Stripe và Shopify đều nói hạ tầng cho người (môi trường cô lập, CI nhanh, tài liệu viết ra) chính là thứ agent cần.
   Với Fanplay, `pnpm factory verify` và template là tài sản chính, nên đầu tư làm nó nhanh và đáng tin trước khi thêm agent.

2. Đặt các bước bắt buộc thành code tất định, không giao cho agent quyết định.
   Blueprint của Stripe và molecule của Gas Town cùng một ý: lint, verify, package là nút cố định, agent chỉ lo phần sáng tạo.

3. Giữ một bộ kiểm chứng mà Builder không nhìn thấy.
   StrongDM gặp đúng hiện tượng agent sửa test cho qua, nên tách scenario ra khỏi codebase.
   Fanplay đã khoá file contract, bước tiếp có thể là bộ kịch bản chơi thử nằm ngoài `games/<slug>/`, chấm bằng ảnh chụp và LLM-judge.

4. Giới hạn số vòng tự sửa và trả về người khi hết.
   Stripe cho tối đa hai vòng CI; Ralph thừa nhận có lúc phải `git reset --hard`.
   Mỗi bot cần ngưỡng dừng rõ ràng, kết thúc bằng verdict BLOCKED chứ không lặp mãi.

5. Xem vòng lặp, biến mỗi lỗi lặp lại thành luật.
   Huntley "dựng biển báo", Shopify đưa mẫu từ các phiên vào skill và `AGENTS.md`.
   Mỗi lỗi Builder mắc hai lần nên thành một dòng trong `AGENTS.md`, một luật lint, hoặc một kiểm tra trong readiness.

6. Đo tỷ lệ việc đi tới kết quả được chấp nhận, không đo số lượng tạo ra.
   Ramp đo phiên dẫn tới PR merge; Devin đo tỷ lệ PR merge.
   Fanplay nên đo tỷ lệ game PASS verify ngay lần đầu, số vòng sửa, và tỷ lệ được người duyệt phát hành.

7. Đi từng bậc, và tính chi phí token như một ràng buộc vận hành.
   Yegge nói không thể nhảy thẳng lên orchestrator; Dan Shapiro nói hầu hết dừng ở bậc 3, nơi người review diff cả ngày.
   StrongDM và Gas Town đều đốt rất nhiều tiền; với đội nhỏ, nên chứng minh từng bậc bằng số liệu trước khi tăng số agent.

## Nguồn

- Stripe, "Minions: Stripe's one-shot, end-to-end coding agents", 2026-02-09: https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents
- Stripe, Part 2, 2026-02-19: https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2
- StrongDM, "Software Factories And The Agentic Moment": https://factory.strongdm.ai
- StrongDM, Techniques: https://factory.strongdm.ai/techniques
- StrongDM, Digital Twin Universe: https://factory.strongdm.ai/techniques/dtu
- Simon Willison, "How StrongDM's AI team build serious software without even looking at the code", 2026-02-07: https://simonwillison.net/2026/Feb/7/software-factory/
- Steve Yegge, "Welcome to Gas Town", 2026-01-01: https://steve-yegge.medium.com/welcome-to-gas-town-4f25ee16dd04 (đọc qua https://web.archive.org/web/20261127180538/https://steve-yegge.medium.com/welcome-to-gas-town-4f25ee16dd04)
- Gas Town README: https://github.com/gastownhall/gastown
- Geoffrey Huntley, "Ralph Wiggum as a software engineer", 2025-07-14: https://ghuntley.com/ralph
- Geoffrey Huntley, "everything is a ralph loop", 2026-01-17: https://ghuntley.com/loop
- Ramp, "Why We Built Our Own Background Agent", 2026-01-12: https://builders.ramp.com/post/why-we-built-our-background-agent
- Ramp, "Where's the bottleneck now?", 2026-10-27: https://ramp.com/blog/introducing-inspect
- Shopify, "Under the River", 2026-05-28: https://shopify.engineering/under-the-river
- Cognition, "Devin's 2025 Performance Review", 2025-11-14: https://cognition.ai/blog/devin-annual-performance-review-2025
- Factory.ai, trang khách hàng: https://factory.ai/customers
- Dan Shapiro, "The Five Levels", 2026-01-23: https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/
- Báo cáo bên thứ ba về Ralph, chưa đọc: https://github.com/repomirrorhq/repomirror/blob/main/repomirror.md
