# Kế hoạch Factory v0.3

> Kế hoạch · viết 06/12/2026
> Cơ sở: [phân tích Color Slide](../v0.2/analysis.md) · [bộ ADR](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/README.md) · [kế hoạch v0.2](../v0.2/plan.md)
> Phạm vi: factory là dự án R&D, độc lập với các cổng Gate 0-2 và tài liệu sản phẩm trong [docs/product/](../../../../docs/product/).
> Trạng thái: đã hoàn tất Đợt 1–5 (`V03-1` đến `V03-12`, 12/12 issue kỹ thuật đã gộp vào `main`, đã kiểm chứng 6/6 kịch bản Ruleset `game/*`, đã đồng bộ VPS cố định và bật `fanplay-tick.timer` 60 giây); Đợt 6 (`V03-13` / #69) đã chốt game đo `paper-kite` và nhãn `factory-v0.3`, chờ giao cho Chief; lượt này không ghi % hạn mức gói (xem mục 6).

**Xóa bớt mã tự viết, dựa vào tính năng sẵn có của GitHub và Playwright, bỏ kiểm lặp trên VPS cố định, và đưa LLM ra khỏi đường chuyển trạng thái cơ học.**
**Sau đó chạy một game đo mới trên vỏ `game-shell` với cùng 3 model và nhịp 4 issue của v0.2, rồi đo lại bằng bộ 4 KPI mới.**

| Mục             | Kế hoạch v0.3                                                                                                                                                                                                                                                                                                            |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Đích            | Game thứ ba đi trọn luồng trên VPS cố định qua cổng merge gốc và `tick` tất định; người chỉ chạm 3 lần theo kế hoạch                                                                                                                                                                                                     |
| Game đo         | 1 game mới trên `templates/game-shell/`, giữ nhịp khoảng 4 issue ([ADR-009](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-009-issue-size-and-file-line-limit.md)); ưu tiên game kéo thả có lưu tiến độ để kiểm `game.drag()` và vỏ không có `bestScore` |
| Nơi chạy        | VPS AWS Lightsail Ubuntu 24.04, 2 vCPU, 8 GB RAM cố định (`D6` không đổi máy); giảm tải bằng bỏ kiểm lặp ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md))                                               |
| Đội bot & model | Giữ nguyên 3 model của v0.2 làm biến kiểm soát: Chief `claude-sonnet-5-5`, Builder `deepseek/deepseek-v4.1-flash`, Reviewer `gpt-6.1-terra` (`parkhip-bot-junior`)                                                                                                                                                       |
| Thay đổi chính  | Đóng v0.2 bằng công cụ đo đã sửa; sửa bẫy P0; Node 24; `pr-policy` + Ruleset + `CODEOWNERS` + auto-merge; `tick` 60s; vỏ `game-shell` + `@fanplay/playables-e2e` + monkey test; dọn hướng dẫn một nguồn                                                                                                                  |
| Chỉ số          | 4 KPI chính và nhóm chỉ số chẩn đoán ([ADR-007](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-007-factory-kpis.md))                                                                                                                                     |

---

## 1. Giả thuyết, 4 KPI chính và chỉ số chẩn đoán

v0.3 chuyển sang bộ KPI của [ADR-007](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-007-factory-kpis.md): đo trực tiếp công người, thời gian, chất lượng playtest và chi phí theo token/hạn mức; hạ tỉ trọng chi phí Chief (`H3`) xuống nhóm chẩn đoán.
Các con số của v0.2 ở hai bảng dưới lấy từ [phân tích v0.2](../v0.2/analysis.md) (ghi rõ số ước tính); baseline chính thức của v0.1 và v0.2 sẽ được tính lại bằng `pnpm factory report` ngay sau `V03-1`, rồi ghi vào metrics.md để đóng v0.2.

**Biến kiểm soát của lần chạy đo v0.3:** giữ cố định máy VPS, giữ nguyên 3 model của v0.2, và giữ nhịp khoảng 4 issue mỗi game ([ADR-009](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-009-issue-size-and-file-line-limit.md)) để không trộn nhân quả khi đo tác động của công cụ và kiến trúc mới.

### 1.1. Bốn KPI chính (tính theo mỗi game)

