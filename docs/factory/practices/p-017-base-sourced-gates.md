---
id: P-017
title: Cổng chạy từ code của `main`, người là Code Owner mặc định
status: trial
components: [gates-trust]
evidence: [F-045, F-046, F-013]
decisions: [ADR-010]
experiments: []
updated: 2026-12-09
---

# P-017 Cổng chạy từ code của `main`, người là Code Owner mặc định

Trạng thái: **Thử**.
Thành phần: [gates-trust](../components/gates-trust.md).
Bằng chứng: F-045, F-046, F-013.
Quyết định: [ADR-010](../decisions/adr-010-base-sourced-policy-gate.md) (Proposed; người bảo trì đã chọn nguồn code là `main` ngày 09/12/2026, xem bản sửa).

## Cách làm

Code kiểm chính sách (`pr-policy`, eval cổng) lấy từ nhánh mặc định `main`, nơi chỉ người bảo trì gộp được, không từ PR đang bị chấm và không từ nhánh game (nhánh game chưa đồng bộ mang bản cũ, có thể bỏ qua kiểm tra).
PR chỉ là dữ liệu: đọc qua git object, không checkout, cài hay chạy.
`CODEOWNERS` mặc định là người cho mọi đường dẫn; bot chỉ sở hữu `games/**`.

## Ở Fanplay hiện nay

Đã viết, chưa bật là required ở máy chủ.
Workflow `policy.yml` (job `policy`, `pull_request_target`) checkout đầu `main`, chạy `pr-policy` của `main` và tải base và head của PR chỉ dưới dạng git object; `pr-policy` từ chối chạy nếu `HEAD` không phải đầu `origin/main`; `CODEOWNERS` mặc định là người; `ruleset-game.json` đòi thêm check `policy`.
Có kiểm thử cho việc đọc đầu PR qua git mà không chạy mã PR, cho hình dạng workflow và cho quy tắc sở hữu.
Rollout đã cho thấy hai điều ngoài thiết kế gốc: workflow chạy từ `main` (không từ nhánh đích) và cần Actions policy `27781` cho `pull_request_target`; bản gốc từng cho PR #102 qua rỗng vì chạy `pr-policy` cũ của nhánh game.
Thứ tự bật ở [`deploy/github/README.md`](../../../deploy/github/README.md) mục 0: Actions policy, gộp vào `main`, kiểm, kích hoạt lại PR đang mở, áp ruleset, rồi đồng bộ nhánh game (cho `check` và `CODEOWNERS`).
PR `sync/*` bị kiểm nội dung: chỉ nội dung giống `main`, không đổi file của game đích, do chủ repo mở.
Bản sao `pr-policy` trong `check` vẫn chạy code của PR, chỉ còn là phản hồi sớm.

## Bước tiếp

1. Người chốt ADR-010, gộp, đồng bộ nhánh game và thử đường tấn công trên `game/_policy-test`.
2. Áp ruleset; lên `adopt` khi một lượt chạy game đo có R2, R3 đứng vững với cổng mới và ghi vào [sổ luật](../rule-ledger.md).
3. Mở rộng cùng nguyên tắc cho `eval-gates`.
