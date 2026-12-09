# Môi trường chạy agent (`agent-runtime`)

Độ trưởng thành: **1 Thủ công** (thang ở [README](README.md#thang-độ-trưởng-thành)).

## Mục đích và ranh giới

Nơi agent chạy: engine, model, phiên, worktree, công cụ và quyền mà agent có trong một lượt.
Không gồm nội dung hướng dẫn (xem [agent-instructions](agent-instructions.md)).

## Bản đồ mã

- OpenMausBot trên VPS (cấu hình ngoài repo; cách cài ở [runbook](../runbooks/mausbot-setup.md)).
- [`bots/README.md`](../../../bots/README.md): engine, model, tài khoản GitHub và worktree của từng bot.
- `deploy/vps/setup.sh`: người dùng, quyền, thư mục.

## Thiết kế hiện tại

Ba bot (Chief, Builder, Reviewer), mỗi bot một worktree và một phiên MausBot dài; Builder và Reviewer khác nhà cung cấp model.
`toolScope.deny` chặn `coordinate_bots` và `close_thread`.

## Practice

- [P-009](../practices/p-009-blueprint-workflow.md) Blueprint, mỗi issue là đồ thị nút tất định và nút agent (Đánh giá)
- [P-013](../practices/p-013-one-unit-per-session.md) Mỗi đơn vị việc một phiên mới, ngữ cảnh nạp sẵn (Đánh giá)
- [P-016](../practices/p-016-no-write-credentials-in-agent-shell.md) Shell của agent không giữ credential ghi (Đánh giá)

## Chỉ số

Token và thời gian mỗi bot, kích thước ngữ cảnh theo lượt (từ `usage.jsonl`).

## Vấn đề đã biết

- Phiên dài qua nhiều issue, ngữ cảnh Builder tăng từ khoảng 112K lên 296K token; prompt cố định khoảng 18-19 KB mỗi lượt (F-049).
- Shell của bot giữ token ghi GitHub (F-010).
- Bot thấy toàn bộ công cụ của engine (F-004).

## Câu hỏi mở

Q-006, Q-011 trong [questions.md](../research/questions.md).

## Giả định

Giả định: một phiên chat dài là cách rẻ nhất để bot nhớ bối cảnh.
Điều kiện gỡ: nạp ngữ cảnh tất định cho từng việc cho kết quả bằng hoặc tốt hơn trên benchmark.
