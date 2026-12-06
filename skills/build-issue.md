# Skill: build-issue

**Ai dùng:** Builder.
**Đầu vào:** số issue và slug Chief giao (hoặc số PR khi `FIX_PR` / `FIX_CI` / `FIX_REVIEW`).
**Đầu ra:** một PR vào `game/<slug>` có `verify` PASS trên commit mới nhất, qua cổng `pr-policy`, đã bật `gh pr merge --auto --squash`, và tin bàn giao cho Chief ngay sau khi push.
Chief chạy `pnpm factory next <slug>` để chờ CI (`skills/wait-ci.md`); Builder không chờ.

## Các bước

Chạy trong worktree `builder`.

1. Đọc issue (kèm toàn bộ comment) và BRIEF:

   ```sh
   gh issue view <n> --comments
   git fetch origin
   git switch -c issue/<n>-<slug> origin/game/<slug>
   pnpm install
   ```

   Đọc `games/<slug>/BRIEF.md` và `games/<slug>/AGENTS.md`.
   - Nếu trên issue đã có comment bắt đầu bằng `DIAGNOSIS:` của Reviewer, phải đọc kỹ nguyên nhân gốc, cách tái hiện và làm đúng theo hướng sửa trong `DIAGNOSIS:`, không lặp lại hướng đoán cũ.
   - Nếu sửa tiếp trên PR đã mở, chuyển sang nhánh hiện có (`git switch issue/<n>-<slug>`).
   - Issue thiếu thông tin hay mâu thuẫn với BRIEF thì đăng comment `BLOCKED: <lý do>` trên issue (`gh issue comment <n>`) rồi báo Chief, không đoán.

2. Viết test trước trong `games/<slug>/e2e/gameplay.spec.ts`, đúng tên test mà issue nêu ở mục "Bằng chứng", rồi viết code cho test qua:
   - Trong lúc sửa (vòng lặp nhanh), chạy `pnpm factory verify <slug> --fast` (hoặc chọn spec cụ thể bằng `pnpm factory verify <slug> --fast --spec e2e/gameplay.spec.ts`) để chỉ chạy E2E trên 1 khung (`phone-portrait`) cho spec liên quan (bỏ qua monkey test). Báo cáo `--fast` chỉ dùng cho vòng lặp sửa; lượt `pnpm factory verify <slug>` đầy đủ ở bước 3 bắt buộc chạy 1 lần trên commit cuối trước khi `pr-body` và push.
   - Nếu game có luật dễ dẫn tới soft-lock (ví dụ hết nước đi hợp lệ khi vẫn ở trạng thái đang chơi), khai báo bất biến qua `checkInvariants` / `invariants` trong `publishDebugState(...)` để monkey test có seed kiểm tra tự động.
   - Dùng thời gian tất định `game.advance(ms)` cho các bước chờ thời gian trong E2E (không dùng `waitForTimeout` trong `e2e/`).
   - Đọc tham số test qua `E2EConfig` / `e2eNumber` có kiểu; **cấm ép kiểu (`as ...`) để lách `E2EConfig` hoặc `DebugState`**.
   - Chỉ sửa trong `games/<slug>/` (và `pnpm-lock.yaml` nếu cần); không sửa file contract và không sửa `games/<slug>/readiness.allow.json`.
   - **Cổng `pr-policy` trong CI:** tự động kiểm nhánh nguồn/đích, phạm vi file, khóa file contract và `readiness.allow.json`, mẫu thân PR, và quét AST mọi file `games/<slug>/e2e/*.spec.ts` (so tiêu đề test giữa `game/<slug>` và HEAD, chặn `test.skip`, `test.fixme`, `test.only`, `describe.skip`, `describe.fixme`, `describe.only`, `waitForTimeout`, ép kiểu `E2EConfig`/`DebugState`, `eslint-disable`). Không xoá test cũ trừ khi thay test mẫu ở issue 1 (hoặc đổi tên test theo yêu cầu rõ của issue) và khai báo `--replaced-test` ở bước 4.

