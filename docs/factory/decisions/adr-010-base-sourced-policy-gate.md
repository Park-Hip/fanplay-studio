# ADR-010: Cổng chính sách chạy từ code của nhánh đích

- **Trạng thái:** Proposed (chờ người vận hành chốt)
- **Ngày:** 09/12/2026
- **Phạm vi:** `.github/workflows/policy.yml`, `.github/workflows/ci.yml`, `.github/CODEOWNERS`, `tools/factory/src/pr-policy.ts`, `tools/factory/src/pr-policy-git.ts`, `deploy/github/`
- **Liên quan:** [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) · [ADR-006](adr-006-engine-agnostic-gates-and-single-source-instructions.md) · [P-017](../practices/p-017-base-sourced-gates.md) · [P-016](../practices/p-016-no-write-credentials-in-agent-shell.md) · [Q-004](../research/questions.md) · F-045, F-046 trong [kiểm toán độ tin cậy agent](../research/studies/2026-12-09-agent-reliability-audit/findings.md)

## Bối cảnh

- [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) đưa `pr-policy` vào job `check` của `ci.yml`, chạy bằng sự kiện `pull_request`.
  Sự kiện này checkout code của PR, nên `pnpm factory pr-policy` chạy từ chính bản mà nó đang chấm (F-045).
- Một PR sửa `tools/factory/src/pr-policy.ts`, hoặc xóa bước `pr-policy` trong `ci.yml`, vẫn cho `check` xanh.
  Luật cứng 2, 3, 4 trong `AGENTS.md` dựa vào việc PR game không được sửa `tools/`; chính `pr-policy` của PR kiểm điều đó, tức là vòng tròn.
- Ruleset `Fanplay game CI` chỉ đòi status context `check`, không có gì buộc code kiểm chạy từ nơi người đã duyệt.
- `.github/CODEOWNERS` chỉ có `games/** @parkhip-bot-junior`.
  `.github/`, `tools/`, `packages/`, `templates/`, `deploy/`, `bots/`, `skills/`, `AGENTS.md` không có Code Owner nào (F-046).
  Một PR `sync/*` đụng các đường dẫn này chỉ cần 1 approval của bất kỳ ai có quyền ghi, kể cả tài khoản bot.
- `pr-policy` cho PR `sync/*` qua ngay khi tên nhánh hợp lệ và thân không rỗng, trước mọi kiểm tra diff hay test.
  Bot có quyền ghi đẩy được nhánh `sync/x`, mở PR vào `game/<slug>` làm yếu test trong `games/<slug>/` và gộp bằng một approval của `@parkhip-bot-junior`, Code Owner của `games/**`; `CODEOWNERS` mới không chặn được đường này.
- Bot giữ credential ghi trong shell ([P-016](../practices/p-016-no-write-credentials-in-agent-shell.md), F-010), nên "bot không tắt được cổng" chỉ đúng khi cổng nằm ngoài tầm sửa của PR.

## Phương án đã cân nhắc

- **A. Giữ `pr-policy` trong `check` (`pull_request`) và chép code kiểm của nhánh đích đè lên thư mục `tools/` sau checkout.**
  Không chọn: sự kiện `pull_request` đọc cả file workflow từ commit của PR, nên PR sửa `ci.yml` để bỏ bước chép là xong.
- **B. Workflow mới chạy bằng `pull_request_target`, checkout nhánh đích, tải PR dưới dạng git object.**
  Được chọn.
  GitHub đọc workflow và code từ nhánh đích, PR không sửa được.
- **C. Workflow `workflow_run` chạy sau `ci.yml`.**
  Không chọn: vẫn phải suy ra PR từ artifact do job chạy code PR sinh ra, tức là dữ liệu do PR kiểm soát; thêm một tầng mà không bỏ được rủi ro.
- **D. Ruleset "Require workflows to pass" (workflow bắt buộc lấy từ repo khác).**
  Không chọn: theo tài liệu GitHub đây là tính năng ruleset cấp tổ chức, còn repo này thuộc tài khoản cá nhân (chưa thử bật).
- **E. Dịch vụ tất định ngoài GitHub (ví dụ `tick`) tự chạy `pr-policy` rồi đặt status.**
  Không chọn lúc này: cần credential ghi status và một dịch vụ luôn bật; hướng đi chung của [P-016](../practices/p-016-no-write-credentials-in-agent-shell.md), xem lại ở Q-006.

