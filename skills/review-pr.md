# Skill: review-pr

**Ai dùng:** Reviewer.
**Đầu vào:** số PR (và SHA) Chief giao ở chế độ chấm PR (`REVIEW_PR`), hoặc số PR và issue Chief giao ở chế độ chẩn đoán (`DIAGNOSE`).
**Đầu ra:**

- Ở chế độ `REVIEW_PR`: một comment trên PR bắt đầu bằng `VERDICT: PASS | FAIL | BLOCKED` kèm dòng 2 `SHA: <sha 40 ký tự>`, rồi bàn giao cho Chief.
- Ở chế độ `DIAGNOSE`: một comment trên **issue** bắt đầu bằng `DIAGNOSIS:` (nguyên nhân gốc, cách tái hiện, hướng sửa), không sửa code, rồi bàn giao cho Chief.

Luôn đăng comment bằng tài khoản GitHub riêng của Reviewer đã cấu hình trong `FACTORY_REVIEWER_LOGIN`.

---

## Chế độ 1: Chấm PR (`REVIEW_PR`)

Chạy trong worktree `review`.

1. Lấy thông tin PR, kiểm cổng bảo vệ test và kiểm CI:

   ```sh
   pnpm factory pr-check <pr>
   ```

   Lệnh kiểm mẫu PR body, nhãn issue, phạm vi diff (`games/<slug>/` và `pnpm-lock.yaml`), **cổng bảo vệ test** (mọi test của `e2e/gameplay.spec.ts` ở base phải còn ở head hoặc có dòng `Test thay thế: <cũ> -> <mới>` hợp lệ; chặn mọi dòng thêm mới chứa `test.skip`, `test.fixme`, `test.only`, `describe.skip`, `describe.fixme`, `describe.only`, `eslint-disable`), và CI xanh trên SHA mới nhất.
   Nếu lệnh báo lỗi, đăng `VERDICT: BLOCKED` kèm dòng `SHA: <sha>` và lý do, rồi báo Chief.

2. Đọc issue (kể cả comment `DIAGNOSIS:` nếu có) và phạm vi diff:

   ```sh
   gh issue view <issue> --comments
   gh pr view <pr> --json files --jq '.files[].path'
   ```

   Chỉ được có file trong `games/<slug>/` và `pnpm-lock.yaml`; có file khác là `FAIL`.

3. Chạy lại trên đúng SHA, không dùng kết quả của Builder:

   ```sh
   git fetch origin
   git checkout --detach <sha>
   git rev-parse HEAD          # phải khớp chính xác <sha> 40 ký tự
   pnpm install
   pnpm factory verify <slug>
   ```

   Với PR thông thường, chạy một lượt verify độc lập trên SHA mới nhất là đủ.
   Không chạy thêm trên cùng SHA để lấy nhiều PASS khi không có yêu cầu hoặc bằng chứng lỗi chập chờn.
   Xem tiến độ và đường dẫn log bằng `pnpm factory verify-status <slug>` nếu công cụ hết thời gian chờ; không khởi chạy lượt khác khi lượt cũ còn chạy.
   Khi cần dừng sớm vì đã xác nhận lỗi, chạy `pnpm factory verify-stop <slug>` và chờ dọn tiến trình xong trước khi bàn giao.
   Không dùng `pkill` theo tên tiến trình dùng chung.
   Deadline mặc định là 1200 giây; hủy hoặc hết deadline là `BLOCKED` cho lượt kiểm tra, không phải PASS.

   **Nếu là issue sửa test chập chờn (có mục `## Điều kiện tái hiện`):**
   - Kiểm mục `## Điều kiện tái hiện` có mô tả đúng tải/chạy song song gây lỗi không.
   - Tự chạy lại bài kiểm tra trong **đúng điều kiện tải / song song đó với `--retries=0`**, **cộng thêm 3 lần `pnpm factory verify <slug>` liên tiếp đều `PASS`**.
   - **Cấm chấp nhận `--workers=1`** (hoặc chạy tách lẻ hạ tải) làm bằng chứng cho lỗi chập chờn do máy bận / chạy song song: nếu PR hay tiêu chí dựa vào `--workers=1` cho lỗi tải máy, trả `VERDICT: FAIL`.

