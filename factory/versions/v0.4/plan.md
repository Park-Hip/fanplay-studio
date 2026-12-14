# Kế hoạch v0.4: luồng tự chạy từ ý tưởng tới bản chơi thử

Ngày: 2026-12-14. Trạng thái: đã duyệt ngày 2026-12-14 sau lượt grill thứ hai; đang dựng; hạn chót 2026-12-27.

## Đọc nhanh

- Factory có hai phần: phần điều phối (Planner, Builder, Reviewer và các bước chuyển giữa chúng) và bộ công cụ làm game (template, các gói kiểm tra, lệnh `pnpm factory verify`).
- v0.4 chỉ làm phần điều phối: một luồng tự chạy ổn định trên GitHub Actions, đưa một ý tưởng tới bản chơi thử mà người vận hành không phải điều phối.
- Bộ công cụ làm game đóng băng trong v0.4, và chất lượng game chưa phải mục tiêu.
- Người vận hành chỉ chạm hai lần: mở issue ý tưởng và chơi thử ([ADR-008](../../decisions/adr-008-two-touches-ai-reviewer.md)).
- Thuật ngữ theo [GLOSSARY](../../GLOSSARY.md).

## Xong khi

1. Một ý tưởng mới, mở sau khi ý tưởng #121 "Vườn hoa lật ô" đã ra bản chơi thử, tự chạy từ issue `idea` tới link chơi thử mà không ai đụng tay.
   #121 là lượt chạy thử để gỡ lỗi luồng nên không tính.
2. Mọi lượt kết thúc ở một trạng thái rõ: có bản chơi thử, hoặc dừng kèm comment nêu lý do và việc người vận hành cần làm.
   Không lượt nào nằm im mà không ai biết.
3. Mỗi lỗi gặp trên đường được ghi vào `review.md`, gồm nguyên nhân và đã sửa hay để lại.
   Nếu tới hạn mà đường xử lý khi hỏng chưa chạy thật lần nào, `review.md` ghi là chưa kiểm.

Hạn 2026-12-27 là hạn tối đa: xong sớm thì đóng v0.4 bằng `review.md` và sang v0.5.
Game hay hay dở không tính, chỉ cần qua các cổng CI hiện có.

## Luồng

1. Người vận hành mở issue trên GitHub, gắn nhãn `idea` và mô tả game bằng vài câu.
2. Planner viết `BRIEF.md`, tạo game từ template trên nhánh `game/<slug>`, chia thành các việc (sub-issue nhãn `task`) và giao việc đầu.
   Ý tưởng ngoài phạm vi thì Planner comment lý do và dừng.
3. Builder làm từng việc một trên nhánh riêng, chạy kiểm tra rồi mở PR vào `game/<slug>`.
4. CI kiểm PR, còn Reviewer đọc diff, ảnh ba khung hình và BRIEF rồi approve hoặc yêu cầu sửa.
5. PR có approve và CI xanh thì GitHub tự merge, rồi bước chuyển giao việc kế tiếp.
6. Hết việc thì factory đăng game lên GitHub Pages, comment link chơi thử vào issue ý tưởng và mở PR phát hành vào `main`.

Người vận hành nhận tin qua thông báo của GitHub (email hoặc app).
Người vận hành merge PR phát hành khi thấy game đáng giữ, và lần merge này không tính là một lần chạm.
Trạng thái của lượt nằm hết trên GitHub: việc nào còn mở, nhãn và PR; không có máy chủ hay tiến trình riêng nào giữ trạng thái.

## Khi hỏng

- CI đỏ hoặc Reviewer yêu cầu sửa: Builder chạy lại trên cùng PR, kèm log lỗi hoặc nhận xét.
- Sau 2 lần sửa vẫn hỏng: lượt dừng và comment báo người vận hành trên issue ý tưởng.
- Một bước của workflow lỗi hạ tầng (cài đặt, mạng, token): lượt dừng và comment báo, kèm link tới lần chạy lỗi.
- Các trần khác (số việc, tổng số giờ) và workflow đối soát theo lịch chỉ thêm khi một lần chạy thật cho thấy cần.

## Ai làm gì

| Vai         | Chạy khi                            | Model                                        | File                                                                                                         |
| ----------- | ----------------------------------- | -------------------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Planner     | Issue gắn nhãn `idea`               | `claude-opus-5-5` qua `claude-code-action`   | [planner.yml](../../../.github/workflows/planner.yml), [planner.md](../../../.github/prompts/planner.md)     |
| Builder     | Việc gắn nhãn `blueprint`           | Command Code                                 | [blueprint.yml](../../../.github/workflows/blueprint.yml)                                                    |
| Reviewer    | CI xong trên PR của một việc        | `claude-sonnet-5-5` qua `claude-code-action` | [reviewer.yml](../../../.github/workflows/reviewer.yml), [reviewer.md](../../../.github/prompts/reviewer.md) |
| Bước chuyển | PR của việc merge vào `game/<slug>` | Không dùng model                             | [chain.yml](../../../.github/workflows/chain.yml)                                                            |

