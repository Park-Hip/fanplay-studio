# Hướng dẫn cho agent (`agent-instructions`)

Độ trưởng thành: **2 Có công cụ** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Mọi chữ mà agent đọc để biết làm gì: luật chung, vai trò, quy trình, và kho tri thức này.
Luật có cổng thi hành thuộc [gates-trust](gates-trust.md); ở đây chỉ trỏ tới.

## Bản đồ mã

- [`AGENTS.md`](../../../AGENTS.md) (và `CLAUDE.md` trỏ về nó), [`templates/game-shell/AGENTS.md`](../../../templates/game-shell/AGENTS.md).
- [`bots/`](../../../bots/README.md) cho vai trò, [`skills/`](../../../skills/README.md) cho quy trình.
- `tools/factory/src/docs-check.ts`: kiểm liên kết, mã nghiên cứu và tên lệnh trong hướng dẫn.

## Thiết kế hiện tại

Một nguồn ([ADR-006](../decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)): luật chung ở `AGENTS.md`, vai trò ở `bots/`, quy trình ở `skills/`, nơi khác chỉ trỏ link.
Không dùng hook hay cấu hình riêng của engine.

## Practice

- [P-001](../practices/p-001-rules-as-code-with-remediation.md) Đưa luật vào công cụ, thông báo lỗi dạy cách sửa (Áp dụng)
- [P-007](../practices/p-007-agents-md-as-map.md) AGENTS.md là bản đồ ngắn, chi tiết nằm ở tài liệu có cấu trúc (Thử)
- [P-008](../practices/p-008-machine-checked-knowledge-base.md) Máy kiểm kho tri thức và hướng dẫn cho agent (Thử)

## Chỉ số

Số lần bot vi phạm luật đã viết (theo [sổ luật](../rule-ledger.md)), số lỗi `docs-check`.

## Vấn đề đã biết

- `AGENTS.md` chứa mô tả cổng rất chi tiết, khó đọc như bản đồ (F-025).
- Lời dặn không thay được cổng (F-031, F-051).

## Câu hỏi mở

Chưa có.

## Giả định

Giả định: agent làm đúng luật hơn khi luật ngắn, một nguồn và có link tới chi tiết.
Điều kiện xem lại: số vi phạm luật chỉ có lời dặn không giảm sau khi rút gọn.
