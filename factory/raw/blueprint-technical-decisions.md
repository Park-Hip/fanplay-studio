# Quyết định kỹ thuật cho khung blueprint

Ngày: 2026-12-12. Trạng thái: đóng băng; nghiên cứu tám câu hỏi kỹ thuật cho khung tối thiểu của ADR-001 trước khi dựng khung.

## Đọc nhanh

- Logic điều phối nằm trong code TypeScript của repo, YAML chỉ là lớp vỏ kích hoạt và cài môi trường, vì các hệ thống chạy thật đều định nghĩa blueprint bằng code và bẫy của YAML tự chứa đã có tài liệu chính thức đứng sau.
- Agent chỉ sửa file trong workspace, không nắm token GitHub, và một chuỗi nút tất định đứng sau tự commit, verify và mở PR, vì cách này khóa được SHA đã verify và chặn gian lận sửa test trước khi tốn chi phí.
- Verify chạy ở job riêng trên đúng SHA đã đẩy, PR mở bằng GitHub App token mint theo job và bật auto-merge kèm chốt SHA, vì PR nháp và `GITHUB_TOKEN` mặc định đều phá vòng tự động không người.
- Nghiên cứu này lật hai quyết định trước đó: token PAT của bot junior bị thay bằng GitHub App token, và PR nháp bị thay bằng PR thường mở sau khi verify đã đạt.

Câu hỏi: Q-003 (kiến trúc điều phối) tám quyết định kỹ thuật của khung blueprint tối thiểu nên chọn phương án nào khi không tính đồ đã build là lợi thế mặc định?
Quyết định mở khóa: [ADR-001](../decisions/adr-001-blueprint-github-actions.md) phần cài đặt khung tối thiểu.
Hạn giờ: 2 giờ.
Điều kiện dừng: mỗi câu hỏi T1 đến T8 có khuyến nghị chọn một phương án, phương án bị loại kèm lý do, và bằng chứng từ nguồn chính thống đã mở toàn văn.

## Cách thu

