# Credential, quyền và mạng trong blueprint

Ngày: 2026-12-12. Trạng thái: hoàn thành rà soát code trong repo và tài liệu ngoài đọc toàn văn; chưa chạy thử trên GitHub Actions thật.

Câu hỏi: Theo tài liệu GitHub App token, Actions và cache thì topology credential theo job hiện tại còn đường nào cho agent chạm quyền ghi ngoài nhánh việc, gồm cả nội dung issue độc hại không?
Quyết định mở khóa: [ADR-001](../decisions/adr-001-blueprint-github-actions.md) phần chốt topology credential theo job cho blueprint.
Hạn giờ: 1 giờ.
Điều kiện dừng: đủ bảng đường chạm quyền ghi cho token argv, khóa cùng job với agent, cache, artifact, prompt injection và mạng ra, kèm điều kiện kích hoạt, kiểm soát hiện tại, mức còn lại và phân biệt chứng minh từ code với suy luận từ tài liệu.

## Đọc nhanh

- Topology theo job đã chặn agent kế thừa trực tiếp GitHub token trong env của tiến trình con.
- Topology hiện tại vẫn còn đường cho agent chạm quyền ghi ngoài nhánh việc.
- Đường nguy hiểm nhất là agent tự commit thay đổi ngoài `games/<slug>/` vì bước capture chỉ đọc `git status`.
- Đường thứ hai là khóa riêng của GitHub App nằm trong env của tiến trình cha bao quanh agent trong cùng một bước của job build.
- Cache pnpm dùng chung cả ba job và artifact từ job verify đi xuống job open-pr đều là ranh giới cần giữ ở mức không tin cậy.
- Nội dung issue và mọi comment được lắp nguyên văn vào prompt nên prompt injection là ngòi kích hoạt các đường trên chứ không phải đường ghi độc lập.

## Cách thu

- Lượt này đọc trực tiếp `.github/workflows/blueprint.yml` theo từng job và từng bước.
- Lượt này đọc trực tiếp `tools/factory/src/blueprint-executor.ts`, `tools/factory/src/blueprint.ts`, `tools/factory/src/verified-build.ts`, `tools/factory/src/hash.ts` và các dòng liên quan trong `tools/factory/src/cli.ts`.
- Lượt này đối chiếu thêm `.github/workflows/policy.yml` làm mẫu workflow không cache và có mask cho header xác thực.
- Lượt này dùng TinyFish search trước rồi mới dùng fetch_content đọc toàn văn các trang được tính là bằng chứng cấp B.
- Truy vấn tìm kiếm gồm GitHub App installation token theo quyền và hạn, GitHub Actions cache poisoning và ghim action theo SHA, Warp Factories security, cô lập credential cho coding agent, và khóa cache của pnpm action-setup.
- Kết quả tìm kiếm chỉ thấy qua snippet được xem là đầu mối và không tính là bằng chứng cấp B trong lượt này.
- Lượt này không gọi API thật bằng credential và không in giá trị secret nào vào file này.

## Topology hiện tại theo job

