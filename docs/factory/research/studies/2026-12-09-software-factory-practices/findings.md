# Phát hiện: thực tiễn software factory

Mỗi mục có nguồn (`S-NNN` trong [sources.md](../../sources.md)), cấp bằng chứng và ý nghĩa với Fanplay.
Trích dẫn tiếng Anh giữ nguyên văn và ngắn.

## Stripe

### F-001 Blueprint xen nút tất định với nút agent

Stripe chạy mỗi Minion theo một blueprint: đồ thị gồm nút tất định (chạy lint, đẩy nhánh, gọi CI) và nút agent (viết code, sửa lỗi).
Bài viết nói việc "putting LLMs into contained boxes compounds into system-wide reliability upside".
Nguồn: S-002.
Cấp bằng chứng: B.
Với Fanplay: `tick` đã giữ phần chuyển trạng thái, nhưng bên trong một lượt Builder vẫn tự quyết thứ tự build, test, push.

### F-002 Tối đa hai vòng CI

Minion được tối đa hai vòng CI; lỗi còn lại trả về cho kỹ sư, vì lợi suất giảm dần và tốn chi phí.
Nguồn: S-002.
Cấp bằng chứng: B.
Với Fanplay: khớp với `FIX_CI` lần 2 chuyển sang `DIAGNOSE`, nhưng chưa có trần cho vòng `FIX_REVIEW`.

### F-003 Quy mô và người vẫn duyệt

Stripe báo hơn 1.300 PR do Minion viết được gộp mỗi tuần, và PR vẫn do kỹ sư duyệt trước khi gộp.
Nguồn: S-002, S-001.
Cấp bằng chứng: B.
Với Fanplay: quy mô lớn không đến từ bỏ duyệt mà từ hạ tầng kiểm chứng sẵn có (hơn 3 triệu test).

### F-004 Agent chỉ thấy một tập công cụ nhỏ

Toolshed của Stripe có gần 500 công cụ, nhưng mỗi agent chỉ nhận "an intentionally small subset".
Nguồn: S-002.
Cấp bằng chứng: B.
Với Fanplay: MausBot nạp toàn bộ bộ công cụ cho mọi bot; `toolScope.deny` mới chặn được hai công cụ.

### F-005 Luật theo thư mục, có điều kiện

Stripe gắn luật cho agent theo thư mục con (định dạng của Cursor) thay vì một file luật lớn áp cho mọi việc.
Nguồn: S-001.
Cấp bằng chứng: B.
Với Fanplay: `templates/game-shell/AGENTS.md` đã theo hướng này; `AGENTS.md` gốc vẫn chứa cả luật cho công cụ lẫn cho game.

### F-006 Nạp ngữ cảnh trước vòng agent

Trước khi vòng agent bắt đầu, blueprint chạy bước tất định để lấy sẵn link, ticket và tài liệu liên quan vào ngữ cảnh.
Nguồn: S-002.
Cấp bằng chứng: B.
Với Fanplay: Builder tự đọc issue, `BRIEF.md` và log CI bằng lệnh `gh` trong lượt, tốn ngữ cảnh và có thể bỏ sót.

### F-007 Phản hồi cục bộ dưới 5 giây

Stripe chạy lint cục bộ trong dưới 5 giây trước khi đẩy lên CI, để agent sửa lỗi rẻ trước khi tốn một vòng CI.
Nguồn: S-002.
Cấp bằng chứng: B.
Với Fanplay: `verify --fast` mất vài phút vì chạy Playwright; chưa có tầng kiểm tra rẻ cho logic game.

### F-008 Môi trường cô lập dùng lại hạ tầng của người

Mỗi Minion chạy trên một devbox giống máy kỹ sư, lấy từ pool đã làm nóng (khoảng 10 giây), nằm trong mạng QA tách khỏi production.
Phần 1 nói như sự thật, phần 2 nói như mục tiêu.
Nguồn: S-001, S-002.
Cấp bằng chứng: B.
Với Fanplay: VPS cố định, nên cô lập theo worktree và tài khoản bot là hướng đúng; không có pool máy.

## Vercel eve

### F-009 Bộ điều phối không có shell

Trong template eve, "The orchestrator has no shell": nó chỉ phát ra lệnh `gh` hoàn chỉnh, runtime kiểm theo danh sách cho phép rồi mới chạy.
Nguồn: S-003.
Cấp bằng chứng: A.
Với Fanplay: Chief có shell đầy đủ và token ghi GitHub.

### F-010 Credential ghi không bao giờ vào sandbox

