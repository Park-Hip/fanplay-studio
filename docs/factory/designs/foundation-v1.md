# Nền tảng v1

Trạng thái: **Proposed** (2026-12-09), chờ người vận hành chốt từng giai đoạn thành ADR.
Căn cứ: hai study ngày 2026-12-09 ([thực tiễn software factory](../research/studies/2026-12-09-software-factory-practices/README.md), [kiểm toán độ tin cậy agent](../research/studies/2026-12-09-agent-reliability-audit/README.md)).

## Vấn đề

v0.3 cho thấy cổng hiện tại chứng minh "test của Builder qua", chưa chứng minh "game đúng spec": cả 7 lỗi Reviewer bắt đều nằm trên SHA đã xanh CI (F-040).
Đồng thời, cổng chính sách chạy từ chính code của PR (F-045), bot giữ credential ghi (F-010), và thời gian dồn vào vòng sửa (F-041).
Sửa từng lỗi nhỏ không giải quyết gốc; cần nền tảng mà ở đó người kiểm tách khỏi người viết, tin cậy nằm ngoài tầm agent, và mọi vòng lặp có trần.

## Hướng đi

Không giữ cách làm cũ chỉ vì đã có; mỗi thay đổi phải trỏ được về practice và phát hiện.
Thứ tự đặt theo rủi ro: tin cậy trước, chất lượng oracle sau, tốc độ cuối cùng.

| Giai đoạn | Mục tiêu                       | Practice                                                                                                                                                                                                                                                                  | Câu hỏi phải trả lời trước |
| --------- | ------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------- |
| 0         | Kho tri thức và cách đo        | [P-007](../practices/p-007-agents-md-as-map.md), [P-008](../practices/p-008-machine-checked-knowledge-base.md), [P-021](../practices/p-021-harness-assumptions-with-exit.md), [P-022](../practices/p-022-frozen-factory-benchmark.md)                                     | Q-007                      |
| 1         | Tin cậy nằm ngoài tầm agent    | [P-016](../practices/p-016-no-write-credentials-in-agent-shell.md), [P-017](../practices/p-017-base-sourced-gates.md)                                                                                                                                                     | Q-004, Q-006               |
| 2         | Oracle độc lập và tầng test rẻ | [P-011](../practices/p-011-independent-oracle.md), [P-012](../practices/p-012-red-green-acceptance.md), [P-018](../practices/p-018-cheaper-test-layers.md), [P-019](../practices/p-019-sim-view-split.md)                                                                 | Q-001, Q-002               |
| 3         | Quy trình do code giữ          | [P-009](../practices/p-009-blueprint-workflow.md), [P-010](../practices/p-010-artifact-gated-stages.md), [P-013](../practices/p-013-one-unit-per-session.md), [P-014](../practices/p-014-deadlines-and-caps.md), [P-015](../practices/p-015-ci-failure-classification.md) | Q-005, Q-008, Q-011        |
| 4         | Duyệt ba lớp                   | [P-003](../practices/p-003-cross-vendor-reviewer.md), [P-020](../practices/p-020-judgement-as-evidence.md)                                                                                                                                                                | Q-003, Q-009               |
| 5         | Phát hành từ artifact đã kiểm  | [P-006](../practices/p-006-build-once-ci-evidence.md)                                                                                                                                                                                                                     | -                          |

## Giai đoạn 0: kho tri thức và cách đo

- Dựng `docs/factory/` theo thành phần, practice, nghiên cứu, kèm `docs-check` trong CI (đã làm ngày 2026-12-09).
- Thiết kế benchmark đóng băng: vài đề game cố định có test nghiệm thu ẩn, để so phiên bản factory trên cùng đề.
- Ghi giả định và điều kiện gỡ cho từng luật trong [sổ luật](../rule-ledger.md).

## Giai đoạn 1: tin cậy nằm ngoài tầm agent

- Code kiểm chính sách chạy từ nhánh mặc định `main` do người duyệt, không từ PR đang bị chấm.
- `CODEOWNERS` mặc định là người cho mọi đường dẫn; tài khoản Reviewer chỉ sở hữu `games/**`.
- Bot không giữ token ghi trong shell; thao tác ghi đi qua dịch vụ tất định với danh sách cho phép.

## Giai đoạn 2: oracle độc lập và tầng test rẻ

- Game tách mô phỏng (thuần TypeScript, toạ độ logic) khỏi scene Phaser, để hình học và luật chơi có unit test chạy trong vài giây.
- Test nghiệm thu được viết trước code bởi vai khác Builder, Builder không sửa được; CI chứng minh test đỏ trên base và xanh trên head.
- E2E chỉ giữ cho luồng, contract và bố cục 3 khung.

## Giai đoạn 3: quy trình do code giữ

- Mỗi issue chạy theo blueprint: nút tất định (nạp ngữ cảnh, lint, đẩy, chờ CI, phân loại lỗi) xen nút agent.
- Mỗi giai đoạn có artifact và cổng riêng; agent báo xong không chuyển trạng thái.
- Mỗi trạng thái có hạn chót và trần vòng; mỗi đơn vị việc một phiên agent mới.

## Giai đoạn 4: duyệt ba lớp

1. Cổng máy (lint, typecheck, test, oracle, readiness) chặn cứng.
2. Giám khảo chấm theo rubric nhị phân, kết quả là bằng chứng trên PR, không phải cổng ([P-023](../practices/p-023-llm-judge-as-gate.md) đang tạm gác).
3. Reviewer khác nhà cung cấp và người vận hành quyết định cuối.

## Giai đoạn 5: phát hành từ artifact đã kiểm

- `preview` và `package` lấy artifact do CI build trên đúng SHA, có chứng thực nguồn gốc, không build lại ở máy.

## Chưa làm

- Nhiều Builder song song trong một game ([P-024](../practices/p-024-parallel-builders-per-game.md)): điểm nghẽn hiện tại là vòng sửa, không phải số Builder.
- Giám khảo LLM làm cổng chặn ([P-023](../practices/p-023-llm-judge-as-gate.md)): chưa có số đo độ khớp.
