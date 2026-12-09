# Kiểm chứng (`verification`)

Độ trưởng thành: **2 Có công cụ** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Mọi kiểm tra tự động trả lời câu hỏi "game có chạy đúng không": contract, gameplay, monkey, readiness.
Không gồm luật chặn PR (xem [gates-trust](gates-trust.md)).

## Bản đồ mã

- `packages/playables-e2e/`: fake SDK, fixtures, contract, monkey test có seed.
- `packages/readiness-check/`: kiểm bản build theo yêu cầu chứng nhận.
- `tools/factory/src/verify*.ts`, `ci-scope.ts`, `process-tree.ts`.

## Thiết kế hiện tại

Contract E2E một nguồn, game chỉ có wrapper ([ADR-002](../decisions/adr-002-minimal-game-shell-and-shared-e2e-contract.md)); 3 khung `phone-portrait`, `desktop-landscape`, `square`.
Đồng hồ tất định, không quarantine ([ADR-008](../decisions/adr-008-simplify-factory-tooling.md)); `verify` khoá `distHash` ([ADR-003](../decisions/adr-003-build-once-and-evidence-review.md)).

## Practice

- [P-002](../practices/p-002-deterministic-tests.md) Test tất định, không đồng hồ thật, không flaky (Áp dụng)
- [P-006](../practices/p-006-build-once-ci-evidence.md) Build một lần trên CI, bằng chứng gắn đúng SHA (Thử)
- [P-011](../practices/p-011-independent-oracle.md) Oracle độc lập, viết trước code bởi vai khác Builder (Đánh giá)
- [P-012](../practices/p-012-red-green-acceptance.md) Test nghiệm thu phải đỏ trên base rồi xanh trên head (Đánh giá)
- [P-015](../practices/p-015-ci-failure-classification.md) Phân loại lỗi CI trước khi giao việc sửa (Đánh giá)
- [P-018](../practices/p-018-cheaper-test-layers.md) Đẩy kiểm tra xuống tầng rẻ hơn, output máy đọc được (Đánh giá)
- [P-019](../practices/p-019-sim-view-split.md) Tách mô phỏng khỏi phần vẽ trong game (Đánh giá)
- [P-020](../practices/p-020-judgement-as-evidence.md) Đánh giá cảm quan là bằng chứng, chấm theo rubric nhị phân (Đánh giá)

## Chỉ số

Tỉ lệ flaky, thời gian `verify`, số lỗi lọt qua CI xanh mà Reviewer bắt.

## Vấn đề đã biết

- Oracle gameplay do chính Builder viết; CI xanh không chứng minh đúng spec (F-022, F-040).
- Mọi kiểm tra gameplay nằm ở E2E chậm (F-007, F-047).
- Chạy Playwright trực tiếp vẫn để sót tiến trình (F-044).

## Câu hỏi mở

Q-001, Q-002, Q-009, Q-010 trong [questions.md](../research/questions.md).

## Giả định

Giả định: test do Builder viết, cộng Reviewer đọc, đủ thay cho oracle độc lập.
v0.3 cho thấy cần oracle độc lập hoặc red-green (P-011, P-012).