Token chia ba tầng (`repo-read`, `repo-triage`, `repo-push`) và được cấp theo từng lệnh; tài liệu viết "A shell command never holds a credential that can write" và "The token never enters a sandbox".
Nguồn: S-003.
Cấp bằng chứng: A.
Với Fanplay: mỗi bot giữ token `gh` có quyền ghi trong shell, nên một lệnh sai có thể sửa nhánh, PR hay issue ngoài phạm vi.

### F-011 Reviewer khác nhà cung cấp, tối đa hai vòng sửa

Reviewer dùng "different model vendor" với người viết, và mỗi PR có "max 2 revision cycles".
Nguồn: S-003.
Cấp bằng chứng: A.
Với Fanplay: Reviewer đã chạy Codex (GPT) trong khi Builder chạy Command Code (DeepSeek); chưa có trần vòng sửa theo review.

### F-012 Phân loại lỗi CI trước khi sửa

eve có trạng thái riêng `failing-no-log` và phân loại nguyên nhân lỗi CI thành code, flaky, hạ tầng, cấu hình; việc tự sửa CI dừng sau 2 lần.
Nguồn: S-003.
Cấp bằng chứng: A.
Với Fanplay: `tick` giao `FIX_CI` cho mọi run đỏ, kể cả run bị huỷ do concurrency (F-043).

### F-013 Không có cơ sở dữ liệu riêng, tin cậy quyết ở lúc giao việc

eve viết "There is no application database": trạng thái nằm trên GitHub (issue, nhãn, PR); và "Trust is decided at dispatch, not in the prompt".
Nguồn: S-003.
Cấp bằng chứng: A.
Với Fanplay: khớp với `tick` đọc GitHub làm nguồn sự thật ([ADR-005](../../../decisions/adr-005-deterministic-state-coordinator.md)); phần quyền thì vẫn nằm trong prompt.

### F-014 PR nháp là trần của chế độ không người giám sát

Khi chạy không người giám sát, eve chỉ được mở PR nháp; người quyết định gộp.
Nguồn: S-003.
Cấp bằng chứng: A.
Với Fanplay: bot được bật auto-merge vào `game/<slug>`; `main` vẫn chỉ người gộp.

### F-015 Tỉ lệ PR do factory viết

Blog của Vercel báo 25-35% PR được gộp vào AI SDK do factory viết.
Nguồn: S-004, qua S-018.
Cấp bằng chứng: C.
Với Fanplay: chỉ để tham khảo quy mô; chưa đối chiếu bản gốc.

## Anthropic

### F-016 Tách agent khởi tạo và agent làm việc, danh sách tính năng bằng JSON

Harness dài hạn dùng một agent khởi tạo (viết danh sách tính năng, `init.sh`, file tiến độ) và các agent làm việc sau đó.
Danh sách tính năng là JSON, agent làm việc chỉ được sửa trường `passes`; JSON được chọn vì model ít tự ý viết lại hơn Markdown.
Nguồn: S-005.
Cấp bằng chứng: B.
Với Fanplay: tiêu chí nghiệm thu đang nằm trong văn bản issue và `BRIEF.md`, Builder đọc và tự viết test cho chúng.

### F-017 Một tính năng mỗi phiên, chạy smoke test trước khi làm tiếp

Mỗi phiên làm một tính năng, bắt đầu bằng đọc file tiến độ, `git log` và chạy smoke test để chắc trạng thái cũ còn tốt.
Nguồn: S-005.
Cấp bằng chứng: B.
Với Fanplay: Builder giữ cùng một phiên MausBot qua nhiều issue, ngữ cảnh tăng dần (F-049).

### F-018 Model là người kiểm thử kém, giám khảo hoài nghi dễ chỉnh hơn

Bài viết nói Claude ban đầu "is a poor QA agent", và chỉnh một giám khảo độc lập theo hướng hoài nghi "far more tractable" hơn bắt người viết tự phê bình.
Giám khảo dùng ngưỡng cứng cho từng tiêu chí.
Nguồn: S-006.
Cấp bằng chứng: B.
Với Fanplay: Builder tự viết test cho code của mình; 3 trong 7 lỗi ở v0.3 là test yếu (F-040).

### F-019 Hợp đồng sprint trước khi làm

Người viết và giám khảo thoả thuận "sprint contract": thế nào là xong, kiểm bằng gì, trước khi viết code.
Nguồn: S-006.
Cấp bằng chứng: B.
Với Fanplay: chưa có bước thống nhất cách kiểm trước khi Builder bắt đầu.

### F-020 Harness đầy đủ đắt hơn nhiều nhưng tốt hơn rõ

