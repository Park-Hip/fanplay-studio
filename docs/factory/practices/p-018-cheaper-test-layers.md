---
id: P-018
title: Đẩy kiểm tra xuống tầng rẻ hơn, output máy đọc được
status: assess
components: [verification, game-runtime]
evidence: [F-007, F-023, F-029, F-047]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-018 Đẩy kiểm tra xuống tầng rẻ hơn, output máy đọc được

Trạng thái: **Đánh giá**.
Thành phần: [verification](../components/verification.md), [game-runtime](../components/game-runtime.md).
Bằng chứng: F-007, F-023, F-029, F-047.

## Cách làm

Logic game (va chạm, tính điểm, tốc độ) kiểm bằng unit test chạy trong vài giây; E2E chỉ giữ cho luồng và bố cục.
Kết quả test có bản JSON gọn cho agent đọc.

## Ở Fanplay hiện nay

Mọi kiểm tra gameplay nằm ở E2E Playwright, chạy vài phút; log dài.

## Bước tiếp

Phụ thuộc P-019; thử cùng lúc trên game đo kế tiếp.