## Quyết định

1. **Thêm workflow `policy.yml`, job `policy`, sự kiện `pull_request_target`** (`opened`, `synchronize`, `reopened`, `edited`, `ready_for_review`) cho PR vào `game/**`.
   - Quyền chỉ `contents: read` và `pull-requests: read`, không dùng secret, `persist-credentials: false`, một nhóm `concurrency` theo số PR.
   - Checkout **commit base** (`github.event.pull_request.base.sha`), cài phụ thuộc từ lockfile của base với `--frozen-lockfile --ignore-scripts`, không cache.
   - Tải đầu PR bằng `git fetch origin +refs/pull/<n>/head:refs/remotes/pull/<n>/head`: chỉ là git object, không checkout, không đổi working tree.
   - Chạy `pnpm factory pr-policy`; không bước nào cài, build, import hay chạy thứ gì từ đầu PR, và không `${{ }}` nào chứa văn bản do PR đặt (tên nhánh, tiêu đề, thân) nằm trong script.
2. **`pr-policy` coi PR là dữ liệu.**
   Nó đã đọc nội dung đầu PR bằng `git show`, `git diff`, `git ls-tree`; nay gom phần này vào `pr-policy-git.ts`, thêm `--no-ext-diff --no-textconv --text` (diff luôn là văn bản thuần, file chứa byte NUL vẫn lộ dòng thêm), nhận sự kiện `pull_request_target`, và từ chối chạy khi working tree không đúng commit base (đang ở đầu PR hay commit khác).
   Mẫu thân PR, SHA, nhánh, draft, fork lấy từ payload sự kiện (`GITHUB_EVENT_PATH`), cũng là dữ liệu.
   **PR `sync/*` chỉ được mang nội dung từ `main`:** mọi path đổi so với nhánh game phải giống hệt ở đầu PR và ở đầu `main` (cùng bị xóa thì tính là giống), và không được đổi path nào dưới `games/<slug>/` của game đích suy ra từ nhánh đích `game/<slug>` (thất bại nếu không suy ra được; nhánh `game/_policy-test` bảo vệ cả `games/`).
   Game khác thì được đổi, vì merge `main` kéo theo mọi thay đổi của `main` ở đó; chúng vẫn phải giống hệt `main`.
   Bản `games/<slug>/` trên `main` có thể cũ hơn nhánh game, nên đưa nó về `main` cũng là làm yếu game; mã game chỉ đổi qua PR issue.
   Workflow tải đầu `main` thành `refs/remotes/origin/main` cùng lúc với đầu PR; thiếu ref này thì `pr-policy` thất bại.
   Phòng thủ nhiều lớp: tác giả PR `sync/*` phải là chủ repo, lấy từ payload (`repository.owner.login` so với `pull_request.user.login`, hoặc từ API khi chạy `--pr`), không ghi sẵn tên tài khoản.
3. **Giữ bước `pr-policy` trong `check` làm phản hồi sớm.**
   Bản này chạy code của PR nên PR có thể làm yếu nó; vai trò chỉ là để lỗi của bot trung thực hiện ngay chỗ `tick` và Builder đang đọc.
   Cổng thật là `policy`.
4. **Ruleset `Fanplay game CI` đòi cả `check` và `policy`** (`deploy/github/ruleset-game.json`, kèm bản thử `ruleset-game-policy-test.json`).
   Ruleset `main` không đòi `policy`: workflow chỉ chạy cho PR vào `game/**`, nên check này không bao giờ xuất hiện ở `main` và sẽ chặn mọi PR; `main` chỉ người bảo trì gộp được.
5. **`CODEOWNERS`: người sở hữu mặc định, bot chỉ sở hữu `games/**`.**
   `* @Park-Hip` đứng trước, `games/** @parkhip-bot-junior` đứng sau (mẫu cuối khớp thì thắng), và `contract.spec.ts`, `playwright.config.ts`, `readiness.allow.json` trong game quay về người.
   `pnpm-lock.yaml` cũng thuộc người: PR game đổi lockfile cần người duyệt.
   `tick` và `next` nhận ra trường hợp này: PR đã `APPROVED` mà đổi lockfile hay file khóa thì chuyển `ESCALATE_HUMAN` kèm lý do "chờ Code Owner review của người bảo trì", không chờ auto-merge và không giao lại cho bot; `skills/build-issue.md`, `bots/builder.md`, `bots/reviewer.md` dặn Builder và Reviewer bàn giao cho người khi PR thêm phụ thuộc.
