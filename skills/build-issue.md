# Skill: build-issue

**Ai dùng:** Builder.
**Đầu vào:** số issue và slug Chief giao.
**Đầu ra:** một PR vào `game/<slug>` có `verify` PASS trên commit mới nhất, qua cổng bảo vệ test, và tin bàn giao cho Chief ngay sau khi push.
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
   - Issue thiếu thông tin hay mâu thuẫn với BRIEF thì hỏi Chief, không đoán.

2. Viết test trước trong `games/<slug>/e2e/gameplay.spec.ts`, đúng tên test mà issue nêu ở mục "Bằng chứng", rồi viết code cho test qua:
   - Trong lúc sửa, chạy test liên quan để nhận phản hồi sớm; lượt `verify` đầy đủ ở bước 3 phải chạy trên commit cuối.
   - Dùng thời gian tất định `game.advance(ms)` cho các bước chờ thời gian trong E2E (không dùng `waitForTimeout` trong `e2e/`).
   - Đọc tham số test qua `E2EConfig` / `e2eNumber` có kiểu; **cấm ép kiểu (`as ...`) để lách `E2EConfig` hoặc `DebugState`** (Reviewer sẽ đánh `VERDICT: FAIL`).
   - Chỉ sửa trong `games/<slug>/` (và `pnpm-lock.yaml` nếu cần), không sửa file contract.
   - **Cổng bảo vệ test (`pr-check` và `merge-pr`):** tự động đối chiếu danh sách tên test trong `e2e/gameplay.spec.ts` giữa `game/<slug>` và nhánh PR, đồng thời chặn mọi dòng thêm mới chứa `test.skip`, `test.fixme`, `test.only`, `describe.skip`, `describe.fixme`, `describe.only` hoặc `eslint-disable`. Không xoá test cũ trừ khi thay test mẫu ở issue 1 (hoặc đổi tên test theo yêu cầu rõ của issue) và khai báo `--replaced-test` ở bước 4.

3. Format, commit và kiểm trên đúng commit sẽ push:

   ```sh
   pnpm exec prettier --write games/<slug>
   git add games/<slug> pnpm-lock.yaml
   git commit -m "[<slug>] #<n>: <một câu>"
   pnpm factory verify <slug>
   ```

   `verify` chạy đúng các kiểm tra của CI cho game: format, lint, typecheck, build, readiness, e2e.
   Lệnh in từng bước, số test E2E hoàn tất và thông báo tiến độ mỗi 15 giây.
   Báo cáo kết quả ở `games/<slug>/.factory/verify-report.md`; log đầy đủ của từng lượt ở đường dẫn `Log` do `verify-status` in ra.
   - Với tính năng hoặc sửa lỗi thông thường, một lượt `verify` PASS trên commit cuối là đủ.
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

4. Sinh body từ kết quả PASS rồi mở PR:

   ```sh
   body_file=$(mktemp)
   pnpm factory pr-body <slug> --issue <n> --summary "<một câu>" --output "$body_file"
   git push -u origin issue/<n>-<slug>
   gh pr create --base game/<slug> --title "[<slug>] #<n>: <một câu>" --body-file "$body_file"
   ```

   Nếu PR có thay thế tên test hợp lệ so với `game/<slug>` (ví dụ issue 1 thay các test Star Catcher bằng test của game mới), truyền cờ `--replaced-test "<tên cũ>=><tên mới>"` (lặp lại được cho từng cặp 1-1):

   ```sh
   pnpm factory pr-body <slug> --issue <n> --summary "<một câu>" \
     --replaced-test "<tên test cũ>=><tên test mới>" \
     --output "$body_file"
   ```

   Lệnh kiểm `<tên test cũ>` đã bỏ khỏi `e2e/gameplay.spec.ts`, `<tên test mới>` có mặt ở HEAD, và tự thêm dòng `Test thay thế: <tên test cũ> -> <tên test mới>` vào cuối mục `## Kiểm chứng`.

5. Kết thúc lượt ngay bằng khối bàn giao theo mẫu trong `AGENTS.md`: link PR, SHA đầy đủ mới nhất (`git rev-parse HEAD`), `CI: đang chạy`.
   Việc Chief giao qua `coordinate_bots` thì câu trả lời tự quay về Chief: không gắn thẻ ai, không gọi `close_thread`.
   Chỉ khi người gọi trực tiếp trong group mới kết thúc bằng `@Chief` (hoặc mention Chief của group).
   Không chờ CI: Chief chờ qua `pnpm factory next <slug>`.

Khi Chief báo `FIX_CI` hoặc `FIX_REVIEW` (kèm link comment `VERDICT: FAIL` và `DIAGNOSIS:` nếu có):

- Đọc kỹ log lỗi / comment `VERDICT: FAIL` / `DIAGNOSIS:`.
- Sửa trên cùng nhánh `issue/<n>-<slug>` và làm lại từ bước 3.
- Sinh lại `$body_file` bằng `pnpm factory pr-body` (giữ các cờ `--replaced-test` nếu nhánh này có thay thế test so với `game/<slug>`), push commit mới, rồi cập nhật PR bằng `gh pr edit <pr> --body-file "$body_file"` để SHA và link bằng chứng khớp commit mới.
- Kết thúc lượt bằng khối bàn giao như bước 5.
- Hai lần sửa liên tiếp không làm `verify` hay CI tốt lên: dừng và báo Chief bằng khối bàn giao (`Verdict: BLOCKED`) để Chief chuyển Reviewer chẩn đoán (`DIAGNOSE`).

## Đọc lỗi verify và cổng PR

| Bước lỗi          | Thường do                                                                                                                        |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------- |
| format            | Chưa chạy Prettier. `pnpm exec prettier --write games/<slug>` rồi verify lại                                                     |
| lint              | Vi phạm luật trong `eslint.config.js` (ví dụ `waitForTimeout` trong `e2e/`); thông báo lỗi nói cần làm gì thay thế               |
| contract          | Đã sửa file contract. Chạy `pnpm factory sync-contract <slug>` rồi viết lại phần game cho khớp                                   |
| typecheck         | Lỗi kiểu TypeScript; đọc dòng "Output of" trong tóm tắt (không ép kiểu `as ...` để lách `E2EConfig` / `DebugState`)              |
| readiness         | Bản build vi phạm yêu cầu Playables (dung lượng, tên file, gọi mạng, thẻ script SDK). Log nói luật nào                           |
| e2e               | Test fail; mở `games/<slug>/playwright-report` hoặc trace trong `test-results/`                                                  |
| pr-body / cổng PR | Xoá test chưa khai báo `--replaced-test "<cũ>=><mới>"`, hoặc thêm `.skip`/`.fixme`/`.only`/`eslint-disable`; khôi phục test ngay |
