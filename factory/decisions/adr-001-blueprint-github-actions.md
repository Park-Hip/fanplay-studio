# ADR-001: Điều phối bằng GitHub Actions, mỗi issue một lượt agent

Ngày: 2026-12-12. Trạng thái: đã chấp nhận ngày 2026-12-12; viết gọn lại ngày 2026-12-13; chưa chạy thật trên GitHub Actions.

Ở v0.1 đến v0.3, các bot giao việc cho nhau qua chat MausBot và phần lớn thời gian là chờ nhau.
Ta thay bằng một workflow GitHub Actions: người gắn nhãn cho issue thì một agent chạy một lần, code kiểm kết quả rồi mở PR, và mọi trạng thái nằm trong git và GitHub.
Ta chọn cách này vì các hệ thống agent đang chạy thật đều điều phối bằng code quanh agent chạy một lần, và máy của Actions dùng xong là bỏ nên không phải tự dọn tiến trình như trên VPS.

## Phương án đã xét

- Giữ MausBot và `tick`, vá tiếp từng lỗi: bỏ vì ba phiên bản vá liên tục mà nút chờ qua chat vẫn còn.
- Claude Code Action hoặc Copilot coding agent của GitHub: bỏ vì phải đổi engine và model của Builder đang chạy là Command Code với DeepSeek.

Từ ngày 2026-12-13, Builder chạy OpenCode CLI với Muse Ember 1.1 miễn phí, còn Planner và Reviewer chạy trên GitHub Actions qua `claude-code-action` bằng token thuê bao Claude của người vận hành (ADR-010).