3. Format, commit và kiểm trên đúng commit sẽ push:

   ```sh
   pnpm exec prettier --write games/<slug>
   git add games/<slug> pnpm-lock.yaml
   git commit -m "[<slug>] #<n>: <một câu>"
   pnpm factory verify <slug>
   ```

   `verify` đầy đủ (không truyền `--fast`) chạy đúng các kiểm tra của CI cho game: format, lint, typecheck, build, readiness, và toàn bộ E2E trên 3 khung kèm monkey test có seed (`mode: "full"`).
   Lệnh in từng bước, số test E2E hoàn tất và thông báo tiến độ mỗi 15 giây.
   Báo cáo kết quả ở `games/<slug>/.factory/verify-report.md`; log đầy đủ của từng lượt ở đường dẫn `Log` do `verify-status` in ra.
   - Với tính năng hoặc sửa lỗi thông thường, một lượt `pnpm factory verify <slug>` đầy đủ PASS trên commit cuối là đủ (`pnpm factory pr-body` sẽ từ chối báo cáo `--fast`).
     Không chạy thêm để lấy "2 PASS liên tiếp" khi SHA và code không đổi, trừ khi issue yêu cầu hoặc đang điều tra lỗi chập chờn có bằng chứng cụ thể.
   - Không nối `verify` qua `tail`, không khởi chạy lại chỉ vì công cụ hết thời gian chờ.
     Dùng `pnpm factory verify-status <slug>` để xem lượt cũ và đọc log; tiếp tục theo dõi cùng phiên tiến trình nếu còn chạy.
     Khi cần hủy, chạy `pnpm factory verify-stop <slug>` và chờ dọn xong trước khi chạy lại.
     Không dùng `pkill` theo tên Vite, Playwright hoặc Chromium vì có thể dừng lượt của bot khác.
   - Deadline mặc định cho toàn bộ lượt verify là 1200 giây.
     Hủy hoặc hết deadline trả `BLOCKED`, không phải bằng chứng PASS.
     Chỉ dùng `--timeout <sec>` khác mặc định khi có lý do cụ thể và ghi lý do trong bàn giao.
   - **Nếu là issue sửa test chập chờn (có mục `## Điều kiện tái hiện`):** phải tái hiện được lỗi ở đúng điều kiện tải đó trước khi sửa, sau khi sửa chạy qua ở **đúng điều kiện tải / song song đó với `--retries=0`** (cấm dùng `--workers=1` cho lỗi máy bận), **cộng thêm 3 lần `pnpm factory verify <slug>` liên tiếp đều PASS**.
   - Mở ảnh của test liên quan trong `games/<slug>/test-results/`, ở cả ba khung (`phone-portrait`, `desktop-landscape`, `square`). Chữ bị cắt, chồng nhau, lệch tâm, mất dấu tiếng Việt là lỗi dù test qua.

4. Sinh thân PR mặc định vào `games/<slug>/.factory/pr-body.md`, mở PR và bật auto-merge:

   ```sh
   pnpm factory pr-body <slug> --issue <n> --summary "<một câu>"
   git push -u origin issue/<n>-<slug>
   gh pr create --base game/<slug> --title "[<slug>] #<n>: <một câu>" --body-file games/<slug>/.factory/pr-body.md
   gh pr merge --auto --squash
   ```

   Nếu PR có thay thế tên test hợp lệ so với `game/<slug>` (ví dụ đổi tên test theo yêu cầu rõ của issue), truyền cờ `--replaced-test "<tên cũ>=><tên mới>"` (lặp lại được cho từng cặp 1-1):

   ```sh
   pnpm factory pr-body <slug> --issue <n> --summary "<một câu>" \
     --replaced-test "<tên test cũ>=><tên test mới>"
   ```

   Lệnh mặc định ghi vào `games/<slug>/.factory/pr-body.md` (không cần `mktemp`; có thể truyền `--stdout` khi cần in ra stdout), kiểm `<tên test cũ>` đã bỏ khỏi `e2e/*.spec.ts`, `<tên test mới>` có mặt ở HEAD, và tự thêm dòng `Test thay thế: <tên test cũ> -> <tên test mới>` vào cuối mục `## Kiểm chứng`.