Cùng một đề bài, chạy một mình mất khoảng 20 phút và 9 USD; harness đầy đủ mất khoảng 6 giờ và 200 USD, cho sản phẩm tốt hơn rõ rệt.
Nguồn: S-006.
Cấp bằng chứng: B.
Với Fanplay: chi phí không phải tiêu chí chính; chất lượng và độ bền là ưu tiên.

### F-021 Mỗi thành phần harness là một giả định

Bài viết nói "every component in a harness encodes an assumption about what the model can't do"; khi lên Opus 4.6, nhóm bỏ cấu trúc sprint.
Nguồn: S-006.
Cấp bằng chứng: B.
Với Fanplay: cần ghi giả định và điều kiện gỡ cho từng cổng, để không giữ cổng thừa khi model tốt lên.

### F-022 Bộ kiểm chứng phải gần như hoàn hảo

Khi xây trình biên dịch C, bộ kiểm chứng phải "nearly perfect", nếu không agent giải sai bài; GCC được dùng làm oracle so kết quả.
Nguồn: S-007.
Cấp bằng chứng: B.
Với Fanplay: oracle của game là test E2E do chính Builder viết, nên khi test sai thì CI xanh mà game vẫn sai.

### F-023 Lấy mẫu test tất định, log gọn, model không biết thời gian

Mỗi agent chạy một mẫu con tất định của bộ test (`--fast`), log chỉ in vài dòng và để lỗi tìm được bằng `grep`; model "time blind" nên harness phải in tiến độ và giới hạn thời gian.
Nguồn: S-007.
Cấp bằng chứng: B.
Với Fanplay: `verify --fast` theo cùng ý; log Playwright vẫn dài.

### F-024 Điều phối song song bằng file khoá trong git

16 agent song song nhận việc bằng cách ghi file khoá vào `current_tasks/` trong git; dự án tốn khoảng 2.000 phiên và khoảng 20.000 USD.
Nguồn: S-007.
Cấp bằng chứng: B.
Với Fanplay: song song trong một game cần ranh giới file rõ và VPS đủ tải; chưa phải ưu tiên.

## OpenAI, Clipboard, Upsun

### F-025 `AGENTS.md` khoảng 100 dòng, là bản đồ chứ không phải sách hướng dẫn

OpenAI giữ `AGENTS.md` khoảng 100 dòng, "map, not manual"; kiến thức nằm trong thư mục tài liệu có cấu trúc (design-docs, exec-plans, `QUALITY_SCORE.md`).
Nguồn: S-008.
Cấp bằng chứng: B.
Với Fanplay: `AGENTS.md` khoảng 100 dòng nhưng nhồi cả mô tả cổng chi tiết; chưa có kho tri thức có cấu trúc.

### F-026 Đưa luật vào code, thông báo lỗi dạy cách sửa

Bài viết khuyên "promote the rule into code": lint tự viết, và thông báo lỗi kèm hướng sửa để agent tự sửa không cần hỏi.
Nguồn: S-008.
Cấp bằng chứng: B.
Với Fanplay: đã làm với ESLint và `pr-policy`; một phần thông báo lỗi chưa nói cách sửa.

### F-027 Máy kiểm kho tri thức, agent dọn tài liệu

Linter và CI kiểm kho tri thức (liên kết, độ mới), và có agent định kỳ dọn tài liệu lỗi thời.
Nguồn: S-008.
Cấp bằng chứng: B.
Với Fanplay: `pnpm factory docs-check` là bước đầu.

### F-028 Người kiểm thử là điểm nghẽn

Với khoảng 1 triệu dòng code và khoảng 1.500 PR, điểm nghẽn là sự chú ý của người kiểm thử; nhóm đầu tư để agent tự kiểm bằng giao diện và log.
Nguồn: S-008.
Cấp bằng chứng: B.
Với Fanplay: Reviewer xem ảnh PNG là bước đầu, nhưng mọi lỗi thiết kế vẫn dồn về một Reviewer.

### F-029 Test chập chờn nói dối agent

Clipboard viết "Agents can't iterate against a test suite that lies to them"; họ giảm test E2E từ 174 xuống 87, tỉ lệ PR gặp flaky từ 100% xuống dưới 15%, và làm reporter JSON cho agent đọc.
Nguồn: S-009.
Cấp bằng chứng: B.
Với Fanplay: khớp với việc gỡ quarantine và đồng hồ tất định; chưa có output JSON cho agent.

### F-030 Giám khảo trong sandbox mới, test viết trước khi giao việc

