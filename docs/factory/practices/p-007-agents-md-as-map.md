---
id: P-007
title: AGENTS.md là bản đồ ngắn, chi tiết nằm ở tài liệu có cấu trúc
status: trial
components: [agent-instructions]
evidence: [F-005, F-025]
decisions: [ADR-006]
experiments: []
updated: 2026-12-09
---

# P-007 AGENTS.md là bản đồ ngắn, chi tiết nằm ở tài liệu có cấu trúc

Trạng thái: **Thử**.
Thành phần: [agent-instructions](../components/agent-instructions.md).
Bằng chứng: F-005, F-025.

## Cách làm

`AGENTS.md` khoảng 100 dòng: bản đồ repo, lệnh, luật cứng và chỗ tìm chi tiết.
Luật theo thư mục nằm gần code (ví dụ `templates/game-shell/AGENTS.md`); kiến thức nằm trong `docs/factory/`.

## Ở Fanplay hiện nay

`AGENTS.md` khoảng 100 dòng nhưng phần lớn là mô tả cổng chi tiết; kho tri thức `docs/factory/` mới dựng ngày 2026-12-09.

## Bước tiếp

Thử ở phiên bản sau: rút mô tả cổng sang [gates-trust](../components/gates-trust.md), đo số lượt bot hỏi lại hoặc làm sai luật.
