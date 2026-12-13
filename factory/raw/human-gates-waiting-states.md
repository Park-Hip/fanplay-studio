# Gate người và trạng thái chờ

Ngày: 2026-12-12. Trạng thái: lượt nghiên cứu hoàn thành từ tài liệu chính thức đọc toàn văn và rà soát repo, chưa chạy thử cơ chế chờ trên GitHub thật.

Câu hỏi: Gate plan và leo thang chờ người nhiều giờ đến nhiều ngày bằng sự kiện GitHub rồi khởi động lại stage giữ đúng ngữ cảnh ra sao, và chạm nào được tính là gate hợp lệ thay vì sự cố?
Quyết định mở khóa: [ADR-002](../decisions/adr-002-rebuild-factory-for-mvp.md) phần yêu cầu rà soát cổng bằng spike trước khi dựa vào, để chọn bề mặt gate và cơ chế chờ qua ngày cho blueprint.
Hạn giờ: 2 giờ.
Điều kiện dừng: đủ bằng chứng ngoài về Warp Factories, GitHub Actions environment protection, một nền tảng durable execution và một sản phẩm agent đã phát hành, kèm hiện trạng repo và bảng phương án có bằng chứng ủng hộ và phản đối.

## Cách thu

- Lượt này gọi skill `tinyfish-websearch` trước khi tìm kiếm bên ngoài.
- Lượt này dùng TinyFish `search` trước `fetch_content` ở cả bốn góc bắt buộc.
- Lượt này chỉ tính bằng chứng cấp B cho trang đã đọc toàn văn bằng `fetch_content`.
- Lượt này không tính kết quả chỉ thấy trong snippet tìm kiếm làm bằng chứng.
- Lượt này rà soát trực tiếp `skills/new-game.md`, `bots/chief.md`, `AGENTS.md`, `.github/CODEOWNERS`, `deploy/github/ruleset-game.json`, `tools/factory/src/blueprint.ts` và `.github/workflows/blueprint.yml`.
- Mọi nguồn ngoài dưới đây là tài liệu của chính hãng phát hành sản phẩm nên mang cấp B.
- Chưa nguồn ngoài nào là số đo lượt này tự chạy trên tài khoản thật.

## Bằng chứng ngoài

### Warp định nghĩa gate bằng prompt, outputs và when đặt cạnh stage

