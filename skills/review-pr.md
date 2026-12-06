# Skill: review-pr

**Ai dùng:** Reviewer.
**Đầu vào:** số PR (và SHA) Chief giao ở chế độ chấm PR (`REVIEW_PR`), hoặc số PR và issue Chief giao ở chế độ chẩn đoán (`DIAGNOSE`).
**Đầu ra:**

- Ở chế độ `REVIEW_PR`: một review gốc của GitHub trên PR bằng `gh pr review <pr> --approve` hoặc `gh pr review <pr> --request-changes` (ghi rõ `SHA: <sha 40 ký tự>`, `CI run: <run_id>` và danh sách đường dẫn ảnh bằng chứng đã xem; nếu lỗi hạ tầng/thiếu artifact thì đăng comment `BLOCKED:` thay vì review), rồi bàn giao cho Chief.
- Ở chế độ `DIAGNOSE`: một comment trên **issue** bắt đầu bằng `DIAGNOSIS:` (nguyên nhân gốc, cách tái hiện, hướng sửa), không sửa code, rồi bàn giao cho Chief.

Luôn thực hiện bằng tài khoản GitHub riêng của Reviewer (`@parkhip-bot-junior`, chủ sở hữu `games/**` trong `.github/CODEOWNERS`, cấu hình trong `FACTORY_REVIEWER_LOGIN`).

---

## Chế độ 1: Chấm PR (`REVIEW_PR`)

Chạy trong worktree `review`.
Theo ADR-003 và ADR-004, CI là nguồn chân lý cho build, readiness, `pr-policy` và hồi quy E2E 3 khung; GitHub tự squash merge qua auto-merge ngay khi CI `check` xanh và Code Owner (`@parkhip-bot-junior`) gửi `--approve` trên commit hiện tại.

1. Kiểm cổng PR, xác nhận head hiện tại của PR vẫn là `<sha>`, job `check` của CI đã xanh trên đúng `<sha>` và lấy `run_id` của lượt CI đó:

   ```sh
   pnpm factory pr-check <pr>
   gh run list --workflow ci.yml --event pull_request --commit <sha> --status success --limit 1 \
     --json databaseId,headSha,url --jq '.[0]'
   ```

   `pr-check` kiểm mẫu PR body, nhãn issue, phạm vi diff (`games/<slug>/` và `pnpm-lock.yaml`), khóa file contract và `readiness.allow.json`, cổng bảo vệ test trên `e2e/*.spec.ts`, và CI `check` xanh trên SHA mới nhất.
   Đối chiếu `headSha` của lượt CI khớp chính xác `<sha>` 40 ký tự và ghi lại `databaseId` làm `<run_id>`.
   Nếu `pr-check` báo lỗi hoặc không tìm thấy lượt CI xanh khớp `<sha>`, đăng comment `BLOCKED:` kèm `SHA: <sha>` và lý do (`gh pr comment <pr>`), rồi báo Chief.

2. Đọc issue (kể cả comment `DIAGNOSIS:` nếu có), `BRIEF.md` trên đúng `<sha>`, danh sách file và toàn bộ diff của PR:

   ```sh
   gh issue view <issue> --comments
   git fetch origin
   git show <sha>:games/<slug>/BRIEF.md
   gh pr view <pr> --json files --jq '.files[].path'
   gh pr diff <pr>
   ```

   Chỉ được có file trong `games/<slug>/` và `pnpm-lock.yaml`; có file khác, sửa contract hoặc sửa `readiness.allow.json` thì bắt buộc `--request-changes`.
   Kiểm kỹ những điểm cổng tự động không bắt hết:
   - Luật chơi, điều khiển, thắng/thua và tiến độ khớp `BRIEF.md` và tiêu chí nghiệm thu của issue.
   - **Chặn lách kiểu dữ liệu (bắt buộc `--request-changes`):** bất kỳ chỗ nào ép kiểu (`as ...`, `as unknown as ...`, hoặc đọc vòng qua kiểu không kiểm tra) để lách `E2EConfig` hoặc `DebugState` thay vì dùng `E2EConfig<...>` / `e2eNumber` hợp lệ của contract đều phải từ chối.
   - Nếu PR có khai báo `Test thay thế: <cũ> -> <mới>`, kiểm nội dung test mới thật sự kiểm chứng hành vi tương ứng của game (không phải test rỗng hay nới điều kiện chỉ để qua cổng tên test).
   - Không có `eslint-disable` mới, không sửa `readiness.allow.json`, không dùng `waitForTimeout` trong `e2e/`, không làm yếu assertion trong test.
   - Mọi chuỗi hiển thị mới có cả tiếng Anh và tiếng Việt.
   - `SAVE_VERSION` tăng và có `migrate` nếu cấu trúc save đổi.
   - Không có tên, ảnh, giọng, nhạc của bên thứ ba; không nút thoát, lời nhắc chia sẻ, link ngoài hay mã QR; asset khớp giấy phép trong `BRIEF.md`.

