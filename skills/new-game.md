# Skill: new-game

**Ai dùng:** Chief.
**Đầu vào:** ý tưởng của người, một slug (chữ thường, số, gạch nối; ví dụ `cho-dem-rush`) và tên game.
**Đầu ra:** luồng chat trong group `"Factory"` có tiêu đề chuẩn `[<slug>] <Tên game>`, nhánh `game/<slug>` trên GitHub có `games/<slug>/BRIEF.md` đã điền đủ (bảng tiêu chí có cột `Kiểm được thế nào`), cùng bản tóm tắt BRIEF và checklist duyệt gửi người.

## Các bước

Chạy trong worktree `chief`.

0. Kiểm tra tiêu đề luồng chat trong group `"Factory"` (bắt buộc cho `pnpm factory tick <slug>`):
   - Luồng (task/thread) của game trong room `"Factory"` **phải đặt tiêu đề bắt đầu bằng `[<slug>] <Tên game>`** (ví dụ `[cho-dem-rush] Chợ Đêm Rush`).
   - Bộ điều phối `pnpm factory tick <slug>` tự động tra cứu duy nhất một luồng đang mở có tiền tố `[<slug>]` để giao việc cho Builder và Reviewer (nếu có `0` hoặc `> 1` luồng khớp `[<slug>]`, `tick` sẽ từ chối với mã thoát `2` cho tới khi đổi đúng tên luồng hoặc gắn tường minh một lần bằng `pnpm factory tick <slug> --thread <threadId>`).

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
   Game mới bắt đầu từ vỏ tối giản `templates/game-shell/` (không có gameplay mẫu); issue đầu tiên sẽ dựng khung chơi được và `e2e/gameplay.spec.ts`.

3. Điền `games/<slug>/BRIEF.md` (xem ví dụ đã điền ở `games/color-slide/BRIEF.md` và `games/tap-dot/BRIEF.md`):
   - Tối đa 5 tiêu chí nghiệm thu riêng của game, đánh số 1–5; hành vi nền tảng Playables (vòng đời SDK, lưu/khôi phục có version, tạm dừng khi YouTube `pause`, âm thanh, ngôn ngữ) đã thuộc `@fanplay/playables-e2e` qua `e2e/contract.spec.ts`.
   - Mở rộng bảng `## Tiêu chí nghiệm thu` thành **5 cột**, bổ sung cột `Kiểm được thế nào` để chỉ rõ trạng thái và hook cần có trước khi chia issue:

     ```markdown
     | #   | Hành động | Kết quả mong đợi | Kiểm bằng | Kiểm được thế nào |
     | --- | --------- | ---------------- | --------- | ----------------- |
     ```

     Trong cột `Kiểm được thế nào`, ghi cụ thể cho từng dòng:
     - Trường đọc qua `DebugState.game` (ví dụ `phase`, `score`, `bestScore`, `timeLeftMs`, toạ độ mục tiêu theo CSS pixel);
     - Bước tiến thời gian tất định `game.advance(ms)` nếu tiêu chí phụ thuộc thời gian (không chờ đồng hồ thật);
     - Tham số test có kiểu đọc qua `E2EConfig` / `e2eNumber` nếu test cần rút ngắn hay cố định thông số (để Builder không phải ép kiểu `as ...`).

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

5. Gửi người trong chat: logline, core loop, bảng tiêu chí nghiệm thu 5 cột, link nhánh `game/<slug>`, kèm nguyên văn **Checklist duyệt BRIEF** dưới đây để người rà trước khi trả lời `"ok"`:

   ```markdown
   Checklist duyệt BRIEF (rà trước khi trả lời "ok"):

   1. Vòng chơi ≤ 30 giây, chơi được bằng chạm + chuột ở dọc/ngang/vuông, và khác rõ cơ chế/bố cục với các game đã có trong `games/`?
   2. Mọi tiêu chí có yếu tố thời gian/chuyển động đều kiểm được bằng `game.advance(ms)` và các trường `DebugState.game` ở cột `Kiểm được thế nào` (không chờ đồng hồ thật)?
   3. Tham số test riêng (nếu cần) đều đọc được qua `E2EConfig` / `e2eNumber` có kiểu, không đòi sửa file contract hay ép kiểu `as ...`?
   4. Phạm vi vừa khung Phaser 2D hiện tại (không gọi mạng, không 3D, không multiplayer) và tách được thành 3–6 issue dưới ~300 dòng mỗi issue?
   5. Nội dung phù hợp 13+, không IP bên thứ ba, mọi asset và yếu tố gắn với kênh đều đã ghi rõ nguồn và giấy phép?
   ```

   Chờ người trả lời `"ok"` hoặc yêu cầu sửa; sửa thì quay lại bước 3 trên cùng nhánh (`git switch game/<slug>`).

## Lỗi thường gặp

| Thông báo                                     | Cách xử lý                                                |
| --------------------------------------------- | --------------------------------------------------------- |
| `Invalid slug`                                | Đổi slug cho đúng mẫu; không dùng dấu, gạch dưới, chữ hoa |
| `already exists`                              | Slug đã có game; chọn slug khác hoặc hỏi người            |
| `a branch named 'game/<slug>' already exists` | Game đã được bắt đầu; hỏi người trước khi làm gì tiếp     |
