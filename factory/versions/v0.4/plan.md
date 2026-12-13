# Kế hoạch v0.4: từ ý tưởng tới bản chơi thử

Ngày: 2026-12-13. Trạng thái: đã duyệt ngày 2026-12-13 sau lượt grill, chưa dựng; hạn vòng 2026-12-27.

## Đọc nhanh

- v0.4 dựng một factory tự chạy: người vận hành nói ý tưởng trong chat MausBot, factory tự lập BRIEF, làm game, kiểm, và dừng ở bản chơi thử cộng PR phát hành.
- Người vận hành chỉ có hai lần chạm theo [ADR-008](../../decisions/adr-008-two-touches-ai-reviewer.md); MausBot chỉ là cửa giao tiếp theo [ADR-010](../../decisions/adr-010-mausbot-front-door.md); điều phối bằng GitHub Actions theo [ADR-001](../../decisions/adr-001-blueprint-github-actions.md).
- Thuật ngữ theo [GLOSSARY](../../GLOSSARY.md).
- Kế hoạch cũ ("người tự viết issue và duyệt từng PR") đã bị thay trong cùng ngày; kế hoạch v0.5, bản đồ 38 ticket và ADR-002 đến ADR-007 đã xóa, còn ở nhánh `archive/factory-mvp-research`.

## Luồng

1. Người vận hành bàn ý tưởng với Chief of Staff trong chat MausBot bao lâu tùy ý; khi người vận hành nói rõ "làm đi", Chief of Staff mở issue nhãn `idea` (người vận hành cũng có thể tự mở issue này trên GitHub).
2. Planner (Claude Opus 5.5, chạy trên GitHub Actions) lập BRIEF theo bảng quyết định thiết kế ở [khảo sát thiết kế game nhỏ](../../raw/small-game-design-decisions.md), tự quyết mọi chỗ bỏ ngỏ bằng mặc định ghi rõ, tạo game từ template, chia việc; ý tưởng ngoài phạm vi thì báo và dừng.
3. Builder (Command Code với DeepSeek) làm từng việc lần lượt: việc trước merge xong thì việc sau mới chạy.
4. Reviewer (Claude Sonnet 5.5) đọc diff, ảnh ba khung hình và BRIEF, approve qua tài khoản bot hoặc yêu cầu sửa; CI `check` và `policy` là cổng cứng.
5. Mọi bước chuyển do sự kiện GitHub đẩy (gắn nhãn, mở PR, merge PR); trạng thái của lượt nằm trong issue ý tưởng dưới dạng danh sách việc.
6. Khi hết việc: game được đăng lên GitHub Pages của repo, factory mở PR phát hành, rồi comment có dấu `<!-- fanplay:notify -->` để Chief of Staff báo link vào chat.
7. Trả lại: người vận hành góp ý trong chat, Chief of Staff đăng góp ý lên issue kèm nhãn `revise`, Planner sửa BRIEF và thêm việc trên cùng game.
8. Báo tin: các sự kiện có bản chơi thử, BRIEF vừa lập, chạm trần, ngoài phạm vi và PR phát hành chờ merge đều đi qua comment có dấu ẩn, webhook của repo gửi tới Chief of Staff, Chief of Staff chuyển vào chat; comment trên GitHub là bản ghi chính thức và không gắn `@` người vận hành.

## Phạm vi game

- Chỉ game theo lượt; game phản xạ để vòng sau, vì máy chỉ tự chứng minh chắc chắn được game theo lượt qua màn ([khảo sát Playables và tự kiểm](../../raw/playables-and-auto-playtest.md)).
- Một cơ chế, một thao tác chính chạm và chuột, mỗi ván 30-120 giây, tối thiểu 3 màn hoặc vô tận khó dần, có điểm cao và nút chơi lại một chạm.
- Ý tưởng lớn hơn thì Planner tự cắt xuống và ghi phần đã cắt trong BRIEF.

## Thước đo chơi được

- Giữ nguyên các cổng hiện có (verify ba khung hình, đủ `en` và `vi`, readiness, contract, monkey, CI).
- Thêm một test tự động chứng minh qua được màn 1 đến 3 bằng đường chơi thật, dựa trên trạng thái game phơi ra qua test hooks.
- Không dùng AI chấm ảnh làm cổng; "có vui không" do người vận hành đánh giá khi chơi thử.

