# ADR-001: Thay toàn bộ điều phối factory bằng blueprint trên GitHub Actions

Ngày: 2026-12-12. Trạng thái: đã chấp nhận ngày 2026-12-12; người vận hành chốt sau lượt grill ngày 2026-12-12, chưa đo trên factory.

Factory điều phối qua chat MausBot và `tick` trên VPS, và bàn giao giữa bot là nguồn phút đứng im chính ở v0.1 đến v0.2.
Chúng ta thay toàn bộ điều phối bằng blueprint tất định trên GitHub Actions, mỗi issue một runner dùng một lần chạy Command Code CLI headless với `deepseek/deepseek-v4.1-flash`, vì các hệ thống chạy thật đều điều phối bằng code quanh agent một lần và giữ trạng thái ở git và file.
Người vận hành chọn nhảy thẳng toàn bộ mà không đo mốc Builder v0.3 trước, chấp nhận mất số nền so trước-sau để gỡ nút đứng im này trước.

## Phương án đã xét

- Đo mốc Builder v0.3 trên bộ việc đóng băng trước rồi mới đổi điều phối, như plan v0.4 gốc: bị bỏ vì giữ chi phí đứng im do chat trong lúc đo.
- Lát dọc Builder một issue tới `verify` trước, giữ `tick` và chat cho phần còn lại: bị bỏ vì bàn giao qua chat ở Chief, Reviewer và `tick` vẫn còn.
- Giữ VPS và systemd timer, mở rộng `tools/factory` thành blueprint tại chỗ: bị bỏ vì một máy cố định phải tự làm môi trường dùng một lần và tự dọn tiến trình mồ côi.
- Claude Code Actions hoặc Copilot coding agent của GitHub: bị bỏ vì đổi engine lẫn model Builder đã khóa, trong khi máy vận hành đã chạy Command Code với DeepSeek.

## Hệ quả

- Không còn mốc Builder v0.3 trên bộ việc đóng băng để so trực tiếp, nên số đo đầu tiên là của chính blueprint.
- `tick`, `next` và chat MausBot mất vai trò điều phối khi workflow thay thế, còn việc gỡ cài đặt trên VPS là việc riêng sau đó.
- Chi phí chuyển sang khóa Command Code theo API key và phút GitHub Actions, và đọc được từ log của workflow.
- `factory.md` chỉ sửa khi workflow thật sự thay luồng đang chạy.
