---
id: P-014
title: Hạn chót và trần cho mỗi trạng thái
status: assess
components: [orchestration]
evidence: [F-002, F-034, F-042]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-014 Hạn chót và trần cho mỗi trạng thái

Trạng thái: **Đánh giá**.
Thành phần: [orchestration](../components/orchestration.md).
Bằng chứng: F-002, F-034, F-042.

## Cách làm

Mỗi trạng thái của quy trình có hạn chót theo thời gian và trần số vòng.
Hết hạn thì chuyển sang trạng thái leo thang đã định sẵn.

## Ở Fanplay hiện nay

v0.3 có khoảng đứng im 41,3 phút mà không cơ chế nào phát hiện.

## Bước tiếp

Trả lời [Q-005](../research/questions.md) từ phân bố thời gian của v0.2 và v0.3.
