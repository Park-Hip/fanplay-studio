---
id: P-004
title: Điều phối bằng code tất định, GitHub là nguồn trạng thái
status: adopt
components: [orchestration]
evidence: [F-001, F-013, F-033]
decisions: [ADR-005]
experiments: [v0.3]
updated: 2026-12-09
---

# P-004 Điều phối bằng code tất định, GitHub là nguồn trạng thái

Trạng thái: **Áp dụng**.
Thành phần: [orchestration](../components/orchestration.md).
Bằng chứng: F-001, F-013, F-033.

## Cách làm

Một dịch vụ tất định đọc trạng thái từ GitHub (issue, PR, CI, review) và giao việc; LLM không nằm trên đường chuyển trạng thái.
Agent báo xong không làm chuyển trạng thái; chỉ sự kiện kiểm được trên GitHub mới làm.

## Ở Fanplay hiện nay

`pnpm factory tick` chạy theo systemd timer 60 giây, có khoá chống giao trùng.
v0.3 gãy một lần do chọn nhầm run CI bị huỷ (F-043), đã vá ở PR #95.

## Bước tiếp

Thêm hạn chót và trần vòng (P-014), phân loại lỗi CI (P-015).
