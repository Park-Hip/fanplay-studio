# Đội bot của factory

Mỗi file trong thư mục này là "bản mô tả công việc" (charter) của một bot.
Dán nội dung phần **Instructions** vào **Bot settings → Instructions** của bot tương ứng trong MausBot.
Cách cài MausBot, tạo bot và lộ trình trao quyền nằm ở `docs/factory/mausbot-setup.md`.

## Đội hình

| Bot                     | Làm gì                                                                           | Dừng ở đâu                                           | Working folder             |
| ----------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------- |
| [Chief](chief.md)       | Nhận yêu cầu từ người, chuyển việc, theo dõi ai đang giữ việc gì                 | Không tự làm game, không quyết thay người            | Thư mục gốc repo           |
| [Producer](producer.md) | Biến ý tưởng thành `BRIEF.md` có tiêu chí nghiệm thu, tạo game, giao cho Builder | Không viết code game                                 | Thư mục gốc repo           |
| [Builder](builder.md)   | Viết game trong worktree riêng cho tới khi `verify` PASS                         | Không merge, không sửa contract, không sửa game khác | Worktree của game đang làm |
| [Reviewer](reviewer.md) | Kiểm độc lập đúng commit Builder giao, trả PASS / FAIL / BLOCKED                 | Không sửa code                                       | Worktree riêng để review   |

Bắt đầu với Chief, Producer, một Builder và Reviewer.
Thêm Builder khi một Builder đã chạy ổn qua vài game; mỗi Builder giữ một game tại một thời điểm.

## Nguyên tắc chung (theo cách Lauren Tan vận hành đội bot)

- **Bot là một vị trí, không phải một câu lệnh.** Mỗi bot có một vai hẹp, nói rõ nó sở hữu gì, thế nào là làm tốt, và dừng ở đâu.
- **Kỹ năng viết một lần.** Việc lặp lại được viết thành skill trong `skills/`, gọi lệnh `pnpm factory` để in ra bằng chứng.
- **Tin dựa trên bằng chứng.** Không có báo cáo verify thì là BLOCKED, không phải PASS. Commit mới làm verdict cũ hết hiệu lực.
- **Luật nằm trong CI, không nằm trong lời nhắc.** Một nhận xét review lặp lại hai lần thì thành luật lint hoặc test.
- **Sửa hệ thống, không chỉ sửa kết quả.** Khi bot làm sai, sửa charter, skill hoặc luật, rồi mới sửa sản phẩm.
- **Việc không đảo ngược được thì chờ người.** Merge, nộp lên YouTube, gửi cho creator, xoá dữ liệu, tiêu tiền.

## Nhóm chat "Factory"

Tạo một group gồm bốn bot, đặt Chief làm Chief of Staff của group.
Dán luật chung này vào instructions của group:

```
Mọi bàn giao dùng đúng mẫu trong AGENTS.md (mục "Bàn giao"): game, owner tiếp theo, nhánh và commit,
verdict, đường dẫn báo cáo, đã làm, chưa kiểm được, bước tiếp.
Verdict chỉ có PASS, FAIL, BLOCKED. Thiếu bằng chứng là BLOCKED.
Có commit mới thì verdict cũ hết hiệu lực.
Mỗi game chỉ một Builder sửa. Merge và phát hành chỉ do người làm.
Luật lâu dài ghi vào repo (AGENTS.md, bots/, skills/), không chỉ nói trong chat.
```
