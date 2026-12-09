---
id: P-011
title: Oracle độc lập, viết trước code bởi vai khác Builder
status: assess
components: [spec-planning, verification]
evidence: [F-016, F-022, F-030, F-040, F-048]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-011 Oracle độc lập, viết trước code bởi vai khác Builder

Trạng thái: **Đánh giá**.
Thành phần: [spec-planning](../components/spec-planning.md), [verification](../components/verification.md).
Bằng chứng: F-016, F-022, F-030, F-040, F-048.

## Cách làm

Tiêu chí nghiệm thu của issue được viết thành test (hoặc danh sách kiểm có cấu trúc) trước khi Builder bắt đầu, bởi vai khác Builder.
Builder chạy được oracle nhưng không sửa được nó.

## Ở Fanplay hiện nay

Builder viết cả code lẫn test trong cùng PR; 3 trong 7 lỗi ở v0.3 là test yếu hoặc lệch spec.

## Bước tiếp

Trả lời [Q-002](../research/questions.md): vai nào viết, đặt ở đâu, cổng nào khoá.
