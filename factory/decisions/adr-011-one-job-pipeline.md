# ADR-011: Một lượt chạy trọn trong một job theo pipeline kiểu GCA, sửa lỗi theo vai

Ngày: 2026-12-14. Trạng thái: đã chấp nhận ngày 2026-12-14; người vận hành duyệt qua spec #133 và [lộ trình](../roadmap.md); đo ngày 2026-12-14: lượt nghiệm thu #139 chạy từ issue tới issue đóng trong 33 phút mà không ai đụng tay ([tổng kết v0.4](../versions/v0.4/review.md)).

Lượt chạy thử của ý tưởng #121 gặp 6 lỗi hạ tầng, tất cả ở khớp nối khi một lượt bị chia thành nhiều việc, mỗi việc một PR, và các job nối nhau bằng nhãn và auto-merge.
Ta cho một lượt chạy trọn trong một job GitHub Actions theo pipeline của Tencent Game-Creation-Agents: code giữ trạng thái, gọi lần lượt Planner, dựng khung, Builder, verify và Critic, gửi từng lỗi về đúng vai chịu trách nhiệm tối đa 2 vòng, và chỉ mở một PR cho cả lượt.
Ta chọn cách này vì các giai đoạn của một lượt dùng chung thư mục làm việc và chuyển giao trong vài giây, còn PR cho từng việc không có ai đọc khi người vận hành chỉ chạm hai lần ([ADR-008](adr-008-two-touches-ai-reviewer.md)).

## Phương án đã xét

- Giữ chia việc và vá từng khớp nối: bỏ vì 6 lỗi liên tiếp đều ở khớp nối chứ không ở game (PR #128 đến #131 và lần chạy Builder ngày 2026-12-14).
- Fork GCA và chạy nguyên bản: bỏ vì verify của GCA bắt buộc VLM Doubao qua key Volcengine, MCP server viết bằng Python, và GCA không biết gì về Playables.
- Một agent Opus làm điều phối và gọi subagent: bỏ vì Builder phải khác họ model với bên duyệt theo ADR-008, và một lệnh shell trong Claude Code dừng sau tối đa 10 phút, ngắn hơn một lần chạy Builder.

## Hệ quả

- Workflow Planner, Blueprint, Chain và việc chia sub-issue bị gỡ; Reviewer giữ vai approve PR của lượt.
- Vai mới Critic chấm game sau khi verify PASS và gắn mỗi lỗi cho Planner hoặc Builder ([GLOSSARY](../GLOSSARY.md)).
- Nhánh `game/<slug>` bắt đầu ở commit dựng khung chứ không ở `main`, để PR của lượt không mang `pnpm-lock.yaml` mà CODEOWNERS giao cho người.
- Lượt mở đầu bằng preflight: lỗi token chỉ lộ ra ở bước cuối của lượt (PAT của Reviewer với PR #136), nên mọi token được thử thật trước khi gọi agent.
- [ADR-001](adr-001-blueprint-github-actions.md) vẫn đúng: điều phối là code quanh agent chạy một lần trên GitHub Actions; ADR này đổi đơn vị từ một việc sang một lượt.
