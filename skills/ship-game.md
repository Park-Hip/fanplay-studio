# Skill: ship-game

**Ai dùng:** Chief (trong worktree `chief`), khi nhận `Action: SHIP_GAME` (mọi issue nhãn `game:<slug>` đã đóng).
**Đầu vào:** `<slug>`.
**Đầu ra:** link chơi thử và PR `game/<slug>` vào `main` có CI `check` xanh chờ người duyệt ([ADR-003](../factory/archive/decisions/adr-003-build-once-and-evidence-review.md)).

## Các bước

1. Checkout đầu nhánh `origin/game/<slug>` và ghi lại `<sha>`:

   ```sh
   git fetch origin
   git switch --detach origin/game/<slug>
   sha=$(git rev-parse HEAD)
   ```

2. Đăng bản chơi thử (nếu máy có `FACTORY_PREVIEW_DIR`; nếu chưa cấu hình thì ghi nhận báo người và sang bước 3):
   - Ở v0.3, `sourceHash` / `distHash` cục bộ trong `.factory/verify-report.json` vẫn khóa `preview` và `package`; ưu tiên dùng lại bản build đã `PASS` khớp cây `HEAD:games/<slug>` trên máy (chỉ đọc, không sửa worktree khác):

     ```sh
     if [ -d ../builder ] && [ "$(git -C ../builder rev-parse HEAD:games/<slug> 2>/dev/null)" = "$(git rev-parse HEAD:games/<slug>)" ]; then
       pnpm --dir ../builder factory preview <slug>
     else
       pnpm factory preview <slug>
     fi
     ```

   - Chỉ khi trên máy chưa có `dist/` khớp `sourceHash`/`distHash` của `HEAD:games/<slug>` mới chạy `pnpm install && pnpm factory verify <slug>` rồi `pnpm factory preview <slug>`.

3. Mở PR `game/<slug>` vào `main` và xác nhận CI `check` xanh trên `<sha>` (không chạy lại full `verify` khi CI đã xanh):

   ```sh
   gh pr create --base main --head game/<slug> --title "[<slug>] <Tên game>" --body-file - <<'EOF'
   Chơi thử: <link hoặc "chưa cấu hình FACTORY_PREVIEW_DIR">
   Issue đã làm: #<n>, #<n>, ...
   SHA: <sha>
   Bằng chứng CI (`check` + `e2e-evidence`): https://github.com/<owner>/<repo>/commit/<sha>/checks
   EOF
   gh pr checks <pr> --watch --interval 20
   ```

   Nếu CI đỏ, dừng và báo người kèm link lượt chạy lỗi (không tự sửa code).

4. Gửi người trong luồng: link chơi thử, link PR vào `main`, link lượt CI xanh và `<sha>`. Việc merge vào `main` và đóng gói nộp Portal ([`package-game.md`](package-game.md)) thuộc về con người.
