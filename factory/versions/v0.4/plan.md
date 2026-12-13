# Kế hoạch v0.4: từ ý tưởng tới bản chơi thử

Ngày: 2026-12-13. Trạng thái: đã duyệt ngày 2026-12-13 sau lượt grill; việc 1 xong ngày 2026-12-13; kế hoạch cập nhật cùng ngày từ [so sánh luồng factory](../../raw/factory-flow-comparison.md) và [hướng dẫn làm game tự động](../../raw/game-building-guide.md); ngày 2026-12-13 người vận hành chuyển Planner và Reviewer sang VPS bằng gói Codex và đổi model; chưa dựng; hạn vòng 2026-12-27.

## Đọc nhanh

- v0.4 dựng một factory tự chạy: người vận hành nói ý tưởng trong chat MausBot, factory tự lập BRIEF, làm game, kiểm, và dừng ở bản chơi thử cộng PR phát hành.
- Người vận hành chỉ có hai lần chạm theo [ADR-008](../../decisions/adr-008-two-touches-ai-reviewer.md); MausBot chỉ là cửa giao tiếp theo [ADR-010](../../decisions/adr-010-mausbot-front-door.md); Builder chạy trên GitHub Actions theo [ADR-001](../../decisions/adr-001-blueprint-github-actions.md), còn Planner, Reviewer và đối soát chạy trên dịch vụ webhook của factory trên VPS theo [ADR-010](../../decisions/adr-010-mausbot-front-door.md).
- Thuật ngữ theo [GLOSSARY](../../GLOSSARY.md).
- Kế hoạch cũ ("người tự viết issue và duyệt từng PR") đã bị thay trong cùng ngày; kế hoạch v0.5, bản đồ 38 ticket và ADR-002 đến ADR-007 đã xóa, còn ở nhánh `archive/factory-mvp-research`.

## Luồng

1. Người vận hành bàn ý tưởng với Chief of Staff trong chat MausBot bao lâu tùy ý, và khi người vận hành nói rõ "làm đi" thì Chief of Staff mở issue nhãn `idea`.
   - Issue chứa bản chốt đã thống nhất trong chat (mục tiêu, ràng buộc và những gì đã thống nhất) thay vì một câu ngắn, để Planner không phải đoán lại các quyết định đã có.
   - Người vận hành cũng có thể tự mở issue này trên GitHub.
2. Planner (GPT 6.1 Sol qua gói Codex, chạy trên VPS) lập BRIEF, tạo game từ template và chia việc.
   - BRIEF tách ba phần: yêu cầu người vận hành đã nêu, mặc định Planner tự chọn, và tiêu chí nghiệm thu để Reviewer đối chiếu.
   - Chỗ nào bỏ ngỏ thì Planner tự quyết bằng mặc định ghi rõ, theo bảng quyết định ở [khảo sát thiết kế game nhỏ](../../raw/small-game-design-decisions.md).
   - Thứ tự việc: bản thô bằng hình khối chạy được vòng lặp chính, rồi các màn, rồi trình bày (hình, âm thanh, hiệu ứng).
   - Luật game, dữ liệu màn và tham số độ khó nằm ở các file riêng.
   - Ý tưởng ngoài phạm vi thì báo và dừng.
3. Builder (OpenCode CLI với Muse Ember 1.1 miễn phí, chạy trên GitHub Actions) làm từng việc lần lượt: việc trước merge xong thì việc sau mới chạy.
4. Reviewer (GPT 6.1 Terra qua gói Codex, chạy trên VPS) đọc diff, ảnh ba khung hình và BRIEF, approve qua tài khoản bot hoặc yêu cầu sửa; CI `check` và `policy` là cổng cứng.
5. Mọi bước chuyển do sự kiện GitHub đẩy (gắn nhãn, mở PR, merge PR); trạng thái của lượt nằm trong issue ý tưởng dưới dạng danh sách việc.
   - Sự kiện chỉ đánh thức bước tiếp; mỗi lần chạy, workflow đọc lại trạng thái trên GitHub và kiểm điều kiện đi tiếp trước khi làm.
   - Bước chuyển nào cần kích workflow khác thì dùng GitHub App token hoặc `workflow_dispatch`, vì thao tác bằng `GITHUB_TOKEN` mặc định không kích workflow khác ([so sánh luồng factory](../../raw/factory-flow-comparison.md)).
   - Một dịch vụ nhỏ trên VPS nhận webhook GitHub, chạy Planner và Reviewer từng việc một, và đối soát lại việc đang mở mỗi 15 phút nếu webhook bị sót, kích lại bước bị rơi sau một lần chạy bị hủy hoặc lỗi, và áp trần 24 giờ.