| KPI   | Định nghĩa ([ADR-007](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-007-factory-kpis.md)) | Quan sát ở v0.2 (`color-slide`)                                                      | Đích v0.3                                                                                |
| ----- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------- |
| KPI-1 | Phút người can thiệp, tách 3 loại: gỡ kẹt · duyệt sản phẩm · sửa công cụ giữa chừng                                                                        | 8 tin chat + 10 thao tác GitHub + 4 PR sửa công cụ (chưa ghi phút người)             | **≤ 15 phút gỡ kẹt**, **0 phút sửa công cụ giữa lượt**, chỉ chạm 3 điểm theo kế hoạch    |
| KPI-2 | Thời gian đồng hồ từ issue đầu tới PR vào `main`, và thời gian bot hoạt động (không trừ khoảng kẹt)                                                        | `509,3p` đồng hồ (`301,1p` bot hoạt động, `181,1p` đứng im)                          | **≤ 180 phút đồng hồ**, **≤ 120 phút bot hoạt động**, **≤ 15 phút đứng im**              |
| KPI-3 | Số lỗi người playtest tìm thấy theo checklist cố định sau khi Reviewer duyệt                                                                               | Chưa có checklist cố định                                                            | **0 lỗi chặn chơi / 0 lỗi sai BRIEF**; mọi lỗi ghi ở cột riêng trong `logs/incidents.md` |
| KPI-4 | Token theo bot (input chưa cache / đã cache / output), khoảng USD kèm nguồn giá, % hạn mức trước/sau                                                       | `64,11M` input (`96,1%` cache), `526,4K` output, `~$4.06` ước tính; chưa ghi hạn mức | **100% sinh bằng `report`**, ghi đủ hạn mức trước/sau, tổng token thấp hơn v0.2          |

### 1.2. Chỉ số chẩn đoán (không dùng làm mục tiêu tối ưu)

| Chỉ số chẩn đoán                                 | Giả thuyết / ADR                                                                                                                                                                                                             | Quan sát ở v0.2                                                      | Đích v0.3                                                                            |
| ------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Độ trễ bàn giao `p50` / `p95`                    | `tick` + timer 60s ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md))                                        | Chưa đo riêng (có 6 khoảng im tổng `181,1p`)                         | `p50 ≤ 60s`, `p95 ≤ 120s`                                                            |
| Số lượt full E2E trên VPS mỗi game               | Bỏ build đúp, `verify --fast`, Reviewer xem CI ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md))             | 22 trên VPS (`16` Builder + `5` Reviewer + `1` Chief; tổng 31 cả CI) | **≤ 6 lượt full E2E trên VPS** (1/issue cho Builder; 0 cho Reviewer/Chief thường lệ) |
| Số lần `vite build` mỗi lượt `verify` / CI       | `webServer` chỉ chạy `vite preview` ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md))                        | 2 lần mỗi lượt                                                       | **1 lần**                                                                            |
| Gộp trước verdict kể cả admin bypass (`H9`)      | `pr-policy`, `CODEOWNERS`, Ruleset, auto-merge ([ADR-004](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md))      | 1 (người gộp tay PR #54)                                             | **0**                                                                                |
| Số lần gặp test flaky (`H1`)                     | Giữ đồng hồ tất định, gỡ `@quarantine` ([ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md))                           | 0 (9/9 CI xanh)                                                      | **0**                                                                                |
| Test bị xóa/làm yếu lọt qua CI (`H2`)            | `pr-policy` + `playwright test --list` ([ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md))                           | 0 (nhưng lộ 4 khe hở R3/R8)                                          | **0** (4 khe hở đã khóa trên CI)                                                     |
| `DIAGNOSIS:` của bot vs người tự chẩn đoán       | Đếm `FIX_CI`, thêm `FIX_PR`, tín hiệu `BLOCKED:` ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md))          | 0 lượt bot / 2 ca hạ tầng do người                                   | **0 lần người tự chẩn đoán lỗi game hoặc quy trình**                                 |
| `promptBytes.stable` và số span đọc lại tài liệu | Hướng dẫn một nguồn, bỏ nhắc đọc doc ([ADR-006](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)) | `~22,5 KB/lượt`, `32` span đọc doc                                   | Giảm rõ rệt so với v0.2 (đo trực tiếp từ `usage.jsonl` và `spans.jsonl`)             |
| Số lượt và tỉ trọng chi phí của Chief (`H3`)     | Chief chỉ làm việc cần phán đoán ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md))                          | 25 lượt (`21` chuyển tin), `~58,2%` ước tính                         | `≤ 4` lượt cho một game suôn sẻ (BRIEF, chia issue, ship/leo thang nếu có)           |
| Tỉ lệ qua Reviewer ngay lần đầu                  | Theo dõi cùng biến kiểm soát model                                                                                                                                                                                           | `2/4` (50%)                                                          | Ghi nhận kèm vỏ mới và model cố định                                                 |

### 1.3. Checklist playtest cố định của người (`KPI-3`)

Áp dụng sau khi Reviewer duyệt toàn bộ issue và Chief mở PR vào `main`; mọi lỗi phát hiện được ghi vào cột `lỗi lọt` trong `logs/incidents.md`:

