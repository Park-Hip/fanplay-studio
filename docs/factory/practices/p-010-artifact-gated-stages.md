---
id: P-010
title: Chuyển giai đoạn khi artifact qua cổng, không theo lời agent
status: assess
components: [orchestration, gates-trust]
evidence: [F-033, F-034, F-013]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-010 Chuyển giai đoạn khi artifact qua cổng, không theo lời agent

Trạng thái: **Đánh giá**.
Thành phần: [orchestration](../components/orchestration.md), [gates-trust](../components/gates-trust.md).
Bằng chứng: F-033, F-034, F-013.

## Cách làm

Mỗi giai đoạn có artifact riêng (spec, test nghiệm thu, build, bằng chứng) và cổng riêng kiểm artifact đó.
Mỗi artifact có đúng một vai được ghi.

## Ở Fanplay hiện nay

Chỉ có một cổng `check` cho mọi giai đoạn của issue; cùng một Builder ghi cả code lẫn test.

## Bước tiếp

Thiết kế cổng cho artifact test nghiệm thu cùng với P-011.
