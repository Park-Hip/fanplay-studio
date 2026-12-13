# Đánh giá Warp Factories

Ngày: 2026-12-12. Trạng thái: báo cáo hoàn thành từ tài liệu chính thức của Warp, chưa chạy thử trên tài khoản Warp thật.

Câu hỏi: Q-003 (kiến trúc điều phối) Warp Factories có đổi quyết định blueprint tất định trên GitHub Actions trong [ADR-001](../decisions/adr-001-blueprint-github-actions.md) hay không?
Quyết định mở khóa: [ADR-001](../decisions/adr-001-blueprint-github-actions.md) phần có xem lại lựa chọn điều phối bằng foreman và transition văn xuôi hay không.
Hạn giờ: 2 giờ.
Điều kiện dừng: mô tả đủ vòng đời work item, blueprint, worker, định nghĩa như code, đầu vào, đo lường, bảo mật và gói cước, kèm đối chiếu trực tiếp với factory hiện hành và với khung blueprint đang dựng.

## Đọc nhanh

- Warp Factories là hạ tầng để dựng một factory phần mềm của riêng mình, trong đó work item đi qua các stage do blueprint định nghĩa và quay lại đúng thread, issue hoặc PR đã bắt đầu việc.
- Blueprint của Warp là đồ thị stage, worker, transition và gate khai báo trong `factory.yaml`, và điều kiện chuyển stage là văn xuôi do worker điều phối đọc và phán xét, không phải chương trình tất định.
- Điểm mạnh nhất của Warp so với factory hiện hành là vòng đo khép kín, gồm metrics theo PR, scorer tách theo stage, benchmark trên cùng một bộ việc đóng băng và self-improvement mở PR đề xuất sửa.
- Điểm lệch lớn nhất với [ADR-001](../decisions/adr-001-blueprint-github-actions.md) là Warp điều phối bằng foreman là một agent giữ hội thoại với người, còn ADR-001 chọn máy trạng thái bằng code, mỗi issue một runner dùng một lần và trạng thái nằm ở GitHub cùng file.
- Khuyến nghị là không thay ADR-001 bằng Warp Factories, mà mượn bốn thứ của Warp vào khung blueprint đang dựng gồm validate định nghĩa ở PR, hợp đồng inputs và outputs theo stage, gate duyệt plan, và benchmark trên bộ việc đóng băng cho [Q-001 (đo factory)](../answers.md#q-001-đo-factory).
- Ba thứ của Warp nên bác hoặc hoãn gồm điều phối bằng văn xuôi qua foreman dài hạn, definition lưu trên Warp hoặc sau cổng gói Scale và Enterprise, và self-hosting chỉ có ở gói Enterprise trong khi nhu cầu hiện tại là một VPS nhỏ tự chủ.

## Cách thu

- Lượt này đọc toàn văn các trang chính thức của Warp gồm tổng quan Factories, How Factories Work, Factory Blueprints cùng ba trang con stages, routes và gates.
- Lượt này cũng đọc Factory Workers, Factory as Code, Factory Skills, Harnesses, Connect Your Factory, Measure and Improve cùng Scorers, Benchmarks và Self-improvement.
- Lượt này đọc thêm Security, Zero Data Retention và Self-hosting để chốt ranh giới dữ liệu, credential và gói cước.
- Lượt này đọc trực tiếp Open Factory Spec trên GitHub ở mục blueprints để phân biệt phần đặc tả mở với phần chỉ Warp thực thi.
- Lượt này đối chiếu với [factory hiện hành](../factory.md), [ADR-001](../decisions/adr-001-blueprint-github-actions.md) và code khung blueprint đang dựng trong `tools/factory/src/blueprint.ts`.
- Mọi nguồn Warp dưới đây là tài liệu của chính bên làm ra nên mang cấp B theo [thang bằng chứng khi muốn kiểm lại](../README.md#cấp-bằng-chứng), và chưa nguồn nào là số đo ta tự chạy trên Warp.

## Tổng quan và vòng đời work item

### Warp Factories là hạ tầng, không phải một pipeline cố định

Nguồn: [Warp Factories overview](https://docs.warp.dev/factories/) (cấp B).
Nguồn: [How Warp Factories work](https://docs.warp.dev/factories/how-factories-work/) (cấp B).

- Warp định vị sản phẩm là "open, flexible infrastructure for building your own software factory", tức là hạ tầng để tự dựng factory, không phải một quy trình làm phần mềm đóng sẵn.
- Một work item là một yêu cầu duy nhất như một issue, một support thread, một PR hoặc một việc lên lịch.
- Work item giữ nguyên danh tính và ngữ cảnh từ intake tới handoff dù có bao nhiêu worker tham gia.
- Luồng mặc định gồm intake, triage, planning, building, reviewing và human handoff.
- Transition có thể bỏ qua triage hoặc planning khi yêu cầu đã đủ rõ và đủ nhỏ.
- Kết quả phải quay lại đúng nơi việc bắt đầu như thread Slack, issue Linear hoặc PR GitHub.
- Handoff chưa phải là xong, và foreman chỉ đánh dấu hoàn tất sau khi có thông báo merge hoặc xác nhận PR đã vào.
- Warp khuyến nghị mỗi factory ôm các repo cùng phát hành với nhau và tách sản phẩm khác nhau thành factory khác nhau.

## Blueprint gồm stage, transition và gate

### Transition văn xuôi do worker điều phối phán xét

Nguồn: [Factory Blueprints](https://docs.warp.dev/factories/blueprints/) (cấp B).
Nguồn: [Defining blueprint stages](https://docs.warp.dev/factories/blueprints/stages/) (cấp B).
Nguồn: [Configuring blueprint transitions](https://docs.warp.dev/factories/blueprints/routes/) (cấp B).
Nguồn: [Adding gates to a blueprint](https://docs.warp.dev/factories/blueprints/gates/) (cấp B).
Nguồn: [Open Factory Spec, blueprints](https://github.com/warpdotdev/open-factory-spec/blob/main/docs/blueprints.md) (cấp B).

- Blueprint nằm trong `factory.yaml` và gồm bốn khái niệm là stage, worker, transition và gate.
- Stage là một đơn vị việc có instructions, inputs và outputs riêng.
- Stage gán cho một worker đã khai báo trong định nghĩa của factory.
- Hai stage khác nhau có thể dùng chung một worker với quy trình khác nhau.
- Transition nối các stage và quyết định việc đi tiếp theo điều kiện nào.
- Điều kiện transition là văn xuôi tham chiếu tới yêu cầu, outputs của stage trước hoặc câu trả lời của gate.
- Worker điều phối đánh giá điều kiện theo thứ tự khai báo và lấy điều kiện khớp đầu tiên.
- Thứ tự khai báo các stage không quyết định thứ tự chạy.
- Nếu không điều kiện nào khớp thì worker hỏi lại quyết định còn thiếu thay vì tự kết thúc.
- Review có findings thì transition đưa việc quay lại implementation trên cùng một PR.
- Review accepted thì transition đưa việc sang end hoặc human handoff.
- Gate dừng stage để chờ câu trả lời của người trước khi việc đi tiếp.
- Gate gồm prompt là câu hỏi, outputs là các câu trả lời chấp nhận được và when là điều kiện mở gate.
- Câu trả lời "changes requested" thỏa gate nhưng chọn transition quay lại sửa plan, không phải duyệt plan.
- Một stage có thể chứa cả một nhóm stage con do worker được gán tự điều phối nội bộ.
- Follow-up tiếp tục stage mà nó liên quan thay vì lặp lại intake từ đầu.
- Sửa definition không điều hướng lại run đang chạy, vì run mới dùng blueprint tại thời điểm run bắt đầu.
- Warp ghi rõ inputs và outputs là chỉ dẫn bằng văn xuôi, không phải schema có kiểu.
- Open Factory Spec mô tả blueprint là workflow graph tùy chọn trong `factory.yaml` gồm stages, semantic transitions và human gates.

## Worker, foreman và harness

### Foreman là agent điều phối giữ hội thoại với người

Nguồn: [Factory Workers](https://docs.warp.dev/factories/factory-agents/) (cấp B).
Nguồn: [Agent harnesses](https://docs.warp.dev/factories/harnesses/) (cấp B).

- Foreman là worker điều phối workflow cấp cao nhất và là đầu mối nói chuyện với người yêu cầu.
- Foreman gom inputs của stage từ yêu cầu và kết quả trước đó rồi tự chạy stage của mình hoặc giao cho worker khác.
- Worker được giao stage thì làm đúng stage đó, báo outputs rồi dừng.
- Hội thoại của worker được giữ lại cho các lần sửa sau trên cùng một work item.
- Factory mới có sẵn ba worker gồm foreman, lifecycle worker ôm triage tới review trong một hội thoại và researcher chỉ trả lời câu hỏi giới hạn không sửa code.
- Triage, planning, implementation và review là trách nhiệm của stage chứ không bắt buộc mỗi việc là một worker riêng.
- Review mặc định do lifecycle worker tự review việc của mình, và Warp khuyên tách worker riêng khi cần review độc lập thật.
- Worker của implementation không bao giờ tự merge.
- Worker review chỉ cho verdict tư vấn và không duyệt hay merge PR.
- Mỗi worker chọn riêng model, harness, runner, secrets và MCP servers.
- Harness khả dụng gồm Warp Agent, Claude Code, Codex và Pi.
- Harness bên thứ ba ở Warp Factories thuộc gói Scale và Enterprise.
- Factory cloud worker không dùng đăng nhập subscription cá nhân của ChatGPT, Claude.ai hay Codex.
- Inference của factory trả bằng model do Warp cung cấp, key đội quản lý hoặc secret xác thực của harness bên thứ ba.

## Định nghĩa factory như code

### Một cây YAML và Markdown có validate trước khi áp dụng

Nguồn: [Factory definition as code](https://docs.warp.dev/factories/factory-as-code/) (cấp B).

- Định nghĩa factory là một cây có version gồm YAML và Markdown với gốc là `factory.yaml`.
- Định dạng của Warp cài đặt Open Factory Spec được cấp phép MIT.
- Cây thư mục gồm `workers/<name>/worker.md`, `automations/`, `runners/`, `routers/`, `benchmarks/`, `scorers/`, `skills/` và `webhooks/`.
- Mỗi worker có đúng một file, trong đó frontmatter cấu hình thực thi và thân Markdown chứa chỉ dẫn dùng chung mọi stage.
- Quy trình riêng của stage như inputs, prompt, outputs, transition và gate nằm trong blueprint chứ không nằm trong worker.
- Skills là quy trình tái dùng được, ví dụ lệnh kiểm tra của repo, và được gắn theo factory hoặc theo từng worker.
- Định nghĩa có thể do Warp lưu trữ hoặc nằm trong repo GitHub của đội.
- Definition lưu trên GitHub chỉ có ở gói Scale và Enterprise, còn gói Start dùng definition do Warp lưu.
- Merge vào nhánh production của repo definition thì cập nhật factory.
- Warp validate cú pháp, trường bắt buộc và quyền truy cập tài nguyên trước khi áp dụng định nghĩa.
- Check `warp/factory-config` chạy trên PR sửa definition trong repo GitHub.
- Repo `warp-factory-examples` có sẵn script validate chạy cục bộ bằng Python 3 và cần internet để gọi dịch vụ validate của Warp.
- Validate chỉ kiểm cấu trúc và tham chiếu chứ không kiểm văn xuôi có phủ hết mọi kết quả hay run có đủ quyền truy cập hay không.
- Blueprint là tùy chọn, nên factory không có blueprint vẫn chạy bằng điều phối của foreman và worker mặc định.
- Schema JSON công khai ở `v1alpha1` phục vụ autocomplete và validate trong editor, và schema này từ chối key lạ.
- Tên stage phải duy nhất trong toàn blueprint và không được chứa dấu `/`.
- Các tên `start`, `end` và `foreman` bị dành riêng cho blueprint.
- `networkPolicy` khai báo ở cấp factory và cấp worker, trong đó deny ở bất kỳ cấp nào cũng thắng allow.
- `credentialStrategy` chọn credential của người thực thi run hoặc của người tạo run.

## Đầu vào và tự động hóa

### Mọi nguồn việc đều hội tụ về automation rồi vào foreman hoặc một stage

Nguồn: [Connect your factory](https://docs.warp.dev/factories/connect-your-factory/) (cấp B).

- Nguồn việc gồm Slack, Microsoft Teams, GitHub, GitLab, Azure DevOps, Linear, Jira, webhook tùy chỉnh, Factory endpoints, Factory MCP, run trực tiếp và lịch chạy.
- Event từ công cụ đã nối vào sẽ khớp với một automation theo filter như repo, kênh hoặc label.
- Automation chọn worker đích hoặc vào thẳng một stage của blueprint qua foreman.
- Yêu cầu trực tiếp đi thẳng tới foreman mà không qua automation.
- Webhook tùy chỉnh nhận JSON từ CI, monitoring hoặc công cụ nội bộ và automation lọc theo payload.
- Factory endpoints cho phép code tự viết gọi `POST /factory/{uid}/runs` để giao việc theo UID của factory.
- Factory MCP cho phép agent coding cục bộ gửi việc lên factory, kéo việc xuống máy và trả lại đúng work item.
- Lịch chạy khai báo bằng cron UTC ngay trong automation và không tự chỉnh theo giờ ban ngày.
- Theo dõi follow-up có thể giới hạn ở người đã bắt đầu run bằng `restrictFollowupsToStarter`.

## Đo lường và cải tiến

### Scorer, benchmark và metrics tạo thành một vòng đo khép kín

Nguồn: [Measure and improve a factory](https://docs.warp.dev/factories/measure-and-improve/) (cấp B).
Nguồn: [Configuring Scorers](https://docs.warp.dev/factories/measure-and-improve/scorers/) (cấp B).
Nguồn: [Benchmarking agent configurations](https://docs.warp.dev/factories/benchmarks/) (cấp B).
Nguồn: [Configuring and reviewing Self-improvement](https://docs.warp.dev/factories/measure-and-improve/self-improvement/) (cấp B).

- Trang Metrics tách số đo thành spend, efficiency, productivity, autonomy và adoption.
- Efficiency gồm chi phí trên một PR đã merge, số PR merge trên mỗi 1.000 USD và giờ agent trên một PR đã merge.
- Productivity gồm PR mở, PR đã ship, PR bị bỏ, thời gian chờ review đầu và cycle time theo từng stage.
- Autonomy đo bằng số lượt chạm của người trên một PR đã merge.
- Các số đo vòng đời PR chỉ tính sau khi nối code host và chỉ là số để so sánh chứ không phải tổng hóa đơn.
- Scorer là một judge dùng LLM để phân loại run đã hoàn tất theo tiêu chí do đội tự viết.
- Scorer chấm được theo worker, theo stage có tên hoặc theo toàn bộ cây task.
- Scorer gán nhãn phân loại kèm điểm và lý luận chứ không cho một điểm số duy nhất tự giải thích.
- Scorer chạy tự động theo sample rate và cũng chấm được từng run theo yêu cầu.
- Benchmark so các cấu hình trên cùng một bộ task đóng băng với cùng tiêu chí chấm.
- Task của benchmark có prompt, correctness criteria và có thể ghim repo ở đúng commit.
- Benchmark so được theo worker, theo một stage dừng tại stage đó hoặc theo toàn bộ task qua entry worker thường.
- Chạy benchmark lặp nhiều lần cho thêm trial và tốn thêm chi phí cho cả trial lẫn scorer.
- Vòng cải tiến được tài liệu khuyên là tạo và kiểm scorer, ghi mốc nền, điều tra failure, benchmark thay đổi rồi mới áp dụng.
- Self-improvement gom các failure lặp lại của scorer thành run tiếp theo và mở PR đề xuất sửa code ứng dụng hoặc chính definition của factory.
- Không đề xuất nào của self-improvement được tự áp dụng mà không qua review của người.
- Mặc định self-improvement khởi động sau 25 failure chưa review của một agent hoặc khi failure cũ nhất đã qua bảy ngày.

## Bảo mật, dữ liệu và gói cước

### Ba ranh giới execution, inference và lưu dữ liệu độc lập nhau

Nguồn: [Factory security](https://docs.warp.dev/factories/security/) (cấp B).
Nguồn: [Zero data retention](https://docs.warp.dev/factories/zero-data-retention/) (cấp B).
Nguồn: [Self-hosting overview](https://docs.warp.dev/factories/self-hosting/) (cấp B).

- Warp giữ control plane gồm điều phối, danh tính, cấu hình, observability, tích hợp, lưu trữ và định tuyến inference.
- Execution plane là sandbox do Warp-hosted hoặc runner tự host chạy checkout, setup, tools và build.
- Self-hosting execution không tự chuyển inference hay dữ liệu run đã lưu sang hạ tầng của đội.
- Transcript, artifact và prompt attachment mặc định nằm trong lưu trữ do Warp quản lý.
- Enterprise cấu hình được self-hosted storage cho từng loại dữ liệu, và loại nào không cấu hình thì vẫn nằm ở Warp.
- Xóa sandbox không xóa lịch sử run đã lưu.
- Provider ZDR tùy thuộc model và tài khoản provider phục vụ inference chứ không tùy thuộc nơi worker chạy lệnh.
- Warp-managed inference áp chính sách ZDR của Warp cho model được hỗ trợ trên mọi gói.
- Dùng tài khoản provider của đội thì phải tự kiểm ZDR với provider cho đúng tài khoản, model và cấu hình.
- Một số tính năng factory dùng model khác model của worker nên tránh model giữ dữ liệu chưa đủ để khẳng định phủ ZDR cho mọi AI request.
- Bốn loại credential tách riêng gồm inference credential, execution secret, xác thực harness và danh tính repo.
- Inference credential chỉ dùng ở biên Warp với provider và không được đưa vào sandbox.
- Execution secret chỉ tới agent nằm trong allowlist theo từng agent.
- Redaction của Warp là lớp chặn sau cùng chứ không thay thế quyền hẹp và xoay vòng credential.
- Tự host chạy qua managed worker `oz-agent-worker` kết nối outbound tới Warp nên không cần mở cổng inbound.
- Backend tự host gồm Docker, Kubernetes, Direct, Command và One-shot Direct.
- Tự host yêu cầu gói Enterprise.
- Direct backend dùng chung hệ điều hành và kernel với host nên cô lập phụ thuộc vào backend.
- Network policy của Kubernetes backend chưa hỗ trợ và không nên dựa vào đó để chặn pod.

## Đối chiếu với Fanplay Studio

Mục này là tổng hợp của lượt nghiên cứu và không phải bằng chứng.

| Khía cạnh | Warp Factories | Fanplay hiện hành và ADR-001 |
| --- | --- | --- |
| Nơi giữ quy trình | `factory.yaml` cùng cây `workers/` và `skills/` | Charter trong `bots/`, quy trình trong `skills/` và máy trạng thái bằng code trong `tools/factory/` |
| Điều phối | Foreman là agent đọc transition văn xuôi và giữ hội thoại | ADR-001 chọn code tất định trên GitHub Actions, mỗi issue một runner dùng một lần |
| Trạng thái | Work item và run nằm trong web app của Warp | Trạng thái nằm ở GitHub, file trong repo và JSON của từng phase |
| Review | Một worker review, mặc định có thể tự review việc của mình | Reviewer là bot riêng khác họ model và là cổng APPROVED trên GitHub |
| Gate người | Gate trong blueprint chờ trả lời trong hội thoại với foreman | Người duyệt `BRIEF.md`, PR phát hành và các leo thang `ESCALATE_HUMAN` trên GitHub |
| Agent và model | Chọn theo worker giữa Warp Agent, Claude Code, Codex và Pi | Builder khóa Command Code với DeepSeek, Chief và Reviewer giữ model riêng trên VPS |
| Chạy ở đâu | Sandbox của Warp hoặc worker tự host ở gói Enterprise | VPS cố định đang chạy, khung blueprint mới chạy trên GitHub Actions |
| Đo | Metrics theo PR, scorer theo stage và benchmark trên task đóng băng | `pnpm factory report` đo thời gian và token theo game, còn phút người và lỗi lọt chưa đo được |
| Cổng cứng | Branch protection và quyền repo do đội tự giữ ngoài factory | CI `check`, `policy`, Ruleset và CODEOWNERS là cổng trên server của repo |

- Warp và Fanplay gặp nhau ở nguyên tắc luật chỉ là luật cứng khi có cổng thi hành, vì cả hai đều nói gate và review của agent không thay quyền repo và branch protection.
- Warp và [khung blueprint đang dựng](blueprint-technical-decisions.md) gặp nhau ở việc ngăn agent nắm credential rồi tự commit, verify và mở PR.
- Warp khác [khung blueprint đang dựng](blueprint-technical-decisions.md) ở chỗ điều phối của Warp là văn xuôi do LLM phán xét, còn khung của Fanplay cố tình để YAML chỉ là vỏ kích hoạt và code TypeScript làm máy trạng thái.
- Warp mạnh hơn Fanplay ở vòng đo, vì benchmark của Warp chạy cùng task đóng băng trên nhiều cấu hình ngay trong sản phẩm.
- Fanplay mạnh hơn Warp ở kiểm chứng tất định của game, vì `verify` khóa bản build bằng `distHash` trên đúng SHA và contract E2E đóng băng nằm ngoài tầm sửa của Builder.
- Warp không có khái niệm tương đương `distHash` hay cổng `policy` khóa file contract trong tài liệu đã đọc.
- Warp không nêu cơ chế ngăn agent sửa test nghiệm thu của chính mình ngoài việc tách worker review và scorer đọc lại run.

## Đánh giá điểm mạnh và điểm yếu của Warp

### Điểm mạnh

- Blueprint tách rõ bốn nơi dễ nhầm là quy trình của stage, chỉ dẫn chung của worker, thủ tục tái dùng trong skill và nơi chạy của runner.
- Work item giữ cùng một danh tính xuyên suốt intake tới handoff nên nguồn việc ban đầu không bị mất khi nhiều worker thay phiên.
- Gate là đối tượng tường minh trong definition nên điểm dừng chờ người đọc được bằng mắt trước khi chạy.
- Definition đi qua validate và PR check trước khi áp dụng nên sai cấu hình lộ sớm thay vì lộ giữa run.
- Benchmark có sẵn trong sản phẩm giải quyết đúng bài toán so hai cấu hình trên cùng một bộ việc mà [Q-001 (đo factory)](../answers.md#q-001-đo-factory) còn đang mở.
- Scorer theo stage cho phép đo từng mắt xích thay vì chỉ đo kết quả cuối của cả một PR.
- Tự host giữ checkout và lệnh chạy trong hạ tầng của đội mà không cần mở cổng inbound vào worker.

### Điểm yếu và rủi ro

- Transition văn xuôi phụ thuộc phán xét của LLM nên cùng một blueprint có thể đi hai đường khác nhau trên hai run có cùng outputs.
- Validate chỉ bắt lỗi cấu trúc và tham chiếu nên không bắt được chỗ văn xuôi để hở một kết quả review hoặc gate thiếu một nhánh trả lời.
- Inputs và outputs không có schema có kiểu nên một stage yếu có thể trả bản tóm tắt thiếu PR, thiếu head SHA hoặc thiếu kết quả kiểm chứng mà stage sau vẫn chạy tiếp.
- Foreman là một agent dài hạn giữ hội thoại nên chất lượng điều phối phụ thuộc vào một prompt và một ngữ cảnh dài có thể tự trôi theo thời gian.
- Lifecycle worker mặc định tự review việc của mình nên tách review độc lập vẫn là việc đội tự cấu hình chứ không phải mặc định an toàn.
- Definition lưu trên GitHub và harness bên thứ ba nằm sau cổng gói Scale và Enterprise.
- Tự host nằm sau cổng gói Enterprise và vẫn để transcript cùng artifact ở Warp nếu không cấu hình lưu trữ riêng.
- Chi phí thật gồm inference, compute và phí nền tảng, trong khi số tiền trên Metrics được Warp ghi rõ là để so sánh chứ không phải hóa đơn.
- Schema đang ở `v1alpha1` nên định dạng vẫn có thể đổi khi đặc tả còn non.
- Tài liệu không cho thấy cơ chế khóa file test như `readiness.allow.json` hay bằng chứng SHA đã verify tương đương với cổng của Fanplay.

## Đề xuất cho Fanplay

Mục này là tổng hợp của lượt nghiên cứu và không phải bằng chứng.

- Giữ [ADR-001](../decisions/adr-001-blueprint-github-actions.md) và không thay điều phối tất định bằng foreman của Warp, vì điểm yếu gốc của Fanplay là phút đứng im do bàn giao qua chat, còn foreman của Warp vẫn là một agent giữ hội thoại ở trung tâm.
- Mượn hợp đồng inputs và outputs theo stage của Warp vào prompt của từng nút trong `tools/factory/src/blueprint.ts`, buộc mỗi nút trả PR, head SHA, file đã đổi và kết quả kiểm chứng.
- Mượn gate tường minh của Warp cho đúng hai điểm của Fanplay gồm duyệt plan trước khi làm và hỏi người khi thiếu quyết định, với transition riêng cho duyệt và cho yêu cầu sửa.
- Mượn validate definition ở PR bằng cách cho `pnpm factory docs-check` hoặc `pr-policy` kiểm các file blueprint một khi blueprint thành file khai báo thay vì chỉ là code.
- Mượn benchmark trên bộ việc đóng băng của Warp cho [Q-001 (đo factory)](../answers.md#q-001-đo-factory), và coi mỗi cấu hình là một nhánh definition để chạy cùng tập issue lấy từ lỗi thật.
- Mượn scorer theo stage như một lớp đo bổ sung sau khi đã có cổng tất định, và không dùng scorer LLM thay cho `verify` hay CI `check`.
- Mượn cách Warp tính chi phí trên một PR đã merge và số lượt chạm của người trên một PR đã merge vì hai số này gần với phút người mà Fanplay chưa đo được.
- Chưa mua Warp Factories cho luồng chính, vì definition trên GitHub, harness bên thứ ba và tự host đều nằm sau gói cao hơn trong khi repo đã có GitHub Actions và VPS tự chủ.
- Chỉ mở thử Warp khi một câu hỏi cụ thể cần trả lời bằng chạy thật, ví dụ chi phí và chất lượng của foreman trên cùng một issue so với khung blueprint hiện tại.
- Nếu mở thử thì thử trên một repo dùng một lần, một issue đủ nhỏ và một gate plan-review, rồi đo cùng số đo của `pnpm factory report` để không đổi thước giữa hai lần chạy.

## Còn chưa kiểm được

- Lượt này chưa tạo factory thật trên Warp nên mọi kết luận về chi phí, độ ổn định của transition văn xuôi và chất lượng scorer đều dừng ở tài liệu cấp B.
- Lượt này chưa đọc trang giá đầy đủ của Warp Factories nên chưa chốt được mức phí của từng gói theo số người dùng và theo lượng run.
- Lượt này chưa đọc hết các trang con về từng integration, runner và harness nên các chi tiết vận hành sâu của Slack, GitHub App và Kubernetes backend vẫn còn mở.
- Lượt này chưa kiểm chứng Open Factory Spec ngoài phạm vi ngoài Warp, nên chưa biết có runtime độc lập nào chạy được cùng định dạng ngoài hạ tầng của Warp hay không.
