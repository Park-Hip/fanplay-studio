# MausBot và VPS cho planning-only

Type: task
Status: resolved
Blocked by: 06

## Question

Kiểm tra trực tiếp cấu hình MausBot trên VPS hiện cho Chief công cụ nào, có cơ chế nào chặn nó giao việc build và review thay vì lời nhắc, và host tối thiểu cho planning-only là gì?

## Answer

Chief được chạm tới chat thread của game, ghi BRIEF trong worktree chief, shell git và pnpm và gh đầy đủ, và nhận tin tick cho SHIP_GAME cùng ESCALATE_HUMAN.
Hàng rào cứng thật để chặn giao việc chỉ gồm toolScope.deny cho close_thread và coordinate_bots ở cấu hình máy chủ và việc tick không gửi build hay review cho Chief, còn cấm mention và dừng đúng điểm trong skill chỉ là lời nhắc.
Repo không chứa cấu hình sống của MausBot nên lượt này chưa xác minh được deny đang bật thật trên VPS, và Chief vẫn có shell tự do nên mọi đường giao việc ngoài hai MCP tool đều chưa bị chặn bằng cơ chế.
Đường thu hẹp ngắn nhất là tắt timer tick trên host planning, chỉ giữ Chief và gỡ Builder cùng Reviewer khỏi group, rà toàn bộ MCP tool thật để bổ sung deny, sửa factory next còn in chỉ dẫn coordinate_bots, và kiểm chứng trực tiếp cấu hình sống.
Host tối thiểu có căn cứ trong repo là chạy cục bộ trên máy vận hành khi người đang duyệt BRIEF, VPS nhỏ chỉ giữ khi cần mặt planning vào lúc máy vận hành tắt.
Chi tiết bảng công cụ và phân loại hàng rào nằm ở [mausbot-planning-only-audit.md](../../../factory/raw/mausbot-planning-only-audit.md).
