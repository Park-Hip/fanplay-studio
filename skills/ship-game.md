# Skill: ship-game

**Ai dùng:** Chief, khi mọi issue của game đã merge (`SHIP_GAME`).
**Đầu vào:** slug.
**Đầu ra:** link chơi thử của đúng bản trên `game/<slug>`, và một PR `game/<slug>` vào `main` có CI xanh chờ người duyệt.

> **Lưu ý kiến trúc v0.3 (ADR-003):**
>
> - Chief **không** chạy lại full `pnpm factory verify <slug>` để mở PR ship vào `main` khi CI trên commit hiện tại (`origin/game/<slug>` HEAD) đã xanh (hoặc ngay sau khi mở PR `game/<slug> -> main` kích hoạt CI `check` xanh trên đúng SHA đó).
> - Trong suốt v0.3 (cho tới khi v0.4 chuyển sang release artifact theo định danh đầu vào từ CI), `sourceHash` và `distHash` cục bộ trong `.factory/verify-report.json` **vẫn tiếp tục bảo vệ** `pnpm factory preview <slug>` và `pnpm factory package <slug>`.

## Các bước

Chạy trong worktree `chief`.

1. Lấy đúng đầu nhánh game và ghi nhận `<sha>` đầy đủ:

   ```sh
   git fetch origin
   git switch --detach origin/game/<slug>
   sha=$(git rev-parse HEAD)
   echo "$sha"
   ```

2. Đăng bản chơi thử (nếu máy có cấu hình `FACTORY_PREVIEW_DIR`):
   - Thiếu `FACTORY_PREVIEW_DIR` nghĩa là máy này chưa có trang chơi thử: ghi nhận để báo người, bỏ qua bước này và sang bước 3 (không chạy `verify`).
   - Vì `distHash` cục bộ vẫn khóa `pnpm factory preview` (và `pnpm factory package`) ở v0.3, hãy dùng lại bản build đã PASS có cùng cây nguồn `games/<slug>` trên máy (chỉ đọc, không sửa worktree khác):

     ```sh
     if [ -d ../builder ] && [ "$(git -C ../builder rev-parse HEAD:games/<slug> 2>/dev/null)" = "$(git rev-parse HEAD:games/<slug>)" ]; then
       pnpm --dir ../builder factory preview <slug>
     else
       pnpm factory preview <slug>
     fi
     ```

   - Chỉ khi trên máy chưa có bản `dist/` đã PASS khớp `sourceHash`/`distHash` của `HEAD:games/<slug>` (ví dụ nhánh `game/<slug>` có thêm commit đồng bộ sau lượt `verify` cuối của Builder) mới cần `pnpm install && pnpm factory verify <slug>` rồi chạy `pnpm factory preview <slug>`.
   - `preview` in dòng `Play: <link>`.

3. Mở PR vào `main` và xác nhận CI `check` xanh trên đúng `<sha>` (không chạy lại `pnpm factory verify` khi CI trên `<sha>` đã xanh):

   ```sh
   gh run list --workflow ci.yml --commit "$sha" --status success --limit 1 --json databaseId,url --jq '.[0]'
   ```

   Mở PR `game/<slug>` vào `main` (nếu chưa mở):

   ```sh
   gh pr create --base main --head game/<slug> --title "[<slug>] <Tên game>" --body-file - <<'EOF'
   Chơi thử: <link hoặc "chưa cấu hình FACTORY_PREVIEW_DIR">
   Issue đã làm: #<n>, #<n>, ...
   SHA: <sha>
   Bằng chứng CI (`check` + `e2e-evidence`): https://github.com/<owner>/<repo>/commit/<sha>/checks
   EOF
   ```

   Nếu ở đầu bước 3 commit `<sha>` chưa có lượt CI `check` xanh sẵn (vì commit squash trên `game/<slug>` chỉ chạy `ci.yml` khi mở PR vào `main`), chờ luôn CI của PR vừa mở hoàn tất trong lượt bằng:

   ```sh
   gh pr checks <pr> --watch --interval 20
   ```

   Nếu CI đỏ, dừng và báo người kèm link lượt chạy lỗi; không tự sửa code.

4. Gửi người trong chat: link chơi thử, link PR vào `main`, link lượt CI xanh và `<sha>`.
   Merge vào `main` (và chạy `skills/package-game.md`, nơi `distHash` cục bộ cũng tiếp tục bảo vệ gói ZIP trong v0.3) là việc của người.
