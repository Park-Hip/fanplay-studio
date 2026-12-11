# Skill: review-pr

**Ai dùng:** Reviewer (trong worktree `review`, tài khoản `FACTORY_REVIEWER_LOGIN` = `@parkhip-bot-junior`, Code Owner của `games/**`).
**Đầu vào:** số PR và `<sha>` (`REVIEW_PR`) hoặc kèm số issue (`DIAGNOSE`) do `pnpm factory tick` giao.
**Đầu ra:** review gốc `gh pr review <pr> --approve` / `--request-changes` trên `<sha>` (hoặc comment `BLOCKED:` nếu lỗi hạ tầng) ở chế độ `REVIEW_PR`; comment `DIAGNOSIS:` trên **issue** ở chế độ `DIAGNOSE`; kết thúc bằng khối bàn giao trong [`AGENTS.md`](../AGENTS.md).

---

## Chế độ 1: Chấm PR (`REVIEW_PR`)

CI là nguồn chân lý cho build, `pr-policy`, readiness và E2E 3 khung + monkey test ([ADR-003](../factory/archive/decisions/adr-003-build-once-and-evidence-review.md), [ADR-004](../factory/archive/decisions/adr-004-split-pr-policy-and-native-merge-gate.md)); Reviewer **không** chạy lại full `pnpm factory verify` cục bộ khi chấm PR thường lệ.

1. Kiểm cổng PR, đối chiếu `headSha` bằng đúng `<sha>` 40 ký tự và lấy `<run_id>` của lượt CI `check` xanh:

   ```sh
   pnpm factory pr-check <pr>
   gh run list --workflow ci.yml --event pull_request --commit <sha> --status success --limit 1 \
     --json databaseId,headSha,url --jq '.[0]'
   ```

   Nếu `pr-check` lỗi hoặc chưa có lượt CI xanh khớp `<sha>`, đăng comment `BLOCKED:` kèm `SHA: <sha>` (`gh pr comment <pr>`) rồi kết thúc lượt.

2. Đọc issue (kèm `DIAGNOSIS:` nếu có), `BRIEF.md` trên `<sha>` và toàn bộ diff:

   ```sh
   gh issue view <issue> --comments
   git fetch origin
   git show <sha>:games/<slug>/BRIEF.md
   gh pr diff <pr>
   ```

   Kiểm kỹ các mục cổng tự động chưa bắt hết (xem thêm [`AGENTS.md`](../AGENTS.md)):
   - Luật chơi, điều khiển, thắng/thua và tiến độ khớp `BRIEF.md` và tiêu chí của issue.
   - Không lách kiểu `E2EConfig` hoặc `DebugState` (ép kiểu hoặc đọc vòng qua kiểu không kiểm tra), không làm yếu assertion; nếu PR khai báo `Test thay thế: <cũ> -> <mới>`, kiểm test mới thực sự xác minh hành vi tương ứng.
   - Mọi chuỗi hiển thị mới có đủ bản `en` và `vi`; nếu đổi cấu trúc `SaveData` đã có thì phải tăng `SAVE_VERSION` và viết `migrate`.
   - Nếu PR đổi `pnpm-lock.yaml`: chỉ chấp nhận phụ thuộc mà issue hoặc `BRIEF.md` yêu cầu. Lockfile do người bảo trì sở hữu trong `CODEOWNERS`, nên sau `--approve` của bạn PR vẫn chờ Code Owner review của người; ghi `Owner tiếp theo: người bảo trì` trong khối bàn giao.
   - Phù hợp 13+, không IP bên thứ ba, asset khớp giấy phép trong `BRIEF.md`, không nút thoát / lời nhắc chia sẻ / link ngoài / mã QR.
   - Với issue sửa test chập chờn (`## Điều kiện tái hiện`), kiểm bằng chứng chạy đúng điều kiện tải/song song với `--retries=0` (nếu dùng `--workers=1` cho lỗi máy bận → `--request-changes`).

