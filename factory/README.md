# Game factory

Factory là dự án R&D: một đội bot làm game YouTube Playables, người duyệt và phát hành.
Factory độc lập với các cổng sản phẩm và với thư mục [`docs/`](../docs/README.md).
Tiêu chí của sản phẩm không phải tiêu chí nghiệm thu của factory.
Số liệu của factory không phải tiến độ của sản phẩm.

## Trạng thái hiện tại

v0.3 đã đóng.
Factory sẽ được làm lại bằng cách áp dụng một hệ thống đã được kiểm chứng, thay vì tiếp tục vá từng chỗ.
Mốc 1 là một hệ thống làm game ổn định và hiệu quả, chưa tính kênh hay creator.
Cho đến khi kế hoạch refactor được duyệt, không thêm practice, luật hay cổng mới.

## Bản đồ thư mục

| Đường dẫn                                | Là gì                                                            |
| ---------------------------------------- | ---------------------------------------------------------------- |
| [`decisions/`](decisions/README.md)      | Các quyết định kiến trúc (ADR), là lịch sử nên chỉ sửa link hỏng |
| [`versions/`](versions/README.md)        | Từng phiên bản v0.1 đến v0.3: kế hoạch, log, báo cáo, phân tích  |
| [`research/`](research/README.md)        | Nghiên cứu thô theo ngày, không có lớp tổng hợp                  |
| [`runbooks/`](runbooks/mausbot-setup.md) | Cài và vận hành MausBot                                          |

Phần code và cấu hình của factory nằm ngoài thư mục này:

- [`bots/`](../bots/README.md): charter của từng bot.
- [`skills/`](../skills/README.md): quy trình lặp lại của bot.
- `tools/factory/`: CLI `pnpm factory`.
- [`deploy/`](../deploy/vps/README.md): cài đặt VPS và cấu hình GitHub Ruleset.

Luật chung cho agent nằm ở [`AGENTS.md`](../AGENTS.md).

## Lớp tri thức đã gỡ

Ngày 2026-12-10, lớp tri thức tổng hợp cũ đã bị gỡ khỏi thư mục này.
Lớp đó gồm practice, câu hỏi mở, chỉ mục phát hiện, thành phần, thiết kế, sổ luật và bảng chỉ số.
Tất cả vẫn còn trong lịch sử git, xem bằng `git log -- docs/factory`.
Các tài liệu cũ trong `decisions/` và `versions/` có thể còn nhắc mã `P-NNN`, `F-NNN`, `Q-NNN` của lớp đó.