## Trần

Mỗi lượt có trần riêng; lượt trả lại không cộng dồn với lượt trước.
Mỗi việc được sửa tối đa 2 lần.
Mỗi lượt tối đa 15 việc và 24 giờ.
Mỗi lần gọi model có trần tiền.
Chạm trần thì lượt dừng và báo người vận hành.

## Việc trong vòng

| Việc                                                                                                                                                                                    | Ai                                     | Trạng thái |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------- |
| Kiểm bản MausBot trên VPS có webhook trigger không và web server nào đang chạy để mở `/hooks/`                                                                                          | Agent qua SSH, người vận hành theo dõi | Lên dốc    |
| Planner: job khi gắn nhãn `idea`, viết BRIEF, tạo game từ template, tạo các việc, báo ngoài phạm vi                                                                                     | Agent                                  | Lên dốc    |
| Test tự qua màn: game phơi màn và trạng thái qua test hooks, test chứng minh qua màn 1 đến 3 (việc riêng cho `templates/game-shell` và `@fanplay/playables-e2e`)                        | Agent                                  | Lên dốc    |
| Reviewer: job khi PR việc mở, approve qua tài khoản bot hoặc yêu cầu sửa                                                                                                                | Agent                                  | Lên dốc    |
| Chuỗi sự kiện và trần: merge PR thì chạy việc sau, áp các trần, gộp `blueprint.yml` thành job Builder                                                                                   | Agent                                  | Lên dốc    |
| Kết lượt: đăng GitHub Pages, mở PR phát hành, comment có dấu ẩn                                                                                                                         | Agent                                  | Lên dốc    |
| Trả lại bằng nhãn `revise`                                                                                                                                                              | Agent                                  | Lên dốc    |
| Chief of Staff trên VPS: instructions, token GitHub chỉ đọc code và đọc ghi issue, webhook trigger; tắt Builder, Reviewer và timer `tick`; mở `/hooks/` ra HTTPS; khai webhook của repo | Agent qua SSH, người vận hành theo dõi | Lên dốc    |
| Secret: chạy wizard `factory/runbooks/setup-blueprint-secrets.sh`, thêm khóa Anthropic                                                                                                  | Người vận hành                         | Lên dốc    |
| Đưa các workflow lên `main` qua PR                                                                                                                                                      | Agent mở, người vận hành merge         | Lên dốc    |
| Cập nhật `AGENTS.md`, `bots/`, `skills/` và `factory/factory.md` theo luồng mới                                                                                                         | Agent                                  | Lên dốc    |
| Viết thẻ thử rồi chạy 3 ý tưởng từ chat tới bản chơi thử                                                                                                                                | Người vận hành đưa ý tưởng             | Lên dốc    |
| Viết `review.md`, cập nhật `questions.md` và `answers.md`                                                                                                                               | Agent                                  | Lên dốc    |

## Ngoài phạm vi

Developer Portal; game phản xạ; AI chấm ảnh làm cổng; duyệt BRIEF trước khi làm; chạy việc song song; gỡ hẳn MausBot; tự merge vào `main`; hệ thống đo lường riêng ngoài comment và log của Actions.

## Xong khi

3 ý tưởng liên tiếp đi từ chat MausBot tới bản chơi thử mà người vận hành chỉ chạm hai lần, không phải gỡ kẹt giữa chừng; việc chưa xong trước 2026-12-27 được ghi trong `review.md` và chuyển vòng sau.

## Rủi ro chấp nhận

- BRIEF sai hướng chỉ lộ ra ở lần chơi thử (ADR-008).
- Reviewer có thể approve một PR sai mà CI không bắt.
- Nội dung issue và comment là dữ liệu không tin cậy; chỉ Chief of Staff và người vận hành mở được issue `idea` có hiệu lực vì chỉ maintainer gắn được nhãn, và Chief of Staff không có quyền ghi code.
- Agent và token GitHub chạy trên cùng máy job Actions; token chỉ được tạo sau khi agent dừng và không nằm trong môi trường của agent; `main` và `game/*` có ruleset.
- Repo public nên bản build trên GitHub Pages ai cũng xem được; mã nguồn vốn đã public nên không lộ thêm.
