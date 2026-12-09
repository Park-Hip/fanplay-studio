---
id: P-012
title: Test nghiệm thu phải đỏ trên base rồi xanh trên head
status: assess
components: [verification, gates-trust]
evidence: [F-030, F-040]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-012 Test nghiệm thu phải đỏ trên base rồi xanh trên head

Trạng thái: **Đánh giá**.
Thành phần: [verification](../components/verification.md), [gates-trust](../components/gates-trust.md).
Bằng chứng: F-030, F-040.

## Cách làm

CI chạy test nghiệm thu mới trên code của nhánh đích: phải đỏ, chứng minh test thật sự đo tính năng.
Rồi chạy trên head: phải xanh.

## Ở Fanplay hiện nay

Không có bước nào chứng minh test mới đo đúng thứ cần đo; Reviewer đọc test bằng mắt.

## Bước tiếp

Thử trên một issue của game đo kế tiếp; cân nhắc thêm mutation testing cho logic thuần.
