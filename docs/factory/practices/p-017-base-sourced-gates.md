---
id: P-017
title: Cổng chạy từ code của nhánh đích, người là Code Owner mặc định
status: assess
components: [gates-trust]
evidence: [F-045, F-046, F-013]
decisions: []
experiments: []
updated: 2026-12-09
---

# P-017 Cổng chạy từ code của nhánh đích, người là Code Owner mặc định

Trạng thái: **Đánh giá**.
Thành phần: [gates-trust](../components/gates-trust.md).
Bằng chứng: F-045, F-046, F-013.

## Cách làm

Code kiểm chính sách (`pr-policy`, eval cổng) lấy từ nhánh đích đã được người duyệt, không từ PR đang bị chấm.
`CODEOWNERS` mặc định là người cho mọi đường dẫn; bot chỉ sở hữu `games/**`.

## Ở Fanplay hiện nay

`check` chạy `pr-policy` từ code của PR; `CODEOWNERS` chỉ có `games/**`.

## Bước tiếp

Trả lời [Q-004](../research/questions.md); đây là ưu tiên cao vì là lỗ hổng tin cậy, không phải tối ưu.
