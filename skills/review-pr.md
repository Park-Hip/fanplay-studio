# Skill: review-pr

**Ai dùng:** Reviewer.
**Đầu vào:** số PR (và SHA) Chief giao ở chế độ chấm PR (`REVIEW_PR`), hoặc số PR và issue Chief giao ở chế độ chẩn đoán (`DIAGNOSE`).
**Đầu ra:**

- Ở chế độ `REVIEW_PR`: một comment trên PR bắt đầu bằng `VERDICT: PASS | FAIL | BLOCKED`, dòng 2 `SHA: <sha 40 ký tự>`, dòng 3 `CI run: <run_id>` kèm danh sách đường dẫn ảnh bằng chứng đã xem, rồi bàn giao cho Chief.
- Ở chế độ `DIAGNOSE`: một comment trên **issue** bắt đầu bằng `DIAGNOSIS:` (nguyên nhân gốc, cách tái hiện, hướng sửa), không sửa code, rồi bàn giao cho Chief.

Luôn đăng comment bằng tài khoản GitHub riêng của Reviewer đã cấu hình trong `FACTORY_REVIEWER_LOGIN`.

---

## Chế độ 1: Chấm PR (`REVIEW_PR`)

Chạy trong worktree `review`.
Theo ADR-003, CI là nguồn chân lý cho build, readiness và hồi quy E2E 3 khung: khi chấm PR thường lệ, Reviewer **không** chạy lại `pnpm factory verify <slug>` trên VPS mà duyệt trực tiếp từ diff và artifact `e2e-evidence` của đúng lượt CI xanh trên head SHA.

1. Kiểm cổng PR, xác nhận job `check` của CI đã xanh trên đúng head `<sha>` và lấy `run_id` của lượt CI đó:

   ```sh
   pnpm factory pr-check <pr>
   gh run list --workflow ci.yml --event pull_request --commit <sha> --status success --limit 1 \
     --json databaseId,headSha,url --jq '.[0]'
   ```

   `pr-check` kiểm mẫu PR body, nhãn issue, phạm vi diff (`games/<slug>/` và `pnpm-lock.yaml`), **cổng bảo vệ test** (mọi test của `e2e/gameplay.spec.ts` ở base phải còn ở head hoặc có dòng `Test thay thế: <cũ> -> <mới>` hợp lệ; chặn mọi dòng thêm mới chứa `test.skip`, `test.fixme`, `test.only`, `describe.skip`, `describe.fixme`, `describe.only`, `eslint-disable`), và CI `check` xanh trên SHA mới nhất.
   Đối chiếu `headSha` của lượt CI khớp chính xác `<sha>` 40 ký tự và ghi lại `databaseId` làm `<run_id>`.
   Nếu `pr-check` báo lỗi hoặc không tìm thấy lượt CI xanh khớp `<sha>`, đăng `VERDICT: BLOCKED` kèm dòng `SHA: <sha>` và lý do, rồi báo Chief.

2. Đọc issue (kể cả comment `DIAGNOSIS:` nếu có), `BRIEF.md` trên đúng `<sha>`, danh sách file và toàn bộ diff của PR:

   ```sh
   gh issue view <issue> --comments
   git fetch origin
   git show <sha>:games/<slug>/BRIEF.md
   gh pr view <pr> --json files --jq '.files[].path'
   gh pr diff <pr>
   ```

   Chỉ được có file trong `games/<slug>/` và `pnpm-lock.yaml`; có file khác là `VERDICT: FAIL`.
   Kiểm kỹ những điểm cổng tự động không bắt hết:
   - Luật chơi, điều khiển, thắng/thua và tiến độ khớp `BRIEF.md` và tiêu chí nghiệm thu của issue.
   - **Chặn lách kiểu dữ liệu (bắt buộc `VERDICT: FAIL`):** bất kỳ chỗ nào ép kiểu (`as ...`, `as unknown as ...`, hoặc đọc vòng qua kiểu không kiểm tra) để lách `E2EConfig` hoặc `DebugState` thay vì dùng `E2EConfig<...>` / `e2eNumber` hợp lệ của contract đều là **`VERDICT: FAIL`**.
   - Nếu PR có khai báo `Test thay thế: <cũ> -> <mới>`, kiểm nội dung test mới thật sự kiểm chứng hành vi tương ứng của game (không phải test rỗng hay nới điều kiện chỉ để qua cổng tên test).
   - Không có `eslint-disable` mới, không có mục mới trong `readiness.allow.json`, không dùng `waitForTimeout` trong `e2e/`, không làm yếu assertion trong test.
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

   - Nếu lượt CI không có artifact `e2e-evidence` hoặc không tải được, đăng `VERDICT: BLOCKED` kèm `SHA: <sha>` và `CI run: <run_id>`.
   - Mở trực tiếp các file PNG trong `$evidence_dir/games/<slug>/test-results/` của những test mà issue nêu ở mục "Bằng chứng" (tên thư mục dạng `gameplay-<tên test>-<khung>`), đủ cả ba khung `phone-portrait`, `desktop-landscape`, `square`.
   - Kiểm tra trực quan từng khung: bố cục đầy màn hình, chữ tiếng Việt đủ dấu, không tràn chữ, không chồng nút, không lệch tâm hay màn hình trắng; thiếu ảnh bằng chứng mà issue yêu cầu là `VERDICT: FAIL`.
   - Đọc trực tiếp từng file PNG có sẵn từ CI; **không** chạy lại E2E để chụp lại ảnh và **không** viết script Python (`python3-pil`) hay ImageMagick (`montage`) để ghép ảnh.

