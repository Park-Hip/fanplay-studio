# Skill: ship-game

**Ai dùng:** Chief, khi mọi issue của game đã merge.
**Đầu vào:** slug.
**Đầu ra:** link chơi thử của đúng bản trên `game/<slug>`, và một PR `game/<slug>` vào `main` chờ người duyệt.

## Các bước

Chạy trong worktree `chief`.

1. Lấy đúng đầu nhánh game:

   ```sh
   git fetch origin
   git switch --detach origin/game/<slug>
   pnpm install
   ```

2. Verify và đăng bản chơi thử:

   ```sh
   pnpm factory verify <slug>
   pnpm factory preview <slug>
   ```

   `preview` chỉ đăng bản vừa PASS và in dòng `Play: <link>`.
   Thiếu `FACTORY_PREVIEW_DIR` nghĩa là máy này chưa có trang chơi thử: báo người, vẫn làm tiếp bước 3.

3. Mở PR vào `main`:

   ```sh
   gh pr create --base main --head game/<slug> --title "[<slug>] <Tên game>" --body-file - <<'EOF'
   Chơi thử: <link>
   Issue đã làm: #<n>, #<n>, ...

   <bản tóm tắt mà pnpm factory verify in ra, nguyên văn>
   EOF
   ```

4. Gửi người trong chat: link chơi thử, link PR, SHA.
   Merge vào `main` là việc của người.
