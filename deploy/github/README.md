# Cấu hình GitHub Ruleset `game/*` và kiểm chứng ADR-004

Thư mục này lưu payload chuẩn cho Ruleset bảo vệ nhánh `game/*` theo [ADR-004](../../docs/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md):

- `ruleset-game-policy-test.json`: ruleset thử nghiệm chỉ nhắm vào `refs/heads/game/_policy-test` để chạy đủ 6 kịch bản kiểm chứng trước khi bật cho toàn bộ `game/*`.
- `ruleset-game.json`: ruleset chính thức cho `refs/heads/game/*` (cập nhật ruleset `Fanplay game CI`, `id: 28666028`):
  - Cấm xóa nhánh (`deletion`) và cấm force-push (`non_fast_forward`).
  - Bắt buộc Pull Request với `required_approving_review_count: 1`, `require_code_owner_review: true` (`.github/CODEOWNERS` gán `games/** @parkhip-bot-junior`), `dismiss_stale_reviews_on_push: true`.
  - Bắt buộc required check `check` từ GitHub Actions (`integration_id: 15368`, `strict_required_status_checks_policy: true`, `do_not_enforce_on_create: true`).
  - Admin (`Park-Hip`, `actor_id: 136546121`) chỉ được bypass ở chế độ `pull_request` (không push thẳng); dùng để gộp PR đồng bộ `sync/* -> game/<slug>`.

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
   - **Ca 1 (vi phạm cổng `pr-policy`):** mở PR xóa test, thêm `test.skip`, sửa `games/tap-dot/readiness.allow.json` hoặc sửa file contract → job `check` FAIL ngay ở bước `Check game PR policy`.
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