1. **Khởi chạy và hiển thị:** mở link chơi thử trên máy tính và điện thoại (khung dọc và ngang); không tràn chữ, không chồng nút, không màn hình trắng.
2. **Điều khiển và cảm giác chơi:** chạm/kéo/chuột phản hồi đúng hitbox, không soft-lock, độ khó và luật khớp `BRIEF.md`.
3. **Vòng đời ván chơi:** vào game, thắng, thua, chơi lại nhiều ván liên tiếp không kẹt trạng thái.
4. **Lưu tiến độ và âm thanh:** tải lại trang giữ đúng dữ liệu đã lưu; tắt/bật âm thanh có tác dụng.
5. **Ngôn ngữ `en` / `vi`:** đủ chuỗi tiếng Việt và tiếng Anh, không rò khóa kỹ thuật hay biến chưa nội suy.

---

## 2. Thứ tự triển khai và danh sách issue

Triển khai tuần tự theo đúng 6 đợt đã chốt ngày 06/12/2026 trong [phân tích v0.2](../v0.2/analysis.md#phạm-vi-và-thứ-tự-v03-tránh-đổi-đồng-loạt-7-trục-cùng-lúc), tránh đổi đồng loạt nhiều trục mà không đo riêng được.
Nhãn trên GitHub: `factory:v0.3` cho cả phiên bản; `priority:p0`, `priority:p1` theo mức ưu tiên.

| Mã     | Đợt | Ưu tiên | Issue | Việc                                                                                                              | Cơ sở                       | Trạng thái                   |
| ------ | --- | ------- | ----- | ----------------------------------------------------------------------------------------------------------------- | --------------------------- | ---------------------------- |
| V03-1  | 1   | P0      | #57   | Sửa công cụ đo (`report`, `export-log`), chạy lại báo cáo v0.1 & v0.2 và đóng v0.2                                | B9, ADR-007                 | Đã xong (#75)                |
| V03-2  | 1   | P0      | #58   | Sửa bẫy vận hành: `game.evidence()`, bỏ double build, diệt tiến trình `detached`, vá `umask 077`, xóa rác         | B2, B3, B4, B12, R11, R12   | Đã xong (#74)                |
| V03-3  | 1   | P0      | #59   | Chốt Node 24 toàn repo, bật `erasableSyntaxOnly` và bỏ `tsx` khỏi CLI                                             | B10, ADR-008                | Đã xong (#71)                |
| V03-4  | 1   | P0      | #60   | CI xuất artifact `e2e-evidence` và Reviewer duyệt từ bằng chứng CI thay vì chạy lại full `verify`                 | B2, ADR-003                 | Đã xong (#73)                |
| V03-5  | 1   | P0      | #61   | ESLint: chặn ép kiểu `DebugState`, chặn `window.fetch`/`globalThis.*`, giữ `max-lines: 250` và miễn `src/data/**` | B6, R8, ADR-009             | Đã xong (#72)                |
| V03-6  | 2   | P0      | #62   | Spike `playwright test --list --reporter=json`, thay 2 lexer viết tay, gỡ `@quarantine` và tách `gate-eval`       | B6, B10, R3, R10, ADR-008   | Đã xong (#76)                |
| V03-7  | 2   | P0      | #63   | Tách `pr-policy` vào CI, bật review gốc + `CODEOWNERS` + Ruleset `game/*` + auto-merge + `FIX_PR`                 | B5, B6, B8, R2, ADR-004     | Đã xong (#78, 6/6 kịch bản)  |
| V03-8  | 3   | P1      | #64   | Spike API cục bộ OpenMausBot `0.1.195` và chốt vai trò MausBot (trực tiếp hay headless)                           | B7, ADR-005                 | Đã xong (#77, Đường A)       |
| V03-9  | 3   | P1      | #65   | Xây `pnpm factory tick <slug>` (khóa chống giao trùng + `flock`) và systemd timer 60 giây trên VPS                | B7, B8, R4, R5, R6, ADR-005 | Đã xong (#83, timer bật)     |
| V03-10 | 4   | P1      | #66   | Xây `templates/game-shell/`, `@fanplay/playables-e2e`, chuyển test hooks vào kit và migrate 2 game cũ             | B12, ADR-002                | Đã xong (#84)                |
| V03-11 | 4   | P1      | #67   | Thêm monkey test có seed trong CI và `pnpm factory verify --fast` cho vòng lặp Builder                            | B2, ADR-003                 | Đã xong (#85)                |
| V03-12 | 5   | P1      | #68   | Rút gọn hướng dẫn về một nguồn, bỏ nhắc đọc doc trong dispatch, dọn file lỗi thời và đo `promptBytes.stable`      | B11, ADR-006                | Đã xong (#86, -33.8% bytes)  |
| V03-13 | 6   | P1      | #69   | Chạy game đo v0.3 trên `game-shell`, playtest theo checklist, xuất log, lập `analysis.md` và cập nhật bảng        | ADR-007, ADR-009            | Đã chốt game đo `paper-kite` |

### Chi tiết đầu ra và điều kiện xong của từng đợt

#### Đợt 1: Đóng v0.2 bằng số liệu sạch, sửa bẫy P0 và chốt nền tảng

- **V03-1 (Công cụ đo & đóng v0.2):**
  - `report-mausbot.ts` đọc `cachedInput` và `botName`, trừ `cachedInput` khỏi `input` tổng, in bảng token (chưa cache / đã cache / output) làm số chính, tách cột nguồn giá (`reported` / `estimated` / `fallback`) và cảnh báo rõ khi `costUsd` rỗng.
  - `report-timeline.ts` hợp nhất turn windows từ `usage.jsonl`, không trừ khoảng kẹt như giờ nghỉ; hỗ trợ ghi nhận khoảng người chủ động dừng.
  - `report-github.ts` lọc theo nhánh game thay vì đọc toàn bộ lịch sử repo; tính thêm độ trễ bàn giao `p50`/`p95` và đếm lần admin bypass trên PR issue.
  - Thêm lệnh `pnpm factory export-log <slug>` xuất gói log đã lọc và che IP, token, đường dẫn máy.
  - **Cổng qua đợt:** chạy lại `pnpm factory report` trên log v0.1 và v0.2, cập nhật [report-color-slide.md](../v0.2/report-color-slide.md), metrics.md và rule-ledger.md, rồi đóng phiên bản v0.2 trước khi sang Đợt 2.
- **V03-2 (Bẫy vận hành P0):**
  - `game.evidence()` lưu PNG qua `testInfo.outputPath()` rồi gọi `testInfo.attach(name, { path })`; bổ sung `game.drag()`.
  - Bỏ `pnpm build &&` khỏi `webServer.command` trong `playwright.config.ts`; mỗi lượt `verify` và CI chạy đúng một lần `vite build`.
  - Gắn `FANPLAY_VERIFY_RUN_ID=<uuid>`, tăng grace `SIGTERM` lên `5s`, quét `/proc/<pid>/environ` trên Linux để diệt `vite preview` khác PGID; cho `verify-stop` tự kết thúc `workerPid` khi owner chết; thêm integration test với tiến trình `detached: true`.
  - Vá `(umask 077; ...)` và kiểm `PUBLIC_IP` rỗng trong `deploy/vps/setup.sh` (xử lý PR #41); cài `python3-pil` trong script VPS nếu Reviewer còn dùng hoặc loại bỏ lệnh phụ thuộc nó.
  - Xóa nhánh rác `origin/evidence/color-slide-43-panels`.
- **V03-3 (Node 24 & bỏ `tsx`):**
  - Đồng bộ Node 24 ở `.nvmrc`, `package.json` (`engines`), `.github/workflows/*.yml` và `deploy/vps/setup.sh`.
  - Bật `"erasableSyntaxOnly": true` trong `tsconfig.base.json`.
  - Chạy `tools/factory/src/cli.ts` bằng `node`, gỡ `tsx` khỏi chuỗi chạy CLI; `pnpm check` xanh trên Node 24.
- **V03-4 (Reviewer dùng bằng chứng CI):**
  - CI tải ảnh PNG trong `test-results/` lên artifact `e2e-evidence` của đúng lượt chạy.
  - `skills/review-pr.md` và `bots/reviewer.md` chuyển sang: đọc diff, tải `e2e-evidence` của lượt CI xanh trên head SHA và ghi run ID trong review; chỉ chạy E2E ở máy khi `DIAGNOSE`.
  - Bỏ bước Chief chạy lại full verify lúc mở PR ship khi CI trên commit hiện tại đã xanh (giữ `distHash` ở máy bảo vệ `preview`/`package` tới v0.4).
- **V03-5 (Khóa ESLint bổ sung):**
  - Thêm selector chặn ép kiểu `DebugState` vào `eslint.config.js`; mở rộng `no-restricted-properties` chặn `window.fetch` và `globalThis.*`.
  - Giữ `max-lines: 250` cho mã game và miễn riêng `games/*/src/data/**`; thêm test xác nhận file dữ liệu > 250 dòng qua lint còn file scene > 250 dòng bị chặn.

#### Đợt 2: Cổng PR trong CI, cổng merge gốc của GitHub và dọn mã công cụ

- **V03-6 (Quét test bằng Playwright & gỡ quarantine):**
  - Spike 30-60 phút xác nhận `playwright test --list --reporter=json` xuất đủ tiêu đề và annotation `skip`/`fixme` trên mọi file `e2e/*.spec.ts` (kể cả ca `https://` đứng trước `test.skip` cùng dòng); nếu không đủ, dùng fallback một module AST `ts.createSourceFile`.
  - Xóa 2 lexer viết tay (`test-titles.ts`, `quarantine-tokens.ts`, `quarantine-scan.ts`).
  - Gỡ toàn bộ `@quarantine`: lệnh CLI, `.github/workflows/quarantine-and-eval.yml`, cron hằng ngày, `docs/factory/quarantine.md` và các tham chiếu trong `AGENTS.md`, `bots/`, `skills/`.
  - Chuyển `gate-eval` sang fixture tự chứa (bỏ phụ thuộc `games/tap-dot/`), chỉ chạy trong `pnpm test`.
- **V03-7 (`pr-policy` + cổng merge gốc + `FIX_PR`):**
  - Tách `pnpm factory pr-policy` chạy trong job `check` của `ci.yml` (không gọi `checkGameCi`), đọc diff bằng git (`fetch-depth: 0`), thêm `edited` vào `pull_request.types`.
  - `pr-policy` kiểm: nhánh nguồn/đích, phạm vi file (`games/<slug>/`), cấm sửa file contract/wrapper, cấm sửa `readiness.allow.json`, mẫu thân PR, và bộ quét test trên mọi `e2e/*.spec.ts`.
  - `pr-body` mặc định ghi `games/<slug>/.factory/pr-body.md` (thêm `--stdout`), bỏ `mktemp`; mở PR kèm `gh pr merge --auto --squash`.
  - Chuyển Reviewer sang `gh pr review --approve` / `--request-changes`; xóa comment `VERDICT:`, các parser trùng lặp, trạng thái `MERGE_PR` và phần lớn `merge-pr`.
  - Tạo `.github/CODEOWNERS` (`games/** @parkhip-bot-junior`) và cấu hình Ruleset `game/*` (1 approval, Require review from Code Owners, dismiss stale approvals on push, required check `check`, admin bypass chỉ ở chế độ pull request).
  - Sửa `decideNextStep`: thêm `FIX_PR`, sửa `rework`, kiểm `commit_id === headSha`, đếm `FIX_CI` trượt 2 lần liên tiếp → `DIAGNOSE`, nhận comment `BLOCKED:` từ Builder.
  - **Cổng qua đợt:** chạy đủ 6 kịch bản kiểm chứng của [ADR-004](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md#kiểm-chứng) trên nhánh thử `game/_policy-test` trước khi bật cho mọi nhánh `game/*`.

#### Đợt 3: Điều phối tất định bền vững

- **V03-8 (Spike MausBot `0.1.195`):**
  - Kiểm tra OpenMausBot `0.1.195` có API hoặc CLI cục bộ để giao lượt vào đúng thread mà không đánh thức Chief hay không.
  - Xuất biên bản spike chốt một trong hai đường (API cục bộ hoặc chạy Builder/Reviewer headless; không có nhánh LLM cầu nối) và trả lời rõ câu hỏi "giữ MausBot để làm gì".
  - Nếu biên bản đề xuất bỏ MausBot, mở ADR mới để người chốt trước khi triển khai `V03-9`.
- **V03-9 (`pnpm factory tick` & systemd timer 60s):**
  - Xây `pnpm factory tick <slug>`: đọc trạng thái GitHub, gọi `decideNextStep`, tự đóng issue sau khi auto-merge gộp PR, giao việc nếu cần rồi thoát (không chờ CI).
  - Lưu khóa chống giao trùng `(action, pr|issue, headSha, id sự kiện cuối)` trong 1 file mỗi game cộng `flock`.
  - Cài systemd timer 60 giây trên VPS cho các game đang mở; cập nhật `bots/chief.md` để Chief chỉ chạy khi viết `BRIEF.md`, chia issue, `DIAGNOSE` hoặc `ESCALATE_HUMAN`.
  - Đủ 4 test tự động theo [ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md#kiểm-chứng) (trùng sự kiện, lỡ sự kiện, dừng đột ngột, `FIX_CI` 2 lần → `DIAGNOSE`).

#### Đợt 4: Vỏ `game-shell`, package `@fanplay/playables-e2e`, monkey test và `verify --fast`

- **V03-10 (`game-shell` & `@fanplay/playables-e2e`):**
  - Chuyển test hooks vào subpath riêng của `@fanplay/playables-kit`.
  - Tạo `packages/playables-e2e/` gồm fake SDK, fixtures (`game.evidence()`, `game.drag()`), `createPlayablesConfig()` và contract nền tảng Playables (tách khỏi `bestScore`/`roundSeconds`, thêm hook save round-trip tổng quát).
  - Tạo `templates/game-shell/` không có gameplay mẫu hay test mẫu, kèm `BRIEF.md` đúng mẫu hiện hành và wrapper mỏng `e2e/contract.spec.ts`, `playwright.config.ts`.
  - Migrate `games/tap-dot/` và `games/color-slide/` trong cùng đợt; xóa `templates/game-phaser/`, `sync-contract`, `check-contracts`; cập nhật `pr-policy` khóa wrapper và Luật cứng 3 trong `AGENTS.md`.
- **V03-11 (Monkey test & `verify --fast`):**
  - Thêm monkey test có seed (chạm, kéo, pause/resume, đổi kích thước trên 3 khung) vào `@fanplay/playables-e2e`, in seed ra log và fail khi có lỗi console, exception hoặc vi phạm bất biến game khai báo.
  - Thêm `pnpm factory verify <slug> --fast` (1 khung, spec liên quan) cho vòng lặp Builder; `pr-body` từ chối báo cáo `--fast`, bắt buộc 1 lần full verify sau commit cuối trước khi push.

#### Đợt 5: Dọn hướng dẫn một nguồn

- **V03-12 (Hướng dẫn một nguồn & đo `promptBytes.stable`):**
  - Chỉ làm sau khi các cổng của Đợt 1-4 đã hoạt động thật; không xóa lời nhắc của luật nào chưa có cổng thi hành.
  - Quy về 1 nơi có thẩm quyền: luật repo ở `AGENTS.md`, quy trình ở `skills/*.md`, vai trò ở `bots/*.md`; nơi khác chỉ trỏ link.
  - Bỏ câu `"Làm theo charter của bạn và AGENTS.md"` ở phần mở đầu dispatch; sửa mọi mâu thuẫn (thứ tự commit/verify, model thực tế, `BRIEF.md`); xóa hoặc gắn nhãn lỗi thời cho `bots/producer.md` và `docs/factory/operations.md`.
  - Kiểm chứng: mỗi luật cứng trong `AGENTS.md` trỏ được về required check hoặc Ruleset.

#### Đợt 6: Chạy game đo v0.3 và đóng phiên bản

- **V03-13 (Chạy đo, playtest & phân tích):**
  - Chốt mục 6 "Cấu hình lần chạy" trước khi giao game (commit SHA, tag `factory-v0.3`, CPU steal nền VPS, % hạn mức các gói).
  - Chạy 1 game đo mới trên `templates/game-shell/`, giữ nguyên 3 model v0.2 và nhịp khoảng 4 issue.
  - Trong lúc chạy, người ghi phút can thiệp theo 3 loại vào `logs/incidents.md`; cuối game playtest theo checklist ở mục 1.3 và ghi lỗi lọt (nếu có).
  - Xuất log bằng `pnpm factory export-log <slug>`, sinh báo cáo bằng `pnpm factory report <slug>`, viết `v0.3/analysis.md`, cập nhật `metrics.md` và `rule-ledger.md`.

---

## 3. Dự kiến cập nhật sổ luật (`rule-ledger.md`)

Tóm lược các thay đổi dự kiến từ [phân tích v0.2, mục 5.3](../v0.2/analysis.md#53-dự-kiến-cập-nhật-sổ-luật-rule-ledgermd); trạng thái chính thức chỉ chốt sau khi chạy game đo v0.3.

| Mã        | Chặn hiện tại (cuối v0.2)        | Thay đổi ở v0.3                                                                                                                                                                                                                                   | Đích sau v0.3        |
| --------- | -------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------- |
| R2        | Một phần (`merge-pr` mềm)        | `pr-policy` trong CI + review gốc khóa bằng `CODEOWNERS` + Ruleset + auto-merge (`V03-7`)                                                                                                                                                         | Công cụ              |
| R3        | Công cụ (còn 4 khe hở)           | Đưa vào CI `pr-policy`, chặn `readiness.allow.json`, quét mọi spec bằng Playwright (`V03-6`, `V03-7`)                                                                                                                                             | Công cụ              |
| R4        | Một phần (`next` sinh tin)       | Điều phối tất định `tick` có khóa chống giao trùng và `flock` (`V03-9`)                                                                                                                                                                           | Công cụ              |
| R5        | Một phần (`DIAGNOSE` = 0 lượt)   | Đếm `FIX_CI` → `DIAGNOSE`, thêm `FIX_PR`, nhận `BLOCKED:` từ Builder (`V03-7`, `V03-9`)                                                                                                                                                           | Công cụ              |
| R6        | Công cụ (`factory next`)         | Chuyển hẳn sang `tick` + systemd timer 60s, không dùng LLM giữ nhịp (`V03-9`)                                                                                                                                                                     | Công cụ              |
| R8        | Công cụ (thiếu `DebugState`)     | Bổ sung selector `DebugState`, `window.fetch`, `globalThis.*` vào ESLint (`V03-5`)                                                                                                                                                                | Công cụ              |
| R10       | Công cụ (`@quarantine`, hỏng CI) | Gỡ hoàn toàn cơ chế `@quarantine`; test flaky là lỗi phải sửa (`V03-6`)                                                                                                                                                                           | Gỡ bỏ                |
| R11 (mới) | Chưa có (`game.evidence()` lỗi)  | Ghi PNG bằng `testInfo.outputPath()` trong `fixtures` / `@fanplay/playables-e2e` (`V03-2`, `V03-10`)                                                                                                                                              | Công cụ              |
| R12 (mới) | Chưa có (sót `vite preview`)     | `FANPLAY_VERIFY_RUN_ID` + `/proc` sweep + grace `5s` + test `detached` (`V03-2`)                                                                                                                                                                  | Công cụ              |
| R13 (mới) | Một phần (`distHash` ở máy)      | Giữ `distHash` ở v0.3; release artifact theo định danh đầu vào chuyển sang v0.4 ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md)) | Một phần (v0.4 khóa) |

---

## 4. Tồn đọng từ v0.2 và phạm vi để sang v0.4

Những việc sau **không làm ở v0.3** để tránh đổi quá nhiều biến trong cùng một lần đo:

1. **Release artifact theo định danh đầu vào** ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md), mục 7): `distHash` ở máy vẫn bảo vệ `preview`/`package` trong v0.3; chuỗi phát hành từ artifact CI chuyển sang v0.4.
2. **Thử chia 2-3 mốc chơi được** ([ADR-009](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-009-issue-size-and-file-line-limit.md), mục 2): v0.3 giữ nhịp khoảng 4 issue làm biến kiểm soát để tách riêng hiệu quả của `ADR-004` và `ADR-005`.
3. **Bốn câu hỏi nền chưa đặt vấn đề** ([phân tích v0.2, mục 4.2](../v0.2/analysis.md#42-quyết-định-nền-chưa-được-đặt-câu-hỏi-đề-xuất-xét-ở-v04)): nhánh `game/<slug>` sống lâu hay trunk-based; thu gọn Chief thành Planner chạy khi được gọi; test chấp nhận viết trước bởi vai khác; và thu gọn ma trận 3 khung trên CI.
4. **Đổi model theo độ khó** (phần còn lại của `V02-7`): hoãn để giữ nguyên 3 model cố định ở v0.3; phần nhịp tim của `V02-7` đã được thay bằng `V03-9`.
5. **Phần còn lại của `V02-6`** chưa kiểm ở v0.2 (dựng lại VPS sạch bằng `deploy/vps/setup.sh` trong 30 phút, bật mật khẩu Caddy cho trang chơi thử, tách tài khoản Claude/ChatGPT khỏi người vận hành, thử nghiệm mentor ghép nối trình duyệt mới): chỉ vá `umask 077` trong `V03-2`; các mục vận hành cho người ngoài để sau khi vòng lặp kỹ thuật v0.3 ổn định.
6. **Bộ khung theo thể loại** (phương án C của `D7`): đã loại khi chốt [ADR-002](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-002-minimal-game-shell-and-shared-e2e-contract.md); chỉ mở lại bằng ADR mới nếu số lượt issue đầu trên `game-shell` tăng rõ rệt.

---

## 5. Rủi ro và điều kiện xem lại

| Rủi ro                                                                        | Cách xử lý hoặc đường lùi                                                                                                                                                                                                                                   |
| ----------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `playwright test --list --reporter=json` không xuất annotation `skip`/`fixme` | Đã có đường lùi trong [ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md): dùng 1 module AST `ts.createSourceFile`                                    |
| OpenMausBot `0.1.195` không mở API cục bộ giao lượt vào thread                | Chuyển sang chạy Builder/Reviewer headless theo [ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md); không quay lại nhánh LLM cầu nối          |
| Ruleset `game/*` chặn nhầm PR `sync/*` hoặc làm tắc auto-merge                | Bắt buộc kiểm thử đủ 6 ca trên nhánh thử `game/_policy-test` trước khi bật cho mọi nhánh `game/*`                                                                                                                                                           |
| Reviewer bỏ full verify làm tăng lỗi lọt playtest                             | Đo bằng `KPI-3` qua checklist mục 1.3; nếu lỗi lọt tăng, xem lại [ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md)                            |
| Vỏ `game-shell` không có ví dụ khiến issue 1 tốn nhiều lượt hơn rõ rệt        | Theo dõi số lượt và token của issue 1; nếu xấu đi rõ rệt, xem lại phương án C ở [ADR-002](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-002-minimal-game-shell-and-shared-e2e-contract.md) |
| Sửa công cụ giữa chừng trong lúc chạy game đo                                 | Không triển khai thêm thay đổi vào `main` giữa lượt đo v0.3 trừ khi kẹt cứng; mọi lần sửa tính thẳng vào `KPI-1`                                                                                                                                            |

---

## 6. Cấu hình lần chạy

Điền ngay trước khi giao game đo (`V03-13`), gắn nhãn git `factory-v0.3` tại commit `main` lúc bắt đầu.

| Mục                                | Giá trị                                                                                                                                                                                                                                                                                                                          |
| ---------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Game đo                            | `paper-kite` (Diều Giấy): game một chạm, chạm để diều bay lên và luồn qua khe giữa các dây chuông gió, lưu điểm cao nhất; chỉ lấy luật của dòng game một chạm bay qua khe, tự làm toàn bộ tên, hình và màn; kế hoạch khoảng 4 issue. Lệch gợi ý ở mục 1: không kiểm `game.drag()`, vẫn kiểm vỏ không có `bestScore`              |
| Commit `main` lúc giao game        | `8123400` (nhãn `factory-v0.3`); các commit sau đó trên `main` trước lúc giao game chỉ sửa tài liệu, không đổi công cụ                                                                                                                                                                                                           |
| Đồng bộ vào game giữa chừng        | Mục tiêu: 0                                                                                                                                                                                                                                                                                                                      |
| Máy chạy bot                       | VPS AWS Lightsail Ubuntu 24.04, 2 vCPU, 8 GB RAM + 4 GB swap (cố định); nền trước lượt: load `0.01 / 0.01 / 0.00`, CPU steal `0.0% st` (đo lại trong lượt)                                                                                                                                                                       |
| Điều phối & phiên bản MausBot      | OpenMausBot `0.1.195` ([Đường A](spike-mausbot.md)) + `fanplay-tick.timer` 60s (`flock`), khóa `toolScope.deny` (`close_thread`, `coordinate_bots`), Builder ghim `commandCode/deepseek/deepseek-v4.1-flash`                                                                                                                     |
| Model của Chief, Builder, Reviewer | Chief `claude-sonnet-5-5` · Builder `deepseek/deepseek-v4.1-flash` · Reviewer `gpt-6.1-terra` (giữ cố định như v0.2)                                                                                                                                                                                                             |
| Tài khoản GitHub của bot           | `parkhip-bot` (Chief, Builder), `parkhip-bot-junior` (Reviewer, `CODEOWNERS` của `games/**`)                                                                                                                                                                                                                                     |
| Hạn mức gói trước và sau khi chạy  | Không đo ở lượt này: người vận hành không lấy được % hạn mức trước lượt, và gói vừa dùng cho việc khác ngay trước đó. KPI-4 chỉ dùng token và USD theo bot từ `pnpm factory report`; mục tiêu "ghi đủ hạn mức trước/sau" ghi là không đạt. Mọi lần người dùng chung tài khoản bot trong lúc chạy ghi giờ vào `logs/incidents.md` |
| Log và báo cáo                     | Xuất bằng `pnpm factory export-log <slug>` và `pnpm factory report <slug>`                                                                                                                                                                                                                                                       |

---

## 7. Điểm cần người chốt trước khi triển khai

9 ADR nền đã được chốt ngày 06/12/2026; còn 3 điểm thực thi cần người xác nhận:

| #   | Điểm cần chốt                                                                                                       | Khi nào chốt            | Trạng thái                                                                                           |
| --- | ------------------------------------------------------------------------------------------------------------------- | ----------------------- | ---------------------------------------------------------------------------------------------------- |
| 1   | Duyệt danh sách 13 issue `V03-1` đến `V03-13` để tạo trên GitHub với nhãn `factory:v0.3`                            | Trước khi bắt đầu Đợt 1 | Đã xong (#57–#69; #57–#68 đã hoàn tất)                                                               |
| 2   | Duyệt kết quả 2 spike kỹ thuật: `V03-6` (`playwright --list`) và `V03-8` (MausBot `0.1.195` vs headless)            | Ngay sau mỗi spike      | Đã xong ([spike-playwright-list.md](spike-playwright-list.md), [spike-mausbot.md](spike-mausbot.md)) |
| 3   | Chọn đề bài game đo v0.3 (gợi ý: game kéo thả có lưu tiến độ để kiểm luôn `game.drag()` và vỏ không có `bestScore`) | Trước khi bắt đầu Đợt 6 | Đã chốt `paper-kite` (08/12/2026); không ghi % hạn mức (mục 6)                                       |
