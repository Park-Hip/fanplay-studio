---
id: P-017
title: Cổng chạy từ code của nhánh đích, người là Code Owner mặc định
status: trial
components: [gates-trust]
evidence: [F-045, F-046, F-013]
decisions: [ADR-010]
experiments: []
updated: 2026-12-09
---

# P-017 Cổng chạy từ code của nhánh đích, người là Code Owner mặc định

Trạng thái: **Thử**.
Thành phần: [gates-trust](../components/gates-trust.md).
Bằng chứng: F-045, F-046, F-013.
Quyết định: [ADR-010](../decisions/adr-010-base-sourced-policy-gate.md) (Proposed).

## Cách làm

Code kiểm chính sách (`pr-policy`, eval cổng) lấy từ nhánh đích đã được người duyệt, không từ PR đang bị chấm.
PR chỉ là dữ liệu: đọc qua git object, không checkout, cài hay chạy.
`CODEOWNERS` mặc định là người cho mọi đường dẫn; bot chỉ sở hữu `games/**`.

## Ở Fanplay hiện nay

Đã viết, chưa bật ở máy chủ.
Workflow `policy.yml` (job `policy`, `pull_request_target`) chạy `pr-policy` từ commit base và tải đầu PR chỉ dưới dạng git object; `CODEOWNERS` mặc định là người; `ruleset-game.json` đòi thêm check `policy`.
Có kiểm thử cho việc đọc đầu PR qua git mà không chạy mã PR, cho hình dạng workflow và cho quy tắc sở hữu.
Chưa có hiệu lực: workflow phải nằm trong từng nhánh `game/<slug>` (đồng bộ từ `main`) trước khi ruleset đòi `policy`, thứ tự ở [`deploy/github/README.md`](../../../deploy/github/README.md).
PR `sync/*` bị kiểm nội dung: chỉ nội dung giống `main`, không đụng `games/**`, do chủ repo mở.
Bản sao `pr-policy` trong `check` vẫn chạy code của PR, chỉ còn là phản hồi sớm.

## Bước tiếp

1. Người chốt ADR-010, gộp, đồng bộ nhánh game và thử đường tấn công trên `game/_policy-test`.
2. Áp ruleset; lên `adopt` khi một lượt chạy game đo có R2, R3 đứng vững với cổng mới và ghi vào [sổ luật](../rule-ledger.md).
3. Mở rộng cùng nguyên tắc cho `eval-gates`; cho `FIX_CI` đếm cả `policy` đỏ lặp lại để chuyển `DIAGNOSE`.
