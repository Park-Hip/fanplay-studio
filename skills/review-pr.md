# Skill: review-pr

**Ai dùng:** Reviewer.
**Đầu vào:** số PR Chief giao.
**Đầu ra:** một comment trên PR, dòng đầu là `VERDICT: PASS`, `VERDICT: FAIL` hoặc `VERDICT: BLOCKED`.

## Các bước

Chạy trong worktree `review`.

1. Lấy thông tin PR và kiểm CI:

   ```sh
   gh pr view <pr> --json number,headRefOid,baseRefName,closingIssuesReferences --jq '{sha: .headRefOid, base: .baseRefName, issues: [.closingIssuesReferences[].number]}'
   gh pr checks <pr>
   ```

   `gh pr checks` thoát với mã khác 0 (CI đỏ hoặc đang chạy) thì dừng, không đọc tiếp: trả `VERDICT: BLOCKED` kèm lý do và báo @Chief.
   Chief giao PR sau khi CI xanh (`skills/wait-ci.md`), nên trường hợp này là lỗi điều phối.
   Base phải là `game/<slug>`.

2. Đọc issue và phạm vi diff:

   ```sh
   gh issue view <issue>
   gh pr view <pr> --json files --jq '.files[].path'
   ```

   Chỉ được có file trong `games/<slug>/` và `pnpm-lock.yaml`; có file khác là FAIL.

3. Chạy lại trên đúng SHA, không dùng kết quả của Builder:

   ```sh
   git fetch origin
   git checkout --detach <sha>
   git rev-parse HEAD          # phải đúng <sha>
   pnpm install
   pnpm factory verify <slug>
   ```

4. Đọc diff theo tiêu chí của issue:

   ```sh
   gh pr diff <pr>
   ```

   Kiểm thêm những gì test không bắt được:
   - Không có `eslint-disable` mới, không có mục mới trong `readiness.allow.json`, không test nào bị xoá hay làm yếu.
   - Mọi chuỗi hiển thị mới có cả tiếng Anh và tiếng Việt.
   - `SAVE_VERSION` tăng và có `migrate` nếu cấu trúc save đổi.
   - Không có tên, ảnh, nhạc của bên thứ ba.

5. Xem ảnh của test mà issue nêu ở mục "Bằng chứng", ở cả ba khung, trong `games/<slug>/test-results/`.
   Tên thư mục ảnh có dạng `gameplay-<tên test>-<khung>`.

6. Ghi verdict:

   ```sh
   gh pr comment <pr> --body-file - <<'EOF'
   VERDICT: PASS
   SHA: <sha>
   Tiêu chí: <tiêu chí của issue> → test "<tên test>" qua; ảnh dọc, ngang, vuông đã xem.
   Lỗi: không có.
   Chưa kiểm được: <hoặc "không có">
   EOF
   ```

   FAIL thì liệt kê từng lỗi: ở đâu, tái hiện thế nào, bằng chứng gì (dòng code, tên ảnh, log).

7. Báo Chief trong chat theo mẫu bàn giao trong `AGENTS.md`: số PR, verdict, SHA; tin kết thúc bằng `@Chief`.
