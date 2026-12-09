# Duyệt (`review`)

Độ trưởng thành: **2 Có công cụ** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Đánh giá độc lập những gì cổng tự động chưa bắt: đúng spec, chất lượng test, bố cục, nội dung.
Gồm review của Reviewer bot và của người.

## Bản đồ mã

- [`bots/reviewer.md`](../../../bots/reviewer.md), [`skills/review-pr.md`](../../../skills/review-pr.md).
- `tools/factory/src/game-pr.ts` (`pnpm factory pr-check`); artifact `e2e-evidence` trong `.github/workflows/ci.yml`.

## Thiết kế hiện tại

Reviewer khác nhà cung cấp model với Builder, duyệt bằng review gốc của GitHub, bắt buộc qua `CODEOWNERS` ([ADR-003](../decisions/adr-003-build-once-and-evidence-review.md), [ADR-004](../decisions/adr-004-split-pr-policy-and-native-merge-gate.md)).
Reviewer xem PNG 3 khung từ artifact của CI, không chạy lại E2E.

## Practice

- [P-003](../practices/p-003-cross-vendor-reviewer.md) Reviewer dùng model của nhà cung cấp khác Builder (Áp dụng)
- [P-005](../practices/p-005-bounded-fix-loops.md) Trần vòng sửa, quá trần thì chẩn đoán độc lập (Áp dụng)
- [P-006](../practices/p-006-build-once-ci-evidence.md) Build một lần trên CI, bằng chứng gắn đúng SHA (Thử)
- [P-020](../practices/p-020-judgement-as-evidence.md) Đánh giá cảm quan là bằng chứng, chấm theo rubric nhị phân (Đánh giá)
- [P-023](../practices/p-023-llm-judge-as-gate.md) Giám khảo LLM làm cổng chặn merge (Tạm gác)

## Chỉ số

Tỉ lệ duyệt lần đầu, số lỗi bắt được theo nhóm, số lỗi lọt sau duyệt.

## Vấn đề đã biết

- Mọi lỗi chất lượng đều dựa vào một Reviewer LLM (F-040).
- Chưa có rubric nhị phân hay số đo độ khớp của Reviewer (F-018).
- Vòng sửa theo review chưa có trần (F-011).

## Câu hỏi mở

Q-003, Q-009 trong [questions.md](../research/questions.md).

## Giả định

Giả định: một Reviewer LLM khác nhà cung cấp đủ để bắt lỗi chất lượng còn lại.
Điều kiện xem lại: có lỗi lọt sau duyệt, hoặc benchmark cho thấy độ khớp thấp.
