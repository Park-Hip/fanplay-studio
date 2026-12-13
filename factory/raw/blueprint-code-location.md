# Code khung blueprint nên nằm ở đâu

Ngày: 2026-12-12. Trạng thái: đóng băng; spike một giờ cho phần cài đặt khung tối thiểu của ADR-001.

## Đọc nhanh

- Khuyến nghị là phương án 2, gồm YAML GitHub Actions mỏng chỉ làm trigger và cài môi trường rồi gọi máy trạng thái bằng TypeScript trong tools/factory.
- Phương án 1 thua vì logic rẽ nhánh, gọi agent, verify khóa distHash và mở PR sẽ thành chuỗi step shell khó test cục bộ và dễ lặng lẽ bỏ qua do điều kiện YAML.
- Phương án 3 thua ở khung tối thiểu vì Temporal hay Inngest mạnh nhất khi phải chờ đợi dài ngày và khôi phục sau lỗi, trong khi khung này là một lượt một lần trên một runner dùng một lần.
- Rủi ro lớn nhất của khuyến nghị là lượt chạy cần chờ CI hay người duyệt qua nhiều giờ hoặc nhiều ngày giữa các nút, hoặc PR nháp mở bằng GITHUB_TOKEN bị đứng ở trạng thái chờ duyệt workflow.

Câu hỏi: Code của khung blueprint nên nằm trong YAML GitHub Actions, trong tools/factory, hay trong nền tảng điều phối bền vững?
Quyết định mở khóa: [ADR-001](../decisions/adr-001-blueprint-github-actions.md) phần cài đặt khung tối thiểu.
Hạn giờ: 1 giờ.
Điều kiện dừng: mỗi phương án chính có ít nhất hai nguồn cấp B về vị trí đặt logic điều phối, và ràng buộc GitHub Actions được đọc từ tài liệu chính thức.

## Nguồn cấp B đã đọc toàn văn

Mỗi mục dưới đây là nguồn chính thống của bên làm ra hệ thống và đã được mở toàn văn trong lượt này.

### Stripe Minions phần 2