6. Khi hết việc: game được đăng lên GitHub Pages của repo, factory mở PR phát hành, rồi comment có dấu `<!-- fanplay:notify -->` để Chief of Staff báo link vào chat.
7. Trả lại: người vận hành góp ý trong chat, Chief of Staff đăng góp ý lên issue kèm nhãn `revise`, Planner sửa BRIEF và thêm việc trên cùng game.
   - Chief of Staff giúp viết góp ý theo mẫu "Ở trạng thái A, tôi làm B, tưởng sẽ thấy C, nhưng game làm D" ([hướng dẫn làm game tự động](../../raw/game-building-guide.md)).
   - Góp ý mới đến khi một lượt `revise` đang chạy thì nằm chờ thành comment cho lượt sau, không gộp vào lượt đang chạy.
8. Báo tin: các sự kiện có bản chơi thử, BRIEF vừa lập, chạm trần, ngoài phạm vi và PR phát hành chờ merge đều đi qua comment có dấu ẩn, webhook của repo gửi tới Chief of Staff, Chief of Staff chuyển vào chat; comment trên GitHub là bản ghi chính thức và không gắn `@` người vận hành.

## Phạm vi game

- Chỉ game theo lượt; game phản xạ để vòng sau, vì máy chỉ tự chứng minh chắc chắn được game theo lượt qua màn ([khảo sát Playables và tự kiểm](../../raw/playables-and-auto-playtest.md)).
- Một cơ chế, một thao tác chính chạm và chuột, mỗi ván 30-120 giây, tối thiểu 3 màn hoặc vô tận khó dần, có điểm cao và nút chơi lại một chạm.
- Ý tưởng lớn hơn thì Planner tự cắt xuống và ghi phần đã cắt trong BRIEF.

## Thước đo chơi được

- Giữ nguyên các cổng hiện có (verify ba khung hình, đủ `en` và `vi`, readiness, contract, monkey, CI).
- Thêm một test tự động chứng minh qua được màn 1 đến 3 bằng đường chơi thật.
  Test chạm vào giao diện thật theo lời giải lưu trong dữ liệu màn và không gọi hàm luật của game để quyết định thành công, dựa trên trạng thái game phơi ra qua test hooks.
- Không dùng AI chấm ảnh làm cổng; "có vui không" do người vận hành đánh giá khi chơi thử.

## Trần

Mỗi lượt có trần riêng; lượt trả lại không cộng dồn với lượt trước.
Mỗi việc được sửa tối đa 2 lần.
Mỗi lượt tối đa 15 việc và 24 giờ.
Mỗi lần gọi model có trần thời gian; Planner và Reviewer dùng gói Codex nên không tính tiền theo token, Builder dùng model miễn phí.
Chạm trần thì lượt dừng và báo người vận hành.

## Việc trong vòng

