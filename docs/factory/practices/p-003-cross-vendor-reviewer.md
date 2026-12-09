---
id: P-003
title: Reviewer dùng model của nhà cung cấp khác Builder
status: adopt
components: [review]
evidence: [F-011, F-018, F-040]
decisions: [ADR-003]
experiments: [v0.3]
updated: 2026-12-09
---

# P-003 Reviewer dùng model của nhà cung cấp khác Builder

Trạng thái: **Áp dụng**.
Thành phần: [review](../components/review.md).
Bằng chứng: F-011, F-018, F-040.

## Cách làm

Người duyệt chạy model khác nhà cung cấp với người viết, để lỗi do thiên lệch chung của một model ít lọt hơn.
Duyệt bằng review gốc của GitHub, bắt buộc qua `CODEOWNERS` và Ruleset.

## Ở Fanplay hiện nay

Builder chạy Command Code (DeepSeek), Reviewer chạy Codex (GPT); Ruleset `Fanplay game CI` đòi 1 `APPROVED` của Code Owner.
Ở v0.3, Reviewer bắt 7 lỗi trên SHA đã xanh CI (F-040).

## Bước tiếp

Đo xem khác nhà cung cấp có thật sự bắt nhiều lỗi hơn không ([Q-003](../research/questions.md)) bằng benchmark (P-022).
