# Cấu hình GitHub Ruleset `game/*` và kiểm chứng ADR-004, ADR-010

Thư mục này lưu payload chuẩn cho Ruleset bảo vệ nhánh `game/*` theo [ADR-004](../../factory/archive/decisions/adr-004-split-pr-policy-and-native-merge-gate.md) và [ADR-010](../../factory/archive/decisions/adr-010-base-sourced-policy-gate.md):

- `actions-policy-pull-request-target.json`: Actions policy cho phép sự kiện `pull_request_target` chỉ với `policy.yml` (điều kiện tiên quyết của `policy`, xem [mục 0](#0-bật-cổng-policy-adr-010-bản-sửa-2026-12-09-thứ-tự-bắt-buộc)).
- `ruleset-game-policy-test.json`: ruleset thử nghiệm chỉ nhắm vào `refs/heads/game/_policy-test` để chạy đủ 6 kịch bản kiểm chứng trước khi bật cho toàn bộ `game/*`.
- `ruleset-game.json`: ruleset chính thức cho `refs/heads/game/*` (cập nhật ruleset `Fanplay game CI`, `id: 28666028`):
  - Cấm xóa nhánh (`deletion`) và cấm force-push (`non_fast_forward`).
  - Bắt buộc Pull Request với `required_approving_review_count: 1`, `require_code_owner_review: true` (`.github/CODEOWNERS`: `Park-Hip` sở hữu mặc định mọi đường dẫn, `@parkhip-bot-junior` chỉ sở hữu `games/**`), `dismiss_stale_reviews_on_push: true`, `require_extra_approval_for_unattributed_changes: true`.
  - Bắt buộc hai required check từ GitHub Actions (`integration_id: 15368`, `strict_required_status_checks_policy: true`, `do_not_enforce_on_create: true`): `check` ([`ci.yml`](../../.github/workflows/ci.yml)) và `policy` ([`policy.yml`](../../.github/workflows/policy.yml), ADR-010). **Chỉ áp sau khi làm đủ [mục 0](#0-bật-cổng-policy-adr-010-bản-sửa-2026-12-09-thứ-tự-bắt-buộc).**
  - Admin (`Park-Hip`, `actor_id: 136546121`) chỉ được bypass ở chế độ `pull_request` (không push thẳng); dùng để gộp PR đồng bộ `sync/* -> game/<slug>`.

## 0. Bật cổng `policy` (ADR-010, bản sửa 2026-12-09): thứ tự bắt buộc

`policy.yml` chạy bằng `pull_request_target`.
GitHub lấy file workflow từ **nhánh mặc định** (`main`), không từ nhánh đích của PR; job cũng checkout đầu `main` và chạy `pr-policy` của `main`.
PR (cả base `game/<slug>` lẫn head) chỉ được tải về dưới dạng git object để `pr-policy` đọc.
Hệ quả:

- `policy` chạy cho mọi PR vào `game/**` ngay khi `policy.yml` có trên `main`, kể cả nhánh game chưa đồng bộ.
  Đồng bộ `main` vào nhánh game **không còn là điều kiện** của `policy`.
- Workflow không chạy trên chính PR đưa nó vào `main` (PR vào `main` không kích hoạt `policy` vì workflow chỉ lọc `game/**`).
- `.github/CODEOWNERS` vẫn được GitHub đọc từ nhánh đích, và `check` (`ci.yml`, sự kiện `pull_request`) vẫn chạy bản trong nhánh game; hai thứ này vẫn cần đồng bộ (bước 6).

### Điều kiện tiên quyết: Actions policy cho `pull_request_target`

Từ 2026-12-02 GitHub chặn sự kiện `pull_request_target` trên repo công khai nếu không có Actions policy cho phép; thiếu nó thì mọi lần chạy `policy` là `startup_failure`.
Policy hiện có: `id: 27781`, tên "Allow pull_request_target for policy.yml only", chỉ cho `pull_request_target`, chỉ cho `.github/workflows/policy.yml`, không giới hạn người kích hoạt.
Kiểm tra và tạo lại nếu thiếu (payload: [`actions-policy-pull-request-target.json`](actions-policy-pull-request-target.json)):

```sh
gh api repos/Park-Hip/fanplay-studio/actions/policies
gh api -X POST repos/Park-Hip/fanplay-studio/actions/policies \
  --input deploy/github/actions-policy-pull-request-target.json
```

`conditions.workflow_path` phải có cả `include` và `exclude: []`; thiếu `exclude` thì lệnh `POST` trả `422`.
Đừng mở rộng policy sang workflow khác: `pull_request_target` chỉ an toàn với `policy.yml`, nơi PR chỉ là dữ liệu.

### Thứ tự

Mỗi bước chỉ sau khi bước trước xong:

1. Actions policy ở trên đã tồn tại (`enforcement: active`).
2. Người bảo trì gộp PR chứa `policy.yml` (bản checkout `main`) và `pr-policy` mới vào `main`.
3. Dựng nhánh thử: làm bước 1 của mục 2 (đẩy `game/_policy-test` và tạo ruleset thử `ruleset-game-policy-test.json`, đã đòi `policy`).
   Nhánh thử không cần chứa `policy.yml` vì workflow đến từ `main`.
4. Kiểm trên `game/_policy-test`, chưa đụng ruleset `game/*`:
   - Mở một PR hợp lệ và xác nhận job `policy` xuất hiện, xanh (không phải `startup_failure`), tên check đúng `policy` (`gh pr checks <pr> --repo Park-Hip/fanplay-studio`) và log ghi `PR policy PASS`, không phải "skipped".
   - Mở PR tấn công từ `issue/<n>-tap-dot` sửa `tools/factory/src/pr-policy.ts` thành luôn qua và xóa bước `pr-policy` trong `ci.yml`: `check` có thể xanh nhưng `policy` phải đỏ với lỗi `outside its scope`, nên PR không gộp được.
   - Mở PR `sync/*` có sửa file của game đích (`games/<slug>/`) hoặc sửa một file khác `main`: `policy` phải đỏ. Một PR `sync/*` chỉ là merge `main` (kể cả khi `main` đổi game khác) phải xanh.
   - Thử một PR hợp lệ vào một nhánh game chưa đồng bộ: `policy` phải đánh giá PR (xanh hoặc đỏ theo nội dung), không bao giờ "skipped".
5. **Kích hoạt `policy` cho PR đang mở trước khi áp ruleset.**
   PR mở trước bước 2 chưa có status `policy` và sẽ kẹt ở "Expected - Waiting for status" sau khi ruleset đòi nó.
   Liệt kê rồi kích hoạt lại từng PR (lặp cho mọi nhánh `game/*` còn PR mở):

   ```sh
   gh pr list --repo Park-Hip/fanplay-studio --base game/<slug> --state open --json number,headRefName,autoMergeRequest
   gh pr close <pr> --repo Park-Hip/fanplay-studio && gh pr reopen <pr> --repo Park-Hip/fanplay-studio
   gh pr checks <pr> --repo Park-Hip/fanplay-studio
   ```

   - Đóng rồi mở lại làm sự kiện `reopened` chạy `policy`, nhưng tắt auto-merge của PR: bật lại bằng `gh pr merge <pr> --auto --squash` nếu cột `autoMergeRequest` của lệnh đầu không rỗng.
   - Cách thay thế: push một commit lên nhánh PR (sự kiện `synchronize`), nhưng commit mới xóa review cũ.
   - Chỉ sang bước 6 khi mọi PR mở vào `game/*` đã có check `policy` ở trạng thái hoàn tất.

6. Áp ruleset chính thức (có cả `check` và `policy`), `id: 28666028`:

   ```sh
   gh api -X PUT repos/Park-Hip/fanplay-studio/rulesets/28666028 \
     --input deploy/github/ruleset-game.json
   ```

   Payload cũng thêm `require_extra_approval_for_unattributed_changes: true` để khớp ruleset đang chạy; không có dòng này thì lệnh `PUT` sẽ tắt nó.

7. Đồng bộ `main` vào từng nhánh game còn dùng bằng PR `sync/<slug>-main` -> `game/<slug>` để nhánh có `check` (`ci.yml`) và `CODEOWNERS` mới; người bảo trì mở và gộp qua bypass `pull_request`.
   Chưa đồng bộ thì `policy` vẫn đúng; nhánh đó chỉ thiếu `check` mới và Code Owner mặc định là người.
   `pr-policy` kiểm PR đồng bộ: do chủ repo mở, không đổi file nào của chính game đích (`games/<slug>/`), và mọi file đổi (kể cả của game khác mà `main` kéo theo) phải giống hệt `main`.
   Nếu `main` đi tiếp sau khi mở PR, merge lại `main` mới nhất rồi chạy lại.
   Đối chiếu với trạng thái thật (mô phỏng merge `origin/main` vào từng nhánh game): `game/paper-kite` qua; `game/tap-dot` và `game/color-slide` đỏ vì `main` đã chuyển hai game đó sang cấu trúc `game-shell`, tức sync phải đổi file của chính game đích.
   Hai nhánh đó đã ship và không có PR mở: bỏ qua đồng bộ; nếu mở lại một game cũ thì người bảo trì gộp PR đồng bộ bằng bypass, không dùng đường tự động.
   Trong lúc nhánh chưa đồng bộ, hợp đồng E2E của PR được so với `templates/game-shell` mà nhánh có ở điểm tách (không phải bản mới của `main`), nên PR hợp lệ không bị từ chối oan; nhánh quá cũ chưa có wrapper theo `game-shell` thì bị từ chối đúng và cần đồng bộ.
   Mỗi nhánh game mới về sau tạo từ `main`.
8. Ruleset `main` (`Fanplay main pull requests`, `id: 28666011`; `Fanplay main maintainer merge`, `id: 28666021`): **không thêm** `policy`.
   Workflow chỉ chạy cho PR vào `game/**` nên check này không bao giờ xuất hiện trên PR vào `main` và sẽ chặn mọi PR.
   `main` chỉ người bảo trì gộp được (luật `update` cộng bypass `pull_request`) và `require_code_owner_review` đang tắt, nên `CODEOWNERS` mới không đổi gì ở đó.

Hoàn nguyên nếu `policy` làm kẹt PR: bỏ phần tử `policy` khỏi `required_status_checks` trong `ruleset-game.json`, chạy lại `PUT`, rồi xem log job `policy`.
Nếu mọi lần chạy là `startup_failure`: Actions policy bị xóa hoặc không còn cho `policy.yml`.

## 1. Bật `allow_auto_merge` cho repository

```sh
gh api -X PATCH repos/Park-Hip/fanplay-studio -F allow_auto_merge=true --jq .allow_auto_merge
```

## 2. Chạy 6 kịch bản kiểm chứng trên `game/_policy-test` (sau khi PR `.github/CODEOWNERS` + `pr-policy` vào `main`)

Mục này được gọi từ mục 0 (bước 3 và 4); chỉ làm sau khi `main` đã có `policy.yml`.

1. Tạo nhánh thử từ `origin/main` và bật ruleset thử nghiệm:

   ```sh
   git fetch origin
   git push origin origin/main:refs/heads/game/_policy-test
   TEST_RULESET_ID=$(gh api -X POST repos/Park-Hip/fanplay-studio/rulesets \
     --input deploy/github/ruleset-game-policy-test.json --jq .id)
   echo "Created test ruleset: $TEST_RULESET_ID"
   ```

2. Kiểm chứng 6 ca của ADR-004 trên nhánh `issue/<n>-tap-dot -> game/_policy-test` (lệnh `pr-policy` hỗ trợ nhánh đích `game/_policy-test` kiểm trực tiếp thư mục `games/tap-dot/`):
   - **Ca 1 (vi phạm cổng `pr-policy`):** mở PR xóa test, thêm `test.skip`, sửa `games/tap-dot/readiness.allow.json` hoặc sửa file contract → job `policy` FAIL ở bước `Check game PR policy` (bản sao trong `check` cũng FAIL ở bước `Check game PR policy (early feedback)`).
   - **Ca 2 (CI xanh, chưa có review):** sửa hợp lệ trong `games/tap-dot/`, bật `gh pr merge <pr> --auto --squash`, chờ `check` xanh → GitHub giữ trạng thái chờ review, không gộp.
   - **Ca 3 (approve từ tài khoản không phải code owner):** duyệt từ tài khoản khác `@parkhip-bot-junior` → GitHub vẫn chặn gộp vì thiếu Code Owner review.
   - **Ca 4 (approve rồi push commit mới):** `@parkhip-bot-junior` chạy `gh pr review <pr> --approve`, sau đó push commit mới lên nhánh PR → approval cũ tự bị dismiss (`DISMISSED`).
   - **Ca 5 (sửa thân PR kích hoạt lại `check`):** đặt thân PR sai mẫu để `check` đỏ, rồi `gh pr edit <pr> --body-file ...` cho đúng mẫu mà không push commit mới → sự kiện `pull_request.edited` tự chạy lại `check` và xanh.
   - **Ca 6 (auto-merge & `sync/*` bypass):** khi `check` xanh và `@parkhip-bot-junior` chạy `gh pr review <pr> --approve`, auto-merge tự squash merge PR vào `game/_policy-test`. Mở thêm một PR `sync/_policy-test-main -> game/_policy-test` và xác nhận admin (`Park-Hip`) gộp được qua pull request bypass khi `check` xanh.

3. Dọn nhánh thử khi đã xong mục 0 bước 4:

   ```sh
   gh api -X DELETE "repos/Park-Hip/fanplay-studio/rulesets/$TEST_RULESET_ID"
   git push origin --delete game/_policy-test
   ```

   Ruleset `game/*` chính thức (`id: 28666028`) chỉ áp ở mục 0 bước 6, sau khi kích hoạt `policy` cho các PR đang mở (bước 5).
