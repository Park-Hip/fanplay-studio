# Skill: new-game

**Dùng khi:** bắt đầu một game mới.
**Đầu vào:** slug (chữ thường, số, gạch nối; ví dụ `cho-dem-rush`), tên game, Channel DNA hoặc ý tưởng.
**Đầu ra:** worktree `../fanplay-worktrees/<slug>` trên nhánh `game/<slug>`, có `games/<slug>/BRIEF.md` đã điền và đã commit.

## Các bước

Chạy từ thư mục gốc repo chính.

1. Tạo worktree và nhánh riêng cho game:

   ```sh
   git worktree add ../fanplay-worktrees/<slug> -b game/<slug>
   cd ../fanplay-worktrees/<slug>
   pnpm install
   ```

   Bằng chứng: `git worktree list` có dòng cho `<slug>`.

2. Tạo game từ template:

   ```sh
   pnpm factory new <slug> --title "<Tên game>"
   ```

   Bằng chứng: lệnh in `Created games/<slug>` và thoát với mã 0.

3. Điền `games/<slug>/BRIEF.md`.
   Xem ví dụ đã điền ở `templates/game-phaser/BRIEF.md`.
   Mỗi tiêu chí nghiệm thu phải kiểm được bằng test hoặc ảnh chụp.
   Bằng chứng: `grep -c TODO games/<slug>/BRIEF.md` in ra `0`.

4. Commit:

   ```sh
   git add games/<slug> pnpm-lock.yaml
   git commit -m "Start <slug>: brief"
   ```

5. Bàn giao cho một Builder theo mẫu trong `AGENTS.md`, với working folder là `../fanplay-worktrees/<slug>`.

## Lỗi thường gặp

| Thông báo                                            | Cách xử lý                                                     |
| ---------------------------------------------------- | -------------------------------------------------------------- |
| `Invalid slug`                                       | Đổi slug cho đúng mẫu; không dùng dấu, gạch dưới, chữ hoa      |
| `already exists`                                     | Slug đã có game; chọn slug khác hoặc hỏi Chief                 |
| `fatal: a branch named 'game/<slug>' already exists` | Game đã được bắt đầu trước đó; hỏi Chief trước khi làm gì tiếp |
