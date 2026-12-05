# Vòng lặp phiên bản factory

Mỗi phiên bản factory (v0.1, v0.2, ...) là một vòng cải thiện: lên kế hoạch thay đổi, chạy một game thật để đo, rồi hồi cứu để ra kế hoạch cho phiên bản sau.
Thư mục này giữ tài liệu của từng vòng theo cùng một khuôn, để so được phiên bản này với phiên bản trước bằng số liệu chứ không bằng cảm giác.

## Các bước và tài liệu

| Bước                   | Khi nào                                | Ghi vào                                                        | Ai làm                                                                |
| ---------------------- | -------------------------------------- | -------------------------------------------------------------- | --------------------------------------------------------------------- |
| 1. Kế hoạch            | Trước khi sửa factory                  | `vX.Y/plan.md`                                                 | Người, hoặc bot khi được giao                                         |
| 2. Chốt cấu hình       | Ngay trước khi giao game dùng để đo    | Mục "Cấu hình lần chạy" trong `vX.Y/plan.md`                   | Người                                                                 |
| 3. Nhật ký can thiệp   | Trong lúc chạy, ghi ngay khi xảy ra    | `vX.Y/intervention-log.md`                                     | Người vận hành                                                        |
| 4. Báo cáo số liệu     | Khi PR đưa game vào `main` đã được gộp | `vX.Y/report-<slug>.md`                                        | Lệnh `pnpm factory report <slug> --mausbot-log <path>`, không sửa tay |
| 5. Hồi cứu             | Sau khi có báo cáo                     | `vX.Y/retrospective.md`                                        | Người, hoặc bot khi được giao                                         |
| 6. Cập nhật bảng chung | Cùng lúc hồi cứu                       | [`metrics.md`](metrics.md), [`rule-ledger.md`](rule-ledger.md) | Người viết hồi cứu                                                    |
| 7. Kế hoạch bản sau    | Sau hồi cứu                            | `vX.Y+1/plan.md`, các mục "Quyết định" thành issue             | Người                                                                 |

Mẫu cho bước 1, 3 và 5 nằm trong [`template/`](template/): chép sang thư mục phiên bản mới rồi điền.
Có thể thêm bài kể chuyện cho người ngoài đọc (như [case study Tap Dot](v0.1/case-study-tap-dot.md)), nhưng bài đó không thay cho nhật ký và hồi cứu.

## Luật của vòng lặp

1. **Kế hoạch và hồi cứu là ảnh chụp.**
   Khi phiên bản đã đóng thì không sửa nội dung, chỉ sửa link hỏng.
   Hai file sống là `metrics.md` và `rule-ledger.md`.
2. **Mỗi thay đổi có một giả thuyết đo được.**
   Giả thuyết viết dạng "thay đổi X đưa chỉ số Y từ A về B", với Y là một chỉ số trong `metrics.md`.
   Thay đổi không gắn với chỉ số nào thì ghi "không đo" và lý do.
3. **Chỉ số định nghĩa đúng một lần**, trong `metrics.md`.
   Đổi định nghĩa thì tính lại số của các phiên bản cũ, hoặc ghi rõ là không so được.
4. **Số liệu máy đo được thì lấy từ báo cáo, không chép tay.**
   Nhật ký chỉ ghi những gì báo cáo không thấy: người chen vào lúc nào và vì sao, bot kẹt ở đâu, cảm nhận về game.
5. **Mỗi lỗi lọt hoặc luật bị vượt phải có đường khoá.**
   Hồi cứu chọn một trong: cổng trong công cụ, ca eval trong `tools/factory/src/gate-eval-cases.ts`, bước trong skill, hoặc giữ làm cổng người; rồi ghi vào `rule-ledger.md`.
6. **Cấu hình lần chạy chốt bằng commit.**
   Ghi SHA của `main` lúc giao game đo, và mọi PR vào `main` được đồng bộ vào nhánh game giữa chừng.
   Có thể gắn thêm nhãn git `factory-vX.Y` vào commit đó để so nhanh hai phiên bản:
   `git diff factory-v0.1 factory-v0.2 -- AGENTS.md bots skills templates tools`.
7. **Đóng phiên bản khi hồi cứu xong**, không phải khi game vào `main`.

## Các phiên bản

| Phiên bản | Game đo       | Trạng thái                                                         | Kế hoạch                      | Nhật ký                                                                                             | Báo cáo                                  | Hồi cứu                                                                              |
| --------- | ------------- | ------------------------------------------------------------------ | ----------------------------- | --------------------------------------------------------------------------------------------------- | ---------------------------------------- | ------------------------------------------------------------------------------------ |
| v0.1      | `tap-dot`     | Đã đóng 04/12/2026                                                 | [spec v0.1](v0.1/plan.md)     | Không có file riêng; dựng lại trong [case study](v0.1/case-study-tap-dot.md), mục "Người đã làm gì" | [report-tap-dot](v0.1/report-tap-dot.md) | [phân tích Tap Dot](v0.1/retrospective.md), [case study](v0.1/case-study-tap-dot.md) |
| v0.2      | `color-slide` | Đang chạy: 4/4 issue đã đóng, PR #56 đưa game vào `main` chờ duyệt | [kế hoạch v0.2](v0.2/plan.md) | [intervention-log](v0.2/intervention-log.md), cần điền từ log chat                                  | Chưa                                     | Chưa                                                                                 |

Ghi chú về v0.1:

- `v0.1/report-tap-dot.md` được sinh bằng `pnpm factory report tap-dot` ngày 05/12/2026, tại commit `f83ad5c`, không kèm log MausBot.
  Vì vậy báo cáo không có phần chi phí; số chi phí của v0.1 lấy từ case study.
  Muốn cập nhật thì chạy lại lệnh, ghi đè file, rồi chạy `pnpm exec prettier --write` cho file đó; không sửa tay nội dung.
- Tài liệu v0.1 được viết trước khi có khuôn này, nên tên mục không khớp hoàn toàn với mẫu.
