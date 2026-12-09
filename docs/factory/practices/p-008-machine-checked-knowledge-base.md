---
id: P-008
title: Máy kiểm kho tri thức và hướng dẫn cho agent
status: trial
components: [agent-instructions, measurement]
evidence: [F-026, F-027]
decisions: [ADR-006]
experiments: []
updated: 2026-12-09
---

# P-008 Máy kiểm kho tri thức và hướng dẫn cho agent

Trạng thái: **Thử**.
Thành phần: [agent-instructions](../components/agent-instructions.md), [measurement](../components/measurement.md).
Bằng chứng: F-026, F-027.

## Cách làm

Một lệnh kiểm liên kết, mã nghiên cứu, metadata practice và tên lệnh trong tài liệu, chạy trong CI.
Tài liệu sai thì CI đỏ như code sai.

## Ở Fanplay hiện nay

`pnpm factory docs-check` kiểm liên kết tương đối, mã S/F/P/Q, frontmatter practice, danh sách thành phần và tên lệnh `pnpm factory` trong hướng dẫn sống; chạy trong `pnpm test`.

## Bước tiếp

Lên `adopt` sau một phiên bản không có tài liệu hỏng lọt vào `main`; cân nhắc thêm kiểm độ mới (ngày `updated`).
