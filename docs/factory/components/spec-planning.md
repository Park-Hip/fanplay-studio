# Spec và chia việc (`spec-planning`)

Độ trưởng thành: **1 Thủ công** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Biến ý tưởng game thành `BRIEF.md` và các issue có tiêu chí nghiệm thu kiểm được.
Không gồm việc viết code hay test của Builder.

## Bản đồ mã

- [`skills/new-game.md`](../../../skills/new-game.md), [`skills/plan-issues.md`](../../../skills/plan-issues.md).
- `tools/factory/src/brief.ts`, `new-game.ts`.
- `games/<slug>/BRIEF.md`.

## Thiết kế hiện tại

Chief viết `BRIEF.md` và chia 3-6 issue theo thứ tự phụ thuộc ([ADR-009](../decisions/adr-009-issue-size-and-file-line-limit.md)).
Tiêu chí nghiệm thu là văn bản trong issue; Builder tự viết test cho chúng.

## Practice

- [P-011](../practices/p-011-independent-oracle.md) Oracle độc lập, viết trước code bởi vai khác Builder (Đánh giá)

## Chỉ số

Tỉ lệ PR được duyệt lần đầu, số lỗi "lệch spec" hoặc "test yếu" Reviewer bắt.

## Vấn đề đã biết

- Tiêu chí không có dạng máy kiểm được; 3 trong 7 lỗi v0.3 là test yếu hoặc lệch spec (F-040, F-048).
- Không có bước thống nhất cách kiểm trước khi code (F-019).

## Câu hỏi mở

Q-002 trong [questions.md](../research/questions.md).

## Giả định

Giả định: Builder tự chuyển tiêu chí văn bản thành test đúng.
v0.3 cho thấy giả định này không đứng vững (F-040).
