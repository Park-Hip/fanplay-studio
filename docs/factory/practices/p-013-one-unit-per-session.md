---
id: P-013
title: Mỗi đơn vị việc một phiên mới, ngữ cảnh nạp sẵn
status: assess
components: [agent-runtime, orchestration]
evidence: [F-006, F-017, F-049]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-013 Mỗi đơn vị việc một phiên mới, ngữ cảnh nạp sẵn

Trạng thái: **Đánh giá**.
Thành phần: [agent-runtime](../components/agent-runtime.md), [orchestration](../components/orchestration.md).
Bằng chứng: F-006, F-017, F-049.

## Cách làm

Mỗi issue (hoặc mỗi vòng sửa) chạy trong phiên agent mới.
Bước tất định nạp sẵn issue, spec, diff và log lỗi vào ngữ cảnh trước khi agent bắt đầu.

## Ở Fanplay hiện nay

Builder giữ một phiên MausBot qua nhiều issue; ngữ cảnh tăng từ khoảng 112K lên 296K token.

## Bước tiếp

Trả lời [Q-011](../research/questions.md); thử chạy agent headless theo từng việc.
