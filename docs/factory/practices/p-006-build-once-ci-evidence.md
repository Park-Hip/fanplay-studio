---
id: P-006
title: Build một lần trên CI, bằng chứng gắn đúng SHA
status: trial
components: [release, verification, review]
evidence: [F-014, F-039, F-040]
decisions: [ADR-003]
experiments: [v0.3]
updated: 2026-12-09
---

# P-006 Build một lần trên CI, bằng chứng gắn đúng SHA

Trạng thái: **Thử**.
Thành phần: [release](../components/release.md), [verification](../components/verification.md), [review](../components/review.md).
Bằng chứng: F-014, F-039, F-040.

## Cách làm

Bằng chứng (ảnh 3 khung, kết quả test) do CI sinh trên đúng head SHA và lưu thành artifact.
Bản phát hành lấy từ artifact đã kiểm, không build lại ở máy.

## Ở Fanplay hiện nay

CI xuất artifact `e2e-evidence` và Reviewer duyệt từ đó (R11 đứng vững ở v0.3).
Phát hành vẫn khoá bằng `distHash` ở máy; release artifact dời sang v0.4.

## Bước tiếp

Lên `adopt` khi `preview` / `package` lấy thẳng artifact của CI và có chứng thực nguồn gốc (F-039).
