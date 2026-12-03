# Skill: build-issue

**Ai dùng:** Builder.
**Đầu vào:** số issue và slug Chief giao.
**Đầu ra:** một PR vào `game/<slug>` có CI xanh trên commit mới nhất, và tin bàn giao cho Chief.

## Các bước

Chạy trong worktree `builder`.

1. Đọc issue và BRIEF:

   ```sh
   gh issue view <n>
   git fetch origin
   git switch -c issue/<n>-<slug> origin/game/<slug>
   pnpm install
   ```

   Đọc `games/<slug>/BRIEF.md` và `games/<slug>/AGENTS.md`.
   Issue thiếu thông tin hay mâu thuẫn với BRIEF thì hỏi Chief, không đoán.

2. Viết test trước, trong `games/<slug>/e2e/gameplay.spec.ts`, đúng tên test mà issue nêu ở mục "Bằng chứng".
   Rồi viết code cho test qua.
   Chỉ sửa trong `games/<slug>/`, không sửa file contract.

3. Kiểm trên máy:

   ```sh
   pnpm lint
   pnpm factory verify <slug>
   ```

   Lệnh in mỗi bước một dòng và một bản tóm tắt; log đầy đủ ở `games/<slug>/.factory/verify-report.md`.
   Mở ảnh của test liên quan trong `games/<slug>/test-results/`, ở cả ba khung (`phone-portrait`, `desktop-landscape`, `square`).
   Chữ bị cắt, chồng nhau, lệch tâm, mất dấu tiếng Việt là lỗi dù test qua.

4. Commit và mở PR:

   ```sh
   git add games/<slug> pnpm-lock.yaml
   git commit -m "[<slug>] #<n>: <một câu>"
   git push -u origin issue/<n>-<slug>
   gh pr create --base game/<slug> --title "[<slug>] #<n>: <một câu>" --body-file - <<'EOF'
   Closes #<n>

   <bản tóm tắt mà pnpm factory verify in ra, nguyên văn>
   EOF
   ```

5. Chờ CI và chỉ bàn giao khi xanh:

   ```sh
   gh pr checks <pr> --watch --interval 30
   ```

   CI đỏ: đọc lỗi, sửa, commit, push, rồi chờ lại.

   ```sh
   gh run list --branch issue/<n>-<slug> --limit 1 --json databaseId --jq '.[0].databaseId'
   gh run view <run-id> --log-failed | tail -n 80
   ```

6. Bàn giao cho Chief theo mẫu trong `AGENTS.md`, với link PR, SHA mới nhất (`git rev-parse HEAD`) và "CI: xanh".

Reviewer trả FAIL: sửa trên cùng nhánh, làm lại từ bước 3, bàn giao lại.
Hai lần sửa liên tiếp không làm verify hay CI tốt lên: dừng và báo Chief.

## Đọc lỗi verify

| Bước lỗi  | Thường do                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------ |
| contract  | Đã sửa file contract. Chạy `pnpm factory sync-contract <slug>` rồi viết lại phần game cho khớp         |
| typecheck | Lỗi kiểu TypeScript; đọc dòng "Output of" trong tóm tắt                                                |
| readiness | Bản build vi phạm yêu cầu Playables (dung lượng, tên file, gọi mạng, thẻ script SDK). Log nói luật nào |
| e2e       | Test fail; mở `games/<slug>/playwright-report` hoặc trace trong `test-results/`                        |
