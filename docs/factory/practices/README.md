# Practice

Mỗi practice là một cách làm factory đang dùng, đang thử hoặc đang cân nhắc, kèm bằng chứng (`F-NNN` trong [nghiên cứu](../research/README.md)).
Practice là cầu nối giữa phát hiện và quyết định: phát hiện nói "người khác đã thấy gì", practice nói "Fanplay nên làm gì", ADR nói "Fanplay đã chọn làm gì".

## Trạng thái

| Trạng thái   | Nghĩa                                                                                                                                                                 |
| ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Áp dụng**  | Đang chạy trong factory và đã qua ít nhất một lần chạy đo; nếu practice đặt ra luật thì luật có mã trong [sổ luật](../rule-ledger.md) và có cổng hoặc review bắt buộc |
| **Thử**      | Đang chạy hoặc sắp chạy ở phiên bản kế, có giả thuyết đo trong `plan.md`                                                                                              |
| **Đánh giá** | Có bằng chứng bên ngoài hoặc nội bộ, đang chờ câu trả lời của một câu hỏi `Q-NNN` hoặc thiết kế                                                                       |
| **Tạm gác**  | Đã cân nhắc, chưa làm vì lý do ghi trong file; có điều kiện xem lại                                                                                                   |
| **Đã gỡ**    | Từng dùng, đã bỏ; giữ file để không lặp lại                                                                                                                           |

Đổi trạng thái chỉ ở bước phân tích phiên bản hoặc khi một ADR được chốt, và ghi lý do trong file practice.

## Radar

| Practice                                              | Tên                                                            | Trạng thái | Thành phần                      |
| ----------------------------------------------------- | -------------------------------------------------------------- | ---------- | ------------------------------- |
| [P-001](p-001-rules-as-code-with-remediation.md)      | Đưa luật vào công cụ, thông báo lỗi dạy cách sửa               | Áp dụng    | gates-trust, agent-instructions |
| [P-002](p-002-deterministic-tests.md)                 | Test tất định, không đồng hồ thật, không flaky                 | Áp dụng    | verification, game-runtime      |
| [P-003](p-003-cross-vendor-reviewer.md)               | Reviewer dùng model của nhà cung cấp khác Builder              | Áp dụng    | review                          |
| [P-004](p-004-deterministic-orchestration.md)         | Điều phối bằng code tất định, GitHub là nguồn trạng thái       | Áp dụng    | orchestration                   |
| [P-005](p-005-bounded-fix-loops.md)                   | Trần vòng sửa, quá trần thì chẩn đoán độc lập                  | Áp dụng    | orchestration, review           |
| [P-006](p-006-build-once-ci-evidence.md)              | Build một lần trên CI, bằng chứng gắn đúng SHA                 | Thử        | release, verification, review   |
| [P-007](p-007-agents-md-as-map.md)                    | AGENTS.md là bản đồ ngắn, chi tiết nằm ở tài liệu có cấu trúc  | Thử        | agent-instructions              |
| [P-008](p-008-machine-checked-knowledge-base.md)      | Máy kiểm kho tri thức và hướng dẫn cho agent                   | Thử        | agent-instructions, measurement |
| [P-009](p-009-blueprint-workflow.md)                  | Blueprint, mỗi issue là đồ thị nút tất định và nút agent       | Đánh giá   | orchestration, agent-runtime    |
| [P-010](p-010-artifact-gated-stages.md)               | Chuyển giai đoạn khi artifact qua cổng, không theo lời agent   | Đánh giá   | orchestration, gates-trust      |
| [P-011](p-011-independent-oracle.md)                  | Oracle độc lập, viết trước code bởi vai khác Builder           | Đánh giá   | spec-planning, verification     |
| [P-012](p-012-red-green-acceptance.md)                | Test nghiệm thu phải đỏ trên base rồi xanh trên head           | Đánh giá   | verification, gates-trust       |
| [P-013](p-013-one-unit-per-session.md)                | Mỗi đơn vị việc một phiên mới, ngữ cảnh nạp sẵn                | Đánh giá   | agent-runtime, orchestration    |
| [P-014](p-014-deadlines-and-caps.md)                  | Hạn chót và trần cho mỗi trạng thái                            | Đánh giá   | orchestration                   |
| [P-015](p-015-ci-failure-classification.md)           | Phân loại lỗi CI trước khi giao việc sửa                       | Đánh giá   | orchestration, verification     |
| [P-016](p-016-no-write-credentials-in-agent-shell.md) | Shell của agent không giữ credential ghi                       | Đánh giá   | agent-runtime, gates-trust      |
| [P-017](p-017-base-sourced-gates.md)                  | Cổng chạy từ code của nhánh đích, người là Code Owner mặc định | Đánh giá   | gates-trust                     |
| [P-018](p-018-cheaper-test-layers.md)                 | Đẩy kiểm tra xuống tầng rẻ hơn, output máy đọc được            | Đánh giá   | verification, game-runtime      |
| [P-019](p-019-sim-view-split.md)                      | Tách mô phỏng khỏi phần vẽ trong game                          | Đánh giá   | game-runtime, verification      |
| [P-020](p-020-judgement-as-evidence.md)               | Đánh giá cảm quan là bằng chứng, chấm theo rubric nhị phân     | Đánh giá   | review, verification            |
| [P-021](p-021-harness-assumptions-with-exit.md)       | Ghi giả định của từng cổng kèm điều kiện gỡ                    | Đánh giá   | measurement, gates-trust        |
| [P-022](p-022-frozen-factory-benchmark.md)            | Benchmark factory đóng băng, có test ẩn                        | Đánh giá   | measurement                     |
| [P-023](p-023-llm-judge-as-gate.md)                   | Giám khảo LLM làm cổng chặn merge                              | Tạm gác    | gates-trust, review             |
| [P-024](p-024-parallel-builders-per-game.md)          | Nhiều Builder song song trong một game                         | Tạm gác    | orchestration, infrastructure   |

## Cách thêm practice

1. Tạo `p-NNN-slug.md` với số kế tiếp; `id` trong frontmatter phải khớp số trong tên file.
2. Frontmatter: `id`, `title`, `status` (`adopt` / `trial` / `assess` / `hold` / `retired`), `components` (tên file trong [components/](../components/README.md)), `evidence` (ít nhất một `F-NNN`), `decisions` (`ADR-NNN`), `experiments` (phiên bản đã thử), `updated`.
3. Thêm một dòng vào bảng radar với đúng nhãn trạng thái.
4. Chạy `pnpm factory docs-check`.