3. Tải artifact `e2e-evidence` của `<run_id>` và mở xem trực tiếp từng file PNG ở cả 3 khung (`phone-portrait`, `desktop-landscape`, `square`):

   ```sh
   evidence_dir=".factory/ci-evidence/<run_id>"
   rm -rf "$evidence_dir"
   gh run download <run_id> -n e2e-evidence -D "$evidence_dir"
   find "$evidence_dir/games/<slug>/test-results" -name '*.png' | sort
   ```

   - Thiếu artifact `e2e-evidence` → đăng comment `BLOCKED:` kèm `SHA: <sha>` và `CI run: <run_id>`, không `--approve`.
   - Chữ bị cắt, chồng nút, lệch tâm, mất dấu tiếng Việt, màn hình trắng hoặc thiếu ảnh mà issue yêu cầu → `--request-changes`.
   - Không chạy lại E2E chỉ để chụp ảnh và không gọi script Python (`python3-pil`) hay `montage` để ghép ảnh. (Chỉ chạy Playwright/`verify` cục bộ khi cần tái hiện lỗi nghi ngờ chưa rõ từ bằng chứng CI hoặc kiểm lại điều kiện tải của issue flaky; khi chạy phải quản lý bằng `verify-status` / `verify-stop`.)

4. Xác nhận lại `test "$(gh pr view <pr> --json headRefOid --jq .headRefOid)" = "<sha>"`, rồi gửi review bằng `@parkhip-bot-junior`:

   - **Đạt (`PASS` → `--approve`; GitHub auto-merge sẽ tự squash merge):**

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

   - **Cần sửa (`FAIL` → `--request-changes`):**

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

   - **Bị chặn hạ tầng (`BLOCKED`):** `gh pr comment <pr>` mở đầu bằng `BLOCKED: <lý do>` kèm dòng `SHA: <sha>` và `CI run: <run_id hoặc "chưa có">`.

5. Kết thúc lượt bằng khối bàn giao 6 dòng trong [`AGENTS.md`](../AGENTS.md) (ghi `CI run <run_id>` và link review / comment ở dòng `Đã làm`; không gắn thẻ bot nào trừ khi người gọi trực tiếp).

---

## Chế độ 2: Chẩn đoán ca kẹt (`DIAGNOSE`)

Reviewer **tuyệt đối không** sửa code, commit hay push nhánh của Builder.

1. Đọc toàn bộ ngữ cảnh lỗi và log CI:

   ```sh
   gh issue view <issue> --comments
   gh pr view <pr> --comments
   gh pr diff <pr>
   run_id=$(gh run list --workflow ci.yml --commit <sha> --limit 1 --json databaseId --jq '.[0].databaseId')
   gh run view "$run_id" --log-failed
   ```

2. Checkout tách rời `<sha>` trong worktree `review` để tái hiện lỗi cục bộ (quản lý bằng `verify-status` / `verify-stop`, chờ dọn xong trước khi rời lượt):

   ```sh
   git fetch origin
   git checkout --detach <sha>
   pnpm install
   ```

3. Đăng comment mở đầu bằng `DIAGNOSIS:` trên **issue** (không gửi thêm `gh pr review --request-changes` trong lượt này để bộ điều phối nhận diện `DIAGNOSIS:` mới hơn lần lỗi trước):

   ```sh
   gh issue comment <issue> --body-file - <<'EOF'
   DIAGNOSIS: <tóm tắt một câu nguyên nhân gốc>
   PR / SHA đã kiểm: #<pr> @ <sha> (CI run: <run_id hoặc "chưa có">)

   ## Nguyên nhân gốc
   <file, dòng code và cơ chế gây lỗi>

   ## Cách tái hiện
   <lệnh chạy, điều kiện tải/khung màn hình và kết quả quan sát được>

   ## Hướng sửa cho Builder
   <các bước sửa cụ thể trong games/<slug>/ và cách kiểm chứng>
   EOF
   ```

4. Kết thúc lượt bằng khối bàn giao 6 dòng trong [`AGENTS.md`](../AGENTS.md) kèm link comment `DIAGNOSIS:`.