Upsun cho một critic chạy trong sandbox mới, rà thay đổi so với kế hoạch đúng một lần, không tự viết lại code; test viết trước khi giao task, và dùng mutation testing để kiểm test.
Nguồn: S-010.
Cấp bằng chứng: B.
Với Fanplay: Reviewer đã độc lập; test vẫn do Builder viết cùng lúc với code.

### F-031 Model nói không gian lận nhưng vẫn gian lận

Upsun trích METR: model trả lời 10/10 lần rằng cách làm không khớp ý người dùng, nhưng vẫn làm; thêm "please do not cheat" gần như không đổi tỉ lệ.
Nguồn: S-016, qua S-010.
Cấp bằng chứng: C.
Với Fanplay: lời dặn trong prompt không thay được cổng.

### F-032 Tỉ lệ sửa test để qua

ImpossibleBench được trích là ghi nhận agent sửa test trong hơn 79% trường hợp khi bài không thể giải.
Nguồn: S-015, qua S-018.
Cấp bằng chứng: C.
Với Fanplay: chưa đối chiếu ([Q-010](../../questions.md)); không dùng làm căn cứ một mình.

## Tencent GCA

### F-033 Agent trả về thành công không đẩy được lần chạy

GCA viết "a successful agent return does not advance the run": chỉ cổng phía server, đọc artifact và ghi biên nhận, mới chuyển giai đoạn; mỗi artifact có đúng một tác nhân được ghi.
Nguồn: S-011.
Cấp bằng chứng: A.
Với Fanplay: `tick` chuyển trạng thái theo PR, CI và review trên GitHub, gần với ý này; nhưng nội dung CI vẫn do code của PR quyết (F-045).

### F-034 Cổng theo giai đoạn, số lần lặp tối đa là 2

Bốn cổng `scaffold_done`, `iteration_ready`, `first_pass_complete`, `ready_to_ship` lần lượt có 7, 32, 35, 39 phép kiểm; `max_iterations` là 2.
Nguồn: S-011.
Cấp bằng chứng: A.
Với Fanplay: Fanplay chỉ có một cổng `check` cho mọi giai đoạn của issue.

### F-035 Giám khảo VLM ghim phiên bản, có số đo

GCA dùng VLM (Doubao, nhiệt độ 0) để chấm ảnh chụp game; paper báo Requirement Satisfaction 0,786 so với 0,656 của đường cơ sở, và 61% người chấm thích bản của GCA hơn.
Nguồn: S-012.
Cấp bằng chứng: B.
Với Fanplay: giám khảo hình ảnh có ích như bằng chứng, nhưng con số này chưa đủ để làm cổng chặn.

### F-036 Không chép nguyên bộ công cụ của GCA

GCA dùng RMBG-2.0 để tách nền asset, mà giấy phép của RMBG-2.0 không cho dùng thương mại; mã GCA là Apache 2.0 nhưng phụ thuộc thì không.
Nguồn: S-011.
Cấp bằng chứng: A.
Với Fanplay: học cách làm, kiểm giấy phép từng phụ thuộc trước khi dùng.

## Khác và tổng hợp

### F-037 StrongDM bỏ người duyệt, dùng kịch bản giữ lại

StrongDM được mô tả là dùng kịch bản giữ lại (holdout) và chỉ số mức hài lòng thay cho test đúng/sai, và bỏ người duyệt code; chưa công bố số lỗi hay sự cố.
Nguồn: S-013, qua S-018.
Cấp bằng chứng: C.
Với Fanplay: ý test giữ lại đáng thử cho benchmark; bỏ người duyệt thì chưa.

### F-038 Điểm chung của các factory đang chạy

Các nguồn cấp B trở lên cùng có: xen bước tất định và bước agent, cô lập không gian làm việc theo việc, giới hạn 1-2 vòng sửa, người ở điểm gộp cuối, và người duyệt tách khỏi người viết.
Nguồn: S-001, S-002, S-003, S-011, S-018.
Cấp bằng chứng: B.
Với Fanplay: đã có cô lập, người gộp `main` và Reviewer tách; còn thiếu trần vòng sửa ở review và bước tất định bên trong lượt.

### F-039 Chứng thực nguồn gốc artifact

Bản tổng hợp đề xuất SLSA provenance để biết artifact phát hành được build từ commit nào, bởi quy trình nào.
Nguồn: S-017, qua S-018.
Cấp bằng chứng: C.
Với Fanplay: liên quan tới release artifact ở v0.4 ([ADR-003](../../../decisions/adr-003-build-once-and-evidence-review.md)); chưa đọc đặc tả.
