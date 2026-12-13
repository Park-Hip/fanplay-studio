# ADR-002: Thu hẹp MausBot còn vai mặt planning

Ngày: 2026-12-12. Trạng thái: đã chấp nhận ngày 2026-12-12; người vận hành duyệt sau lượt grill cùng ngày vì các quyết định trước được chốt trước cả thước đo và oracle, chưa đo trên factory. Đã gầy lại ngày 2026-12-13 theo rà soát ngưỡng ADR.

[ADR-001](adr-001-blueprint-github-actions.md) đã thay toàn bộ điều phối bằng blueprint tất định và chấp nhận mất mốc nền Builder v0.3.
Ta thu hẹp ADR-001 ở một điểm là MausBot chỉ còn làm mặt giao tiếp cho planning, không giữ trạng thái việc và không giao việc build hay review, vì planning là khâu cần hỏi đáp với người còn build và review không cần chat để giữ trạng thái.

## Phương án đã xét

- Sửa tiếp trên MausBot, `tick` và phiên bot dài làm điều phối chính: bị thu hẹp vì bàn giao qua chat là nguồn phút đứng im đã đo trong archive, nhưng MausBot vẫn giữ vai trò planning vì người cần một mặt hội thoại để lập và duyệt BRIEF.
- Gỡ hẳn chat khỏi mọi vai trò như phần cuối của [ADR-001](adr-001-blueprint-github-actions.md): bị thu hẹp vì planning cần hỏi đáp với người, còn build và review không cần chat để giữ trạng thái.

## Hệ quả

- Phần blueprint điều phối của [ADR-001](adr-001-blueprint-github-actions.md) được giữ nguyên, phần chat mất hoàn toàn vai trò bị thu hẹp thành chat không giữ trạng thái và không giao việc build hay review.
- Điều kiện hoàn thành MVP và thứ tự rà soát nằm ở [kế hoạch v0.5](../versions/v0.5/plan.md) chứ không nằm trong ADR này.
- Thành phần khác chỉ thành ADR khi đạt đủ ba điều kiện khó đảo ngược, ngạc nhiên nếu thiếu bối cảnh và có đánh đổi thật theo [mục lục quyết định](README.md), còn lại ghi vào đặc tả của thành phần hoặc chỉ nằm trong answer của ticket.
