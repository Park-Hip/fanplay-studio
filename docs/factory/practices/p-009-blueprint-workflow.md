---
id: P-009
title: Blueprint, mỗi issue là đồ thị nút tất định và nút agent
status: assess
components: [orchestration, agent-runtime]
evidence: [F-001, F-006, F-016, F-033]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-009 Blueprint, mỗi issue là đồ thị nút tất định và nút agent

Trạng thái: **Đánh giá**.
Thành phần: [orchestration](../components/orchestration.md), [agent-runtime](../components/agent-runtime.md).
Bằng chứng: F-001, F-006, F-016, F-033.

## Cách làm

Quy trình một issue được viết thành đồ thị: nút tất định (nạp ngữ cảnh, chạy lint, đẩy nhánh, chờ CI) xen nút agent (viết code, sửa lỗi).
Agent chỉ làm phần cần suy luận; thứ tự bước do code giữ.

## Ở Fanplay hiện nay

Một lượt Builder tự quyết thứ tự đọc issue, build, test, push và bật auto-merge.

## Bước tiếp

Trả lời [Q-008](../research/questions.md): giữ `tick` và thêm nút tất định, hay chuyển sang workflow engine bền.
