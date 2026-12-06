# Skill: new-game

**Ai dùng:** Chief (trong worktree `chief`).
**Đầu vào:** ý tưởng của người, `<slug>` (`[a-z0-9-]`) và tên game.
**Đầu ra:** luồng chat `[<slug>] <Tên game>` trong group `"Factory"`, nhánh `game/<slug>` có `games/<slug>/BRIEF.md` điền đủ bảng 5 cột, kèm bản tóm tắt và checklist duyệt gửi người.

## Các bước

1. Đảm bảo luồng (thread) trong group `"Factory"` đặt tiêu đề bắt đầu bằng `[<slug>] <Tên game>` để `pnpm factory tick <slug>` tự gắn kết duy nhất một `threadId` ([`wait-ci.md`](wait-ci.md)).

2. Tạo nhánh `game/<slug>` từ `origin/main` và khởi tạo game từ `templates/game-shell/`:

   ```sh
   git fetch origin
   git switch -c game/<slug> origin/main
   pnpm install
   pnpm factory new <slug> --title "<Tên game>"
   ```

   Bằng chứng: in `Created games/<slug>` (mã thoát `0`). Vỏ không có gameplay mẫu; issue 1 sẽ dựng vòng chơi và `e2e/gameplay.spec.ts`.

3. Điền đầy đủ `games/<slug>/BRIEF.md` (xem mẫu trống tại [`templates/game-shell/BRIEF.md`](../templates/game-shell/BRIEF.md) và ví dụ 5 cột tại `games/color-slide/BRIEF.md`):
   - Tối đa 5 tiêu chí nghiệm thu riêng của game (hành vi nền tảng Playables đã thuộc `@fanplay/playables-e2e`).
   - Điền đủ 5 cột của bảng `## Tiêu chí nghiệm thu` (`# | Hành động | Kết quả mong đợi | Kiểm bằng | Kiểm được thế nào`), trong đó cột `Kiểm được thế nào` ghi rõ: trường đọc qua `DebugState.game`, bước `game.advance(ms)` nếu có yếu tố thời gian, và tham số đọc qua `e2eNumber`/`e2eBoolean`/`e2eString` nếu cần.
   - Vòng chơi ≤ 30 giây, điều khiển chạm/kéo/chuột, khác cơ chế/bố cục với các game đã có; nếu lấy cảm hứng từ dòng game quen thuộc thì ghi mục `## Nguồn cảm hứng` (chỉ lấy luật, tự làm toàn bộ tên/hình/màn); mọi asset ghi rõ nguồn và giấy phép trong `## Assets`.
   - Bằng chứng: `grep -c TODO games/<slug>/BRIEF.md` in `0`.

4. Format, commit, push và tách worktree khỏi nhánh game:

   ```sh
   pnpm exec prettier --write games/<slug>
   git add games/<slug> pnpm-lock.yaml
   git commit -m "[<slug>] Brief"
   git push -u origin game/<slug>
   git switch --detach
   ```

5. Gửi người trong luồng: logline, core loop, bảng tiêu chí 5 cột, link nhánh `game/<slug>` và nguyên văn **Checklist duyệt BRIEF**:

   ```markdown
   Checklist duyệt BRIEF (rà trước khi trả lời "ok"):

   1. Vòng chơi ≤ 30 giây, chơi được bằng chạm + chuột ở dọc/ngang/vuông, và khác rõ cơ chế/bố cục với các game đã có trong `games/`?
   2. Mọi tiêu chí có yếu tố thời gian/chuyển động đều kiểm được bằng `game.advance(ms)` và các trường `DebugState.game` ở cột `Kiểm được thế nào` (không chờ đồng hồ thật)?
   3. Tham số test riêng (nếu cần) đều đọc được qua `E2EConfig` / `e2eNumber` có kiểu, không đòi sửa wrapper contract hay ép kiểu `as ...`?
   4. Phạm vi vừa khung Phaser 2D hiện tại (không gọi mạng, không 3D, không multiplayer) và tách được thành 3–6 issue dưới ~300 dòng mỗi issue?
   5. Nội dung phù hợp 13+, không IP bên thứ ba, mọi asset và yếu tố gắn với kênh đều đã ghi rõ nguồn và giấy phép?
   ```

   Chờ người trả lời `"ok"` hoặc yêu cầu sửa (nếu sửa, `git switch game/<slug>` và lặp lại từ bước 3).
