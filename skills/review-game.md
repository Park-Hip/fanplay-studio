# Skill: review-game

**Dùng khi:** Builder bàn giao một commit để review.
**Đầu vào:** slug và commit SHA trong tin bàn giao.
**Đầu ra:** verdict PASS, FAIL hoặc BLOCKED trên đúng SHA đó, kèm bằng chứng.

## Các bước

1. Lấy đúng commit trong worktree review (tạo một lần: `git worktree add --detach ../fanplay-worktrees/review`):

   ```sh
   cd ../fanplay-worktrees/review
   git checkout --detach <sha>
   git rev-parse HEAD          # phải đúng <sha>
   pnpm install
   ```

2. Đọc `games/<slug>/BRIEF.md` và diff so với nhánh chính:

   ```sh
   git diff master...<sha> --stat
   git diff master...<sha> -- games/<slug>
   ```

   Diff chỉ được chạm vào `games/<slug>/` (và `pnpm-lock.yaml`).
   Chạm chỗ khác là FAIL.

3. Tự chạy kiểm tra, không dùng lại báo cáo của Builder:

   ```sh
   pnpm factory verify <slug>
   pnpm lint
   ```

4. Đối chiếu từng tiêu chí nghiệm thu trong `BRIEF.md` với một test trong `e2e/gameplay.spec.ts` hoặc một ảnh chụp.
   Tiêu chí không có bằng chứng thì verdict tối đa là BLOCKED.

5. Xem mọi ảnh trong `games/<slug>/test-results/`, ở cả ba khung và cả hai ngôn ngữ.

6. Kiểm nhanh những thứ test không bắt được:
   - Asset nào cũng có dòng nguồn và giấy phép trong `BRIEF.md`.
   - Không có tên, ảnh, giọng, nhạc của bên thứ ba.
   - `SAVE_VERSION` tăng và có `migrate` nếu cấu trúc save đổi.
   - Không có `eslint-disable` mới, không có mục mới trong `readiness.allow.json`.

7. Trả verdict theo mẫu bàn giao trong `AGENTS.md`, thêm:
   - danh sách lỗi xác nhận (ở đâu, tái hiện thế nào, bằng chứng),
   - những gì chưa kiểm được.