6. **Thứ tự triển khai bắt buộc** (chi tiết lệnh ở [`deploy/github/README.md`](../../../deploy/github/README.md)): gộp vào `main`, đồng bộ `main` vào mọi `game/<slug>`, dựng `game/_policy-test`, kiểm `policy` chạy xanh và thử PR tấn công, kích hoạt lại `policy` cho mọi PR đang mở (PR mở trước khi nhánh có workflow không bao giờ có status `policy` và sẽ kẹt ở "Expected"), rồi mới áp ruleset.

## Lý do

- Với `pull_request_target`, GitHub chọn file workflow và code từ nhánh đích; người duyệt PR vào nhánh đích là người quyết cổng chấm gì.
  PR không còn là đường để đổi luật đang chấm chính nó (F-045).
- Rủi ro cổ điển của `pull_request_target` là chạy code PR với quyền cao.
  Thiết kế này bỏ nguyên nhân: không checkout, cài hay chạy mã PR; token chỉ đọc; không secret; không nội suy văn bản PR vào shell.
  `policy-workflow.test.ts` khóa các điều này vào CI, nên sửa workflow theo hướng nguy hiểm sẽ làm đỏ `check`.
- `pr-policy` chặn mọi PR đụng ngoài `games/<slug>/` (và lockfile), nên các bước của `check` chạy code PR (`lint`, `typecheck`, `readiness`, `build`, E2E) chỉ chạy được trên code game; cổng tạo ra ranh giới, `check` làm phần còn lại.
- `CODEOWNERS` mặc định là người khiến đường sửa cổng (`sync/*` vào nhánh game) cần chữ ký người, thay vì một approval bất kỳ.
- Ở `main` không có hồi quy cho người bảo trì: `Fanplay main pull requests` đặt `require_code_owner_review: false` và 0 approval; luật `update` chỉ cho người bảo trì gộp qua bypass `pull_request`.
  Ở `game/*`, PR do chính người bảo trì mở (không tự approve được) vẫn gộp qua bypass `pull_request` đang dùng cho `sync/*`.

## Đánh đổi

- **Code cổng chỉ mới như nhánh game.**
  Đầu mỗi PR chạy `pr-policy` của `game/<slug>`, không phải `main`; sửa cổng phải đi qua PR `sync/*` được người duyệt.
  Chấp nhận: đó chính là điểm cần kiểm soát; xem lại nếu nhánh game cũ gây lệch luật.
- **Workflow không chạy trên PR đưa nó vào** và chỉ có hiệu lực sau khi nhánh game đã đồng bộ; áp ruleset sớm sẽ kẹt mọi PR vì check không bao giờ xuất hiện.
  Giảm bằng thứ tự triển khai ở README.
- **Hai lần chạy `pr-policy` cho mỗi PR.**
  Rẻ (vài giây, không cài Playwright), đổi lại bản sao trong `check` giữ luồng `tick` / `FIX_CI` như cũ.
- **`tick`, `next` và `pr-check` đã coi check `policy` đỏ hoặc đang chờ là chặn.**
  Họ xét mọi check của PR, không chỉ run `ci.yml`: bất kỳ check nào không `pass` hay `skipping` đều chặn (`game-pr.ts`, `next-ci.ts`, `tick-github.ts`).
  Phần còn thiếu là nguyên nhân lỗi: check `policy` thuộc run khác với run `ci.yml` xanh, nên log phải lấy từ run mà link của check chỉ tới, không từ run xanh; công cụ nay làm vậy để Builder nhận `FIX_CI` kèm lý do.
  Chuỗi lượt `FIX_CI` liên tiếp cũng tính check `policy` đỏ: lịch sử CI gộp kết quả `policy` của từng commit (check-run `policy`, `filter=latest`) vào bản ghi `ci.yml` của commit đó, nên `policy` đỏ lặp lại đi qua `DIAGNOSE` rồi tới người với cùng trần như lỗi `ci.yml`.
  Link của check chỉ được tin khi trỏ vào run của chính repo này và run đó thuộc đúng `head_sha` của PR; nếu không, lỗi trỏ vào link thay vì đọc log của run khác.