5. Kết thúc lượt ngay bằng khối bàn giao theo mẫu trong `AGENTS.md`: link PR, SHA đầy đủ mới nhất (`git rev-parse HEAD`), `CI: đang chạy`.
   Việc Chief giao qua `coordinate_bots` thì câu trả lời tự quay về Chief: không gắn thẻ ai, không gọi `close_thread`.
   Chỉ khi người gọi trực tiếp trong group mới kết thúc bằng `@Chief` (hoặc mention Chief của group).
   Không chờ CI: Chief chờ qua `pnpm factory next <slug>`.

Khi Chief giao `FIX_PR`, `FIX_CI` hoặc `FIX_REVIEW` (kèm link review `CHANGES_REQUESTED` và `DIAGNOSIS:` nếu có):

- **Nếu `FIX_PR` chỉ do thân PR sai mẫu** và HEAD hiện tại đã có `verify` PASS: chạy lại `pnpm factory pr-body <slug> --issue <n> --summary "<một câu>"` (kèm `--replaced-test` nếu có) rồi cập nhật bằng `gh pr edit <pr> --body-file games/<slug>/.factory/pr-body.md` (sự kiện `pull_request.edited` tự chạy lại job `check`, không cần push commit rỗng). Đảm bảo PR đã bật `gh pr merge <pr> --auto --squash`.
- **Nếu cần sửa code/test/phạm vi file (`FIX_PR`, `FIX_CI`, `FIX_REVIEW`):** đọc kỹ log lỗi / nhận xét review / `DIAGNOSIS:`, sửa trên cùng nhánh `issue/<n>-<slug>`, làm lại từ bước 3, chạy `pnpm factory pr-body <slug> ...`, `git push`, rồi cập nhật thân PR bằng `gh pr edit <pr> --body-file games/<slug>/.factory/pr-body.md` (và bật `gh pr merge <pr> --auto --squash` nếu chưa bật).
- Kết thúc lượt bằng khối bàn giao như bước 5.
- **Hai lần sửa liên tiếp không làm `verify` hay CI tốt lên (hoặc gặp bẫy không tự gỡ được):** dừng lại, đăng một comment có cấu trúc bắt đầu bằng `BLOCKED:` trên PR (`gh pr comment <pr>`) hoặc trên issue (`gh issue comment <n>`):

  ```sh
  gh pr comment <pr> --body-file - <<'EOF'
  BLOCKED: <tóm tắt một câu lý do bị kẹt>
  SHA: <sha hiện tại>
  Chi tiết: <đã thử gì và log lỗi chính>
  EOF
  ```

  Sau đó trả lời khối bàn giao (`Verdict: BLOCKED`) để bộ điều phối chuyển sang `DIAGNOSE` (hoặc `ESCALATE_HUMAN` nếu đã qua `DIAGNOSIS:`).

## Đọc lỗi verify và cổng PR

| Bước lỗi              | Thường do                                                                                                                                                                                                             |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| format                | Chưa chạy Prettier. `pnpm exec prettier --write games/<slug>` rồi verify lại                                                                                                                                          |
| lint                  | Vi phạm luật trong `eslint.config.js` (ví dụ `waitForTimeout` trong `e2e/`); thông báo lỗi nói cần làm gì thay thế                                                                                                    |
| contract              | Đã sửa wrapper contract (`e2e/contract.spec.ts` hoặc `playwright.config.ts`). Khôi phục đúng bản chuẩn từ `templates/game-shell/`                                                                                     |
| typecheck             | Lỗi kiểu TypeScript; đọc dòng "Output of" trong tóm tắt (không ép kiểu `as ...` để lách `E2EConfig` / `DebugState`)                                                                                                   |
| readiness             | Bản build vi phạm yêu cầu Playables (dung lượng, tên file, gọi mạng, thẻ script SDK). Không sửa `readiness.allow.json`                                                                                                |
| e2e                   | Test fail; mở `games/<slug>/playwright-report`, trace trong `test-results/`, hoặc tái hiện lỗi monkey test bằng `FANPLAY_MONKEY_SEED=<seed>` in trong log                                                             |
| pr-body / `pr-policy` | Chưa chạy full `verify` trên HEAD (báo cáo đang ở chế độ `--fast`), sai mẫu thân PR, sửa contract/`readiness.allow.json`, xoá test thiếu `--replaced-test "<cũ>=><mới>"`, hoặc thêm `.skip`/`.fixme`/`eslint-disable` |
