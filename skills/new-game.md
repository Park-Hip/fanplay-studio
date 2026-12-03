# Skill: new-game

**Ai dùng:** Chief.
**Đầu vào:** ý tưởng của người, một slug (chữ thường, số, gạch nối; ví dụ `cho-dem-rush`) và tên game.
**Đầu ra:** nhánh `game/<slug>` trên GitHub có `games/<slug>/BRIEF.md` đã điền, và bản tóm tắt BRIEF gửi người duyệt.

## Các bước

Chạy trong worktree `chief`.

1. Tạo nhánh game từ `main` mới nhất:

   ```sh
   git fetch origin
   git switch -c game/<slug> origin/main
   pnpm install
   ```

2. Tạo game từ template:

   ```sh
   pnpm factory new <slug> --title "<Tên game>"
   ```

   Bằng chứng: lệnh in `Created games/<slug>` và thoát với mã 0.
   Game mới là bản sao game mẫu Star Catcher; issue đầu tiên sẽ thay vòng chơi.

3. Điền `games/<slug>/BRIEF.md`; ví dụ đã điền ở `templates/game-phaser/BRIEF.md`.
   - Tối đa 5 tiêu chí nghiệm thu, đánh số 1-5; mỗi tiêu chí kiểm được bằng một test hoặc một ảnh chụp.
   - Vòng chơi cốt lõi dưới 30 giây, vừa một màn hình, điều khiển bằng chạm và chuột.
   - Lấy ý tưởng từ game có sẵn thì thêm mục "Nguồn cảm hứng": chỉ lấy luật chơi; tên, hình, màu, level là của mình.
   - Asset nào cũng có nguồn và giấy phép; mặc định là vẽ bằng code.

   Bằng chứng: `grep -c TODO games/<slug>/BRIEF.md` in ra `0`.

4. Format (CI chặn file sai format, kể cả bảng trong BRIEF), commit, push, rồi trả nhánh cho người khác dùng:

   ```sh
   pnpm exec prettier --write games/<slug>
   git add games/<slug> pnpm-lock.yaml
   git commit -m "[<slug>] Brief"
   git push -u origin game/<slug>
   git switch --detach
   ```

5. Gửi người trong chat: logline, core loop, bảng tiêu chí nghiệm thu, link nhánh.
   Chờ người trả lời "ok" hoặc yêu cầu sửa; sửa thì quay lại bước 3 trên cùng nhánh (`git switch game/<slug>`).

## Lỗi thường gặp

| Thông báo                                     | Cách xử lý                                                |
| --------------------------------------------- | --------------------------------------------------------- |
| `Invalid slug`                                | Đổi slug cho đúng mẫu; không dùng dấu, gạch dưới, chữ hoa |
| `already exists`                              | Slug đã có game; chọn slug khác hoặc hỏi người            |
| `a branch named 'game/<slug>' already exists` | Game đã được bắt đầu; hỏi người trước khi làm gì tiếp     |