Nguồn: [Minions: Stripe's one-shot, end-to-end coding agents - Part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2), Alistair Gray, Stripe, 2026-02-19, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Stripe đặt logic điều phối trong blueprint được viết bằng code chứ không đặt trong cấu hình CI.
Mỗi nút của blueprint hoặc chạy code tất định như chạy linter và đẩy code, hoặc chạy một vòng agent cho một việc hẹp như làm việc và sửa lỗi CI.
Blueprint vì thế là một máy trạng thái xen kẽ nút code tất định với nút agent tự do.
Stripe chạy feedback cục bộ trước khi đẩy và chỉ cho tối đa hai vòng CI ở hệ thống thật.
"Blueprints are workflows defined in code that direct a minion run."
"The minion blueprint ends up looking like a state machine that intermixes deterministic code nodes and free-flowing agent nodes."

### Shopify Roast

Nguồn: [Introducing Roast: Structured AI workflows made easy](https://shopifyengineering.myshopify.com/blogs/engineering/introducing-roast), Obie Fernandez, Shopify, 2025-06-18, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Shopify đặt điều phối trong một khung workflow chạy bằng lệnh, với file workflow.yml khai báo các bước và bước phức tạp được viết bằng lớp Ruby.
Cách xen bước AI không tất định với bước code thường và bước agent viết code được giữ trong cùng một workflow có thể kiểm soát bằng version control.
Roast nhấn mạnh việc lưu lại mọi lượt chạy để phát lại từ một bước thay vì chạy lại toàn bộ các bước AI tốn kém.
"Non-determinism is the enemy of reliability."
"What makes Roast most exciting is its ability to turn complex, multi-step agentic AI processes into reproducible, testable workflows."

### Anthropic về dựng agent hiệu quả

Nguồn: [Building effective agents](https://www.anthropic.com/engineering/building-effective-agents), Anthropic, 2024-12-19, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Anthropic phân biệt workflow là hệ thống đi theo đường code định sẵn với agent là hệ thống tự quyết bước tiếp theo.
Bài khuyên bắt đầu từ giải pháp đơn giản nhất và chỉ tăng độ phức tạp khi bộ thử cho thấy nó tốt hơn.
Khuyến nghị này ủng hộ việc giữ các quyết định đoán trước được thành code rõ ràng thay vì giấu trong prompt hay cấu hình khó gỡ.
"Workflows are systems where LLMs and tools are orchestrated through predefined code paths."
"When building applications with LLMs, we recommend finding the simplest solution possible, and only increasing complexity when needed."

### Claude Code GitHub Actions

Nguồn: [Claude Code GitHub Actions](https://code.claude.com/docs/en/github-actions), Anthropic, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Anthropic đặt cách chạy agent trong GitHub Actions bằng một file workflow nằm trong repo và một step gọi claude-code-action.
File workflow mẫu còn chứa điều kiện của job, quyền contents và pull-requests, checkout repo và secret của API key.
Tài liệu khuyên chặn chi phí bằng số lượt tối đa, timeout của workflow và giới hạn chạy đồng thời.
Đây là bằng chứng cho phương án 1 khi agent là một action có sẵn và logic còn lại không nhiều.
"This page covers the `claude-code-action` workflow integration, which you configure with workflow files in your repository."
"Set workflow-level timeouts to avoid runaway jobs"

### GitHub Copilot coding agent

Nguồn: [Assigning and completing issues with coding agent in GitHub Copilot](https://github.blog/ai-and-ml/github-copilot/assigning-and-completing-issues-with-coding-agent-in-github-copilot/), Alexandra Lietzke, GitHub, 2025-06-06, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
GitHub xây coding agent chạy bất đồng bộ ngay trên GitHub Actions.
Agent nhận issue rồi lên kế hoạch, mở nhánh và PR, viết code, chạy test và lint rồi xin người duyệt.
Mô hình này đặt cả điều phối lẫn môi trường chạy vào nền tảng của GitHub thay vì vào code của đội dùng.
"this agent starts working as soon as you assign it a GitHub Issue or prompt it in VS Code"
"It is an SWE agent that runs inside GitHub Actions, picks up issues you assign, explores the repo for context, writes code, passes tests, and opens a pull request for your review."

### GitHub Actions limits

Nguồn: [Actions limits](https://docs.github.com/en/actions/reference/limits), GitHub, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Job trên runner GitHub-hosted chạy tối đa 6 giờ rồi bị dừng và báo lỗi.
Một workflow run chạy tối đa 35 ngày và một file workflow lớn hơn 500 KB sẽ không khởi động được run nào.
GitHub khuyên chuyển logic dùng chung sang reusable workflow hoặc composite action khi file workflow phình ra.
"Each job in a workflow can run for up to 6 hours of execution time."
"A workflow file larger than 500 KB will not start runs."

### GitHub Actions triggering a workflow

Nguồn: [Triggering a workflow](https://docs.github.com/en/actions/how-tos/write-workflows/choose-when-workflows-run/trigger-a-workflow), GitHub, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Sự kiện sinh ra bằng GITHUB_TOKEN mặc định không tạo workflow run mới để tránh chạy đệ quy.
PR được tạo hay cập nhật bằng GITHUB_TOKEN tạo run ở trạng thái cần người có quyền ghi duyệt trước khi chạy.
Muốn workflow này kích hoạt workflow khác thì phải dùng GitHub App token hay personal access token thay cho GITHUB_TOKEN mặc định.
"When you use the repository's `GITHUB_TOKEN` to perform tasks, events triggered by the `GITHUB_TOKEN` will not create a new workflow run, with the following exceptions:"
"For example, if a workflow run pushes code using the repository's `GITHUB_TOKEN`, a new workflow will not run even when the repository contains a workflow configured to run when `push` events occur."

### GitHub Actions events that trigger workflows

Nguồn: [Events that trigger workflows](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), GitHub, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Sự kiện issues có nhiều loại hoạt động như opened, assigned và labeled và ta chọn loại bằng khóa types.
Tài liệu nhắc rằng một số sự kiện chỉ kích hoạt run khi file workflow đã có trên nhánh mặc định.
"Runs your workflow when an issue in the workflow's repository is created or modified."
"This event will only trigger a workflow run if the workflow file exists on the default branch."

### GitHub Actions dùng điều kiện để kiểm soát job

Nguồn: [Using conditions to control job execution](https://docs.github.com/en/actions/using-jobs/using-conditions-to-control-job-execution), GitHub, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Khóa jobs.if chỉ nhận context và expression được hỗ trợ để chặn job chạy khi điều kiện không đúng.
Điều kiện do shell tự đánh giá không dùng được trong jobs.if mà phải viết bên trong lệnh run của từng step.
Job bị bỏ qua do điều kiện sai sẽ báo trạng thái Success và không ngăn được PR được gộp.
"You can use the `jobs.<job_id>.if` conditional to prevent a job from running unless a condition is met."
"Such conditions must be written inside `jobs.<job_id>.steps[*].run`."

### GitHub Actions tái dùng workflow

Nguồn: [Reuse workflows](https://docs.github.com/en/actions/sharing-automations/reusing-workflows), GitHub, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Reusable workflow vẫn là file YAML nằm trong thư mục workflows và phải khai báo workflow_call để được gọi.
Caller truyền inputs và secrets vào workflow được gọi và nhận outputs qua lớp ánh xạ từ output của job.
Chuỗi reusable workflow lồng nhau tối đa mười tầng và quyền trong chuỗi chỉ được giữ nguyên hoặc giảm xuống.
"Reusable workflows are YAML-formatted files, very similar to any other workflow file."
"You can connect a maximum of ten levels of workflows - that is, the top-level caller workflow and up to nine levels of reusable workflows."

### Temporal Workflows

Nguồn: [Temporal Workflow](https://docs.temporal.io/workflows), Temporal, cập nhật 2026-08-18, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Temporal đặt logic điều phối trong Workflow Definition viết bằng ngôn ngữ thông dụng như TypeScript và chạy như code thường.
Việc chạm thế giới ngoài như gọi mạng, truy vấn database, gọi LLM và đọc ghi file được đưa vào Activity để kết quả được ghi lại trong Event History.
Temporal khôi phục trạng thái bằng cách chạy lại code workflow đối chiếu với lịch sử đã ghi nên code điều phối phải ra quyết định giống hệt khi replay cùng một lịch sử.
"With Temporal, those steps are defined by writing code, known as a Workflow Definition, and are carried out by running that code, which results in a Workflow Execution."
"It has to make the same decisions when given the same history."

### Inngest Durable Workflows

Nguồn: [Durable Workflows](https://www.inngest.com/docs-markdown/durable-execution/durable-workflows), Inngest, ngày không ghi, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
Inngest đặt logic điều phối trong code ứng dụng thường được chia thành các step có tên và có checkpoint.
Nền tảng lưu kết quả của step đã xong, thử lại step hỏng và tiếp tục run sau thời gian chờ mà không giữ compute trong lúc chờ.
Tài liệu này mô tả Temporal là một cụm server riêng cộng worker poll task, còn Inngest chạy function trên hạ tầng hiện có của đội dùng.
"A durable workflow is regular application code broken up into a series of steps."
"Inngest saves completed steps, retries failed work, and resumes after waits."

### OpenHands Software Agent SDK

Nguồn: [Introducing the OpenHands Software Agent SDK](https://www.openhands.dev/blog/introducing-the-openhands-software-agent-sdk), Graham Neubig, OpenHands, 2025-11-05, cấp bằng chứng B.
Đọc bởi: agent, toàn văn.
OpenHands đặt agent trong một SDK chạy cục bộ hoặc trên đám mây kèm lưu và khôi phục hội thoại cho workflow chạy lâu.
Các ví dụ dùng thật của OpenHands vẫn kích hoạt bằng GitHub Actions workflow cho việc gỡ lỗi Datadog, duyệt PR theo label và chạy tác vụ theo lịch.
SDK này thay lớp agent harness chứ không tự nó quyết định nơi đặt máy trạng thái điều phối của đội dùng.
"Save and restore agent conversations for long-running workflows"
"The SDK should be able to run locally on a developers computer, and then with minimal changes be able to spin up thousands of instances on the cloud."

## Ràng buộc GitHub Actions đọc từ tài liệu chính thức

- GitHub-hosted job bị dừng ở 6 giờ nên một nút Builder hay một nút verify riêng lẻ đều phải nằm gọn trong một job, còn khung tối thiểu hiện tại không có nút nào gần ngưỡng đó theo ngưỡng sự cố 90 phút trong plan v0.4.
- Workflow file bị chặn ở 500 KB và run bị chặn ở 35 ngày nên YAML tự chứa mọi logic sẽ chạm trần cấu trúc trước khi chạm trần thời gian.
- Sự kiện issues chỉ chọn được các loại hoạt động đã khai báo và file workflow phải có trên nhánh mặc định, nên trigger của blueprint là một quyết định trên main chứ không phải file nằm sẵn trên nhánh của issue.
- GITHUB_TOKEN không tự kích hoạt run mới khi đẩy code và PR mở bằng token này rơi vào trạng thái chờ người có quyền ghi duyệt workflow, nên token là một nút thắt vận hành thật của khung không người.
- Điều kiện jobs.if không đánh giá được logic của shell và job bị bỏ qua báo Success, nên cổng verify khóa distHash mà đặt sau một điều kiện YAML sai sẽ lặng lẽ mở đường thay vì báo lỗi.
- Reusable workflow chia sẻ được YAML nhưng vẫn là YAML và phải ánh xạ inputs, secrets và outputs qua từng tầng gọi.
- Quan sát trong repo cho thấy tools/factory có vòng lặp vitest và typecheck cục bộ còn các bước run trong YAML chỉ chạy thật khi được đẩy lên GitHub Actions.
- Composite action gom được một chuỗi step thành một action dùng lại, nhưng phần được gom vẫn là các step YAML chạy trong job chứ không thành logic kiểm chứng được bằng unit test.

## Đối chiếu với factory

Bảng này đối chiếu từng phương án với thực tế của repo tại ngày chốt của spike.

| Phương án                                          | Chỗ đặt logic điều phối                                                       | Đối chiếu với repo và runner sạch                                                                                                    |
| -------------------------------------------------- | ----------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| 1 - YAML tự chứa từng step shell                   | Toàn bộ trong file dưới .github/workflows                                     | Phải chép lại setup Node 24, pnpm và Playwright Chromium của ci.yml rồi tự viết lại rẽ nhánh gọi agent, verify và mở PR bằng shell   |
| 2 - YAML mỏng gọi TypeScript trong tools/factory   | YAML chỉ trigger và cài môi trường còn máy trạng thái nằm trong tools/factory | Dùng lại verify, pr-body, pr-policy và report đã có test, còn YAML chỉ cần lặp lại khối setup đã có trong ci.yml                     |
| 3 - Temporal hay Inngest đặt ngoài Actions         | Nền tảng bền vững giữ trạng thái run, step và thử lại                         | Cần thêm dịch vụ điều phối chạy thường trực và một chỗ chạy function lâu dài ngoài runner dùng một lần                               |
| 4 - Agent được quản lý sẵn hay SDK agent bên ngoài | Nền tảng của GitHub, Anthropic hay OpenHands giữ agent loop                   | Copilot và Claude Code Action đổi engine đã khóa trong ADR-001, còn OpenHands thay harness chứ không thay máy trạng thái của factory |

Các nhu cầu cụ thể của factory map như sau.

- Cài môi trường trong runner sạch: ci.yml đã có mẫu checkout, pnpm/action-setup, setup-node đọc .nvmrc, cài khóa frozen lockfile và cài Playwright Chromium kèm deps, nên khối setup này là phần YAML hợp lệ để lặp lại một lần trong blueprint.
- Chạy agent lâu: bước cài Command Code CLI là việc của YAML, còn việc chạy CLI headless với timeout tường đồng hồ và đọc mã thoát là việc của lệnh TypeScript để test được bằng executor giả lập.
- Verify khóa distHash: pr-body gọi assertVerifiedBuild vốn bắt verify full PASS, đối chiếu sourceHash rồi băm lại thư mục dist để không cho PR body sinh ra từ build đã lệch, nên gọi lại đúng hàm này trong TypeScript giữ nguyên cổng thay vì viết lại bằng shell.
- Đẩy nhánh và mở PR: lệnh TypeScript chỉ đẩy nhánh issue và tạo PR nháp sau khi cổng trên đạt, còn nội dung PR do pr-body sinh ra với SHA của head.
- Ghi log và số đo: verify đã ghi report và bằng chứng ảnh, report đã xuất số đo dạng JSON, còn YAML chỉ upload artifact và in tóm tắt lượt chạy theo mẫu upload-artifact đã có trong ci.yml.
- Thêm Reviewer và vòng sửa CI sau này: mỗi nút mới là một nút trong máy trạng thái TypeScript có giới hạn vòng lặp bằng code và test được cục bộ, thay vì thêm job và sự kiện nối nhau trong YAML.
- Token và sự kiện: workflow blueprint phải nằm trên nhánh mặc định mới nhận sự kiện issues, còn PR nháp mở bằng GITHUB_TOKEN có thể bị chờ duyệt workflow nên việc chọn GitHub App token hay personal access token phải chốt trước lượt chạy thử đầu.
- An toàn của code được thực thi: policy.yml đã đặt mẫu chạy code tin được từ main và cấm nội suy chữ của sự kiện vào lệnh run, nên blueprint cũng phải truyền số issue và slug qua biến môi trường và coi thân issue là dữ liệu.

## Khuyến nghị

Chọn phương án 2 cho khung blueprint tối thiểu của ADR-001.
File YAML dưới .github/workflows chỉ gồm trigger issues, quyền tối thiểu cho việc đẩy nhánh và mở PR, nhóm concurrency theo số issue, khối setup Node 24 và pnpm và Playwright Chromium và Command Code CLI, rồi gọi đúng một lệnh TypeScript.
Máy trạng thái trong tools/factory gồm các nút nhận số issue và slug từ môi trường, kiểm tra issue thuộc một game hợp lệ, tạo nhánh issue theo mẫu của repo, chạy Builder headless, chạy verify full, kiểm cổng verified build, đẩy nhánh, mở PR nháp bằng nội dung của pr-body, rồi ghi log và số đo để YAML upload artifact.

### Phản biện khuyến nghị

Khuyến nghị này sai nếu lượt chạy thường xuyên vượt 6 giờ trong một job hoặc phải chờ kết quả CI hay người duyệt Reviewer trong nhiều giờ đến nhiều ngày giữa các nút mà không muốn chạy lại Builder và verify từ đầu.
Khuyến nghị này cũng sai nếu số nút, số lần thử lại và số hàng đợi theo từng issue phình thành một hệ thống cần khôi phục độc lập từng bước qua nhiều lần khởi động lại của hạ tầng.
Trong hai tình huống trên thì Temporal hay Inngest thắng vì chúng giữ trạng thái run ở ngoài tiến trình đã chết, còn GitHub Actions chỉ nên làm nơi chạy các activity trong runner dùng một lần.
Khuyến nghị này không cứu được trường hợp đội vận hành không cấp token ngoài GITHUB_TOKEN mặc định và PR nháp bị đứng chờ duyệt, vì đó là ràng buộc của quyền GitHub chứ không phải của nơi đặt code.
Khuyến nghị này sụp ở tầng môi trường nếu Command Code CLI không cài ổn định được trong runner sạch bằng một bước setup, và khi đó cần một spike riêng cho image của runner thay vì đổi nơi đặt logic điều phối.

### Điều kiện đổi khuyến nghị

Đổi sang phương án 3 khi số liệu của blueprint cho thấy thời gian chờ giữa các nút hoặc tỷ lệ run chết giữa chừng tốn hơn chi phí vận hành thêm một nền tảng điều phối bền vững.
Đổi sang phương án 1 chỉ khi toàn bộ logic còn lại thu nhỏ thành một chuỗi lệnh thẳng không rẽ nhánh và không cần test cục bộ, điều không đúng với cổng distHash hiện có trong repo.
Đổi sang phương án 4 chỉ khi người vận hành mở lại quyết định khóa engine và model của ADR-001, vì Copilot coding agent và Claude Code Action đều gắn với engine của nhà cung cấp.

Việc đầu tiên trong repo là thêm lệnh blueprint vào tools/factory chạy máy trạng thái tối thiểu cho một issue với unit test bằng executor giả lập cho các trường hợp PASS, FAIL và lệch distHash.
