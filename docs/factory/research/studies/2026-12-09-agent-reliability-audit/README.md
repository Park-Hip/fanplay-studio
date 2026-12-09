# Study: kiểm toán độ tin cậy agent sau v0.3

- **Ngày:** 2026-12-09.
- **Câu hỏi:** Q-001, Q-002, Q-004, Q-005 trong [questions.md](../../questions.md); câu hỏi gốc là "vì sao CI xanh mà Reviewer vẫn bắt được lỗi, và cổng hiện tại tin được tới đâu".
- **Phạm vi:** lần chạy v0.3 (`paper-kite`, issue #89-#92, PR #93-#96) và mã trên `main` tại `87043d5`.
- **Cách làm:** đọc log MausBot, báo cáo `pnpm factory report`, review và comment trên GitHub, và mã của `tools/factory/`, `.github/`, nhánh `game/paper-kite` (`9862d26`); chỉ đọc, không sửa.
- **Kết quả:** [findings.md](findings.md) (F-040 đến F-051), mọi phát hiện cấp A.

Dữ liệu thô của lần chạy (log, báo cáo) sẽ vào `docs/factory/versions/v0.3/` khi phân tích v0.3 được viết; đến lúc đó, các con số ở đây là sơ bộ.

## Kết luận ngắn

- CI xanh chưa có nghĩa là đúng: cả 7 lỗi Reviewer bắt đều nằm trên SHA đã xanh CI, và đều là lỗi mà test do Builder viết không bắt (F-040).
- Ba nhóm lỗi lặp lại là hình học va chạm, bố cục 3 khung và test yếu hoặc lệch spec; nhóm hình học khó test vì logic game gắn với kích thước cửa sổ (F-047).
- Thời gian dồn vào Builder và vào các vòng sửa; không có hạn chót cho trạng thái chờ (F-041, F-042).
- Cổng `check` chạy `pr-policy` từ chính code của PR, và `CODEOWNERS` chỉ phủ `games/**` (F-045, F-046).
