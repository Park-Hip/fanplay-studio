---
id: P-015
title: Phân loại lỗi CI trước khi giao việc sửa
status: assess
components: [orchestration, verification]
evidence: [F-012, F-043]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-015 Phân loại lỗi CI trước khi giao việc sửa

Trạng thái: **Đánh giá**.
Thành phần: [orchestration](../components/orchestration.md), [verification](../components/verification.md).
Bằng chứng: F-012, F-043.

## Cách làm

Run CI đỏ được phân loại (code, flaky, hạ tầng, cấu hình, huỷ, không có log) trước khi giao; chỉ lỗi code mới giao Builder.

## Ở Fanplay hiện nay

`tick` giao `FIX_CI` cho mọi run đỏ; từng nhầm run bị huỷ thành lỗi (F-043).

## Bước tiếp

Thêm phân loại vào `tick`, có ca eval cho từng loại.
