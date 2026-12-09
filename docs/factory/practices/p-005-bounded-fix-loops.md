---
id: P-005
title: Trần vòng sửa, quá trần thì chẩn đoán độc lập
status: adopt
components: [orchestration, review]
evidence: [F-002, F-011, F-034, F-050]
decisions: [ADR-005]
experiments: [v0.2, v0.3]
updated: 2026-12-09
---

# P-005 Trần vòng sửa, quá trần thì chẩn đoán độc lập

Trạng thái: **Áp dụng**.
Thành phần: [orchestration](../components/orchestration.md), [review](../components/review.md).
Bằng chứng: F-002, F-011, F-034, F-050.

## Cách làm

Mỗi loại vòng sửa có trần (thường là 2).
Quá trần thì một vai khác chẩn đoán nguyên nhân gốc trước khi sửa tiếp, rồi mới gọi người.

## Ở Fanplay hiện nay

`tick` chuyển `FIX_CI` lần thứ 2 sang `DIAGNOSE`; v0.3 có 2 comment `DIAGNOSIS:` (F-050).
Vòng `FIX_REVIEW` chưa có trần riêng.

## Bước tiếp

Áp cùng trần cho `FIX_REVIEW`, ghi vào [sổ luật](../rule-ledger.md) dưới R5.
