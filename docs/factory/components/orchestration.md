# Điều phối (`orchestration`)

Độ trưởng thành: **2 Có công cụ** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Quyết định việc gì chạy tiếp, giao cho bot nào, khi nào dừng và khi nào gọi người.
Không gồm việc agent làm bên trong một lượt (xem [agent-runtime](agent-runtime.md)).

## Bản đồ mã

- `tools/factory/src/tick*.ts`: đọc GitHub, tính trạng thái, giao việc, khoá chống giao trùng.
- `tools/factory/src/next*.ts`: tra cứu và chờ CI thủ công.
- `deploy/vps/fanplay-tick*.{service,timer}`: systemd timer 60 giây.
- `skills/wait-ci.md`: bảng hành động và bot nhận.

## Thiết kế hiện tại

GitHub là nguồn sự thật; `tick` tất định chuyển trạng thái, LLM không nằm trên đường chuyển ([ADR-005](../decisions/adr-005-deterministic-state-coordinator.md)).
`FIX_CI` lần 2 chuyển sang `DIAGNOSE` của Reviewer; Chief chỉ chạy cho `BRIEF.md`, chia issue, `SHIP_GAME`, `ESCALATE_HUMAN`.

## Practice

- [P-004](../practices/p-004-deterministic-orchestration.md) Điều phối bằng code tất định, GitHub là nguồn trạng thái (Áp dụng)
- [P-005](../practices/p-005-bounded-fix-loops.md) Trần vòng sửa, quá trần thì chẩn đoán độc lập (Áp dụng)
- [P-009](../practices/p-009-blueprint-workflow.md) Blueprint, mỗi issue là đồ thị nút tất định và nút agent (Đánh giá)
- [P-010](../practices/p-010-artifact-gated-stages.md) Chuyển giai đoạn khi artifact qua cổng, không theo lời agent (Đánh giá)
- [P-013](../practices/p-013-one-unit-per-session.md) Mỗi đơn vị việc một phiên mới, ngữ cảnh nạp sẵn (Đánh giá)
- [P-014](../practices/p-014-deadlines-and-caps.md) Hạn chót và trần cho mỗi trạng thái (Đánh giá)
- [P-015](../practices/p-015-ci-failure-classification.md) Phân loại lỗi CI trước khi giao việc sửa (Đánh giá)
- [P-024](../practices/p-024-parallel-builders-per-game.md) Nhiều Builder song song trong một game (Tạm gác)

## Chỉ số

Thời gian đứng im dài nhất, số lần giao trùng, số lần leo thang người (xem [metrics.md](../metrics.md)).

## Vấn đề đã biết

- Không có hạn chót theo trạng thái; v0.3 đứng im 41,3 phút (F-042).
- Không phân loại lỗi CI; từng giao `FIX_CI` cho run bị huỷ (F-043).
- Thứ tự bước bên trong một lượt do agent tự quyết (F-001).

## Câu hỏi mở

Q-005, Q-008 trong [questions.md](../research/questions.md).

## Giả định

Giả định: model chưa giữ được nhịp và trạng thái nhiều bước một cách tin cậy (v0.1, v0.2).
Điều kiện gỡ một phần: khi một bot tự giữ nhịp qua benchmark mà không đứng im hay giao sai.
