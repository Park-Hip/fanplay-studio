# Hạ tầng (`infrastructure`)

Độ trưởng thành: **1 Thủ công** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Máy, dịch vụ hệ thống, tài khoản và tiến trình mà factory chạy trên đó.
VPS là cố định; giảm tải bằng thiết kế, không bằng đổi máy.

## Bản đồ mã

- `deploy/vps/` ([README](../../../deploy/vps/README.md)), `deploy/github/`.
- `tools/factory/src/process-tree.ts`, `verify-session.ts`, `tick-lock.ts`.

## Thiết kế hiện tại

Một VPS chạy MausBot, `tick` timer và Caddy; mỗi bot một worktree.
`verify-stop` dọn cây tiến trình theo `FANPLAY_VERIFY_RUN_ID`.

## Practice

- [P-024](../practices/p-024-parallel-builders-per-game.md) Nhiều Builder song song trong một game (Tạm gác)

## Chỉ số

Số tiến trình mồ côi, số run CI lỗi hạ tầng.

## Vấn đề đã biết

- Bot chạy Playwright trực tiếp vẫn để sót `vite preview` (F-044).

## Câu hỏi mở

Chưa có.

## Giả định

Giả định: một VPS đủ cho một game đo mỗi lần.