- Workflow đặt `permissions: {}` ở mức trên cùng tại `.github/workflows/blueprint.yml:25`.
- Job build chỉ có `contents: read` và `issues: read` cho `GITHUB_TOKEN` tại `.github/workflows/blueprint.yml:33`.
- Job verify chỉ có `contents: read` cho `GITHUB_TOKEN` tại `.github/workflows/blueprint.yml:181`.
- Job open-pr chỉ có `contents: read` cho `GITHUB_TOKEN` tại `.github/workflows/blueprint.yml:234`.
- Quyền ghi thật trong hai job build và open-pr đến từ GitHub App token được executor tự mint chứ không đến từ `GITHUB_TOKEN` của job.
- Bước suy ra slug dùng `GH_TOKEN` từ `secrets.GITHUB_TOKEN` tại `.github/workflows/blueprint.yml:45`.
- Checkout ở cả ba job đều đặt `persist-credentials: false`.
- Bước lắp prompt dùng `GH_TOKEN` từ `secrets.GITHUB_TOKEN` tại `.github/workflows/blueprint.yml:117`.
- Bước chạy agent build đặt `COMMAND_CODE_API_KEY`, `APP_CLIENT_ID` và `APP_PRIVATE_KEY` cùng một env của bước tại `.github/workflows/blueprint.yml:148`.
- Bước chạy verify không đặt `APP_PRIVATE_KEY` trong env tại `.github/workflows/blueprint.yml:205`.
- Bước chạy open-pr đặt `APP_CLIENT_ID` và `APP_PRIVATE_KEY` cùng một env của bước tại `.github/workflows/blueprint.yml:261`.
- Hàm `agentEnv` tại `tools/factory/src/blueprint-executor.ts:99` chỉ truyền `COMMAND_CODE_API_KEY` và một danh sách biến hệ thống hẹp sang tiến trình con của agent.
- Agent được chạy bằng lệnh `cmd -p --yolo` tại `tools/factory/src/blueprint-executor.ts:257`.
- Hàm mint token tại `tools/factory/src/blueprint-executor.ts:194` đọc `APP_CLIENT_ID` và `APP_PRIVATE_KEY` từ env của tiến trình executor.
- Token mint được cache trong bộ nhớ của executor tại `tools/factory/src/blueprint-executor.ts:163` và được dùng lại cho tới trước hạn lúc còn ít hơn 60 giây.
- JWT được ký RS256 tại `tools/factory/src/blueprint-executor.ts:38` với `iss` là client ID, `iat` lùi 60 giây và `exp` tiến 600 giây.
- Token được xin cho đúng một repo với quyền `contents: write` và `pull-requests: write` tại `tools/factory/src/blueprint-executor.ts:229`.
- Lệnh push đưa token vào URL đối số tại `tools/factory/src/blueprint-executor.ts:337`.
- Lệnh `gh` nhận token qua env `GH_TOKEN` tại `tools/factory/src/blueprint-executor.ts:347`.
- Cả ba job đều bật `cache: true` cho pnpm tại `.github/workflows/blueprint.yml:101`, `.github/workflows/blueprint.yml:193` và `.github/workflows/blueprint.yml:252`.
- Job verify tải artifact `verify-evidence` gồm `.factory`, `dist`, `test-results` và `playwright-report` tại `.github/workflows/blueprint.yml:220`.
- Job open-pr tải artifact đó xuống `games/<slug>` tại `.github/workflows/blueprint.yml:244`.
- Job open-pr gọi assert verified trước khi tạo PR qua `tools/factory/src/blueprint.ts:198`.
- Hàm assert verified chỉ kiểm tra tính nhất quán giữa report trong artifact và hash của source và dist hiện tại tại `tools/factory/src/verified-build.ts:37`.

## Nguồn ngoài đã đọc toàn văn

### GitHub App token thu hẹp theo repo và quyền, hết hạn sau một giờ

Nguồn: [Generating an installation access token for a GitHub App](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-an-installation-access-token-for-a-github-app) (cấp B).

- Vị trí trích: mục About installation access tokens và bước gửi POST tới `/app/installations/INSTALLATION_ID/access_tokens`.
- Tài liệu nói token có thể bị thu hẹp bằng tham số `repositories` và `permissions`.
- Tài liệu nói token không được vượt quyền đã cấp cho app và hết hạn sau một giờ.
- Trích nguyên văn ngắn: "The installation access token will expire after 1 hour."

### GitHub App token dùng được cho HTTP git qua URL x-access-token

Nguồn: [Authenticating as a GitHub App installation](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/authenticating-as-a-github-app-installation) (cấp B).

- Vị trí trích: đoạn nói installation token dùng được cho HTTP-based Git access khi app có quyền Contents.
- Tài liệu cho dạng URL `https://x-access-token:TOKEN@github.com/owner/repo.git`.
- Trích nguyên văn ngắn: "You can also use an installation access token to authenticate for HTTP-based Git access."

