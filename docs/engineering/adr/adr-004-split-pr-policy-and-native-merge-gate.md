# ADR-004: Đưa `pr-policy` vào CI và dùng cổng merge gốc của GitHub

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** `.github/workflows/ci.yml`, `.github/CODEOWNERS`, GitHub Ruleset `game/*`, các lệnh `pr-check`, `pr-body`, `merge-pr`, `next` trong `tools/factory/`, `skills/review-pr.md`, `bots/reviewer.md`
- **Liên quan:** [ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md) · [ADR-005](adr-005-deterministic-state-coordinator.md) · [ADR-008](adr-008-simplify-factory-tooling.md) · [Phân tích v0.2, D2](../../factory/versions/v0.2/analysis.md#d2-đưa-pr-policy-vào-ci-và-cổng-merge-gốc-của-github-adr-004)

## Bối cảnh

- `pr-check` vừa kiểm chính sách PR vừa đòi CI xanh, nên không đưa vào job `check` được vì sẽ phụ thuộc vòng.
- Ruleset `game/*` chỉ đòi check `check`, không đòi review, nên PR gộp được trước khi Reviewer có verdict.
- Verdict nằm trong comment `VERDICT:` và được nhiều parser khác nhau đọc; verdict thiếu SHA từng khớp nhầm với commit mới.
- Lỗi cổng PR không có đường tự sửa: mọi lỗi đi thẳng lên người.
- `pr-body` bắt buộc `--output` với file tạm tạo qua nhiều lệnh shell, từng làm thân PR thành đường dẫn file tạm.

## Phương án đã cân nhắc

- **A. `pr-policy` trong CI cộng `merge-gate` tự viết kiểm `FACTORY_REVIEWER_LOGIN`, giữ `merge-pr`.**
  Không chọn: tự viết lại phần GitHub đã có sẵn.
- **B. Chỉ đưa `pr-policy` vào CI, giữ comment `VERDICT:`.**
  Không chọn: vẫn gộp được trước verdict.
- **C. `pr-policy` trong CI, review gốc, `CODEOWNERS`, auto-merge và `FIX_PR`.**
  Được chọn.

## Quyết định

1. **`pnpm factory pr-policy` chạy trong job `check`** và không phụ thuộc trạng thái CI.
   - Diff đọc bằng git (CI đã checkout với `fetch-depth: 0`); chỉ thân PR lấy từ sự kiện.
   - Thêm `edited` vào `pull_request.types` để sửa thân PR là chạy lại check.
   - Nội dung kiểm: nhánh nguồn và đích, phạm vi file (`games/<slug>/` với PR game), wrapper contract ([ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md)), cấm sửa `readiness.allow.json`, mẫu thân PR, và cổng chống làm yếu test trên mọi file `e2e/*.spec.ts` (bộ quét ở [ADR-008](adr-008-simplify-factory-tooling.md)).
2. **Verdict là review gốc của GitHub.**
   Reviewer dùng `gh pr review --approve` hoặc `--request-changes`; thân review theo mẫu, có `DIAGNOSIS:` khi cần.
   Bỏ comment `VERDICT:` và các parser của nó.
3. **Danh tính Reviewer khóa bằng `CODEOWNERS`** (tài khoản Reviewer sở hữu `games/**` và cần quyền write) cộng tùy chọn "Require review from Code Owners".
4. **Ruleset `game/*`** đòi 1 approval, review của code owner, hủy approval cũ khi có push mới, và required check `check`.
5. **Auto-merge.**
   PR được mở kèm `gh pr merge --auto --squash`, và GitHub tự gộp khi đủ điều kiện.
   Bỏ trạng thái `MERGE_PR` và phần lớn lệnh `merge-pr`.
   Bộ điều phối ([ADR-005](adr-005-deterministic-state-coordinator.md)) đóng issue sau khi gộp, vì `Closes #n` chỉ chạy khi gộp vào nhánh mặc định.
6. **`FIX_PR` đi cùng đợt với cổng cứng.**
   Lỗi `pr-policy` quay về Builder sửa thay vì lên người.
   `pr-body` mặc định ghi `games/<slug>/.factory/pr-body.md` (có thêm `--stdout`), không cần file tạm.
7. **Bypass.**
   Admin được bypass ở chế độ pull request, không push thẳng.
   Mỗi lần bypass trên PR issue được đếm là gộp trước verdict (H9 ở [ADR-007](adr-007-factory-kpis.md)).
   PR đồng bộ `sync/*` do người gộp bằng bypass và không tính vào H9.

## Lý do

- Chính sách phụ thuộc nội dung diff nên chạy trong CI để Builder nhận lỗi ngay; điều kiện merge để GitHub thi hành.
- Dùng tính năng gốc (review, `CODEOWNERS`, auto-merge) xóa được mã tự viết thay vì thêm mã.
- Có `FIX_PR` thì cổng cứng không đẩy mọi lỗi lên người.

## Đánh đổi

- Người vận hành không gộp được PR issue khi chưa có review, trừ khi bypass, và mỗi lần bypass bị đếm.
- Factory phụ thuộc hành vi Rulesets, `CODEOWNERS` và auto-merge của GitHub.
- `skills/review-pr.md`, `bots/reviewer.md`, `next` và Ruleset phải chuyển đổi cùng một đợt.

## Kiểm chứng

Chạy trên nhánh thử `game/_policy-test` trước khi bật Ruleset cho mọi game:

1. PR xóa test, thêm `test.skip`, sửa `readiness.allow.json` hoặc sửa wrapper contract: `check` FAIL ngay trên PR.
2. CI xanh nhưng chưa có review: GitHub không gộp.
3. Approve từ tài khoản không phải code owner: GitHub không gộp.
4. Approve rồi push commit mới: approval bị hủy và phải duyệt lại.
5. Sửa thân PR cho đúng mẫu: `check` chạy lại và xanh mà không cần push.
6. CI xanh và Reviewer approve: auto-merge gộp PR; PR `sync/*` gộp được bằng bypass của người.

## Điều kiện xem lại

- Có nhiều vai Reviewer (ví dụ kỹ thuật và thiết kế): mở rộng `CODEOWNERS` và số approval.
- GitHub đổi hành vi Rulesets, `CODEOWNERS` hoặc auto-merge.
