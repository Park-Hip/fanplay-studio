---
id: P-002
title: Test tất định, không đồng hồ thật, không flaky
status: adopt
components: [verification, game-runtime]
evidence: [F-023, F-029]
decisions: [ADR-002, ADR-008]
experiments: [v0.2, v0.3]
updated: 2026-12-09
---

# P-002 Test tất định, không đồng hồ thật, không flaky

Trạng thái: **Áp dụng**.
Thành phần: [verification](../components/verification.md), [game-runtime](../components/game-runtime.md).
Bằng chứng: F-023, F-029.

## Cách làm

Thời gian trong game chạy theo đồng hồ tất định mà test điều khiển được; test không chờ đồng hồ thật.
Test chập chờn là lỗi phải sửa, không cách ly.

## Ở Fanplay hiện nay

Template có đồng hồ tất định, lint cấm `waitForTimeout` trong `e2e/`, cơ chế `@quarantine` đã gỡ ([ADR-008](../decisions/adr-008-simplify-factory-tooling.md)).
v0.2 và v0.3 không ghi nhận test flaky nào.

## Bước tiếp

Giữ; đo lại tỉ lệ flaky mỗi phiên bản trong [metrics.md](../metrics.md).