Planner và Reviewer dùng token thuê bao Claude của người vận hành, còn Builder dùng `COMMAND_CODE_API_KEY`.
Cổng cứng giữ nguyên: CI `check`, `policy`, ruleset và CODEOWNERS theo [AGENTS.md](../../../AGENTS.md).
Chi tiết token, sự kiện và quyền nằm trong chính các file workflow, không chép lại ở đây.

## Cách làm trong vòng

- Mỗi workflow của factory có nút chạy tay (`workflow_dispatch`) để chạy thử bản sửa trên nhánh của PR trước khi merge.
- Người vận hành chỉ merge PR sửa workflow đã chạy thử được, hoặc PR ghi rõ vì sao không chạy thử được.
- `templates/game-shell/`, `packages/` và lệnh `pnpm factory verify` chỉ được sửa khi một lỗi của luồng bắt buộc phải sửa ở đó; cải tiến khác ghi vào mục Vòng sau.

## Phạm vi game

Planner giữ mọi ý tưởng trong khung này:

- Chỉ game theo lượt, một cơ chế, một thao tác chính bằng chạm và chuột, mỗi ván 30-120 giây.
- Tối thiểu 3 màn hoặc vô tận khó dần, có điểm cao và nút chơi lại một chạm.
- Ý tưởng lớn hơn thì Planner tự cắt và ghi phần đã cắt trong BRIEF.
- Ngoài các cổng hiện có, mỗi game có test tự động chơi qua màn 1 đến 3 bằng đường chơi thật.

## Tiến độ

| Việc                                                                                                      | Trạng thái                                                       |
| --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Planner                                                                                                   | Xong, đã chạy thật với #121                                      |
| Test tự chơi qua màn 1 đến 3                                                                              | Xong                                                             |
| Builder chạy được trên GitHub Actions                                                                     | Đang gỡ lỗi: #121 gặp 5 lỗi hạ tầng, đã sửa qua PR #128 đến #131 |
| Reviewer                                                                                                  | Có workflow, chưa chạy thật                                      |
| Bước chuyển việc                                                                                          | Có workflow, chưa chạy thật                                      |
| Builder sửa lại khi hỏng, dừng và báo khi hết lượt sửa hoặc lỗi hạ tầng                                   | Chưa làm                                                         |
| Nút chạy tay cho các workflow                                                                             | Chưa làm                                                         |
| Kết lượt: GitHub Pages, comment link chơi thử, PR phát hành                                               | Chưa làm                                                         |
| #121 tới bản chơi thử                                                                                     | Đang chạy                                                        |
| Một ý tưởng mới chạy hết mà không ai đụng tay                                                             | Chưa chạy                                                        |
| Cập nhật `AGENTS.md`, `bots/`, `skills/`, `factory/factory.md`, `deploy/vps/README.md` và runbook MausBot | Chưa làm                                                         |
| `review.md`                                                                                               | Chưa làm                                                         |

## Vòng sau

Các việc này dời sang v0.5:

- Tham khảo các dự án factory trưởng thành như Tencent GCA trước khi thiết kế v0.5; việc tìm hiểu bắt đầu khi sang v0.5.
- Cải tiến bộ công cụ làm game.
- Chief of Staff trên MausBot làm cửa vào và cửa ra trong chat ([ADR-010](../../decisions/adr-010-mausbot-front-door.md)).
- Trả lại bằng nhãn `revise` sau khi chơi thử.
- Đổi Builder sang OpenCode với model miễn phí.

## Ngoài phạm vi

Developer Portal; game phản xạ; AI chấm ảnh làm cổng; duyệt BRIEF trước khi làm; chạy việc song song; tự merge vào `main`; cài lỗi sẵn để đo Reviewer.

## Rủi ro chấp nhận

- BRIEF sai hướng chỉ lộ ra khi chơi thử ([ADR-008](../../decisions/adr-008-two-touches-ai-reviewer.md)).
- Reviewer có thể approve một PR sai mà CI không bắt.
- Nội dung issue và comment là dữ liệu không tin cậy; chỉ người có quyền ghi mới gắn được nhãn `idea`.
- Repo public nên bản chơi thử trên GitHub Pages ai cũng xem được; mã nguồn vốn đã public nên không lộ thêm.