3. Tải artifact `e2e-evidence` từ đúng lượt CI xanh `<run_id>` và xem trực tiếp ảnh PNG ở cả ba khung màn hình:

   ```sh
   evidence_dir=".factory/ci-evidence/<run_id>"
   rm -rf "$evidence_dir"
   gh run download <run_id> -n e2e-evidence -D "$evidence_dir"
   find "$evidence_dir/games/<slug>/test-results" -name '*.png' | sort
   ```

   - Nếu lượt CI không có artifact `e2e-evidence` hoặc không tải được, đăng comment `BLOCKED:` trên PR kèm `SHA: <sha>` và `CI run: <run_id>` (`gh pr comment <pr>`), không gửi `--approve`.
   - Mở trực tiếp các file PNG trong `$evidence_dir/games/<slug>/test-results/` của những test mà issue nêu ở mục "Bằng chứng" (tên thư mục dạng `gameplay-<tên test>-<khung>`), đủ cả ba khung `phone-portrait`, `desktop-landscape`, `square`.
   - Kiểm tra trực quan từng khung: bố cục đầy màn hình, chữ tiếng Việt đủ dấu, không tràn chữ, không chồng nút, không lệch tâm hay màn hình trắng; thiếu ảnh bằng chứng mà issue yêu cầu là `--request-changes`.
   - Đọc trực tiếp từng file PNG có sẵn từ CI; **không** chạy lại E2E để chụp lại ảnh và **không** viết script Python (`python3-pil`) hay ImageMagick (`montage`) để ghép ảnh.

4. Khi nào mới chạy E2E cục bộ trên VPS:
   - **Không** chạy `pnpm factory verify <slug>` hay Playwright cục bộ cho PR thường lệ.
   - Chỉ checkout `<sha>`, `pnpm install` và chạy E2E cục bộ khi:
     - Chief giao chế độ `DIAGNOSE` (Chế độ 2 bên dưới), hoặc
     - Cần tái hiện một lỗi nghi ngờ từ diff/ảnh mà bằng chứng CI chưa đủ kết luận, hoặc issue sửa riêng test chập chờn có mục `## Điều kiện tái hiện` (khi đó phải tái hiện ở đúng điều kiện tải/song song với `--retries=0`; nếu PR dựa vào `--workers=1` hoặc hạ tải cho lỗi máy bận thì trả `--request-changes`).
   - Nếu có khởi chạy `verify` cục bộ trong các trường hợp ngoại lệ trên: theo dõi bằng `pnpm factory verify-status <slug>`, hủy bằng `pnpm factory verify-stop <slug>` và chờ dọn tiến trình xong trước khi bàn giao; không bao giờ dùng `pkill` theo tên tiến trình dùng chung.

5. Xác nhận lại `headRefOid` của PR vẫn bằng `<sha>`, rồi gửi review gốc bằng tài khoản `FACTORY_REVIEWER_LOGIN` (`@parkhip-bot-junior`):

   ```sh
   test "$(gh pr view <pr> --json headRefOid --jq .headRefOid)" = "<sha>"
   ```

   - **Khi đạt toàn bộ tiêu chí (`PASS` → `--approve`):**

     ```sh
     gh pr review <pr> --approve --body-file - <<'EOF'
     SHA: <sha>
     CI run: <run_id>
     Bằng chứng đã xem:
     - games/<slug>/test-results/<thư mục test>-phone-portrait/<ảnh>.png
     - games/<slug>/test-results/<thư mục test>-desktop-landscape/<ảnh>.png
     - games/<slug>/test-results/<thư mục test>-square/<ảnh>.png
     Tiêu chí: <tiêu chí của issue> → khớp diff và ảnh 3 khung từ CI.
     Lỗi: không có.
     Chưa kiểm được: <hoặc "không có">
     EOF
     ```

   - **Khi có lỗi cần Builder sửa (`FAIL` → `--request-changes`):**

     ```sh
     gh pr review <pr> --request-changes --body-file - <<'EOF'
     SHA: <sha>
     CI run: <run_id>
     Bằng chứng đã xem:
     - games/<slug>/test-results/<thư mục test>-phone-portrait/<ảnh>.png
     Lỗi:
     1. <ở đâu, tái hiện thế nào, bằng chứng dòng code / ảnh / log>
     EOF
     ```

   - **Khi bị chặn bởi hạ tầng (`BLOCKED` → comment `BLOCKED:`):**

     ```sh
     gh pr comment <pr> --body-file - <<'EOF'
     BLOCKED: <tóm tắt lý do bị chặn>
     SHA: <sha>
     CI run: <run_id hoặc "chưa có">
     EOF
     ```