Nguồn: [Adding gates to a Blueprint](https://docs.warp.dev/factories/blueprints/gates/) (cấp B).

- Warp định nghĩa gate là chỗ một blueprint stage tạm dừng để một người trả lời trước khi việc tiếp tục.
- Warp bắt người viết định nghĩa `prompt` nói rõ phải hỏi gì.
- Warp bắt người viết định nghĩa `outputs` mô tả câu trả lời đủ để việc đi tiếp.
- Warp tránh để câu hỏi plan chỉ nằm trong prompt chung của foreman.
- Warp đặt gate `plan-review` ngay dưới stage `plan` sinh ra plan.
- Warp cho plan stage xuất ra plan và câu trả lời plan-review.
- Transition ra khỏi plan chia hai đường theo câu trả lời gate.
- Đường quay lại stage `plan` chạy khi câu trả lời yêu cầu sửa plan.
- Đường sang stage `implement` chạy khi câu trả lời duyệt plan hiện tại.
- Warp nói thiếu `when` nghĩa là gate mở sau khi việc của stage đã xong.
- Warp nói stage giữ mở trong lúc câu hỏi chưa có trả lời.
- Warp nói yêu cầu sửa plan làm thỏa gate nhưng chọn transition sửa.
- Warp nói trả lời không liên quan hoặc hỏi ngược lại không tính là duyệt plan.
- Warp nói plan đã sửa lại là một việc cần duyệt mới và cần câu trả lời riêng.
- Trích nguyên văn ngắn: "The stage stays open while the question is unanswered".

### Warp kiểm tra when trong lúc làm và hỏi nhiều gate cùng lúc

Nguồn: [Adding gates to a Blueprint](https://docs.warp.dev/factories/blueprints/gates/) (cấp B).

- Warp cho `when` là điều kiện văn xuôi worker tự đánh giá được từ việc và kết quả.
- Warp nói điều kiện `when` không phải biểu thức code.
- Warp nói worker kiểm tra `when` trong lúc làm và kiểm tra lại trước khi kết thúc stage.
- Warp dẫn ví dụ gate mở trong lúc implement khi worker phát hiện thay đổi thêm hoặc sửa database migration.
- Warp dẫn ví dụ gate hỏi hành vi API chưa rõ trước khi sửa code.
- Warp dẫn ví dụ gate hỏi chủ sở hữu API khi cách sửa cần thay đổi phá vỡ tương thích.
- Warp dẫn ví dụ gate hỏi khi môi trường test bắt buộc không có sẵn.
- Warp bắt prompt của gate chứa đủ tài liệu và ngữ cảnh để người trả lời được.
- Warp nói nhiều gate mở cùng lúc thì worker hỏi cùng lúc.
- Warp nói mọi câu hỏi đang mở phải được trả lời trước khi stage kết thúc.
- Warp nói leaf stage để worker làm việc kiểm tra gate và chuyển câu hỏi qua foreman.
- Warp nói gate trên nhóm stage được giao đi thì worker giao nhóm kiểm tra sau khi nhóm trả kết quả.
- Trích nguyên văn ngắn: "If several gates open together, the worker asks them together; every open question must be answered before the stage finishes".

### Warp trả lời gate trong hội thoại gốc với foreman và giữ danh tính work item

Nguồn: [Adding gates to a Blueprint](https://docs.warp.dev/factories/blueprints/gates/) (cấp B).
Nguồn: [How Warp Factories work](https://docs.warp.dev/factories/how-factories-work/) (cấp B).

- Warp nói sau khi định nghĩa được kiểm chứng và áp dụng thì trả lời gate trong hội thoại gốc với foreman.
- Warp nói foreman điều phối workflow và giao tiếp qua nơi việc bắt đầu như Slack hoặc Linear.
- Warp nói một work item giữ danh tính từ intake tới handoff dù bao nhiêu worker tham gia.
- Warp nói foreman tiếp tục hội thoại hiện có khi cần sửa.
- Warp nói việc quay lại đúng nơi việc bắt đầu giữ ngữ cảnh nguồn ban đầu.
- Warp nói work item hiện có giữ blueprint đã chọn khi run bắt đầu dù định nghĩa thay đổi về sau.
- Warp nói việc cần người nhập xuất hiện trong bộ lọc trạng thái Waiting on you.
- Trích nguyên văn ngắn: "Answer them in the original conversation with the foreman".

### Warp tách gate khỏi quyền repo và merge

Nguồn: [How Warp Factories work](https://docs.warp.dev/factories/how-factories-work/) (cấp B).
Nguồn: [Factory boundaries](https://docs.warp.dev/factories/guides/structuring-your-factory/) (cấp B).
Nguồn: [Configuring Blueprint transitions](https://docs.warp.dev/factories/blueprints/routes/) (cấp B).

- Warp nói factory tạm dừng ở ba chỗ mặc định gồm duyệt spec, trả lời câu hỏi và merge.
- Warp nói gate chỉ bao hai quyết định đầu trong ba quyết định mặc định đó.
- Warp nói outgoing transition phân biệt duyệt plan với yêu cầu sửa plan.
- Warp nói dùng branch protection và quyền repo để ép merge chỉ dành cho người.
- Warp nói blueprint gate và transition chỉ định khi một người phải trả lời gồm cả duyệt spec.
- Warp nói branch protection và required review của từng repo ép việc merge.
- Warp nói điều kiện transition có thể tham chiếu câu trả lời của gate có tên như duyệt plan hoặc yêu cầu sửa.
- Warp nói điều kiện transition là văn xuôi do worker điều phối phán xét chứ không phải rules engine.
- Trích nguyên văn ngắn: "Use branch protection and repository permissions to enforce human-only merges".

### GitHub required reviewers giữ job ở trạng thái Waiting trước khi job bắt đầu

Nguồn: [Deploying with GitHub Actions](https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/control-deployments) (cấp B).
Nguồn: [Deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) (cấp B).
Nguồn: [Reviewing deployments](https://docs.github.com/en/actions/managing-workflow-runs/reviewing-deployments) (cấp B).

- GitHub nói job tham chiếu environment có required reviewers sẽ chờ duyệt trước khi bắt đầu.
- GitHub nói job đang chờ duyệt mang trạng thái Waiting.
- GitHub nói job không được duyệt trong 30 ngày sẽ tự động fail.
- GitHub cho liệt kê tối đa sáu người dùng hoặc team làm required reviewers.
- GitHub nói chỉ một required reviewer duyệt là đủ để job đi tiếp.
- GitHub cho bật tùy chọn cấm người khởi tạo tự duyệt deployment của mình.
- GitHub nói required reviewers phải có ít nhất quyền đọc repo.
- GitHub nói job duyệt xong và đủ rule khác thì job đi tiếp.
- GitHub nói job được duyệt mới tiếp cận được environment secrets.
- GitHub nói reject một job làm workflow fail.
- GitHub nói người duyệt bấm Approve and deploy trong màn hình Review deployments của workflow run.
- GitHub nói admin có thể bypass protection rules mặc định trừ khi environment cấm bypass.
- Trích nguyên văn ngắn: "If a job is not approved within 30 days, it will automatically fail".

### GitHub wait timer và deployment branches là protection rule bổ sung

Nguồn: [Deployments and environments](https://docs.github.com/en/actions/reference/workflows-and-actions/deployments-and-environments) (cấp B).

- GitHub nói deployment protection rules đòi điều kiện đạt trước khi job tham chiếu environment đi tiếp.
- GitHub nói wait timer trì hoãn job một khoảng thời gian sau khi job được khởi tạo lần đầu.
- GitHub nói wait timer nhận số nguyên phút từ 1 tới 43.200 phút tức 30 ngày.
- GitHub nói thời gian wait timer không tính vào thời gian tính phí của job.
- GitHub nói environment cho phép giới hạn deployment theo branch hoặc tag khớp mẫu được chọn.
- GitHub nói tối đa sáu deployment protection rules bật cùng lúc trên một environment.
- Trích nguyên văn ngắn: "Wait time will not count towards your billable time".

### GitHub giới hạn timeout của job và tính thời gian chờ vào hạn workflow run

Nguồn: [Actions limits](https://docs.github.com/en/actions/reference/limits) (cấp B).
Nguồn: [Workflow syntax for GitHub Actions](https://docs.github.com/en/actions/reference/workflows-and-actions/workflow-syntax) (cấp B).

- GitHub nói `jobs.<job_id>.timeout-minutes` là số phút tối đa cho một job chạy trước khi GitHub tự hủy.
- GitHub nói giá trị mặc định của `jobs.<job_id>.timeout-minutes` là 360 phút.
- GitHub nói timeout vượt hạn thực thi của runner thì job bị hủy khi chạm hạn thực thi của runner.
- GitHub nói mỗi job trên GitHub-hosted runner chạy tối đa 6 giờ thực thi.
- GitHub nói mỗi job trên self-hosted runner chạy tối đa 5 ngày thực thi.
- GitHub nói `jobs.<job_id>.steps[*].timeout-minutes` tối đa 360 phút cho cả GitHub-hosted và self-hosted runner.
- GitHub nói một workflow run chạy tối đa 35 ngày.
- GitHub nói khoảng 35 ngày của workflow run gồm thời lượng thực thi và thời gian chờ cùng chờ duyệt.
- GitHub nói gate approval time tối đa 30 ngày cho một workflow chờ environment approval.
- GitHub nói khi chạm hạn các giới hạn này thì workflow hoặc job bị hủy trừ khi ghi khác.
- Trích nguyên văn ngắn: "This period includes execution duration, and time spent on waiting and approval".

### Inngest chờ sự kiện ngoài nhiều ngày mà không giữ process chạy

Nguồn: [step.waitForEvent](https://inngest.com/docs/durable-execution/primitives/step-waitforevent) (cấp B).
Nguồn: [Durable Agents](https://inngest.com/docs/durable-execution/durable-agents) (cấp B).

- Inngest nói `step.waitForEvent()` tạm dừng run tới khi sự kiện khớp tới hoặc timeout chờ hết.
- Inngest nói run resume kèm dữ liệu sự kiện mà không giữ function process chạy trong lúc chờ.
- Inngest nói `step.waitForEvent` hữu ích khi một người phải duyệt hoặc từ chối việc.
- Inngest nói một sự kiện có thể resume nhiều run đang chờ khớp.
- Inngest nói bên gửi sự kiện không cần biết run nào đang chờ.
- Inngest nói Inngest lưu sự kiện để audit và Insights.
- Inngest dẫn ví dụ chờ duyệt hóa đơn tối đa bảy ngày rồi khớp theo `data.invoiceId`.
- Inngest nói mỗi model call và tool call chạy như một step có checkpoint khi thành công.
- Inngest nói agent resume sau crash, deploy hoặc chờ nhiều ngày mà không gọi lại model và tool đã xong.
- Inngest nói chờ vài giây tới vài ngày không tốn chi phí giữ worker.
- Trích nguyên văn ngắn: "Inngest resumes the run with the event without keeping your function process running while it waits".

### Stripe Minions chờ người ở pull request chờ duyệt sau run unattended

Nguồn: [Minions: Stripe's one-shot, end-to-end coding agents](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents) (cấp B).
Nguồn: [Minions: Stripe's one-shot, end-to-end coding agents - Part 2](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) (cấp B).

- Stripe nói Minions là coding agent tự chạy one-shot không cần người can thiệp giữa chừng.
- Stripe nói một run điển hình bắt đầu từ Slack message và kết thúc ở pull request qua CI sẵn sàng cho người duyệt.
- Stripe nói quá trình từ Slack tới pull request sẵn sàng duyệt không có tương tác ở giữa.
- Stripe nói hơn một nghìn pull request mỗi tuần do Minions tạo hoàn toàn và được người duyệt.
- Stripe nói pull request do Minions tạo không chứa code do người viết.
- Stripe nói engineer mở pull request và xin review của một engineer Stripe khác khi code trông tốt.
- Stripe nói engineer đưa thêm chỉ dẫn cho Minions thì Minions push code cập nhật lên branch khi xong.
- Stripe nói engineer cũng lặp lại việc trên run đã hoàn tất bằng tay được.
- Stripe nói Part 2 ghi hơn 1.300 pull request mỗi tuần do Minions tạo hoàn toàn và được người duyệt.
- Trích nguyên văn ngắn: "A typical minion run starts in a Slack message and ends in a pull request which passes CI and is ready for human review, with no interaction in between".

### Spotify Honk thu thập thông tin tương tác trước rồi vẫn qua pull request và review

Nguồn: [1,500+ PRs Later: Spotify's Journey with Our Background Coding Agent (Honk, Part 1)](https://engineering.atspotify.com/2025/11/spotifys-background-coding-agent-part-1) (cấp B).

- Spotify nói Fleet Management chạy transformation thành job trong môi trường container rồi tự mở pull request vào repo đích.
- Spotify nói phần hạ tầng quanh Fleet Management gồm chọn repo đích, mở pull request, lấy review và merge vào production vẫn giữ nguyên khi thay script tất định bằng agent.
- Spotify nói agent tương tác giúp thu thập thông tin về việc trước khi giao prompt cho background coding agent sinh pull request.
- Spotify nói Spotifier khởi động coding agent task từ Slack và GitHub Enterprise qua MCP.
- Spotify nói CLI nội bộ ủy thác thực thi prompt cho agent và chạy format cùng lint bằng MCP cục bộ.
- Spotify nói CLI đánh giá diff bằng LLM làm judge trước khi tải lên.
- Spotify nói hơn 1.500 pull request do agent sinh ra đã được các team merge.
- Trích nguyên văn ngắn: "All the surrounding Fleet Management infrastructure - targeting repositories, opening pull requests, getting reviews, and merging into production - remains exactly the same".

## Hiện trạng repo

- `skills/new-game.md:38-50` gửi người trong luồng chat logline, core loop, bảng tiêu chí 5 cột, link nhánh `game/<slug>` và nguyên văn Checklist duyệt BRIEF.
- `skills/new-game.md:50` chờ người trả lời `"ok"` hoặc yêu cầu sửa và lặp lại từ bước 3 khi sửa.
- `bots/chief.md:17` lặp lại việc gửi Checklist duyệt BRIEF và chờ người trả lời `"ok"`.
- `bots/chief.md:3` giao Chief bốn điểm cần phán đoán gồm lập `BRIEF.md`, chia issue, `SHIP_GAME` và `ESCALATE_HUMAN`.
- `bots/chief.md:20` giao Chief tóm tắt nguyên nhân gốc kèm link PR, issue, `DIAGNOSIS:` hoặc `BLOCKED:` khi nhận `ESCALATE_HUMAN`.
- `AGENTS.md:98` khóa Chief chỉ chạy cho lập `BRIEF.md`, chia issue, `SHIP_GAME` và `ESCALATE_HUMAN`.
- `skills/wait-ci.md:22` ánh xạ `ESCALATE_HUMAN` tới `@Chief` cho các ca gồm PR `sync/*`, Reviewer `BLOCKED:`, vướng phụ thuộc, vẫn lỗi sau `DIAGNOSIS:` và PR đã `APPROVED` nhưng đổi file do người bảo trì sở hữu.
- `tools/factory/src/next-state.ts:69-451` phát `ESCALATE_HUMAN` ở nhiều ca gồm vướng phụ thuộc, `BLOCKED:`, lặp lỗi không tiến triển và chờ phê duyệt do người sở hữu file.
- `.github/CODEOWNERS:6-14` đặt `@Park-Hip` sở hữu mặc định toàn repo và `games/**` cho `@parkhip-bot-junior` trừ ba file khóa quyền trong game vẫn thuộc `@Park-Hip`.
- `deploy/github/ruleset-game.json:26-36` đòi một approving review, code owner review, hủy review cũ khi push mới và reviewthread resolution không bắt buộc.
- `deploy/github/ruleset-game.json:38-53` đòi required status checks `check` và `policy` theo chính sách strict trên `game/*`.
- `skills/wait-ci.md:15-17` đóng bù issue sau auto-merge và coi PR đã `APPROVED` kèm auto-merge đang chờ gộp là `noop_ci_pending`.
- `tools/factory/src/blueprint.ts:48` chỉ có bốn phase là `full`, `build`, `verify` và `open-pr`.
- `tools/factory/src/blueprint.ts:82-83` đặt agent timeout mặc định 90 phút, tối đa hai agent call và 100 turn một call.
- `tools/factory/src/blueprint.ts:167-327` trả mọi thất bại thành kết quả `fail` theo stage và không có phase chờ người hay nhận tín hiệu ngoài.
- `.github/workflows/blueprint.yml:6-19` kích blueprint bằng issue labeled hoặc `workflow_dispatch`.
- `.github/workflows/blueprint.yml:21-23` đặt concurrency theo issue và `cancel-in-progress: true` nên lần dispatch mới hủy lần đang chạy.
- `.github/workflows/blueprint.yml:32` đặt job build timeout 240 phút.
- `.github/workflows/blueprint.yml:180` đặt job verify timeout 180 phút.
- `.github/workflows/blueprint.yml:233` đặt job open-pr timeout 30 phút.
- `.github/workflows/blueprint.yml:176-282` chia blueprint thành ba job nối tiếp qua branch đã push và artifact giữ 7 ngày.
- Cả ba job blueprint hiện tại đều chạy trên `ubuntu-24.04` tức GitHub-hosted runner nên trần thực thi từng job là 6 giờ theo bằng chứng GitHub ở trên.

## Bảng phương án bề mặt gate

| Phương án | Cách chạm được tính | Bằng chứng ủng hộ | Bằng chứng phản đối |
| --- | --- | --- | --- |
| G1 - Hội thoại gốc kèm gate có tên như Warp | Người trả lời trong thread gốc theo `prompt` và `outputs` có tên; hệ thống phân loại duyệt hoặc yêu cầu sửa theo transition | Warp giữ stage mở tới khi có trả lời và tách hai transition duyệt với sửa plan; reply không liên quan không duyệt plan; repo đã có thread `[<slug>]` và Chief chờ `"ok"` | Warp dựa worker đọc văn xuôi để phân loại; reply chat trần khó khóa theo SHA và danh tính nếu không có marker máy đọc được; repo hiện chỉ chờ `"ok"` không có gate name hay outputs |
| G2 - Pull request review và required checks như cổng hiện tại | Code Owner hoặc người bảo trì `APPROVED` trên đúng head SHA là duyệt; `CHANGES_REQUESTED` là yêu cầu sửa; merge chờ thêm `check` và `policy` | Stripe và Spotify đều kết thúc bằng pull request chờ người duyệt và review; ruleset repo đã đòi code owner review trên `game/*`; review cũ bị hủy khi push mới nên không duyệt nhầm SHA cũ | Pull request hợp cho code và plan dạng file hơn là câu hỏi leo thang ngắn; bot Reviewer đang là code owner cho `games/**` nên riêng review bot không đủ cho gate đòi người thật |
| G3 - GitHub Actions environment required reviewers | Người trong danh sách reviewer bấm Approve and deploy trong workflow run; Reject làm run fail; một trong tối đa sáu reviewer duyệt là đủ | Job ở trạng thái Waiting thật trên GitHub tối đa 30 ngày; secrets và bước sau chỉ mở sau duyệt; cấm tự duyệt tùy chọn được | Chỉ hợp khi việc phải làm tiếp là một job trong cùng workflow run; không tự nó giữ ngữ cảnh hội thoại plan; job tốn chỗ trong hạn workflow run 35 ngày |
| G4 - Comment có cấu trúc trên issue hoặc PR gắn SHA | Người viết comment marker gồm gate name, quyết định và SHA; lần chạy sau đọc marker từ GitHub để resume | Repo đã đọc marker cấu trúc như `BLOCKED:` và `DIAGNOSIS:` trong `next-state.ts`; comment là sự kiện GitHub bền qua ngày và khởi động lại được bằng workflow trigger | Chưa có bằng chứng hãng lớn dùng đúng marker này cho plan gate; cần khóa cú pháp và xử lý comment sửa xóa hoặc trùng lặp |

## Bảng phương án cơ chế chờ qua ngày

| Phương án | Cách chờ và resume | Bằng chứng ủng hộ | Bằng chứng phản đối |
| --- | --- | --- | --- |
| W1 - Giữ job Waiting trên environment của GitHub Actions | Job chưa bắt đầu giữ trong run; duyệt thì cùng job chạy tiếp; quá 30 ngày không duyệt thì fail | GitHub cho chờ duyệt tới 30 ngày trước khi job bắt đầu; workflow run tổng tối đa 35 ngày gồm chờ; duyệt xong mới mở secrets | Trần 35 ngày của run và 30 ngày của gate vẫn chặn chờ dài hơn; `cancel-in-progress` hiện tại của blueprint sẽ hủy run đang chờ nếu dispatch lại; giữ run lâu dễ chạm hạn khi cộng thực thi trước sau |
| W2 - Kết thúc run, lưu checkpoint trên GitHub rồi khởi động run mới bằng sự kiện | Lưu branch, SHA, gate name, outputs và câu trả lời trên issue hoặc PR; sự kiện mới chạy phase tiếp theo từ ma trận đã lưu | Blueprint hiện đã chia `build`, `verify` và `open-pr` qua branch và artifact; Warp giữ work item và hội thoại gốc qua nhiều worker; Stripe kết thúc run ở pull request rồi người duyệt sau | Cần thiết kế đầu vào resume tất định và chống chạy trùng; artifact hiện giữ 7 ngày nên chờ dài hơn phải lưu ngữ cảnh chính trên branch, issue hoặc PR thay vì artifact |
| W3 - Durable execution ngoài như Inngest `waitForEvent` | Run suspend tại bước chờ; sự kiện ngoài tới thì resume đúng run kèm dữ liệu sự kiện; timeout chờ cấu hình riêng | Inngest resume sau chờ nhiều ngày mà không giữ worker hay process; checkpoint từng step tránh lặp model và tool call; ví dụ chính hãng chờ bảy ngày theo mã khớp | Thêm một nền tảng ngoài GitHub và VPS hiện tại; cần quyết định nơi giữ credential, audit và dữ liệu; chưa có bằng chứng repo này vận hành được lớp ngoài đó |
| W4 - Tick 60 giây trên VPS tự đối soát GitHub như hiện tại | Không giữ runner; timer đọc trạng thái GitHub mỗi phút rồi chỉ giao việc khi có sự kiện mới đủ điều kiện | `skills/wait-ci.md:3-25` đã vận hành mô hình này với khóa chống giao trùng `dedupKey` gồm action, đích, head SHA và last event id; tick không ngủ chờ trong một lần chạy | Tick hiện giao việc cho bot thay vì resume một stage blueprint đang chờ; chờ người vẫn là khoảng trống không có trạng thái máy đọc được cho tới khi thiết kế thêm |

## Tổng hợp và đề xuất của lượt nghiên cứu

Mục này là đề xuất của lượt nghiên cứu này, không phải bằng chứng.

- Gate hợp lệ nên gồm sáu điều kiện gồm đúng người có quyền, đúng đối tượng gồm slug và issue, đúng gate có tên, đúng SHA hoặc đúng commit của BRIEF, quyết định thuộc tập `outputs` của gate và sự kiện còn đọc lại được trên GitHub sau khi tắt máy.
- Trả lời trong chat chỉ là thông báo và nhắc việc nếu chưa được ghi lại thành sự kiện GitHub có danh tính, gate name, quyết định và SHA.
- Review bot `APPROVED` trên `games/**` nên tính là kiểm chứng máy và review nghiệp vụ, không nên tính là gate người khi quyết định đòi người bảo trì.
- `APPROVED` của Code Owner người trên đúng head SHA kèm `check` và `policy` xanh nên tính là gate merge hợp lệ cho PR vào `game/<slug>`.
- Comment sửa plan nên tính là thỏa gate theo nghĩa bắt buộc sửa nhưng không tính là duyệt plan.
- Trả lời không liên quan, chỉ bày tỏ cảm xúc, hỏi ngược lại hoặc duyệt một SHA cũ nên tính là chưa có quyết định.
- Thiếu quyết định sau hạn chờ, quyết định từ người không có quyền, SHA không khớp hoặc hai quyết định trái nhau chưa phân xử nên chuyển thành `ESCALATE_HUMAN` thay vì tự đi tiếp.
- Leo thang hợp lệ nên là một trạng thái có chủ đích gồm lý do gốc, gate đang chờ, đối tượng và SHA bị khóa, người cần quyết định và hạn xử lý.
- Sự cố khác leo thang hợp lệ ở chỗ sự cố là tín hiệu máy không phân loại được hoặc kiểm tra đỏ lặp lại, còn leo thang là gate đã mở đúng quy tắc và đang chờ quyết định đủ điều kiện.
- Phương án bề mặt gate nên nghiêng G2 cho plan được đưa thành PR hoặc file trên branch và G4 cho câu hỏi ngắn trên issue, còn G1 chỉ nên là lớp thông báo trong thread gốc.
- Phương án bề mặt gate G3 nên chỉ dùng khi bước tiếp theo là một job cần secrets hoặc một lần thực thi trong cùng run và thời gian chờ dự kiến ngắn hơn nhiều so với trần 30 ngày.
- Phương án cơ chế chờ nên nghiêng W2 làm mặc định cho chờ nhiều giờ tới nhiều ngày vì ngữ cảnh đã nằm trên GitHub và run mới không tốn runner trong lúc chờ.
- Phương án W2 cần bỏ hoặc nới `cancel-in-progress: true` cho lần chạy đang ở trạng thái chờ đã lưu checkpoint và cần khóa theo gate name cùng SHA để tránh lần dispatch trùng.
- Phương án W1 chỉ nên chọn khi giá trị của việc giữ cùng một run lớn hơn rủi ro chạm trần 35 ngày của workflow run.
- Phương án W3 nên hoãn tới khi nhu cầu chờ hiện rõ là nhiều run song song cần resume theo sự kiện ngoài GitHub hoặc cần checkpoint từng model call.
- Phương án W4 nên giữ nguyên làm lớp điều phối giao việc trên VPS và chỉ bổ sung đọc trạng thái gate đã lưu trên GitHub thay vì tự suy quyết định từ chat.
- Ngoại lệ chờ trên 30 ngày không hợp với W1 và bắt buộc đi theo W2 với hạn leo thang nhắc lại thay vì một timeout cứng duy nhất.
