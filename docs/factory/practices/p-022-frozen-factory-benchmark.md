---
id: P-022
title: Benchmark factory đóng băng, có test ẩn
status: assess
components: [measurement]
evidence: [F-037, F-041, F-032]
decisions: [ADR-007]
experiments: []
updated: 2026-12-09
---

# P-022 Benchmark factory đóng băng, có test ẩn

Trạng thái: **Đánh giá**.
Thành phần: [measurement](../components/measurement.md).
Bằng chứng: F-037, F-041, F-032.

## Cách làm

Một bộ đề game cố định, có test nghiệm thu ẩn mà bot không thấy, chạy lại sau mỗi thay đổi lớn của factory.
So phiên bản factory bằng cùng đề, không bằng game mới mỗi lần.

## Ở Fanplay hiện nay

Mỗi phiên bản đo trên một game mới (`tap-dot`, `color-slide`, `paper-kite`), nên khó tách ảnh hưởng của factory khỏi độ khó của game.

## Bước tiếp

Trả lời [Q-007](../research/questions.md).
