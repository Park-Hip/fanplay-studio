# Vận hành game factory bằng đội bot

Tài liệu này mô tả cách đội bot làm game, dựa trên cách Lauren Tan (kỹ sư SpaceXAI) vận hành đội agent của mình, và áp vào repo này.
Cách cài MausBot ở [mausbot-setup.md](mausbot-setup.md).

> Luồng và đội bot đang dùng ở v0.1 (issue, PR, ba bot) nằm trong [spec v0.1](phien-ban/v0.1/ke-hoach.md); phần "Luồng một game" và "Lộ trình trao quyền" dưới đây là thiết kế cũ, giữ để tham khảo.

## Ý chính từ cách làm của Lauren Tan

Nguồn: bài workshop khoảng 57 phút của Lauren Tan và các bài phân tích (xem [tham khảo](../tham-khao.md)).
Các con số lan truyền trên mạng (50+ bot thay 20 kỹ sư, 97% kỹ sư SpaceXAI làm như vậy) không có trong bài nói; phần dưới chỉ lấy những gì bài nói thật sự dạy.

1. **Bot là một vị trí, không phải một câu lệnh.**
   Mỗi bot có tên theo công việc và một vai hẹp.
   Charter gồm ba phần: bot sở hữu gì, thế nào là làm tốt (kiểm được, không phải tính từ), và bot dừng ở đâu.
   Bắt đầu với một Chief of Staff, chứng minh từng "lần tuyển" bằng một việc thật trước khi thêm bot.
2. **Kỹ năng viết một lần.**
   Skill là "triết lý quản lý đóng chai": một việc mỗi skill, dùng CLI có động từ rõ ràng, và CLI in ra bằng chứng để skill tự kiểm.
3. **Tin dựa trên kiểm chứng.**
   Kiểm trên ứng dụng đang chạy thật, kết quả chỉ là PASS, FAIL hoặc BLOCKED; thiếu bằng chứng là BLOCKED.
   Commit mới làm verdict cũ hết hiệu lực.
4. **Eval cho skill.**
   Viết test cho skill từ ví dụ thật, chạy định kỳ, không merge khi eval fail, vì agent "trôi" dần theo thời gian.
5. **Kiến trúc thân thiện với agent ("Dune").**
   Mỗi thành phần một agent, file nhỏ, ranh giới rõ, mỗi phần kiểm được độc lập.
   Ép bằng CI chứ không bằng lời nhắc: giới hạn độ dài file, cấm import chéo, test phải qua.
6. **Đường cong lòng tin.**
   Bắt đầu với việc nhỏ, đảo ngược được, rồi trao thêm quyền khi bot chứng minh được.
   Khi có sự cố, sửa charter, skill hoặc luật, không chỉ sửa kết quả.

## Áp vào factory

| Nguyên tắc                     | Trong repo                                                                                         |
| ------------------------------ | -------------------------------------------------------------------------------------------------- |
| Vai hẹp                        | `bots/chief.md`, `producer.md`, `builder.md`, `reviewer.md`                                        |
| Skill có CLI và bằng chứng     | `skills/*.md` gọi `pnpm factory`, lệnh này ghi `.factory/verify-report.md`                         |
| PASS / FAIL / BLOCKED          | Mã thoát và báo cáo của `pnpm factory verify`                                                      |
| Kiểm trên app chạy thật        | e2e chạy bản build production trong Chromium, với SDK giả hành xử như YouTube                      |
| Verdict gắn với commit         | Báo cáo ghi commit SHA và cờ "có thay đổi chưa commit"; `package` từ chối nếu nguồn đổi sau verify |
| Mỗi thành phần một agent       | Mỗi game một thư mục tự chứa, một Builder, một git worktree                                        |
| Luật trong CI                  | Luật lint cho code game, file contract khoá, readiness check, `pnpm check` trong CI                |
| Bot không tự chấm bài của mình | Reviewer chạy lại verify trên đúng SHA, khác worktree, nên dùng khác engine với Builder            |

## Luồng một game

```
Người ──yêu cầu──▶ Chief ──▶ Producer: new-game, BRIEF.md, nhánh game/<slug>
                                │
                                ▼
                     Builder (worktree riêng): test theo brief → code → verify-game tới PASS
                                │  bàn giao: SHA + verify-report
                                ▼
                     Reviewer (worktree review): review-game trên đúng SHA
                        │                     │
                      FAIL ──▶ Builder      PASS ──▶ Chief ──▶ Người: duyệt, merge
                                                                │
                                                                ▼
                                              package-game → nộp Developer Portal (người)
```

Mọi bàn giao dùng mẫu trong `AGENTS.md`.
Việc không đảo ngược được (merge, nộp, gửi creator, xoá, tiêu tiền) luôn do người làm.

## Lộ trình trao quyền

| Tuần | Bot làm                                                                                                                         | Người làm                                                           |
| ---- | ------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------- |
| 1    | Mọi bot ở chế độ **Ask**: mỗi lệnh shell và mỗi lần sửa file chờ người bấm Allow. Một game duy nhất (có thể là chính template). | Đọc mọi thứ, sửa charter và skill mỗi khi bot hiểu sai              |
| 2    | Builder và Reviewer chuyển **Auto** trong worktree của mình; Chief và Producer vẫn Ask.                                         | Duyệt từng bàn giao, đối chiếu verdict của Reviewer với tự mình xem |
| 3    | Hai Builder chạy song song hai game. Chief chạy automation tóm tắt mỗi sáng.                                                    | Chỉ xử lý ngoại lệ: FAIL lặp lại, BLOCKED, câu hỏi về phạm vi       |
| 4    | Chạy theo lịch. Thêm Builder nếu Reviewer theo kịp.                                                                             | Đọc bản tóm tắt hằng tuần, duyệt merge và nộp game                  |

Chỉ đi tiếp sang tuần sau khi tuần hiện tại không có lỗi nào lọt qua Reviewer mà người phải tự bắt.
Nếu có, lùi lại một bậc và sửa nguyên nhân (charter, skill, luật), không chỉ sửa game.

## Khi bot làm sai

1. Ghi lại: bot nào, ở bước nào, bằng chứng gì.
2. Hỏi: luật nào lẽ ra phải bắt lỗi này?
   - Nếu là lỗi kỹ thuật có thể tự phát hiện: thêm luật lint, test contract hoặc luật readiness.
   - Nếu là hiểu sai vai trò: sửa charter trong `bots/` và dán lại vào MausBot.
   - Nếu là làm sai quy trình: sửa skill trong `skills/`, hoặc thêm kiểm tra vào `pnpm factory`.
3. Rồi mới sửa game.

## Việc nên làm tiếp

- **Eval cho skill:** một bộ game mẫu có lỗi cố ý (gọi `localStorage`, quên `gameReady`, gọi mạng), chạy định kỳ để chắc `verify` và Reviewer vẫn bắt được.
- **Genre kit:** tách phần dùng lại được của nhiều game (runner, quiz, match) thành package, như Playables Kit.
- **Test Suite chính thức của Playables** chạy trong `verify` khi có quyền truy cập.
- **Kiểm thời gian tương tác** (dưới 5 giây) trên máy cấu hình thấp.
