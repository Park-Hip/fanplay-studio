# Cổng và tin cậy (`gates-trust`)

Độ trưởng thành: **2 Có công cụ** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Những gì máy chủ thi hành bất kể agent nói gì: required check `check`, Ruleset, `CODEOWNERS`, quyền tài khoản.
Một luật chỉ là luật cứng khi có cổng ở đây ([ADR-006](../decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)).

## Bản đồ mã

- `.github/workflows/ci.yml` (job `check`), `.github/CODEOWNERS`.
- `deploy/github/ruleset-*.json` và [`deploy/github/README.md`](../../../deploy/github/README.md).
- `tools/factory/src/pr-policy.ts`, `test-gate.ts`, `test-ast.ts`, `gate-eval*.ts`; `eslint.config.js`.

## Thiết kế hiện tại

`pr-policy` chạy trong CI, merge dùng cổng gốc của GitHub ([ADR-004](../decisions/adr-004-split-pr-policy-and-native-merge-gate.md)).
Hai tầng: cổng trên server và phản hồi sớm ở máy; chi tiết từng luật ở [sổ luật](../rule-ledger.md).

## Practice

- [P-001](../practices/p-001-rules-as-code-with-remediation.md) Đưa luật vào công cụ, thông báo lỗi dạy cách sửa (Áp dụng)
- [P-010](../practices/p-010-artifact-gated-stages.md) Chuyển giai đoạn khi artifact qua cổng, không theo lời agent (Đánh giá)
- [P-012](../practices/p-012-red-green-acceptance.md) Test nghiệm thu phải đỏ trên base rồi xanh trên head (Đánh giá)
- [P-016](../practices/p-016-no-write-credentials-in-agent-shell.md) Shell của agent không giữ credential ghi (Đánh giá)
- [P-017](../practices/p-017-base-sourced-gates.md) Cổng chạy từ code của nhánh đích, người là Code Owner mặc định (Đánh giá)
- [P-021](../practices/p-021-harness-assumptions-with-exit.md) Ghi giả định của từng cổng kèm điều kiện gỡ (Đánh giá)
- [P-023](../practices/p-023-llm-judge-as-gate.md) Giám khảo LLM làm cổng chặn merge (Tạm gác)

## Chỉ số

Số luật theo nhãn (Cổng, Review bắt buộc, Phản hồi sớm, Lời dặn), số lần bị vượt mỗi phiên bản.

## Vấn đề đã biết

- `check` chạy `pr-policy` từ code của PR (F-045).
- `CODEOWNERS` chỉ phủ `games/**` và trỏ về tài khoản bot (F-046).
- Bot giữ credential ghi (F-010).

## Câu hỏi mở

Q-004, Q-006 trong [questions.md](../research/questions.md).

## Giả định

Giả định: agent sẽ lách mọi luật không có cổng (F-031, F-051).
Giả định này chưa có lý do để gỡ.