Bốn agent con nghiên cứu song song, mỗi agent phụ trách hai câu hỏi theo góc kiến trúc điều phối, ranh giới agent, verify và PR, bảo mật và quan sát.
TinyFish MCP không có trong catalog của phiên làm việc này, nên các agent dùng công cụ websearch và webfetch của harness, vốn là đường tìm kiếm qua TinyFish, Tavily và Firecrawl đã ghi ở [lượt quét rộng](how-teams-build-coding-agent-systems.md#cách-thu), và không dùng automation trả phí để đọc trang.
Tiêu chí chấm phương án xếp trước khi đọc kết quả là độ tin cậy khi hỏng giữa chừng, an toàn, kiểm chứng và gỡ lỗi tại nhà, chi phí vận hành, và cuối cùng mới là tiện lợi chuyển đổi, nên code đã có sẵn trong repo không mặc định thắng.
Danh sách nguồn mỗi agent đã xem gồm 126, 83, 28 và 122 URL trước khi khử trùng lặp giữa các agent, và chỉ các nguồn được trích trong file này mới dùng làm bằng chứng.

## T1. Logic điều phối đặt ở đâu

Khuyến nghị: code TypeScript trong repo làm máy trạng thái, YAML chỉ gồm trigger, quyền, concurrency và khối cài môi trường rồi gọi đúng một lệnh đó.
Stripe định nghĩa điều phối của họ bằng code chứ không bằng cấu hình CI: "Blueprints are workflows defined in code that direct a minion run." ([Stripe Minions phần 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2))
Shopify Roast cũng đưa workflow vào dạng kiểm chứng được: "turn complex, multi-step agentic AI processes into reproducible, testable workflows" ([Shopify Roast](https://shopify.engineering/introducing-roast)).
YAML tự chứa thua ở việc logic thành chuỗi step khó test cục bộ, và file workflow quá 500 KB sẽ không khởi động được lượt nào: "A workflow file larger than 500 KB will not start runs." ([GitHub Actions limits](https://docs.github.com/en/actions/reference/limits))
Temporal và Inngest bị loại ở khung tối thiểu vì mạnh nhất khi phải chờ dài và khôi phục sau lỗi, trong khi khung này là một lượt một lần trên runner dùng một lần: "Inngest saves completed steps, retries failed work, and resumes after waits." ([Inngest](https://www.inngest.com/docs/durable-execution/durable-workflows))
Rủi ro của khuyến nghị: runner chết giữa nút agent thì không có replay tự động, nên nút tất định phải đẩy checkpoint lên nhánh việc ngay sau mỗi lần agent chạy.

## T2. Ranh giới agent và nút tất định

Khuyến nghị: agent chỉ sửa file trong workspace, không có PAT hay `gh` trong môi trường của nó, và hệ thống tất định tự commit, verify, đẩy nhánh rồi mở PR.
"Pushing code, interacting with users on Slack, and even the authoring of prompts are all managed by surrounding infrastructure." ([Spotify Honk](https://engineering.atspotify.com/2025/12/feedback-loops-background-coding-agents-part-3))
Anthropic giữ credential ngoài tầm với của agent: "sensitive credentials (such as git credentials or signing keys) are never inside the sandbox with Claude Code" ([Anthropic](https://www.anthropic.com/research/claude-code-sandboxing)).
Agent tự đẩy và tự mở PR bị loại vì token nằm trong tiến trình có shell, còn agent tự commit một mình bị loại vì commit đó chưa qua lọc đường cấm và cổng diff.
Rủi ro của khuyến nghị: agent chết trước bước chụp diff thì phần việc chưa commit mất cùng runner, nên bước chụp và đẩy checkpoint phải chạy kể cả khi agent lỗi.

## T3. Cấu trúc vòng agent và chế độ quyền

Khuyến nghị: blueprint gọi agent nhiều lần hẹp, mỗi lần ngữ cảnh mới, gồm một lần làm và tối đa một lần sửa sau phản hồi kiểm chứng, và mỗi lần đặt `--max-turns` riêng.
"a given node can run either deterministic code or an agent loop focused on a task" ([Stripe Minions phần 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2))
Một lần gọi dài cho cả issue bị loại vì ngữ cảnh phình làm agent quên việc gốc sau vài lượt, theo [Spotify](https://engineering.atspotify.com/2025/11/context-engineering-background-coding-agents-part-2).
Chạm giới hạn lượt là một kết quả riêng chứ không phải thành công: "`8` | Max turns reached before final answer" ([Command Code headless](https://commandcode.ai/docs/headless))
Quyền ghi file trong headless phải dùng `--yolo`, vì đặt `--permission-mode yolo` không gỡ được chặn ghi của print mode: "`--permission-mode yolo` does not lift the block in headless mode. Pass `--yolo`." ([Command Code headless](https://commandcode.ai/docs/headless))
`deny` rule vẫn thắng `--yolo` nên được dùng để khóa đường cấm, nhưng lớp chặn chính vẫn là diff gate tất định đứng sau, vì shell qua interpreter có thể lách từng mẫu cấm.
Rủi ro của khuyến nghị còn lại: `--yolo` cộng `deny` là rào theo mẫu câu lệnh, không phải cách ly hệ điều hành, và thư mục chưa trust thì settings của dự án không tự nạp nên phải có bước kiểm chứng `deny` có hiệu lực trước lượt thật.

## T4. Verify trong runner sạch

Khuyến nghị: job verify riêng trên runner `ubuntu-24.04` được ghim bản, checkout đúng SHA đã đẩy với quyền chỉ đọc, cache pnpm theo lockfile, còn Playwright Chromium cài tươi mỗi lượt.
"Caching browser binaries is not recommended, since the amount of time it takes to restore the cache is comparable to the time it takes to download the binaries." ([Playwright CI](https://playwright.dev/docs/ci))
"Especially under Linux, operating system dependencies need to be installed, which are not cacheable." ([Playwright CI](https://playwright.dev/docs/ci))
`setup-node` không cache `node_modules` mà cache kho pnpm theo lockfile: "The action does not cache `node_modules`" ([actions/setup-node](https://github.com/actions/setup-node)).
Phải đặt `globalTimeout` của Playwright nhỏ hơn timeout của job, nếu không suite chết giữa chừng sẽ không sinh báo cáo: "is killed by the runner mid-run and does not produce the test report" ([Playwright CI](https://playwright.dev/docs/ci)).
Artifact mất quyền file khi zip và giải nén, nên verify không nhận workspace hay artifact của agent mà checkout lại từ SHA: "File permissions are not maintained during zipped artifact upload." ([actions/upload-artifact](https://github.com/actions/upload-artifact))
Rủi ro của khuyến nghị: mạng và apt của runner là điểm nghẽn mỗi lượt, và chuỗi lượt verify fail liên tiếp sẽ không ủ ấm được cache pnpm vì cache chỉ tạo khi job thành công.

## T5. Token và cơ chế mở PR

Khuyến nghị: job mở PR riêng mint GitHub App token theo job bằng `actions/create-github-app-token` với quyền `contents` và `pull-requests` ở mức ghi, tạo PR thường bằng `gh`, rồi bật auto-merge kèm chốt SHA đã verify.
"An installation access token expires after 1 hour." ([actions/create-github-app-token](https://github.com/actions/create-github-app-token))
Token bị thu hồi cuối job và không truyền sang job khác được: "the token is revoked in the `post` step of the action, which means it cannot be passed to another job" ([actions/create-github-app-token](https://github.com/actions/create-github-app-token))
Không khai owner và repositories thì token chỉ có phạm vi repo hiện tại: "access will be scoped to only the current repository" ([actions/create-github-app-token](https://github.com/actions/create-github-app-token)).
`GITHUB_TOKEN` mặc định bị loại vì sự kiện của nó không tự tạo workflow run mới và PR do nó tạo rơi vào trạng thái chờ duyệt: "events triggered by the `GITHUB_TOKEN` will not create a new workflow run" ([GitHub token](https://docs.github.com/en/actions/concepts/security/github_token)).
PAT dài hạn của tài khoản máy bị loại làm mặc định vì GitHub khuyến nghị GitHub App cho tích hợp dài hạn: "you should use a GitHub App" ([GitHub](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/managing-your-personal-access-tokens)).
PR nháp bị loại vì verify đã đạt trước khi mở PR, còn PR nháp không gộp được và không tự mời code owner duyệt.
Rủi ro của khuyến nghị: khóa riêng của GitHub App là secret dài hạn duy nhất còn lại và phải bảo vệ ngang PAT dài hạn, và ruleset của nhánh đích phải cho phép actor của app tạo PR.

## T6. Trạng thái giữa các nút và chạy lại

Khuyến nghị: nhiều job nối nhau bằng artifact và nhánh git làm checkpoint, concurrency theo từng issue hủy lượt cũ, và chạy lại chỉ dành cho lỗi tạm thời của cùng một đầu vào gốc.
"Artifacts allow you to persist data after a job has completed, and share that data with another job in the same workflow." ([GitHub artifacts](https://docs.github.com/en/actions/concepts/workflows-and-actions/workflow-artifacts))
"Jobs that aren't included keep their outputs from the previous attempt, which the newly run jobs can use." ([GitHub rerun](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs))
Rerun giữ nguyên SHA và ref của sự kiện gốc: "The workflow will also use the same `GITHUB_SHA` (commit SHA) and `GITHUB_REF` (git ref) of the original event that triggered the workflow run." ([GitHub rerun](https://docs.github.com/en/actions/how-tos/manage-workflow-runs/re-run-workflows-and-jobs))
Một job duy nhất bị loại vì chết giữa chừng là mất toàn bộ trạng thái trong bộ nhớ của tiến trình.
Rủi ro của khuyến nghị: artifact chỉ giữ tối đa 90 ngày và không ghi chồng lên cùng một artifact từ nhiều job, nên log dài hạn phải có đường lưu khác ngoài artifact.

## T7. Bảo mật trước nội dung issue không đáng tin

Khuyến nghị: truyền số issue và thân issue qua biến môi trường trung gian rồi nạp prompt bằng file hoặc stdin, cách ly secret theo từng step, sinh `deny` rule bằng bước tin cậy, và đặt cổng kiểm chứng pristine cùng cổng tất định trên diff sau agent.
"the preferred approach to handling untrusted input is to set the value of the expression to an intermediate environment variable" ([GitHub secure use](https://docs.github.com/en/actions/reference/security/secure-use))
"Rules are enforced by Command Code, not the model." ([Command Code permissions](https://commandcode.ai/docs/permissions))
Test chỉ đọc chặn được việc sửa test: "Read-only access provides a middle ground: it restores legitimate performance while preventing test modification attempts." ([ImpossibleBench](https://arxiv.org/html/2510.20270v1))
Cấm sửa test bằng lời dặn trong prompt bị loại làm kiểm soát chính vì tác dụng đo được là không đáng kể: "had a nearly negligible effect on reward hacking" ([METR](https://metr.org/blog/2025-06-05-recent-reward-hacking)).
Rủi ro còn lại: shell của agent vẫn có thể ghi qua interpreter để lách mẫu `deny`, và API key Command Code vẫn nằm trong môi trường của tiến trình agent.

## T8. Quan sát và ngân sách lượt chạy

Khuyến nghị: mỗi lần gọi agent ghi NDJSON xuống file, đọc dòng kết quả cuối để lấy token usage và thời gian tường, coi chạm `--max-turns` là chưa xong việc, và đặt trần tổng cộng tối đa hai lần gọi agent cho một issue rồi mới tới người.
Stripe chỉ cho tối đa hai vòng CI rồi trả việc cho người: "we only have at most two rounds of CI" ([Stripe Minions](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents))
"Token usage totals for the run" và "Wall-clock duration" là hai trường của dòng kết quả cuối trong đầu ra JSON của Command Code: ([Command Code headless](https://commandcode.ai/docs/headless))
Artifact bằng chứng tải lên với `if: always()` kể cả khi job bị hủy, gồm NDJSON thô, log lỗi, patch, báo cáo test và file số đo đã phân tích.
Rủi ro còn lại: tài liệu Command Code không cho trần đô la hay trần token trực tiếp cho một lượt headless, nên `--max-turns` và timeout chỉ chặn gián tiếp và một lượt có ngữ cảnh lớn vẫn đốt nhiều token trước khi usage được báo.

## Khuyến nghị tổng hợp cho khung tối thiểu

Khung tối thiểu gồm bốn job nối tiếp trong một workflow kích hoạt bằng nhãn `blueprint` trên issue, rồi mỗi job gọi đúng một lệnh trong máy trạng thái TypeScript của repo.
Job thứ nhất chạy agent với môi trường chỉ có API key Command Code, sau đó bước tất định chụp diff, lọc đường cấm, tự commit và đẩy nhánh checkpoint bằng token mint ngay trước bước đó.
Job thứ hai checkout đúng SHA đã đẩy trên runner được ghim bản, cài môi trường bằng cache pnpm theo lockfile và Chromium cài tươi, rồi chạy verify full với quyền chỉ đọc.
Job thứ ba chỉ chạy khi verify đạt, mint GitHub App token theo job, mở PR thường bằng `gh` rồi bật auto-merge kèm chốt SHA đã verify.
Mọi job đều tải artifact bằng chứng ở chế độ luôn chạy và ghi số đo token, thời gian, mã thoát và SHA vào file số đo, còn concurrency theo số issue hủy lượt cũ thay vì xếp hàng.
Điều kiện đổi khuyến nghị tổng hợp là số liệu lượt đầu cho thấy thời gian chờ giữa các job hoặc tỷ lệ run chết giữa chừng vượt chi phí của một nền tảng điều phối bền vững, khi đó Temporal hay Inngest thay lớp job của YAML còn các nút TypeScript giữ nguyên.
