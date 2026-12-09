---
id: P-001
title: Đưa luật vào công cụ, thông báo lỗi dạy cách sửa
status: adopt
components: [gates-trust, agent-instructions]
evidence: [F-026, F-031, F-051]
decisions: [ADR-004, ADR-006]
experiments: [v0.2, v0.3]
updated: 2026-12-09
---

# P-001 Đưa luật vào công cụ, thông báo lỗi dạy cách sửa

Trạng thái: **Áp dụng**.
Thành phần: [gates-trust](../components/gates-trust.md), [agent-instructions](../components/agent-instructions.md).
Bằng chứng: F-026, F-031, F-051.

## Cách làm

Luật nào kiểm được bằng máy thì viết thành lint, kiểm tra trong `pr-policy` hoặc Ruleset, không để trong lời dặn.
Thông báo lỗi nói rõ vì sao sai và sửa thế nào, để agent tự sửa không cần hỏi.

## Ở Fanplay hiện nay

ESLint (`no-restricted-imports`, cấm `waitForTimeout`, cấm ép kiểu `E2EConfig` / `DebugState`) và `pr-policy` đã khoá các luật cứng 2-4 trong `AGENTS.md`.
Một phần thông báo lỗi của `pr-policy` chỉ nói vi phạm gì, chưa nói cách sửa.

## Bước tiếp

Rà thông báo lỗi của `pr-policy` và ESLint, thêm hướng sửa cho từng loại.
Practice chuyển `retired` chỉ khi có cơ chế khác thay thế (ví dụ cổng chạy từ base, P-017).