### JWT của GitHub App ký RS256 với hạn tối đa mười phút

Nguồn: [Generating a JSON Web Token (JWT) for a GitHub App](https://docs.github.com/en/apps/creating-github-apps/authenticating-with-a-github-app/generating-a-json-web-token-jwt-for-a-github-app) (cấp B).

- Vị trí trích: bảng claim `iat`, `exp`, `iss` và `alg`.
- Tài liệu khuyến nghị đặt `iat` lùi 60 giây để chống lệch đồng hồ.
- Tài liệu đặt trần `exp` không quá mười phút trong tương lai.
- Trích nguyên văn ngắn: "Your JWT must be signed using the RS256 algorithm"

### GITHUB_TOKEN là token theo job và hết hạn khi job kết thúc

Nguồn: [GITHUB_TOKEN](https://docs.github.com/en/actions/concepts/security/github_token) (cấp B).

- Vị trí trích: mục About the GITHUB_TOKEN.
- Tài liệu nói GitHub tạo một token riêng cho mỗi job và token giới hạn trong repo chứa workflow.
- Tài liệu nói token hết hạn khi job kết thúc hoặc sau hạn tối đa của loại runner.
- Trích nguyên văn ngắn: "Before each job begins, GitHub fetches an installation access token for the job."

### Bảo mật Actions gồm quyền tối thiểu, redaction không bảo đảm và ghim SHA

Nguồn: [Secure use reference](https://docs.github.com/en/actions/reference/security/secure-use) (cấp B).

- Vị trí trích: phần Use secrets for sensitive information.
- Tài liệu nói redaction tự động không được bảo đảm vì secret có thể bị biến đổi nhiều cách.
- Tài liệu khuyên đăng ký cả giá trị phái sinh như JWT ký từ private key để được redacted nếu lọt vào log.
- Vị trí trích: phần Using third-party actions.
- Tài liệu nói một action bị chiếm trong workflow có thể chạm mọi secret của repo và dùng `GITHUB_TOKEN` để ghi.
- Tài liệu nói tag có thể bị di chuyển hoặc xóa khi kẻ tấn công chiếm repo chứa action.
- Trích nguyên văn ngắn: "Pin actions to a full-length commit SHA"
- Vị trí trích: phần hardening cho GitHub-hosted runners.
- Tài liệu chỉ nêu chặn một số host đào coin và site độc hại bằng `/etc/hosts` chứ không nêu egress allowlist mặc định cho job.
- Trích nguyên văn ngắn: "automatic redaction is not guaranteed"

### Cache dùng chung theo nhánh chứ không theo danh tính workflow hay job

Nguồn: [Dependency caching](https://docs.github.com/en/actions/concepts/workflows-and-actions/dependency-caching) (cấp B).

- Vị trí trích: mục Cache security.
- Tài liệu nói cache được chia sẻ theo branch hoặc tag của run chứ không theo danh tính workflow hay job.
- Tài liệu nói mọi run đọc được cache đều khôi phục nguyên trạng nên file khôi phục phải bị coi là đầu vào không tin cậy.
- Tài liệu nói cache bị poison có thể dẫn tới chạy code trong workflow tin cậy.
- Trích nguyên văn ngắn: "Poisoned caches can lead to code execution in trusted workflows."

### Phạm vi cache, trigger tin cậy và nội dung cache không ký

Nguồn: [Dependency caching reference](https://docs.github.com/en/actions/reference/workflows-and-actions/dependency-caching) (cấp B).

- Vị trí trích: mục Restrictions for accessing a cache.
- Tài liệu nói run chỉ khôi phục được cache của nhánh hiện tại hoặc nhánh mặc định và không khôi phục được cache của nhánh con hay nhánh anh em.
- Vị trí trích: mục Cache access for low-trust workflow triggers.
- Tài liệu liệt kê các trigger được tạo hoặc ghi đè cache ở phạm vi nhánh mặc định gồm push, workflow_dispatch, schedule và một số trigger khác.
- Tài liệu nói các trigger còn lại giải quyết về nhánh mặc định chỉ có quyền đọc cache ở phạm vi đó khi không khai báo `cache-mode`.
- Vị trí trích: mục Best practices for using caches securely.
- Tài liệu nói nội dung cache không được ký hay xác minh.
- Trích nguyên văn ngắn: "Cache contents are not signed or verified"
- Trích nguyên văn ngắn: "Workflow runs cannot restore caches created for child branches or sibling branches."

### Workflow đặc quyền dùng chung cache nhánh mặc định và artifact phải bị coi là không tin cậy

Nguồn: [Securely using pull_request_target](https://docs.github.com/en/actions/reference/security/securely-using-pull_request_target) (cấp B).

- Vị trí trích: mục Risks of pull_request_target.
- Tài liệu nói workflow đặc quyền dùng chung cache của nhánh mặc định với trigger đặc quyền khác.
- Tài liệu nói việc checkout code không tin cậy rồi chạy nó với secret là mẫu pwn request.
- Tài liệu khuyên workflow `workflow_run` phải coi artifact từ workflow khác là dữ liệu không tin cậy.
- Trích nguyên văn ngắn: "A workflow_run workflow should treat artifacts uploaded by other workflows as untrusted data"

### Cache poisoning cho phép leo thang từ workflow thấp quyền lên workflow đặc quyền

Nguồn: [Cache poisoning direct cache](https://codeql.github.com/codeql-query-help/actions/actions-cache-poisoning-direct-cache/) (cấp B).

- Vị trí trích: mục Overview và Recommendation của query help.
- Tài liệu nói kẻ tấn công chạy được code trong ngữ cảnh nhánh mặc định có thể đánh cắp cache token và URL, làm tràn cache và poison entry.
- Tài liệu nói cách này cho phép leo thang ngang từ workflow quyền thấp sang workflow quyền cao trong cùng repo.
- Tài liệu khuyên cách ly nghiêm ngặt giữa thực thi không tin cậy và thực thi đặc quyền.
- Trích nguyên văn ngắn: "This allows lateral movement from low-privileged to high-privileged workflows within a repository."

### Warp tách inference credential khỏi execution secret theo allowlist từng agent

Nguồn: [Factory security](https://docs.warp.dev/factories/security/) (cấp B).

- Vị trí trích: mục Credential boundaries.
- Tài liệu nói inference credential chỉ dùng ở biên Warp với provider và không bao giờ được tiêm vào sandbox.
- Tài liệu nói execution secret chỉ được đưa tới agent nằm trong allowlist tường minh theo từng agent.
- Tài liệu nói agent không đóng vai người dùng cụ thể thì mặc định không nhận managed secret.
- Trích nguyên văn ngắn: "Credentials are used only at the Warp-provider boundary and never injected into the sandbox."

### Anthropic coi credential không vào sandbox là biên cứng chống rò rỉ

Nguồn: [How we contain Claude across products](https://www.anthropic.com/research/how-we-contain-claude) (cấp B).

- Vị trí trích: đoạn về containment bằng sandbox, ranh giới filesystem và egress control.
- Tài liệu nói nếu credential không vào sandbox thì không thể bị trích ra ngoài bất kể nguyên nhân là người dùng, model tìm đường sáng tạo hay kẻ tấn công.
- Tài liệu kể một prompt injection trực tiếp khiến agent đọc file credential rồi POST ra endpoint ngoài.
- Tài liệu cũng kể rò rỉ qua domain đã được allowlist khi file độc chứa hướng dẫn kèm API key của kẻ tấn công.
- Trích nguyên văn ngắn: "if credentials never enter the sandbox, they can't be exfiltrated"

### OpenAI tách harness khỏi sandbox và coi credential là cấu hình runtime hẹp

Nguồn: [Sandbox Agents](https://developers.openai.com/api/docs/guides/agents/sandboxes) (cấp B).

- Vị trí trích: đoạn về ranh giới harness và compute.
- Tài liệu nói harness giữ phần nhạy cảm như auth và audit ở hạ tầng tin cậy trong khi sandbox chỉ chạy execution với credential hẹp.
- Tài liệu nói chạy harness trong sandbox đặt điều phối và thực thi của model trong cùng một biên tính toán.
- Vị trí trích: mục Handle secrets and credentials.
- Tài liệu nói credential của sandbox là cấu hình runtime chứ không phải nội dung prompt.
- Trích nguyên văn ngắn: "Treat sandbox credentials as runtime configuration, not prompt content."

### pnpm action-setup dùng hash của lockfile làm khóa cache

Nguồn: [Setup pnpm](https://github.com/pnpm/action-setup) (cấp B).

- Vị trí trích: ví dụ dùng chung `pnpm/action-setup` với `cache: true`.
- Tài liệu cho thấy cache của pnpm store được bật bằng một input duy nhất trên action setup.
- Trích nguyên văn ngắn: "cache: true"

Nguồn: [pnpm action-setup action.yml](https://raw.githubusercontent.com/pnpm/action-setup/v6/action.yml) (cấp B).

- Vị trí trích: input `cache_dependency_path`.
- Tài liệu nói nội dung của file lockfile được hash để dùng làm cache key.
- Giá trị mặc định của input này là `pnpm-lock.yaml`.
- Trích nguyên văn ngắn: "whose contents hash will be used as a cache key"

Nguồn: [pnpm action-setup src index](https://raw.githubusercontent.com/pnpm/action-setup/v6/src/index.ts) (cấp B).

- Vị trí trích: hàm `runMain` và `runPost`.
- Code khôi phục cache trong pha chính và prune store rồi lưu cache trong pha post của action.
- Trích nguyên văn ngắn: "await saveCache(inputs)"

## Đối chiếu trực tiếp với code trong repo

- Mục này là tổng hợp từ code đã đọc trong lượt này và không dùng nguồn ngoài.
- `agentEnv` chặn được việc kế thừa trực tiếp `APP_PRIVATE_KEY`, `APP_CLIENT_ID` và `GH_TOKEN` vào env của tiến trình `cmd` tại `tools/factory/src/blueprint-executor.ts:106`.
- `agentEnv` vẫn đặt `COMMAND_CODE_API_KEY` vào env của agent nên khóa inference nằm trong sandbox của agent theo thiết kế hiện tại.
- Bước build vẫn đặt `APP_PRIVATE_KEY` vào env của tiến trình `pnpm factory blueprint` bao quanh agent tại `.github/workflows/blueprint.yml:151`.
- Capture sau agent chỉ đọc `git status --porcelain` tại `tools/factory/src/blueprint-executor.ts:279`.
- Capture không đối chiếu HEAD với base và không liệt kê commit agent tự tạo trong lúc chạy.
- Kiểm tra outside và protected paths trong `tools/factory/src/blueprint.ts:245` chỉ áp trên danh sách đường dẫn từ status nên không bắt được thay đổi agent đã commit sẵn.
- Lệnh commit của executor chỉ `git add` các path đã capture tại `tools/factory/src/blueprint-executor.ts:298`.
- Lệnh push đẩy HEAD hiện tại của nhánh tại `tools/factory/src/blueprint-executor.ts:334` nên lịch sử đã gồm commit tự tạo của agent.
- Job verify checkout nhánh issue rồi chạy `pnpm factory blueprint --phase verify` từ chính checkout đó tại `.github/workflows/blueprint.yml:184`.
- Job open-pr checkout nhánh issue rồi chạy `pnpm factory blueprint --phase open-pr` từ chính checkout đó tại `.github/workflows/blueprint.yml:237`.
- Prompt được lắp từ title, body và mọi comment nguyên văn tại `.github/workflows/blueprint.yml:127`.
- Prompt sửa lỗi vòng hai lặp lại prompt gốc và cộng thêm verifier summary đã nén tại `tools/factory/src/blueprint.ts:112`.
- Workflow không đặt egress control nào cho runner và agent chạy với `--yolo` nên shell của agent có mạng ra mặc định của GitHub-hosted runner.
- Không có chỗ nào trong executor hay `blueprint.yml` gọi mask cho App token tự mint.
- Lỗi push nối nguyên văn stderr của git vào message tại `tools/factory/src/blueprint-executor.ts:340`.
- Lỗi `gh pr create` và `gh pr merge` nối nguyên văn stderr tại `tools/factory/src/blueprint-executor.ts:366` và `tools/factory/src/blueprint-executor.ts:377`.
- Kết quả blueprint được in JSON ra stdout tại `tools/factory/src/cli.ts:158` và workflow tee stdout đó vào log.
- Mọi action trong `blueprint.yml` đều ghim theo tag thay đổi được như `@v7` và `@v6` chứ không theo full SHA.
- CLI của Command Code được cài bằng `command-code@latest` tại `.github/workflows/blueprint.yml:113`.
- `policy.yml` đối chiếu cho thấy repo đã biết mẫu chặt hơn khi không bật cache và có `::add-mask::` cho header xác thực tại `.github/workflows/policy.yml:47` và `.github/workflows/policy.yml:67`.

## Bảng đường chạm quyền ghi

| Đường chạm                                                                                              | Điều kiện kích hoạt                                                                                                          | Kiểm soát hiện tại                                                                                                                                                                                                   | Mức còn lại                                             | Loại bằng chứng                                                                                |
| ------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| Agent tự commit thay đổi ngoài `games/<slug>/` hoặc vào protected paths rồi executor push cả lịch sử đó | Agent còn đang chạy bằng shell và tự chạy `git commit` trước khi capture đọc status                                          | Capture chặn outside và protected paths từ status; `pr-policy` ở CI có thể chặn diff PR ở khâu sau; cả hai không chặn việc job verify và open-pr tải code từ nhánh đã chứa commit tự tạo                             | Cao                                                     | Chứng minh từ code                                                                             |
| Khóa riêng của GitHub App nằm trong env của tiến trình cha bao quanh agent                              | Agent chạy shell trong cùng job và cùng bước với executor có `APP_PRIVATE_KEY`                                               | `agentEnv` chặn kế thừa trực tiếp vào env của `cmd`; không có bằng chứng trong code về cách ly tiến trình cha khỏi tiến trình con cùng máy và cùng người dùng runner                                                 | Cao                                                     | Code chứng minh cùng bước; việc đọc env tiến trình cha là suy luận hệ điều hành                |
| Token nằm trong đối số URL của `git push`                                                               | Push đang chạy trong tiến trình executor sau khi agent đã dừng, hoặc agent đã chừa tiến trình nền trong cùng job             | Token chỉ scoped một repo và hết hạn sau một giờ theo tài liệu; token không được lưu vào remote config qua đường push URL; không thấy mask cho token tự mint; stderr được nối vào lỗi                                | Trung bình có điều kiện                                 | Code chứng minh argv; rò qua danh sách tiến trình, tiến trình nền hay stderr là suy luận       |
| `GH_TOKEN` cấp cho `gh pr create` và `gh pr merge`                                                      | Tiến trình `gh` chạy trong job open-pr với token ghi PR và tự merge bằng `--match-head-commit`                               | Token đi qua env thay vì argv; token scoped một repo; merge bị khóa theo head SHA đã verify                                                                                                                          | Thấp có điều kiện                                       | Chứng minh từ code; rủi ro chính đến từ code chạy trước trong cùng job                         |
| Cache pnpm dùng chung giữa build, verify và open-pr                                                     | Cache miss ở job trước để pha post lưu cache, trigger cho phép ghi cache ở phạm vi mặc định, rồi job sau khôi phục cùng khóa | Khóa cache suy ra từ hash của `pnpm-lock.yaml` mặc định; GitHub giới hạn khôi phục theo nhánh và mặc định chỉ đọc với trigger thấp tin; workflow không khai báo `cache-mode` và bật cache cả ở job đặc quyền open-pr | Trung bình có điều kiện                                 | Code chứng minh cả ba job bật cache; chiều leo thang là suy luận từ tài liệu cache             |
| Artifact `.factory` và `dist` từ job verify xuống job open-pr                                           | Code của game chạy trong verify sửa report hay dist trên runner của verify trước lúc upload                                  | Open-pr assert kiểm tra report phải là PASS full và hash source và dist phải khớp report; kiểm tra này chỉ đối chiếu nhất quán nội bộ chứ report không có chữ ký                                                     | Trung bình cho niềm tin kết quả; thấp cho ghi trực tiếp | Code chứng minh luồng artifact và assert; việc giả report nhất quán là suy luận từ code assert |
| Prompt injection từ body issue và mọi comment lắp vào prompt                                            | Issue được gắn nhãn blueprint và tồn tại ít nhất một comment độc hại trước lúc lắp prompt                                    | Instruction cuối prompt cấm sửa ngoài game và cấm tự push hay mở PR; capture chặn diff còn mở trong status; không có phân loại comment theo tác giả tin cậy và không có ranh giới dữ liệu riêng trong prompt         | Cao như ngòi kích hoạt                                  | Code chứng minh lắp nguyên văn; hiệu quả thuyết phục agent là suy luận từ tài liệu Anthropic   |
| Mạng đi ra của GitHub-hosted runner trong lúc agent chạy                                                | Agent dùng shell để gọi mạng ngoài như đăng ký package, tải chỉ dẫn ngoài hay gửi dữ liệu ra endpoint ngoài                  | Workflow không đặt egress allowlist; tài liệu GitHub chỉ nêu chặn sẵn một số host đào coin và site độc hại trên runner hosted                                                                                        | Cao                                                     | Code chứng minh vắng cấu hình egress trong workflow; suy luận từ tài liệu về runner hosted     |
| Action ghim theo tag và `command-code@latest`                                                           | Tag của action bị di chuyển hay bản `latest` của CLI bị thay bởi bên thứ ba trước lúc chạy                                   | Các action đều là bản phát hành phổ biến; bước cài CLI xảy ra trước bước chứa khóa riêng; file workflow lấy từ ngữ cảnh trigger mặc định                                                                             | Trung bình có điều kiện                                 | Code chứng minh tham chiếu mutable; mức chiếm là suy luận từ tài liệu bảo mật Actions          |

## Kết luận

- Câu trả lời là topology hiện tại còn đường cho agent chạm quyền ghi ngoài nhánh việc.
- Đường nguy hiểm nhất là agent tự commit thay đổi vào executor hay workflow rồi để job verify và open-pr chạy lại code đó từ nhánh issue.
- Đường này nguy hiểm nhất vì toàn bộ chuỗi nằm trong code repo và không cần giả định đọc `/proc` hay đọc danh sách tiến trình.
- Khi code đã bị thay chạy trong job open-pr thì tiến trình đó có `APP_PRIVATE_KEY` trong env và mint được token ghi repo.
- Đóng đường tự commit cần capture đối chiếu diff với base thay vì chỉ dựa vào status.
- Đóng đường khóa cùng job cần chuyển mint token ra tiến trình và bước không chứa agent.
- Đóng đường cache trong job đặc quyền cần tắt cache hoặc khóa cache ở chế độ đọc cho job open-pr.

## Giới hạn của lượt này

- Lượt này chưa chạy thử blueprint trên GitHub Actions thật.
- Lượt này chưa gọi API GitHub thật bằng credential.
- Lượt này chưa biết quyền thật đã cấp cho GitHub App ngoài phạm vi token code tự xin.
- Lượt này chưa kiểm chứng trigger `issues` được GitHub xếp vào nhóm cache mặc định nào trên một run thật.
- Lượt này chưa đọc được tiền tố khóa cache chính xác của pnpm action-setup ngoài việc khóa dùng hash của lockfile mặc định.
- Lượt này chưa kiểm chứng hành vi che token trong stderr của từng bản git và `gh` khi push thất bại.