4. Khi nào mới chạy E2E cục bộ trên VPS:
   - **Không** chạy `pnpm factory verify <slug>` hay Playwright cục bộ cho PR thường lệ.
   - Chỉ checkout `<sha>`, `pnpm install` và chạy E2E cục bộ khi:
     - Chief giao chế độ `DIAGNOSE` (Chế độ 2 bên dưới), hoặc
     - Cần tái hiện một lỗi nghi ngờ từ diff/ảnh mà bằng chứng CI chưa đủ kết luận, hoặc issue sửa riêng test chập chờn có mục `## Điều kiện tái hiện` (khi đó phải tái hiện ở đúng điều kiện tải/song song với `--retries=0`; nếu PR dựa vào `--workers=1` hoặc hạ tải cho lỗi máy bận thì trả `VERDICT: FAIL`).
   - Nếu có khởi chạy `verify` cục bộ trong các trường hợp ngoại lệ trên: theo dõi bằng `pnpm factory verify-status <slug>`, hủy bằng `pnpm factory verify-stop <slug>` và chờ dọn tiến trình xong trước khi bàn giao; không bao giờ dùng `pkill` theo tên tiến trình dùng chung.

5. Ghi verdict trên PR bằng tài khoản `FACTORY_REVIEWER_LOGIN` (bắt buộc dòng 1 là `VERDICT: ...`, dòng 2 là `SHA: <sha đầy đủ 40 ký tự>` để `merge-pr` và `factory next` đối chiếu; ghi rõ `CI run: <run_id>` và các đường dẫn ảnh đã xem):

   ```sh
   gh pr comment <pr> --body-file - <<'EOF'
   VERDICT: PASS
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

   Nếu `VERDICT: FAIL`, giữ nguyên dòng 1 `VERDICT: FAIL`, dòng 2 `SHA: <sha>` và dòng 3 `CI run: <run_id>`, ghi các đường dẫn bằng chứng đã xem, rồi liệt kê từng lỗi: ở đâu, tái hiện thế nào, bằng chứng gì (dòng code, đường dẫn ảnh trong `e2e-evidence`, hoặc log).

6. Kết thúc lượt bằng khối bàn giao theo mẫu trong `AGENTS.md`: ghi số PR, verdict, SHA, `CI run <run_id>` và link comment `VERDICT:` ở mục `Đã làm`.
   Việc Chief giao qua `coordinate_bots` thì câu trả lời tự quay về Chief: không gắn thẻ ai, không gọi `close_thread`.
   Chỉ khi người gọi trực tiếp trong group mới kết thúc bằng `@Chief` (hoặc mention Chief của group).

---

## Chế độ 2: Chẩn đoán ca kẹt (`DIAGNOSE`)

Khi cùng một issue nhận 2 lần `VERDICT: FAIL` liên tiếp (hoặc khi Builder dừng sau 2 lần sửa không làm `verify`/CI tốt lên), Chief chuyển ca đó cho Reviewer chẩn đoán.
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

   Lưu ý: trong lượt chẩn đoán, chỉ đăng `DIAGNOSIS:` trên issue, **không** đăng thêm comment `VERDICT: FAIL` mới trên PR (để `pnpm factory next <slug>` nhận ra `DIAGNOSIS:` mới hơn lần `FAIL` trước và chuyển sang `FIX_REVIEW` cho Builder).

4. Kết thúc lượt bằng khối bàn giao theo mẫu trong `AGENTS.md`, ghi link comment `DIAGNOSIS:` ở mục `Đã làm`, theo đúng cách trả lời ở bước 6 của chế độ 1.
   Chief sẽ chạy `pnpm factory next <slug>` để giao Builder sửa.
