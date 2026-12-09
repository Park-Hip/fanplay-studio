---
id: P-016
title: Shell của agent không giữ credential ghi
status: assess
components: [agent-runtime, gates-trust]
evidence: [F-009, F-010, F-045]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-016 Shell của agent không giữ credential ghi

Trạng thái: **Đánh giá**.
Thành phần: [agent-runtime](../components/agent-runtime.md), [gates-trust](../components/gates-trust.md).
Bằng chứng: F-009, F-010, F-045.

## Cách làm

Agent chỉ có quyền đọc; thao tác ghi (push, mở PR, review, auto-merge) do dịch vụ tất định làm theo danh sách cho phép.
Tin cậy được quyết ở lúc giao việc, không ở prompt.

## Ở Fanplay hiện nay

Mỗi bot giữ token `gh` có quyền ghi trong shell; giới hạn chủ yếu nằm ở Ruleset và lời dặn.

## Bước tiếp

Trả lời [Q-006](../research/questions.md).
