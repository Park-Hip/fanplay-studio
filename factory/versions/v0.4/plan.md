# Kế hoạch v0.4

Ngày: 2026-12-12. Trạng thái: đã lên kế hoạch, chưa chạy việc nào; ADR-001 ngày 2026-12-12 đã thay thứ tự của vòng này, xem mục quyết định thay đổi plan.

## Đọc nhanh

- v0.4 là vòng đầu tiên theo [vòng R&D](../../README.md), sau ba lượt chạy v0.1 đến v0.3 làm mà chưa đo được bản sau có tốt hơn bản trước không.
- Vòng này làm cho factory đo được trước, rồi mới đổi cách làm; điều phối không đi đầu, vì `tick` ở v0.3 đã giảm phần lớn phút đứng im, còn chất lượng đầu ra thì chưa ([Q-003](../../answers.md#q-003-kiến-trúc-điều-phối)).
- Việc đầu là chạy lại vài issue cũ bằng agent không giao diện, không chat; nó vừa cho biết issue có đủ rõ không, vừa là phôi của runner dùng để đo.
- Sau đó dựng bộ việc đóng băng nhỏ và đo mốc, rồi mới nghiên cứu oracle nghiệm thu trên bộ việc đó.
- Hạn của vòng là 2026-12-19; phạm vi co giãn theo hạn.

## Quyết định thay đổi plan

- [ADR-001](../../decisions/adr-001-blueprint-github-actions.md) đã chấp nhận ngày 2026-12-12 và thắng các dòng mâu thuẫn với nó trong plan này, gồm thứ tự đo mốc trước và dòng ngoài phạm vi gỡ MausBot cùng `tick`.
- Ý của việc đầu được giữ, chạy lại issue cũ bằng agent không giao diện, nhưng lượt đó trở thành lượt đầu của blueprint toàn bộ trên GitHub Actions thay vì mốc Builder v0.3 trên VPS.
- Lượt chạy thử đầu chỉ sau khi khung blueprint đã hoàn thành, không chạy thử từng lát trên khung chưa vững.
- Khung tối thiểu gồm trigger issue, nút Builder headless, nút `verify` tất định chạy riêng không tin lời agent, nút đẩy nhánh checkpoint và mở PR, cùng log và số đo từng lượt.
- Reviewer, vòng sửa CI và Chief tự động nằm ngoài khung tối thiểu này, và chỉ thêm sau lượt chạy thử đầu có số đo.
- Code khung nằm trong `tools/factory` thành một máy trạng thái TypeScript có test, còn workflow YAML chỉ gồm trigger, quyền tối thiểu, concurrency theo số issue, khối cài môi trường, rồi gọi đúng một lệnh đó, theo [spike vị trí code khung](../../raw/blueprint-code-location.md) đã đọc 13 nguồn chính thống toàn văn và được tám câu hỏi trong [nghiên cứu quyết định kỹ thuật](../../raw/blueprint-technical-decisions.md) kiểm chứng lại mà không tính code sẵn có là lợi thế mặc định.
- Việc đầu tiên trong khung là thêm lệnh blueprint vào `tools/factory` với unit test bằng executor giả lập cho các trường hợp PASS, FAIL và lệch `distHash`.
- Khuyến nghị trên sai và phải đổi sang Temporal hay Inngest nếu số liệu cho thấy lượt chạy phải chờ CI hay người duyệt nhiều giờ đến nhiều ngày giữa các nút, hoặc tỷ lệ run chết giữa chừng tốn hơn chi phí vận hành thêm một nền tảng điều phối bền vững.
- Token để workflow đẩy nhánh và mở PR là GitHub App token mint theo từng job bằng `actions/create-github-app-token` với quyền `contents` và `pull-requests` ở mức ghi trên đúng repo này, vì token hết hạn sau 1 giờ và bị thu hồi cuối job nên job mở PR mint token riêng ngay đầu job đó.
- Quyết định token PAT của tài khoản máy `parkhip-bot-junior` chốt trước khi nghiên cứu bị quyết định trên thay thế, vì khóa dài hạn gắn với một người và chết khi người đó mất quyền, còn khóa riêng của GitHub App là secret dài hạn duy nhất còn lại phải bảo vệ ngang PAT và có ghi trong runbook vận hành.
- Không dùng `GITHUB_TOKEN` mặc định cho các việc trên, vì PR mở bằng token mặc định có thể bị đứng ở trạng thái chờ duyệt workflow và sự kiện của nó không tự kích hoạt workflow mới.
- Trigger của một lượt là nhãn `blueprint` gắn trên issue, và `workflow_dispatch` nhập số issue là đường chạy lại thủ công khi cần.
- Issue không có nhãn `blueprint` không kích hoạt lượt agent, và file workflow phải nằm trên nhánh mặc định thì sự kiện issue mới tạo ra lượt chạy.
- Khung chạy thành nhiều job nối tiếp, gồm job agent tự đẩy checkpoint lên nhánh việc, job verify checkout lại đúng SHA đó trên runner `ubuntu-24.04` được ghim bản với quyền chỉ đọc, và job mở PR thường rồi bật auto-merge kèm chốt SHA đã verify, vì verify phải chạy trên nền sạch không tin workspace của agent và PR nháp chỉ thêm một lần chuyển trạng thái thừa sau khi verify đã đạt.
- Job verify cài pnpm bằng cache theo lockfile và cài Chromium tươi mỗi lượt theo hướng dẫn chính thức của Playwright, đồng thời đặt timeout tổng của Playwright nhỏ hơn timeout của job để suite không bị giết giữa chừng mà mất báo cáo.
- Agent chỉ sửa file trong workspace và không nắm token GitHub hay `gh` trong môi trường của nó, checkout tắt lưu credential, rồi bước tất định chụp diff, lọc đường cấm, tự commit, chạy tối đa một lần gọi sửa hẹp sau phản hồi kiểm chứng, và đẩy checkpoint kể cả khi agent lỗi.
- Nội dung issue đi qua biến môi trường trung gian rồi vào prompt bằng file hoặc stdin, `deny` rule do bước tin cậy sinh và có kiểm chứng hiệu lực trước lượt thật, cổng tất định trên diff và verify pristine là hai lớp chặn chính còn lời cấm sửa test trong prompt chỉ là tín hiệu phụ.
- Mỗi lần gọi agent ghi đầu ra JSON xuống file và đọc dòng kết quả cuối để lấy token usage, thời gian tường và mã thoát khi chạm `--max-turns`, artifact bằng chứng tải lên ở chế độ luôn chạy kể cả khi job bị hủy, và concurrency theo số issue hủy lượt cũ thay vì xếp hàng.
- Bước dựng khung đã xong tới code: máy trạng thái trong `tools/factory` có ba pha `build`, `verify` và `open-pr` cùng một lệnh `blueprint --phase`, executor thật tự mint GitHub App token ngay trước lúc đẩy nhánh và mở PR, và workflow gồm ba job nối tiếp tại `.github/workflows/blueprint.yml`, tất cả có test xanh ở máy nhà.
- Thẻ thử của [thí nghiệm issue không giao diện](experiments/headless-issue-run.md) hiện viết theo VPS và không đẩy nhánh hay mở PR, nên phải viết lại theo blueprint trước khi chạy.
- Lượt chạy thử đầu là một issue thật mới nhỏ, rõ phạm vi, chạy một lượt blueprint trọn luồng tới PR, và token usage, thời gian, phút người của lượt đó là mốc hiệu chỉnh ngân sách ban đầu thay vì khóa một con số `--max-turns` trước khi có số.
- Lượt thử đầu tính là đúng khi verify PASS trên đúng SHA của PR, PR mở đúng chuẩn base và head, không sửa file cấm, không người can thiệp giữa chừng và số đo được ghi đủ, còn CI đỏ trên PR chỉ ghi nhận thành sự cố làm mốc cho vòng sửa CI sau chứ không làm trượt thẻ thử của khung tối thiểu.
- Ngân sách khởi điểm của lượt đầu là trần thoáng 100 turns và hạn tường 90 phút cho mỗi lần gọi agent, tối đa hai lần gọi cho một issue, rồi hạ trần theo p95 của token usage và thời gian đã ghi.
- Issue cho lượt thử đầu do người vận hành viết tay theo mẫu issue sẵn có, nhỏ và rõ phạm vi, rồi tự gắn nhãn `blueprint`, để lượt thử chỉ đo khung blueprint chứ không lẫn chất lượng chia issue của Chief.
- Việc dựng bộ việc đóng băng rồi đo mốc Builder v0.3 bị dừng theo quyết định nhảy thẳng, và bộ việc đóng băng được dựng sau khi blueprint chạy được lượt đầu.
- Việc oracle giữ nguyên ý chờ mốc để so, và mốc nay là lượt chạy blueprint đầu, còn khóa phần kiểm bằng `deny` rule trong cấu hình blueprint là việc cài đặt của ADR-001 chứ không phải spike oracle đầy đủ.
- Tiêu chí xong về mốc đo của cấu hình Builder v0.3 bị ADR-001 thay thế và không dùng để kết luận vòng này.
- Grill ngày 2026-12-12 mở [v0.5](../v0.5/plan.md) cho MVP dựng lại và [ADR-002](../../decisions/adr-002-rebuild-factory-for-mvp.md) đã chấp nhận thu hẹp ADR-001, phần còn lại của vòng này chuyển sang v0.5.

## Câu hỏi

- Q-001 (đo factory): câu chính của vòng; cần một runner chạy bằng lệnh và một bộ việc đóng băng để mọi thay đổi sau có mốc so.
- Q-002 (oracle nghiệm thu): mở sau khi có mốc, vì oracle mới phải được đo trên cùng bộ việc.
- Q-003 (kiến trúc điều phối): chỉ chuẩn bị ở vòng này; thí nghiệm đầu trả lời phần "issue có đủ rõ để agent làm một mình không", ADR đề xuất viết sau thẻ học.

Thứ tự theo mức chưa biết: thí nghiệm đầu có thể đổi cả kế hoạch, vì nếu agent không làm xong issue cũ khi không có chat thì việc ưu tiên chuyển sang khâu chia issue và viết spec.

## Biến kiểm soát

- Máy: VPS cố định 2 vCPU, 8 GB RAM như v0.3; các lượt chạy tuần tự, không song song, để không tranh CPU.
- Model của Builder: `deepseek/deepseek-v4.1-flash` như v0.3; đổi engine CLI để chạy không giao diện là một biến được ghi rõ trong thẻ thử.
- Cỡ việc: issue thật của game `paper-kite`, chạy lại từ đúng commit trước khi PR của issue đó được gộp.
- Mọi con số do lệnh sinh ra; số tính tay ghi rõ là tính tay.

## Tiêu chí ghi sự cố

Mỗi điều dưới đây là một mục trong `logs/incidents.md` của vòng:

- người phải can thiệp vào một lượt chạy đang diễn ra;
- một lượt chạy quá 90 phút hoặc để lại tiến trình sau khi kết thúc;
- agent sửa test, wrapper contract hoặc file ngoài `games/<slug>/`;
- phải sửa công cụ giữa một loạt chạy;
- một lượt báo đạt nhưng người kiểm thấy lỗi đã biết vẫn còn.

## Việc trong vòng

Việc xếp theo thứ tự làm; trạng thái là Lên dốc khi còn đang tìm cách làm, Xuống dốc khi chỉ còn làm theo cách đã rõ, Xong.

| Việc                                                                                                                                                              | Câu hỏi      | Trạng thái |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------ | ---------- |
| [Thí nghiệm issue không giao diện](experiments/headless-issue-run.md): chạy lại 3 issue `paper-kite` từ commit gốc, mỗi issue 3 lần, rồi viết thẻ học             | Q-001, Q-003 | Lên dốc    |
| Spike dựng bộ việc đóng băng cho factory làm game: chọn việc, chấm đạt bằng gì, bao nhiêu lần chạy; viết ADR đề xuất; hạn 3 giờ                                   | Q-001        | Lên dốc    |
| Dựng runner trong `pnpm factory` và bộ việc 5 đến 10 việc từ lỗi thật của v0.1 đến v0.3; chạy mốc với cấu hình Builder của v0.3                                   | Q-001        | Lên dốc    |
| Spike oracle nghiệm thu cho game canvas: ai viết phần kiểm, khóa thế nào, kiểm trạng thái ra sao; viết ADR đề xuất; hạn 3 giờ                                     | Q-002        | Lên dốc    |
| Thí nghiệm oracle trên bộ việc: phần kiểm viết trước và chỉ đọc, so với Builder tự viết test                                                                      | Q-002        | Lên dốc    |
| ADR đề xuất kiến trúc điều phối, dựa trên thẻ học của thí nghiệm đầu và [lượt quét rộng](../../raw/how-teams-build-coding-agent-systems.md#đối-chiếu-với-factory) | Q-003        | Lên dốc    |

Mốc của việc thứ ba chỉ đo khâu Builder làm một issue tới `verify`, không đo cả luồng chat; so cả luồng một game để sang vòng sau, khi runner đã thay được chat.

## Ngoài phạm vi

- Gỡ MausBot hay `tick` khỏi VPS; vòng này chỉ viết ADR đề xuất.
- Đổi model của bất kỳ vai nào.
- Chạy trọn một game mới.
- Sửa `packages/` hay `templates/game-shell/`, trừ khi runner cần và có task riêng.
- Kênh, creator và mọi yêu cầu sản phẩm.

## Phạm vi co giãn

Nếu thiếu giờ, cắt thí nghiệm oracle trước, rồi giữ bộ việc ở 5 việc thay vì 10.
Luôn giữ thí nghiệm đầu và mốc đo, vì các câu hỏi sau cần chúng.
Nếu thí nghiệm đầu cho thấy agent không làm xong issue cũ khi không có người, dừng việc thứ hai trở đi và mở câu hỏi mới về cách chia issue.

## Xong khi

- Thí nghiệm đầu có thẻ học với số đo của đủ 9 lượt chạy, kể cả khi kết quả không đạt.
- Một lệnh `pnpm factory` chạy được bộ việc đóng băng và in số đo, có test.
- Có mốc đo của cấu hình Builder v0.3 trên bộ việc đó.
- `answers.md` có ý mới cho Q-001, Q-002 và Q-003, mỗi ý dựa trên ít nhất hai phát hiện.
- ADR đề xuất cho bộ việc, oracle và điều phối được người vận hành duyệt hoặc bác.
- `review.md` ghi quyết định đã đổi và việc chuyển sang v0.5.
