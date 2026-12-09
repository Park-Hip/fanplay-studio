---
id: P-021
title: Ghi giả định của từng cổng kèm điều kiện gỡ
status: assess
components: [measurement, gates-trust]
evidence: [F-020, F-021]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-021 Ghi giả định của từng cổng kèm điều kiện gỡ

Trạng thái: **Đánh giá**.
Thành phần: [measurement](../components/measurement.md), [gates-trust](../components/gates-trust.md).
Bằng chứng: F-020, F-021.

## Cách làm

Mỗi cổng và mỗi bước harness ghi: nó giả định model không làm được gì, đo bằng gì, và khi nào gỡ.

## Ở Fanplay hiện nay

ADR có mục "Điều kiện xem lại", nhưng luật trong [sổ luật](../rule-ledger.md) chưa có điều kiện gỡ.

## Bước tiếp

Thêm cột hoặc mục điều kiện gỡ khi sổ luật được cập nhật ở phân tích v0.3.
