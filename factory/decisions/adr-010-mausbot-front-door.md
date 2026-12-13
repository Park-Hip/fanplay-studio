# ADR-010: MausBot chỉ là cửa giao tiếp, mọi trạng thái nằm ở GitHub

Ngày: 2026-12-13. Trạng thái: đã chấp nhận ngày 2026-12-13; người vận hành chốt qua lượt grill cùng ngày, chưa chạy thật.

Người vận hành muốn mọi giao tiếp với factory diễn ra trong chat MausBot, trong khi ở v0.1 đến v0.3 việc giữ trạng thái và giao việc qua chat là nguồn chờ đợi chính ([ADR-001](adr-001-blueprint-github-actions.md)).
Ta cho MausBot đúng một bot là Chief of Staff làm cửa vào và cửa ra: nó đổi lời người vận hành thành issue và comment trên GitHub, đọc GitHub để trả lời, và nhận sự kiện qua webhook của repo để báo vào chat, còn Planner và Reviewer chạy trên dịch vụ webhook của factory trên VPS, Builder chạy trên GitHub Actions.
Ranh giới này được thi hành bằng token GitHub của Chief of Staff chỉ có quyền đọc code và đọc ghi issue, không bằng lời dặn trong prompt.

## Phương án đã xét

- Chief cũ lập BRIEF và chia việc ngay trong chat: bỏ vì giữ lại đúng kiểu bàn giao qua chat mà ADR-001 đã thay.
- Timer `tick` trên VPS đọc GitHub rồi gửi tin vào chat: bỏ vì MausBot có sẵn webhook trigger kiểm chữ ký của GitHub, báo ngay và chỉ tốn model khi có sự kiện ([tài liệu MausBot](https://docs.openmausbot.com/docs/features/automation)).
- Nối GitHub qua Connected apps của MausBot: bỏ vì quyền đi theo tài khoản đã OAuth và chỉ bị giới hạn bên trong MausBot chứ không ở GitHub ([tài liệu MausBot](https://docs.openmausbot.com/docs/connected-apps)).

## Hệ quả

- Bot Builder, Reviewer cũ, timer `tick` và các bot Lab cũ bị xóa khỏi VPS ngày 2026-12-13 chứ không chỉ tắt; VPS chạy MausBot và, từ ngày 2026-12-13, dịch vụ webhook của factory chạy Planner và Reviewer bằng gói Codex.
- Đăng nhập Codex chỉ nằm trên VPS vì OpenAI cấm dùng xác thực gói thuê bao trên CI với repo public; Codex chạy read-only với môi trường đã lọc và mọi câu trả lời đều được kiểm tra bí mật trước khi đăng.
- Đường `/hooks/` của MausBot được mở ra HTTPS qua web server của VPS; cổng chính của MausBot không mở.
- Bản MausBot trên VPS (0.1.195) có GitHub webhook ký sẵn nên không cần routine dự phòng.
