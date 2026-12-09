---
id: P-019
title: Tách mô phỏng khỏi phần vẽ trong game
status: assess
components: [game-runtime, verification]
evidence: [F-040, F-047]
decisions: [ADR-001]
experiments: []
updated: 2026-12-09
---

# P-019 Tách mô phỏng khỏi phần vẽ trong game

Trạng thái: **Đánh giá**.
Thành phần: [game-runtime](../components/game-runtime.md), [verification](../components/verification.md).
Bằng chứng: F-040, F-047.

## Cách làm

Trạng thái và luật chơi nằm trong module thuần (không Phaser, không `window`), dùng toạ độ logic.
Scene Phaser chỉ đọc trạng thái để vẽ và chuyển input thành lệnh.

## Ở Fanplay hiện nay

`paper-kite` tính hình học theo `window.innerWidth` ngay trong scene; 3 lỗi hình học ở v0.3.

## Bước tiếp

Trả lời [Q-001](../research/questions.md); nếu chọn, đưa ranh giới vào `templates/game-shell/` và lint.
