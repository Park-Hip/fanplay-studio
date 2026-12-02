# Skill: verify-game

**Dùng khi:** Builder muốn biết game đã đạt chuẩn chưa, và trước mọi lần bàn giao.
**Đầu vào:** slug, trong worktree của game.
**Đầu ra:** `games/<slug>/.factory/verify-report.md` với verdict PASS, FAIL hoặc BLOCKED.

## Các bước

1. Commit hết thay đổi trước, để báo cáo gắn với một commit cụ thể:

   ```sh
   git status --porcelain     # phải rỗng
   ```

2. Chạy:

   ```sh
   pnpm factory verify <slug>
   ```

   Lệnh chạy lần lượt: so khớp file contract, typecheck, build, readiness check, e2e trên ba khung (dọc, ngang, vuông).
   Mã thoát: 0 = PASS, 1 = FAIL, 3 = BLOCKED.

3. Đọc `games/<slug>/.factory/verify-report.md`.
   Báo cáo ghi commit, có thay đổi chưa commit hay không, thời gian từng bước, và đoạn log cuối của bước lỗi.

4. Mở các ảnh trong mục "Evidence" của báo cáo và tự xem.
   Lỗi hiển thị là FAIL dù test qua: chữ bị cắt hoặc chồng nhau, lệch tâm, quá nhỏ trên điện thoại, mất dấu tiếng Việt, khoảng trống bất thường.

5. Nếu FAIL: sửa nguyên nhân, commit, chạy lại từ bước 1.
   Nếu BLOCKED: báo Chief kèm dòng "Reason" trong báo cáo; đừng cố lách môi trường.

## Đọc lỗi

| Bước lỗi  | Thường do                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------ |
| contract  | Đã sửa file contract. Chạy `pnpm factory sync-contract <slug>` rồi viết lại phần game cho khớp         |
| typecheck | Lỗi kiểu TypeScript; đọc log                                                                           |
| readiness | Bản build vi phạm yêu cầu Playables (dung lượng, tên file, gọi mạng, thẻ script SDK). Log nói luật nào |
| e2e       | Test fail; mở `games/<slug>/playwright-report` hoặc trace trong `test-results/`                        |
