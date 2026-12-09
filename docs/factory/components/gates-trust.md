# Cổng và tin cậy (`gates-trust`)

Độ trưởng thành: **2 Có công cụ** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Những gì máy chủ thi hành bất kể agent nói gì: required check `check` và `policy`, Ruleset, `CODEOWNERS`, quyền tài khoản.
Một luật chỉ là luật cứng khi có cổng ở đây ([ADR-006](../decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)).

## Bản đồ mã

- `.github/workflows/ci.yml` (job `check`), `.github/workflows/policy.yml` (job `policy`), `.github/CODEOWNERS`.
- `deploy/github/ruleset-*.json` và [`deploy/github/README.md`](../../../deploy/github/README.md).
- `tools/factory/src/pr-policy.ts`, `pr-policy-git.ts`, `test-gate.ts`, `test-ast.ts`, `gate-eval*.ts`; `eslint.config.js`.

## Thiết kế hiện tại

`pr-policy` chạy trong CI, merge dùng cổng gốc của GitHub ([ADR-004](../decisions/adr-004-split-pr-policy-and-native-merge-gate.md)).
Hai tầng: cổng trên server và phản hồi sớm ở máy; chi tiết từng luật ở [sổ luật](../rule-ledger.md).

Thiết kế mới ([ADR-010](../decisions/adr-010-base-sourced-policy-gate.md), bản sửa 2026-12-09, trả lời [Q-004](../research/questions.md)): cổng chính sách là job `policy` chạy bằng `pull_request_target`, từ code của `main`.
Job checkout đầu `main` (nơi GitHub lấy workflow), cài phụ thuộc từ lockfile của `main`, rồi tải base và head của PR chỉ dưới dạng git object; `pr-policy` đọc chúng bằng `git show` và `git diff`, từ chối chạy khi `HEAD` không phải đầu `origin/main` và đóng kín khi thiếu base, head hay `main`.
Workflow cần Actions policy `27781` cho `pull_request_target` (chỉ `policy.yml`); thiếu thì `startup_failure`.
Hợp đồng E2E của PR được so với `templates/game-shell` ở điểm tách của nhánh, nên nhánh chưa đồng bộ không bị từ chối oan.
Job `check` giữ một bản sao `pr-policy` làm phản hồi sớm.
`CODEOWNERS` mặc định là người; bot chỉ sở hữu `games/**`.
PR `sync/*` chỉ được mang nội dung giống `main` và không đổi file của game đích.
Thiết kế đã viết và có kiểm thử, nhưng chưa là required ở máy chủ cho tới khi làm đủ thứ tự (Actions policy, gộp vào `main`, kích hoạt lại PR đang mở, áp ruleset, đồng bộ nhánh game) theo [`deploy/github/README.md`](../../../deploy/github/README.md).

## Practice

- [P-001](../practices/p-001-rules-as-code-with-remediation.md) Đưa luật vào công cụ, thông báo lỗi dạy cách sửa (Áp dụng)
- [P-010](../practices/p-010-artifact-gated-stages.md) Chuyển giai đoạn khi artifact qua cổng, không theo lời agent (Đánh giá)
- [P-012](../practices/p-012-red-green-acceptance.md) Test nghiệm thu phải đỏ trên base rồi xanh trên head (Đánh giá)
- [P-016](../practices/p-016-no-write-credentials-in-agent-shell.md) Shell của agent không giữ credential ghi (Đánh giá)
- [P-017](../practices/p-017-base-sourced-gates.md) Cổng chạy từ code của `main`, người là Code Owner mặc định (Thử)
- [P-021](../practices/p-021-harness-assumptions-with-exit.md) Ghi giả định của từng cổng kèm điều kiện gỡ (Đánh giá)
- [P-023](../practices/p-023-llm-judge-as-gate.md) Giám khảo LLM làm cổng chặn merge (Tạm gác)

## Chỉ số

Số luật theo nhãn (Cổng, Review bắt buộc, Phản hồi sớm, Lời dặn), số lần bị vượt mỗi phiên bản.

## Vấn đề đã biết

- `check` chạy `pr-policy` từ code của PR (F-045): cho tới khi ruleset đòi `policy` (ADR-010), PR vẫn làm yếu được cổng.
- Bản đầu của `policy` chạy `pr-policy` của nhánh game nên nhánh chưa đồng bộ qua rỗng (PR #102); đã sửa bằng cách chạy từ `main`.
- `CODEOWNERS` chỉ phủ `games/**` và trỏ về tài khoản bot (F-046): bản mới (mặc định là người) chỉ có hiệu lực trên `game/<slug>` sau khi nhánh đó đồng bộ.
- Ghi vào sổ khi bật: `tick`, `next` và `pr-check` đã coi check `policy` không xanh là chặn (xét mọi check của PR), và log lỗi lấy từ run mà link của check chỉ tới (chỉ khi run thuộc repo này và đúng head của PR); chuỗi `FIX_CI` liên tiếp tính cả `policy` đỏ nên lặp lại sẽ tới `DIAGNOSE` rồi tới người.
- PR `sync/*` nay chỉ qua khi do chủ repo mở, không đổi file của game đích và mọi file đổi giống `main`; chủ repo bypass được cho đồng bộ đặc biệt.
- Lockfile và file khóa của game do người duyệt: `tick` và `next` chuyển PR đã `APPROVED` mà đổi các file này sang `ESCALATE_HUMAN` (chờ Code Owner review của người bảo trì).
- Bot giữ credential ghi (F-010).

## Câu hỏi mở

Q-004, Q-006 trong [questions.md](../research/questions.md).

## Giả định

Giả định: agent sẽ lách mọi luật không có cổng (F-031, F-051).
Giả định này chưa có lý do để gỡ.
