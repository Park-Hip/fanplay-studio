---
id: P-023
title: Giám khảo LLM làm cổng chặn merge
status: hold
components: [gates-trust, review]
evidence: [F-018, F-031, F-035]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-023 Giám khảo LLM làm cổng chặn merge

Trạng thái: **Tạm gác**.
Thành phần: [gates-trust](../components/gates-trust.md), [review](../components/review.md).
Bằng chứng: F-018, F-031, F-035.

## Cách làm

Một giám khảo LLM hay VLM tự động chặn PR khi điểm dưới ngưỡng.

## Ở Fanplay hiện nay

Không dùng; Reviewer LLM là review bắt buộc, nhưng có người vận hành ở trên.

## Bước tiếp

Tạm gác vì chưa có số đo độ khớp và model có thể nói một đằng làm một nẻo (F-031).
Xem lại khi P-020 có số đo trên benchmark.
