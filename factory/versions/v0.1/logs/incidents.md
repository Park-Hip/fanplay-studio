# Sự cố Tap Dot

> Danh sách sự cố · v0.1 · 03-04/12/2026 (giờ Việt Nam)
> Chỉ ghi sự thật và bằng chứng; phân tích nguyên nhân và cách khoá nằm ở [analysis](../analysis.md).
> v0.1 không ghi tại chỗ: danh sách này dựng lại từ [log chat](chat.md) và [case study](../case-study-tap-dot.md) ngày 05/12/2026.

Cột "Bằng chứng" là giờ của tin hoặc dòng hoạt động trong [chat.md](chat.md); tìm bằng `### <giờ>` hoặc `- <giờ>`.

| #   | Lúc         | Việc | Chuyện gì xảy ra                                                                                  | Ai phát hiện | Gỡ bằng                                                           | Bằng chứng                   |
| --- | ----------- | ---- | ------------------------------------------------------------------------------------------------- | ------------ | ----------------------------------------------------------------- | ---------------------------- |
| S1  | 20:30-20:41 | 1    | CI của PR #8 đỏ vì Prettier; không bot nào theo dõi CI, cả đội đứng im 11 phút                    | Người        | Người gửi đúng lệnh sửa cho Builder                               | 20:41:40                     |
| S2  | 20:50       | 1    | Builder không biết CI đã xanh; người báo thay và giao Reviewer                                    | Người        | Người bàn giao thay bot                                           | 20:50:57                     |
| S3  | 20:52       | 1    | Builder xoá 3 test mà không có test thay; CI vẫn xanh                                             | Reviewer     | `VERDICT: FAIL`, Builder khôi phục test                           | 20:52:45                     |
| S4  | 21:12       | 1    | Test "plays a round" chờ ván 30 giây với timeout 30 giây, trượt ở khung vuông trên CI             | Người        | Người chỉ nguyên nhân và hướng sửa: tua thời gian bằng hook       | 21:12:55                     |
| S5  | 21:17-22:59 | 1-4  | Builder gọi `close_thread` 5 lần trong group                                                      | Log          | Không ai gỡ; nay `AGENTS.md` cấm bot gọi `close_thread`           | 21:17:27, 22:06:15           |
| S6  | 21:28-23:15 | 1-5  | Người gộp 5 PR vào `game/tap-dot` thay Chief                                                      | Người        | Cổng `merge-pr` (PR #13); Chief tự gộp từ việc 6                  | "đã merge" lúc 21:28-23:15   |
| S7  | 21:54       | 3    | Builder gọi sai tên `@Chief`; Chief không nhận; người gộp trước khi Reviewer chấm                 | Chief        | Chief nhắc chờ `VERDICT: PASS`; cổng `merge-pr`                   | 21:54:40                     |
| S8  | 22:05       | 4    | MausBot cảnh báo Builder lặp cùng một lệnh 5 lần, "may be stuck"                                  | MausBot      | Builder dừng sau hai lần sửa không qua                            | 22:05:22                     |
| S9  | 22:06-22:24 | 4    | Builder dừng và gọi sai tên `@Chief`; cả đội đứng im 18 phút                                      | Người        | Người chỉ cách sửa đoạn poll sau resume                           | 22:24:56                     |
| S10 | 22:37       | 4    | Test "restores progress" (không thuộc việc 4) trượt rồi qua khi chạy lại                          | Reviewer     | Chief mở việc 5 (#15) để sửa riêng                                | 22:37:57, 22:44:13           |
| S11 | 23:18       | 6    | Kiểm tra cuối trên cả game trượt khi chuẩn bị ship                                                | Chief        | Chief không chạy lại cho may mắn qua, mở việc 6 (#17)             | 23:18:04                     |
| S12 | 23:18-23:55 | 6    | Builder chạy 480 lượt test qua, nhưng `verify` trên commit vẫn trượt; issue yêu cầu `--workers=1` | Builder      | Chưa gỡ trong đêm                                                 | 23:47:16, 23:55:20           |
| S13 | 23:59       | 6    | Người tắt máy đi ngủ; Builder bị cắt giữa lượt và bị MausBot giữ lại                              | Người        | Sáng hôm sau đánh thức bằng tay                                   | Case study, câu chuyện chính |
| S14 | 07:46       | 6    | Nguyên nhân gốc: test đua với hoạt ảnh co của chấm; máy bận thì chạm hụt                          | Người        | Người chỉ hướng tất định: hook `targetLifetimeMs`, 3 lần `verify` | 07:46:04                     |
| S15 | 07:58-08:00 | 6    | Cần 3 tin để đánh thức Builder; tin thứ hai gõ sai "resume"                                       | Người        | Tin "@Tèo resume"                                                 | 07:58:10-08:00:31            |
| S16 | 08:08-08:26 | 6    | GitHub Actions gặp sự cố, CI không chạy, cả đội chờ 18 phút                                       | Chief        | Chờ GitHub hồi phục                                               | 08:08:31                     |

## Đếm nhanh

| Mục                         | Số                                                  |
| --------------------------- | --------------------------------------------------- |
| Tin của người               | 16: 3 theo kế hoạch (20:06, 20:08, 09:07), 13 ngoài |
| Người tự chẩn đoán thay bot | 5: S1, S2, S4, S9, S14                              |
| Người gộp thay Chief        | 5: S6                                               |
| Người đánh thức bot         | 3: S15                                              |
| Bot tự phát hiện            | 4: S3, S7, S10, S11                                 |
| Sự cố ngoài factory         | 2: S13 (máy tắt), S16 (GitHub)                      |