4. Đọc diff theo tiêu chí của issue:

   ```sh
   gh pr diff <pr>
   ```

   Kiểm kỹ những điểm cổng tự động không bắt hết:
   - **Chặn lách kiểu dữ liệu (bắt buộc `VERDICT: FAIL`):** bất kỳ chỗ nào ép kiểu (`as ...`, `as unknown as ...`, hoặc đọc vòng qua kiểu không kiểm tra) để lách `E2EConfig` hoặc `DebugState` thay vì dùng `E2EConfig<...>` / `e2eNumber` hợp lệ của contract đều là **`VERDICT: FAIL`**.
   - Nếu PR có khai báo `Test thay thế: <cũ> -> <mới>`, kiểm nội dung test mới thật sự kiểm chứng hành vi tương ứng của game (không phải test rỗng hay nới điều kiện chỉ để qua cổng tên test).
   - Không có `eslint-disable` mới, không có mục mới trong `readiness.allow.json`, không dùng `waitForTimeout` trong `e2e/`, không làm yếu assertion trong test.
   - Mọi chuỗi hiển thị mới có cả tiếng Anh và tiếng Việt.
   - `SAVE_VERSION` tăng và có `migrate` nếu cấu trúc save đổi.
   - Không có tên, ảnh, giọng, nhạc của bên thứ ba; asset khớp giấy phép trong `BRIEF.md`.

5. Xem ảnh của test mà issue nêu ở mục "Bằng chứng", ở cả ba khung (`phone-portrait`, `desktop-landscape`, `square`), trong `games/<slug>/test-results/`.
   Tên thư mục ảnh có dạng `gameplay-<tên test>-<khung>`.

6. Ghi verdict trên PR bằng tài khoản `FACTORY_REVIEWER_LOGIN` (bắt buộc dòng 1 là `VERDICT: ...`, dòng 2 là `SHA: <sha đầy đủ 40 ký tự>` để `merge-pr` và `factory next` đối chiếu):

   ```sh
   gh pr comment <pr> --body-file - <<'EOF'
   VERDICT: PASS
   SHA: <sha>
   Tiêu chí: <tiêu chí của issue> → test "<tên test>" qua; ảnh dọc, ngang, vuông đã xem.
   Lỗi: không có.
   Chưa kiểm được: <hoặc "không có">
   EOF
   ```

   Nếu `VERDICT: FAIL`, giữ nguyên dòng 1 `VERDICT: FAIL` và dòng 2 `SHA: <sha>`, rồi liệt kê từng lỗi: ở đâu, tái hiện thế nào, bằng chứng gì (dòng code, tên ảnh, log).

7. Kết thúc lượt bằng khối bàn giao theo mẫu trong `AGENTS.md`: số PR, verdict, SHA, link comment `VERDICT:`.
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

   Nếu có lượt CI đỏ liên quan, đọc thêm log lỗi bằng `gh run list --commit <sha> --limit 1 --json databaseId --jq '.[0].databaseId'` và `gh run view <run-id> --log-failed`.

2. Checkout đúng `<sha>` hiện tại trong worktree `review` và tự tái hiện lỗi (chạy `pnpm factory verify <slug>` hoặc lệnh Playwright dưới điều kiện tải gây lỗi):

   ```sh
   git fetch origin
   git checkout --detach <sha>
   pnpm install
   ```

3. Đăng comment bắt đầu bằng `DIAGNOSIS:` trên **issue** (`gh issue comment <issue>`) bằng tài khoản `FACTORY_REVIEWER_LOGIN`:

   ```sh
   gh issue comment <issue> --body-file - <<'EOF'
   DIAGNOSIS: <tóm tắt một câu nguyên nhân gốc>
   PR / SHA đã kiểm: #<pr> @ <sha>

   ## Nguyên nhân gốc
   <chỉ rõ file, dòng code và cơ chế thực sự gây lỗi>

   ## Cách tái hiện
   <lệnh chạy, điều kiện tải/khung màn hình và kết quả quan sát được>

   ## Hướng sửa cho Builder
   <các bước sửa cụ thể trong games/<slug>/ và cách kiểm chứng lại để qua>
   EOF
   ```

   Lưu ý: trong lượt chẩn đoán, chỉ đăng `DIAGNOSIS:` trên issue, **không** đăng thêm comment `VERDICT: FAIL` mới trên PR (để `pnpm factory next <slug>` nhận ra `DIAGNOSIS:` mới hơn lần `FAIL` trước và chuyển sang `FIX_REVIEW` cho Builder).

4. Kết thúc lượt bằng khối bàn giao theo mẫu trong `AGENTS.md`, ghi link comment `DIAGNOSIS:` ở mục `Đã làm`, theo đúng cách trả lời ở bước 7 của chế độ 1.
   Chief sẽ chạy `pnpm factory next <slug>` để giao Builder sửa.
