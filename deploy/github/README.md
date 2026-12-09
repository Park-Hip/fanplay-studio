# Cấu hình GitHub Ruleset `game/*` và kiểm chứng ADR-004, ADR-010

Thư mục này lưu payload chuẩn cho Ruleset bảo vệ nhánh `game/*` theo [ADR-004](../../docs/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md) và [ADR-010](../../docs/factory/decisions/adr-010-base-sourced-policy-gate.md):

- `ruleset-game-policy-test.json`: ruleset thử nghiệm chỉ nhắm vào `refs/heads/game/_policy-test` để chạy đủ 6 kịch bản kiểm chứng trước khi bật cho toàn bộ `game/*`.
- `ruleset-game.json`: ruleset chính thức cho `refs/heads/game/*` (cập nhật ruleset `Fanplay game CI`, `id: 28666028`):
  - Cấm xóa nhánh (`deletion`) và cấm force-push (`non_fast_forward`).
  - Bắt buộc Pull Request với `required_approving_review_count: 1`, `require_code_owner_review: true` (`.github/CODEOWNERS`: `Park-Hip` sở hữu mặc định mọi đường dẫn, `@parkhip-bot-junior` chỉ sở hữu `games/**`), `dismiss_stale_reviews_on_push: true`, `require_extra_approval_for_unattributed_changes: true`.
  - Bắt buộc hai required check từ GitHub Actions (`integration_id: 15368`, `strict_required_status_checks_policy: true`, `do_not_enforce_on_create: true`): `check` ([`ci.yml`](../../.github/workflows/ci.yml)) và `policy` ([`policy.yml`](../../.github/workflows/policy.yml), ADR-010). **Chưa áp dụng ngay:** xem [mục 0](#0-bật-cổng-policy-adr-010-thứ-tự-bắt-buộc).
  - Admin (`Park-Hip`, `actor_id: 136546121`) chỉ được bypass ở chế độ `pull_request` (không push thẳng); dùng để gộp PR đồng bộ `sync/* -> game/<slug>`.

## 0. Bật cổng `policy` (ADR-010): thứ tự bắt buộc

`policy.yml` chạy bằng `pull_request_target`: GitHub đọc file workflow và code từ nhánh **đích** của PR (`game/<slug>`), còn PR chỉ được tải về dưới dạng git object để `pr-policy` đọc.
Hệ quả: workflow này không chạy trên chính PR đưa nó vào, và chỉ có hiệu lực trên `game/<slug>` sau khi nhánh đó chứa `policy.yml`.
`.github/CODEOWNERS` cũng được GitHub đọc từ nhánh đích, nên `Park-Hip` chỉ là Code Owner mặc định trên `game/<slug>` sau cùng đợt đồng bộ này.
Nếu áp ruleset có `policy` trước khi nhánh game chứa workflow, mọi PR vào nhánh đó chờ mãi một check không bao giờ chạy.

Làm đúng thứ tự, mỗi bước chỉ sau khi bước trước xong:

1. Người bảo trì gộp PR chứa `policy.yml`, `CODEOWNERS` mới và `pr-policy` mới vào `main` (PR vào `main` không kích hoạt `policy` vì workflow chỉ lọc `game/**`).
2. Đồng bộ `main` vào từng nhánh game còn dùng bằng PR `sync/<slug>-main` -> `game/<slug>`, người bảo trì mở và gộp qua bypass `pull_request` như mọi lần đồng bộ.
   `pr-policy` kiểm PR này: do chủ repo mở, không đổi file nào của chính game đích (`games/<slug>/`), và mọi file đổi (kể cả của game khác mà `main` kéo theo) phải giống hệt `main`.
   Nếu `main` đi tiếp sau khi mở PR, merge lại `main` mới nhất rồi chạy lại.
   Đối chiếu với trạng thái thật (mô phỏng merge `origin/main` vào từng nhánh game): `game/paper-kite` qua; `game/tap-dot` và `game/color-slide` đỏ vì `main` đã chuyển hai game đó sang cấu trúc `game-shell`, tức sync phải đổi file của chính game đích.
   Hai nhánh đó đã ship và không có PR mở: bỏ qua đồng bộ; nếu mở lại một game cũ thì người bảo trì gộp PR đồng bộ bằng bypass, không dùng đường tự động.
   Mỗi nhánh game mới về sau phải tạo từ `main` đã có `policy.yml`.
3. Chuẩn bị nhánh thử: làm bước 1 của mục 2 (đẩy `game/_policy-test` từ `main` và tạo ruleset thử `ruleset-game-policy-test.json`, đã đòi `policy`).
   Chỉ làm sau bước 2 vì nhánh thử phải chứa `policy.yml`.
4. Kiểm trên `game/_policy-test`, chưa đụng ruleset `game/*`:
   - Mở một PR hợp lệ và xác nhận job `policy` xuất hiện, xanh, tên check đúng `policy` (`gh pr checks <pr> --repo Park-Hip/fanplay-studio`).
   - Mở PR tấn công từ `issue/<n>-tap-dot` sửa `tools/factory/src/pr-policy.ts` thành luôn qua và xóa bước `pr-policy` trong `ci.yml`: `check` có thể xanh nhưng `policy` phải đỏ với lỗi `outside its scope`, nên PR không gộp được.
   - Mở PR `sync/*` có sửa file của game đích (`games/<slug>/`) hoặc sửa một file khác `main`: `policy` phải đỏ. Một PR `sync/*` chỉ là merge `main` (kể cả khi `main` đổi game khác) phải xanh.
5. **Kích hoạt `policy` cho PR đang mở trước khi áp ruleset.**
   PR mở trước bước 2 không có workflow trên nhánh đích khi sự kiện `opened` xảy ra, nên không bao giờ có status `policy` và sẽ kẹt ở "Expected - Waiting for status" sau khi ruleset đòi nó.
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
   gh api -X PUT repos/Park-Hip/fanplay-studio/rulesets/28666028      --input deploy/github/ruleset-game.json
   ```

   Payload cũng thêm `require_extra_approval_for_unattributed_changes: true` để khớp ruleset đang chạy; không có dòng này thì lệnh `PUT` sẽ tắt nó.

7. Ruleset `main` (`Fanplay main pull requests`, `id: 28666011`; `Fanplay main maintainer merge`, `id: 28666021`): **không thêm** `policy`.
   Workflow chỉ chạy cho PR vào `game/**` nên check này không bao giờ xuất hiện trên PR vào `main` và sẽ chặn mọi PR.
   `main` chỉ người bảo trì gộp được (luật `update` cộng bypass `pull_request`) và `require_code_owner_review` đang tắt, nên `CODEOWNERS` mới không đổi gì ở đó.

Hoàn nguyên nếu `policy` làm kẹt PR: bỏ phần tử `policy` khỏi `required_status_checks` trong `ruleset-game.json`, chạy lại `PUT`, rồi xem log job `policy`.

## 1. Bật `allow_auto_merge` cho repository

```sh
gh api -X PATCH repos/Park-Hip/fanplay-studio -F allow_auto_merge=true --jq .allow_auto_merge
```

## 2. Chạy 6 kịch bản kiểm chứng trên `game/_policy-test` (sau khi PR `.github/CODEOWNERS` + `pr-policy` vào `main`)

Mục này được gọi từ [mục 0](#0-bật-cổng-policy-adr-010-thứ-tự-bắt-buộc) (bước 3 và 4); chỉ làm sau khi `main` đã có `policy.yml`, vì `game/_policy-test` tạo từ `main`.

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