| Việc                                                                                                                                                                                                                                                                                                                                              | Ai                                     | Trạng thái |
| ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- | ---------- |
| Kiểm MausBot trên VPS: bản 0.1.195 có webhook GitHub ký sẵn nên không cần routine dự phòng; mở `/hooks/` bằng tunnel riêng của MausBot trước, không được thì qua Caddy và Tailscale Funnel; bot và timer cũ của Lab và Fanplay đã xóa khỏi VPS                                                                                                    | Agent qua SSH, người vận hành theo dõi | Xong       |
| Planner: job khi gắn nhãn `idea`, viết BRIEF, tạo game từ template, tạo các việc, báo ngoài phạm vi                                                                                                                                                                                                                                               | Agent                                  | Lên dốc    |
| Test tự qua màn: game phơi màn và trạng thái qua test hooks, test chứng minh qua màn 1 đến 3 (việc riêng cho `templates/game-shell` và `@fanplay/playables-e2e`)                                                                                                                                                                                  | Agent                                  | Lên dốc    |
| Reviewer: job khi PR việc mở, approve qua tài khoản bot hoặc yêu cầu sửa                                                                                                                                                                                                                                                                          | Agent                                  | Lên dốc    |
| Dịch vụ webhook trên VPS chạy Planner và Reviewer bằng Codex, xếp hàng từng việc, đối soát 15 phút                                                                                                                                                                                                                                                | Agent                                  | Lên dốc    |
| Chuỗi sự kiện và trần: merge PR thì chạy việc sau, áp các trần, gộp `blueprint.yml` thành job Builder, dùng GitHub App token cho mọi bước chuyển phải kích hoạt workflow khác, đọc lại trạng thái mỗi lần chạy workflow và mở rộng đối soát của dịch vụ webhook trên VPS để bao quát chuỗi việc và trần 24 giờ, đổi job Builder sang OpenCode CLI | Agent                                  | Lên dốc    |
| Kết lượt: đăng GitHub Pages, mở PR phát hành, comment có dấu ẩn                                                                                                                                                                                                                                                                                   | Agent                                  | Lên dốc    |
| Trả lại bằng nhãn `revise`                                                                                                                                                                                                                                                                                                                        | Agent                                  | Lên dốc    |
| Chief of Staff trên VPS: instructions, bản chốt ý tưởng trong issue và mẫu góp ý, token GitHub chỉ đọc code và đọc ghi issue, webhook trigger; mở `/hooks/` ra HTTPS; khai webhook của repo                                                                                                                                                       | Agent qua SSH, người vận hành theo dõi | Lên dốc    |
| Secret: App GitHub và `REVIEWER_GH_TOKEN` đã có trên GitHub; đưa khóa App, `REVIEWER_GH_TOKEN` và secret webhook vào file môi trường trên VPS; gỡ `COMMAND_CODE_API_KEY` khi job Builder mới chạy được                                                                                                                                            | Người vận hành                         | Lên dốc    |
| Đưa các workflow lên `main` qua PR                                                                                                                                                                                                                                                                                                                | Agent mở, người vận hành merge         | Lên dốc    |
| Cập nhật `AGENTS.md`, `bots/`, `skills/`, `factory/factory.md`, `deploy/vps/README.md` và `factory/runbooks/mausbot-setup.md` theo luồng mới vì hai file cuối mô tả thiết lập VPS đã xóa                                                                                                                                                          | Agent                                  | Lên dốc    |
| Viết thẻ thử rồi chạy 3 ý tưởng từ chat tới bản chơi thử                                                                                                                                                                                                                                                                                          | Người vận hành đưa ý tưởng             | Lên dốc    |
| Viết `review.md` ghi một vài số lấy từ comment, log của Actions và log của dịch vụ webhook trên VPS (ý tưởng tới bản chơi thử, số lần gỡ kẹt, số lượt trả lại, chi phí mỗi game), cập nhật `questions.md` và `answers.md`                                                                                                                         | Agent                                  | Lên dốc    |

## Ngoài phạm vi

Developer Portal; game phản xạ; AI chấm ảnh làm cổng; duyệt BRIEF trước khi làm; chạy việc song song; gỡ hẳn MausBot; tự merge vào `main`; hệ thống đo lường riêng ngoài comment và log của Actions; bộ thay đổi cài sẵn lỗi để đo Reviewer; so sánh bộ model theo từng vai; kiểm tra nội dung trùng lặp và chứng nhận của YouTube.

## Xong khi

3 ý tưởng liên tiếp đi từ chat MausBot tới bản chơi thử mà người vận hành chỉ chạm hai lần, không phải gỡ kẹt giữa chừng; việc chưa xong trước 2026-12-27 được ghi trong `review.md` và chuyển vòng sau.

## Rủi ro chấp nhận

- BRIEF sai hướng chỉ lộ ra ở lần chơi thử (ADR-008).
- Reviewer có thể approve một PR sai mà CI không bắt.
- Nội dung issue và comment là dữ liệu không tin cậy; chỉ Chief of Staff và người vận hành mở được issue `idea` có hiệu lực vì chỉ maintainer gắn được nhãn, và Chief of Staff không có quyền ghi code.
- Agent và token GitHub chạy trên cùng máy job Actions; token chỉ được tạo sau khi agent dừng và không nằm trong môi trường của agent; `main` và `game/*` có ruleset.
- Repo public nên bản build trên GitHub Pages ai cũng xem được; mã nguồn vốn đã public nên không lộ thêm.