- **PR `sync/*` phải sạch hơn trước.**
  Sync chỉ qua khi mọi file đổi đều giống `main` và không đổi file của game đích; nếu `main` đi tiếp sau khi mở PR, lần chạy lại sẽ đỏ cho tới khi merge lại `main`.
  Nội dung của `main` do người duyệt nên được tin; chủ repo vẫn bypass được khi cần đồng bộ trường hợp đặc biệt.
  Mô phỏng trên trạng thái thật cho thấy `game/tap-dot` và `game/color-slide` không sync tự động được: `main` đã chuyển hai game đó sang cấu trúc `game-shell`, nên sync đổi chính file của game đích.
  Hai nhánh đã ship và không có PR mở, nên bỏ qua; `game/paper-kite` (nhánh còn dùng) qua.
- **Lockfile do người duyệt** làm chậm PR game đổi phụ thuộc hoặc game mới; đổi lại chuỗi cung ứng không do bot tự quyết.
- **`pr-policy` vẫn phân tích file TypeScript do PR viết** (chỉ parse, không chạy); lỗi trình phân tích là rủi ro còn lại, chấp nhận.

## Kiểm chứng

1. Kiểm thử đơn vị (đã có): `pr-policy-base-sourced.test.ts` dựng bản sao chỉ có nhánh base, tải đầu PR qua `refs/pull/<n>/head`, chạy `pr-policy` và khẳng định: pass, working tree không đổi, mã trong PR (spec có tác dụng phụ, `postinstall`) không bao giờ chạy, đọc spec từ đầu PR chứ không từ working tree, PR sửa `pr-policy.ts` / workflow / `CODEOWNERS` vẫn bị từ chối, và từ chối chạy khi working tree không phải commit base.
   `pr-policy-sync.test.ts` khẳng định PR `sync/*` chỉ qua khi mọi file đổi giống `main`, bị từ chối khi đổi file của game đích, sửa, thêm hay xóa file khác `main`, khi `main` đã đi tiếp, khi thiếu ref `main` và khi tác giả không phải chủ repo; sync mang thay đổi game khác của `main` thì qua, sửa game đó khác `main` thì bị từ chối.
   `pr-policy-plain-diff.test.ts` khẳng định diff không chạy textconv hay chương trình diff ngoài của repo và vẫn thấy dòng thêm trong file có byte NUL; gỡ một cờ `--no-ext-diff`, `--no-textconv` hay `--text` làm test đỏ.
   Các test của `next` và `tick` khẳng định log lấy từ run của check `policy` đỏ (chỉ khi link thuộc repo này và đúng head), `policy` đỏ lặp lại tới `DIAGNOSE` và PR đổi lockfile được chuyển cho người.
2. `policy-workflow.test.ts` khóa hình dạng workflow; `codeowners.test.ts` khóa quy tắc sở hữu.
3. Thử thật trên `game/_policy-test` (README mục 0, bước 3-4): PR hợp lệ thì `policy` xanh; PR sửa `pr-policy.ts` thành luôn qua cộng xóa bước trong `ci.yml` thì `check` có thể xanh nhưng `policy` đỏ và không gộp được.
4. Sau khi áp ruleset, một lượt chạy game đo ghi vào [sổ luật](../rule-ledger.md): 0 PR gộp khi `policy` đỏ.

## Điều kiện xem lại

- GitHub đổi ngữ nghĩa `pull_request_target`, hoặc ruleset "Require workflows" dùng được cho repo này.
- Lệch luật giữa `game/<slug>` và `main` gây hơn một lần `policy` đỏ oan: cân nhắc lấy code cổng từ `main` thay vì nhánh đích.
- Q-006 chốt dịch vụ giữ credential: chuyển cổng sang dịch vụ tất định (phương án E).
- Kiểm đồng bộ quá chặt làm kẹt việc đồng bộ hợp lệ (ví dụ game khác vào `main` và cần chuyển sang nhánh game): nới có kiểm soát, giữ nguyên tắc nội dung phải từ `main`.
