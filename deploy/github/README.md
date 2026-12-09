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
2. Đồng bộ `main` vào từng nhánh game đang có (`game/tap-dot`, `game/color-slide`, `game/paper-kite`) bằng PR `sync/<slug>-main` -> `game/<slug>`, người bảo trì gộp qua bypass `pull_request` như mọi lần đồng bộ.
   Mỗi nhánh game mới về sau phải tạo từ `main` đã có `policy.yml`.
3. Chưa đổi ruleset. Mở một PR hợp lệ vào một nhánh game (hoặc dùng `game/_policy-test`, mục 2) và kiểm job `policy` xuất hiện, xanh, tên check đúng `policy`:

   ```sh
   gh pr checks <pr> --repo Park-Hip/fanplay-studio
   ```

4. Thử đường tấn công trên `game/_policy-test`: PR từ `issue/<n>-tap-dot` sửa `tools/factory/src/pr-policy.ts` thành luôn qua và xóa bước `pr-policy` trong `ci.yml`. Kết quả đúng: `check` có thể xanh nhưng `policy` đỏ với lỗi `outside its scope`, nên PR không gộp được khi ruleset đòi `policy`.
5. Áp ruleset chính thức (có cả `check` và `policy`), `id: 28666028`:

   ```sh
   gh api -X PUT repos/Park-Hip/fanplay-studio/rulesets/28666028 \
     --input deploy/github/ruleset-game.json
   ```

   Payload cũng thêm `require_extra_approval_for_unattributed_changes: true` để khớp ruleset đang chạy; không có dòng này thì lệnh `PUT` sẽ tắt nó.

6. Ruleset `main` (`Fanplay main pull requests`, `id: 28666011`; `Fanplay main maintainer merge`, `id: 28666021`): **không thêm** `policy`. Workflow chỉ chạy cho PR vào `game/**` nên check này không bao giờ xuất hiện trên PR vào `main` và sẽ chặn mọi PR. `main` chỉ người bảo trì gộp được (luật `update` cộng bypass `pull_request`) và `require_code_owner_review` đang tắt, nên `CODEOWNERS` mới không đổi gì ở đó.

Hoàn nguyên nếu `policy` làm kẹt PR: bỏ phần tử `policy` khỏi `required_status_checks` trong `ruleset-game.json`, chạy lại `PUT`, rồi xem log job `policy`.

## 1. Bật `allow_auto_merge` cho repository

```sh
gh api -X PATCH repos/Park-Hip/fanplay-studio -F allow_auto_merge=true --jq .allow_auto_merge
```

## 2. Chạy 6 kịch bản kiểm chứng trên `game/_policy-test` (sau khi PR `.github/CODEOWNERS` + `pr-policy` vào `main`)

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

3. Dọn nhánh thử và nâng cấp ruleset `game/*` chính thức (`id: 28666028`):

   ```sh
   gh api -X DELETE "repos/Park-Hip/fanplay-studio/rulesets/$TEST_RULESET_ID"
   git push origin --delete game/_policy-test

   gh api -X PUT repos/Park-Hip/fanplay-studio/rulesets/28666028 \
     --input deploy/github/ruleset-game.json
   ```
