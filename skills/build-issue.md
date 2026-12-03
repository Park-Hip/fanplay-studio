# Skill: build-issue

**Ai dùng:** Builder.
**Đầu vào:** số issue và slug Chief giao.
**Đầu ra:** một PR vào `game/<slug>` có verify PASS trên commit mới nhất, và tin bàn giao cho @Chief ngay sau khi push.
Chief chờ CI (`skills/wait-ci.md`); Builder không chờ.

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
   pnpm exec prettier --write games/<slug>
   pnpm factory verify <slug>
   ```

   `verify` chạy đúng các kiểm tra của CI cho game: format, lint, typecheck, build, readiness, e2e.
   Lệnh in mỗi bước một dòng và một bản tóm tắt; log đầy đủ ở `games/<slug>/.factory/verify-report.md`.
   Mở ảnh của test liên quan trong `games/<slug>/test-results/`, ở cả ba khung (`phone-portrait`, `desktop-landscape`, `square`).
   Chữ bị cắt, chồng nhau, lệch tâm, mất dấu tiếng Việt là lỗi dù test qua.

4. Commit, chạy lại verify trên commit sạch rồi mở PR.
   Dùng một câu mô tả thay đổi cho `--summary`.

   ```sh
   git add games/<slug> pnpm-lock.yaml
   git commit -m "[<slug>] #<n>: <một câu>"
   pnpm factory verify <slug>
   body_file=$(mktemp)
   pnpm factory pr-body <slug> --issue <n> --summary "<một câu>" --output "$body_file"
   git push -u origin issue/<n>-<slug>
   gh pr create --base game/<slug> --title "[<slug>] #<n>: <một câu>" --body-file "$body_file"
   ```

5. Bàn giao ngay cho Chief theo mẫu trong `AGENTS.md`: link PR, SHA mới nhất (`git rev-parse HEAD`), "CI: đang chạy".
   Tin kết thúc bằng `@Chief`. Không chờ CI: Chief chờ.

Khi Chief báo CI đỏ hoặc Reviewer trả FAIL, sửa trên cùng nhánh và làm lại từ bước 3.
Sau khi push, cập nhật PR hiện tại bằng `gh pr edit <pr> --body-file "$body_file"` để SHA và link bằng chứng trỏ đến commit mới.
Bàn giao lại cho @Chief.
Hai lần sửa liên tiếp không làm verify hay CI tốt lên: dừng và báo Chief.

## Đọc lỗi verify

| Bước lỗi  | Thường do                                                                                              |
| --------- | ------------------------------------------------------------------------------------------------------ |
| format    | Chưa chạy Prettier. `pnpm exec prettier --write games/<slug>` rồi verify lại                           |
| lint      | Vi phạm luật trong `eslint.config.js`; thông báo lỗi nói cần làm gì thay thế                           |
| contract  | Đã sửa file contract. Chạy `pnpm factory sync-contract <slug>` rồi viết lại phần game cho khớp         |
| typecheck | Lỗi kiểu TypeScript; đọc dòng "Output of" trong tóm tắt                                                |
| readiness | Bản build vi phạm yêu cầu Playables (dung lượng, tên file, gọi mạng, thẻ script SDK). Log nói luật nào |
| e2e       | Test fail; mở `games/<slug>/playwright-report` hoặc trace trong `test-results/`                        |