6. Kết thúc lượt bằng khối bàn giao theo mẫu trong `AGENTS.md`: ghi số PR, verdict (`PASS` / `FAIL` / `BLOCKED`), SHA, `CI run <run_id>` và link review (hoặc comment `BLOCKED:`) ở mục `Đã làm`.
   Việc Chief giao qua `coordinate_bots` thì câu trả lời tự quay về Chief: không gắn thẻ ai, không gọi `close_thread`.
   Chỉ khi người gọi trực tiếp trong group mới kết thúc bằng `@Chief` (hoặc mention Chief của group).

---

## Chế độ 2: Chẩn đoán ca kẹt (`DIAGNOSE`)

Khi cùng một issue nhận 2 lần review `CHANGES_REQUESTED` liên tiếp, trượt `FIX_CI` 2 lần liên tiếp, hoặc khi Builder đăng comment `BLOCKED:`, bộ điều phối chuyển ca đó cho Reviewer chẩn đoán.
**Luật cứng:** Reviewer **KHÔNG BAO GIỜ** tự sửa code, không commit và không push nhánh của Builder.

Chạy trong worktree `review`.

1. Đọc toàn bộ ngữ cảnh lỗi trên issue, PR và CI:

   ```sh
   gh issue view <issue> --comments
   gh pr view <pr> --comments
   gh pr diff <pr>
   ```

   Lấy `<run_id>` của lượt CI trên `<sha>` bằng `gh run list --workflow ci.yml --commit <sha> --limit 1 --json databaseId --jq '.[0].databaseId'`; đọc log lỗi bằng `gh run view <run_id> --log-failed` và tải `e2e-evidence` (nếu có) vào `.factory/ci-evidence/<run_id>` để xem trace/ảnh lỗi.

2. Checkout đúng `<sha>` hiện tại trong worktree `review` và tự tái hiện lỗi cục bộ (chạy bài Playwright liên quan hoặc `pnpm factory verify <slug>` dưới đúng điều kiện gây lỗi):

   ```sh
   git fetch origin
   git checkout --detach <sha>
   pnpm install
   ```

   Nếu chạy `verify`, quản lý bằng `verify-status` / `verify-stop` và chờ dọn xong trước khi kết thúc lượt.

3. Đăng comment bắt đầu bằng `DIAGNOSIS:` trên **issue** (`gh issue comment <issue>`) bằng tài khoản `FACTORY_REVIEWER_LOGIN`:

   ```sh
   gh issue comment <issue> --body-file - <<'EOF'
   DIAGNOSIS: <tóm tắt một câu nguyên nhân gốc>
   PR / SHA đã kiểm: #<pr> @ <sha> (CI run: <run_id hoặc "chưa có">)

   ## Nguyên nhân gốc
   <chỉ rõ file, dòng code và cơ chế thực sự gây lỗi>

   ## Cách tái hiện
   <lệnh chạy, điều kiện tải/khung màn hình và kết quả quan sát được>

   ## Hướng sửa cho Builder
   <các bước sửa cụ thể trong games/<slug>/ và cách kiểm chứng lại để qua>
   EOF
   ```

   Lưu ý: trong lượt chẩn đoán, chỉ đăng `DIAGNOSIS:` trên issue, **không** gửi thêm `gh pr review --request-changes` mới trên PR (để `pnpm factory next <slug>` nhận ra `DIAGNOSIS:` mới hơn lần lỗi trước và chuyển sang `FIX_REVIEW` / `FIX_CI` / `FIX_PR` cho Builder).

4. Kết thúc lượt bằng khối bàn giao theo mẫu trong `AGENTS.md`, ghi link comment `DIAGNOSIS:` ở mục `Đã làm`, theo đúng cách trả lời ở bước 6 của chế độ 1.
   Chief sẽ chạy `pnpm factory next <slug>` để giao Builder sửa.
