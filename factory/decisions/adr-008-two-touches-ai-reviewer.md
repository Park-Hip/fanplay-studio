# ADR-008: Người vận hành chỉ chạm hai lần, Reviewer duyệt từng PR thay người

Ngày: 2026-12-13. Trạng thái: đã chấp nhận ngày 2026-12-13; người vận hành chốt qua lượt grill cùng ngày, chưa chạy thật.

Người vận hành muốn chỉ đưa ý tưởng và không điều phối, nên mỗi lượt chỉ có hai lần chạm: đưa ý tưởng, và chơi thử bản chơi thử rồi chấp nhận hay trả lại; ngoài ra người vận hành chỉ merge PR phát hành vào `main`.
Không ai duyệt BRIEF trước khi làm: Planner tự quyết mọi chỗ ý tưởng bỏ ngỏ bằng mặc định ghi trong BRIEF, và Reviewer dùng model khác họ với Builder approve từng PR việc qua tài khoản bot, với CI là cổng cứng.
Ta chấp nhận rằng BRIEF sai hướng chỉ lộ ra ở lần chơi thử, vì mỗi lượt khá rẻ và trả lại sửa được, còn duyệt giữa chừng sẽ kéo người vận hành trở lại vai điều phối.

## Phương án đã xét

- Luôn duyệt kế hoạch trước khi làm như Jules, Factory và Lovable: bỏ vì mỗi ý tưởng thêm một lần chờ người ([khảo sát](../raw/autonomous-agent-pipelines.md)).
- Chỉ chờ người khi hệ thống không tự tin như Devin 2.1: hoãn vì chưa có cách đo độ tự tin của Planner ([khảo sát](../raw/autonomous-agent-pipelines.md)).
- Bỏ yêu cầu approve trên `game/*` và chỉ dựa vào CI: bỏ vì archive ghi 3 lỗi sản phẩm lọt qua khi CI xanh và do Reviewer bắt được ([sự cố v0.2](../archive/versions/v0.2/logs/incidents.md), [sự cố v0.3](../archive/versions/v0.3/logs/incidents.md)).
