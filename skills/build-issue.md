# Skill: build-issue

**Ai dùng:** Builder (trong worktree `builder`).
**Đầu vào:** `<slug>` và số issue (`BUILD_ISSUE`) hoặc số PR (`FIX_PR`, `FIX_CI`, `FIX_REVIEW`) do `pnpm factory tick` giao.
**Đầu ra:** PR vào `game/<slug>` có 1 lượt full `verify` `PASS` trên commit cuối, qua `pr-policy`, đã bật `gh pr merge --auto --squash`, và khối bàn giao theo [`AGENTS.md`](../AGENTS.md) ngay sau khi push (không chờ CI; `tick` tự đối soát mỗi 60 giây).

## Các bước (`BUILD_ISSUE`)

1. Đọc issue (kèm mọi comment), `BRIEF.md` và tạo nhánh:

   ```sh
   gh issue view <n> --comments
   git fetch origin
   git switch -c issue/<n>-<slug> origin/game/<slug>
   pnpm install
   ```

   Xem cấu trúc game tại `games/<slug>/AGENTS.md` và yêu cầu tại `games/<slug>/BRIEF.md`.
   - Nếu có comment `DIAGNOSIS:` của Reviewer trên issue, làm đúng theo nguyên nhân gốc và hướng sửa trong đó.
   - Nếu nhánh đã tồn tại, dùng `git switch issue/<n>-<slug>`.
   - Nếu issue thiếu thông tin hoặc mâu thuẫn `BRIEF.md`, đăng comment `BLOCKED: <lý do>` (`gh issue comment <n>`) rồi kết thúc lượt bằng khối bàn giao `Verdict: BLOCKED`.

2. Viết test trước trong `games/<slug>/e2e/gameplay.spec.ts` (đúng tên ở mục `## Bằng chứng`), rồi hiện thực code trong `games/<slug>/` (theo Luật cứng 2–4 và Luật cho code game trong [`AGENTS.md`](../AGENTS.md)):
   - Trong lúc sửa, lặp nhanh bằng `pnpm factory verify <slug> --fast` (hoặc `--fast --spec e2e/gameplay.spec.ts`) để kiểm 1 khung `phone-portrait` không chạy monkey test.
   - Nếu game dễ rơi vào trạng thái hết nước đi hợp lệ (soft-lock), khai báo `invariants` / `checkInvariants` qua `publishDebugState(...)` để monkey test tự bắt.

3. **Commit trước, rồi chạy đúng 1 lượt full `verify` trên commit cuối** (`pr-body` từ chối báo cáo `--fast` hoặc khác SHA `HEAD`):

   ```sh
   pnpm exec prettier --write games/<slug>
   git add games/<slug> pnpm-lock.yaml
   git commit -m "[<slug>] #<n>: <một câu>"
   pnpm factory verify <slug>
   ```

   - Với việc thông thường, **1 lượt** full `verify` `PASS` trên commit cuối là đủ (không tự chạy thêm "2 PASS liên tiếp" trên cùng SHA).
   - **Với issue sửa test chập chờn (`## Điều kiện tái hiện`):** phải tái hiện được lỗi trước khi sửa; sau khi sửa chạy qua với `--retries=0` ở đúng điều kiện tải/song song đó (cấm dùng `--workers=1` cho lỗi máy bận) cộng **3 lượt `pnpm factory verify <slug>` liên tiếp `PASS`**.
   - Nếu công cụ hết thời gian chờ của lệnh (deadline mặc định 1200s), kiểm tra bằng `pnpm factory verify-status <slug>` thay vì chạy chồng; khi cần hủy, chạy `pnpm factory verify-stop <slug>` và chờ dọn xong (cấm `pkill` theo tên `vite`, `playwright`, `chromium`).
   - Mở kiểm trực tiếp ảnh PNG của test liên quan trong `games/<slug>/test-results/` ở cả 3 khung (`phone-portrait`, `desktop-landscape`, `square`): chữ cắt, chồng, lệch tâm hoặc mất dấu tiếng Việt là lỗi phải sửa trước khi mở PR.

4. Sinh thân PR mặc định vào `games/<slug>/.factory/pr-body.md`, push, mở PR và bật auto-merge:

   ```sh
   pnpm factory pr-body <slug> --issue <n> --summary "<một câu>"
   git push -u origin issue/<n>-<slug>
   gh pr create --base game/<slug> --title "[<slug>] #<n>: <một câu>" --body-file games/<slug>/.factory/pr-body.md
   gh pr merge --auto --squash
   ```

   Chỉ khi đổi tên / thay thế 1-1 một test đã có trên `game/<slug>` theo yêu cầu rõ của issue mới truyền thêm `--replaced-test "<tên cũ>=><tên mới>"` vào `pnpm factory pr-body` (không dùng `mktemp`).

   **PR đổi `pnpm-lock.yaml` (thêm hay đổi phụ thuộc, hoặc game mới) cần người bảo trì duyệt:**
   - `pnpm-lock.yaml` do người bảo trì sở hữu trong [`.github/CODEOWNERS`](../.github/CODEOWNERS), nên auto-merge không gộp được dù CI xanh và Reviewer đã `APPROVED`.
   - Chỉ thêm phụ thuộc khi issue hoặc `BRIEF.md` yêu cầu rõ; nếu không, giữ nguyên lockfile.
   - Khi có đổi lockfile, ghi vào khối bàn giao `Owner tiếp theo: người bảo trì` và `Bước tiếp: chờ Code Owner review của người bảo trì cho pnpm-lock.yaml`.
   - Sau khi Reviewer `APPROVED`, `tick` chuyển PR này cho người (`ESCALATE_HUMAN` qua `@Chief`); Builder không sửa lại lockfile, không mở PR mới và không gọi bot khác.

5. Kết thúc lượt ngay bằng khối bàn giao 6 dòng trong [`AGENTS.md`](../AGENTS.md) (`git rev-parse HEAD` 40 ký tự, `CI: đang chạy`, không gắn thẻ bot nào trừ khi người gọi trực tiếp).

## Xử lý `FIX_PR`, `FIX_CI`, `FIX_REVIEW` và khi bị kẹt

- **`FIX_PR` chỉ sai thân PR** trong khi `HEAD` đã có full `verify` `PASS`: chạy lại `pnpm factory pr-body ...` rồi `gh pr edit <pr> --body-file games/<slug>/.factory/pr-body.md` (sự kiện `pull_request.edited` tự kích hoạt lại job `check`), và đảm bảo đã bật `gh pr merge <pr> --auto --squash`.
- **Cần sửa code / test / phạm vi file (`FIX_PR`, `FIX_CI`, `FIX_REVIEW`):** đọc kỹ log lỗi / review `CHANGES_REQUESTED` / `DIAGNOSIS:`, sửa trên `issue/<n>-<slug>`, thực hiện lại từ bước 3 (`commit → full verify → xem ảnh → pr-body`), `git push` và `gh pr edit <pr> --body-file games/<slug>/.factory/pr-body.md`.
- **Sau 2 lần sửa liên tiếp không cải thiện được `verify` hoặc CI:** dừng lại, đăng comment `BLOCKED:` để bộ điều phối chuyển Reviewer chẩn đoán (`DIAGNOSE`):

  ```sh
  gh pr comment <pr> --body-file - <<'EOF'
  BLOCKED: <tóm tắt một câu lý do bị kẹt>
  SHA: <sha hiện tại>
  Chi tiết: <đã thử gì và log lỗi chính>
  EOF
  ```

  Sau đó kết thúc lượt bằng khối bàn giao `Verdict: BLOCKED`.
