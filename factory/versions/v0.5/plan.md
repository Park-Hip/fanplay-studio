# Kế hoạch v0.5

Ngày: 2026-12-12. Trạng thái: [ADR-002](../../decisions/adr-002-rebuild-factory-for-mvp.md) đã chấp nhận ngày 2026-12-12 sau lượt grill cùng ngày; điều kiện MVP dưới đây đặt trước khi chạy, chưa đo trên factory.

## Đọc nhanh

- v0.5 dựng lại lớp factory cho MVP thay vì vá tiếp hệ MausBot, `tick` và blueprint đang cùng tồn tại.
- MVP của Fanplay Studio là một game thật nộp Portal thành công do factory làm trọn vòng, cộng một game khác cùng cỡ đi trọn cùng quy trình, theo [ADR-002](../../decisions/adr-002-rebuild-factory-for-mvp.md) đã chấp nhận.
- Không thành phần nào trên đường MVP được mặc định là đúng, kể cả các cổng verify, contract, kit, `readiness` và `pr-policy`.
- Mỗi thành phần có rủi ro lật MVP được rà soát bằng spike có hạn giờ rồi chốt bằng ADR giữ, đổi hay bỏ, trước khi dựa vào nó để tuyên bố MVP đạt.
- Phần còn lại của [v0.4](../v0.4/plan.md) chuyển sang vòng này, khung blueprint đã dựng ở v0.4 chỉ là ứng viên của lớp điều phối mới chứ không phải bằng chứng MVP.

## Quyết định thay đổi plan

- [ADR-002](../../decisions/adr-002-rebuild-factory-for-mvp.md) thu hẹp [ADR-001](../../decisions/adr-001-blueprint-github-actions.md): giữ blueprint tất định làm điều phối, nhưng MausBot còn vai mặt giao tiếp cho planning thay vì bị gỡ khỏi mọi vai trò.
- Chat của MausBot không giữ trạng thái việc và không giao việc build hay review, mọi bàn giao nằm ở GitHub issue, PR và file artifact của run.
- Model hiện tại là ứng viên mặc định cho từng vai gồm Command Code với DeepSeek cho Builder, Codex cho Reviewer và Claude cho Chief, thay model phải qua benchmark theo tranh luận cụ thể rồi ADR.
- Bộ việc đóng băng chỉ dựng khi một tranh luận cần số để phân xử, lấy năm đến mười việc từ lỗi thật trong archive và ghim đúng commit lúc đó.
- Archive ba game v0.1 đến v0.3 là mốc tham khảo về thời gian và token, không chạy lại hệ cũ để dựng mốc trước-sau.
- Tiêu chí nghiệm thu do Chief soạn từ BRIEF thành checklist hành vi quan sát được và mục kiểm bằng mắt, người vận hành duyệt cùng BRIEF.
- Checklist nghiệm thu bị khóa sửa sau duyệt bằng cổng ở `tools/factory`, cùng lớp với contract và `readiness.allow.json`.
- Builder viết `e2e/gameplay.spec.ts` truy vết từng tiêu chí, Reviewer kiểm độ mạnh của assertion, đối chiếu ảnh ba khung và chơi thử.

## Điều kiện hoàn thành MVP

MVP chỉ đạt khi đủ mọi điều kiện cứng sau trên cả hai game mẫu, thiếu một điều là chưa đạt kể cả khi game đã lên sóng.

1. Game đầu là game mới nhỏ do người vận hành chọn, nộp lên Developer Portal được hệ thống tiếp nhận, và game thứ hai khác game đầu cùng cỡ cũng đi trọn quy trình tới nộp Portal được tiếp nhận.
2. Người chỉ chạm ở các gate đã khai báo gồm duyệt BRIEF kèm checklist nghiệm thu, trả lời leo thang quyết định sản phẩm trong planning, duyệt gộp PR phát hành vào `main`, chơi thử gate cuối và nộp Portal.
3. Mọi lần chạm ngoài các gate trên như gỡ kẹt, sửa code hay sửa công cụ giữa lượt đều là sự cố làm lượt đó trượt điều kiện lặp lại, kể cả sự cố đó giúp game ship được.
4. Tổng phút người kể cả ở gate được đo cho từng game và không vượt trần phút người ghi trong thẻ thử của game đó trước khi chạy, trần suy từ thời gian gate trong archive và ghi rõ cách suy.
5. Chi phí token và phút Actions được ghi đủ cho từng game bằng lệnh, trần chi phí cho game thứ hai được chốt từ số đo thật của game đầu trước khi game thứ hai chạy, không đặt trần tiền trước khi có số.
6. Game đạt chuẩn kỹ thuật của cổng hiện hành sau rà soát gồm verify PASS trên đúng SHA, đủ ba khung hình, đủ `en` và `vi` có dấu không tràn không chồng, không lỗi console trong các lượt kiểm.
7. Người vận hành chơi thử bản phát hành và duyệt ở mức chơi được và hiểu cách chơi, quyết định này ghi thành bằng chứng của lượt chứ không suy từ CI xanh.
8. Không có lỗi lọt chặn chơi nào phát hiện sau Reviewer ở cả hai game, gồm không chơi được, không qua được màn, chữ tràn chồng không đọc được hoặc sai lệch chết người ở bất kỳ khung nào.
9. Lỗi nhỏ không chặn chơi được ghi thành sự cố và việc cho vòng sau, không làm trượt MVP nhưng không được giấu.
10. Mỗi thành phần trên đường MVP đã có ADR ở trạng thái đã chấp nhận, hoặc có ghi rõ rủi ro chấp nhận trong vòng này khi ADR chưa xong mà vẫn phải chạy game đầu.
11. Số đo thời gian, chi phí, phút người, số vòng sửa và lỗi lọt của cả hai game đều đọc lại được từ GitHub, artifact và lệnh `report`, không nằm trong trí nhớ chat.

## Câu hỏi

- Q-001 (đo factory): archive ba game là mốc tham khảo, trần chi phí lấy từ game đầu, bộ việc đóng băng chỉ dựng khi tranh luận cần số.
- Q-002 (oracle nghiệm thu): chốt theo hướng Chief soạn checklist, người duyệt, cổng khóa sửa, Builder viết test truy vết và spike rà soát verify trước khi dựa vào.
- Q-003 (kiến trúc điều phối): giữ hướng blueprint của ADR-001, thu hẹp vai trò MausBot thành mặt planning theo ADR-002.

## Biến kiểm soát

- Cỡ việc: hai game mới nhỏ cùng cỡ với nhau, mỗi game một slug và một nhánh `game/<slug>` riêng.
- Model khởi điểm: ứng viên mặc định như quyết định thay đổi plan, đổi model giữa hai game mẫu phải ghi là biến khác và có ADR kèm số đo.
- Máy chạy: GitHub Actions cho các stage của blueprint, VPS chỉ còn chạy mặt planning nếu MausBot còn được dùng trong lúc chuyển.
- Mọi con số do lệnh sinh ra, trần đặt trước cho game thứ hai ghi rõ là suy từ số đo game đầu chứ không phải số đo độc lập.

## Tiêu chí ghi sự cố

Mỗi điều dưới đây là một mục trong `logs/incidents.md` của vòng và làm lượt liên quan bị soi lại theo điều kiện MVP:

- người chạm ngoài các gate đã khai báo;
- phải sửa code, công cụ hay definition giữa một lượt chạy của một game;
- agent sửa checklist nghiệm thu, test hay file bị cổng khóa;
- một lượt báo đạt nhưng người chơi thử thấy lỗi chặn chơi;
- số đo phút người, chi phí hay thời gian không đọc lại được bằng lệnh;
- một cổng được rà soát cho kết quả ngược với giả định đang dùng trong plan.

## Việc trong vòng

Việc xếp theo thứ tự làm, thành phần nào sai sẽ lật MVP được rà soát trước.

| Việc | Câu hỏi | Trạng thái |
| --- | --- | --- |
| [ADR-002](../../decisions/adr-002-rebuild-factory-for-mvp.md) đã được duyệt, đóng phần còn lại của [v0.4](../v0.4/plan.md) sang vòng này và mở các spike theo hàng đợi dưới đây | Q-003 | Lên dốc |
| Spike rà soát verify và `distHash`: thử bản build cũ, SHA lệch, báo cáo giả của agent và dựng lại từ cây sạch, chốt ADR | Q-002 | Lên dốc |
| Dựng checklist nghiệm thu: mẫu tiêu chí hành vi và mục bằng mắt cho game canvas, file riêng trong `games/<slug>/`, cổng khóa sửa, truy vết trong review | Q-002 | Lên dốc |
| Spike rà soát điều phối: đưa workflow blueprint lên nhánh mặc định bằng PR có kiểm soát, chạy một issue thử nhỏ làm kiểm chứng kỹ thuật, rạch quyền MausBot chỉ planning | Q-003 | Lên dốc |
| Spike rà soát các cổng còn lại: contract và monkey, `playables-kit`, `readiness`, `pr-policy`, trùng lặp giữa `check` và `policy`, đóng gói ZIP, mỗi cổng một ADR giữ đổi bỏ | Q-002, Q-003 | Lên dốc |
| Bổ sung đo phút người theo gate và sổ lỗi lọt, dùng mốc tham khảo từ archive ba game | Q-001 | Lên dốc |
| Chọn game đầu, duyệt BRIEF kèm checklist, chạy trọn tới nộp Portal và ghi thẻ học | Q-001, Q-002, Q-003 | Lên dốc |
| Chốt trần chi phí từ số game đầu, chọn game thứ hai khác cùng cỡ và chạy trọn không sửa công cụ giữa lượt | Q-001 | Lên dốc |
| Viết tổng kết MVP đối chiếu từng điều kiện cứng, cập nhật [factory.md](../../factory.md), [questions.md](../../questions.md) và [answers.md](../../answers.md) | Cả ba | Lên dốc |

## Hàng đợi spike rà soát

Bản cũ là nháp cho mọi spike dưới đây.
Code và cổng hiện có chỉ được dùng làm mẫu vật để thử phá, không được dùng lại làm mặc định khi chưa có ADR chấp nhận cho thành phần đó.
Spike nào cần phân xử lựa chọn thay thế bằng số mới dựng bộ việc đóng băng năm đến mười việc từ archive, đúng quyết định grill.
Mức P0 là sai thì tuyên bố MVP vô nghĩa hoặc lệch thành đạt giả.
Mức P1 là sai thì kiến trúc phải làm lại hoặc chi phí và rủi ro vận hành tăng lớn.
Mức P2 là sai thì sửa cục bộ được trong lúc chạy hai game mẫu, vẫn phải rà soát hết trước khi chốt factory ổn định sau MVP.

| Mã | Phần rà soát | Câu hỏi phải bác bỏ được | Phụ thuộc |
| --- | --- | --- | --- |
| S01 · P0 | Checklist nghiệm thu và truy vết | Tiêu chí do Chief soạn, khóa sửa bằng cổng và Builder viết test truy vết có chặn được test yếu tự qua và tiêu chí mơ hồ không? | Không |
| S02 · P0 | Verify, `distHash` và bản dựng lại từ cây sạch | Bản build cũ, SHA lệch giữa các job, ghi nhận giả hay sửa sau commit có lọt qua cổng không? | S01 |
| S03 · P0 | Đo phút người, lỗi lọt và chi phí | Ba số chặn MVP đọc lại được bằng lệnh từ GitHub và artifact với thao tác ghi của người tối thiểu không, hay bị méo vì tự khai sau? | Không |
| S04 · P0 | Điều phối blueprint và vòng đời runner | Job bị hủy giữa chừng, nhánh đổi giữa các job, token hết hạn và definition đổi giữa run có làm mất trạng thái hoặc chạy nhầm bản không? | S03 cho phần so sánh |
| S05 · P0 | Gate người và trạng thái chờ | Gate plan và leo thang chờ người nhiều giờ đến nhiều ngày bằng sự kiện GitHub rồi chạy lại có giữ đúng stage không, hay phải chờ chết trong Actions? | S04 |
| S06 · P1 | Vai và tách nhiệm vụ | Ba vai tách riêng có bắt được lỗi mà một agent tự làm tự chấm bỏ sót không? | S05 |
| S07 · P1 | Credential, quyền và mạng | App token theo job, env lọc của agent, cache và nội dung issue độc hại có đường nào cho agent chạm quyền ghi ngoài nhánh việc không? | S04 |
| S08 · P1 | Mô hình session và ngữ cảnh | Lần gọi một lần không nhớ hội thoại có thua kém vòng sửa nối lại không, và prompt sửa nén tóm tắt verify có làm mất lỗi gốc không? | S04 |
| S09 · P1 | Intake và chia issue | Mẫu BRIEF và giới hạn cỡ issue hiện tại có tạo ra việc một agent làm một mình được không, hay lỗi nằm ở chia việc chứ không ở model? | S01 |
| S10 · P1 | Model và harness từng vai | Ứng viên hiện tại có phải lựa chọn đúng cho từng vai trên việc thật không, và đầu ra máy đọc được của CLI có đáng tin để làm số đo không? | S03 |
| S11 · P1 | Hạ tầng MausBot và VPS cho planning | MausBot chỉ làm mặt planning có thật sự bị chặn giao việc build và review bằng cơ chế không, và nó cần host ở đâu sau khi `tick` mất vai điều phối? | S06 |
| S12 · P2 | Contract E2E và monkey test | Contract đóng băng và monkey có seed bắt được lỗi thật của ba game cũ không, tỉ lệ báo sai và trượt giả là bao nhiêu? | S02 |
| S13 · P2 | `playables-kit` | Lớp bọc kit có cần cho các lời gọi SDK của game MVP không, hay là tầng thừa tăng bề mặt lỗi so với gọi trực tiếp theo chứng nhận? | S09 |
| S14 · P2 | `readiness-check` | Tiêu chí hiện tại khớp với lý do Portal từ chối thật nào, và có tiêu chí tự đặt không căn cứ ngoài nào không? | S17 |
| S15 · P2 | `pr-policy` và các luật trong code | Các luật khóa file, chống yếu test và chống bỏ kiểm bắt đúng vi phạm đã xảy ra bao nhiêu lần, báo sai bao nhiêu lần, và phần trùng giữa `check` với `policy` có bỏ được không? | S01 cho phần khóa checklist |
| S16 · P2 | `game-shell` và gói e2e | Cài mới từ template có tái lập được môi trường sạch không, fake SDK và fixture có che mất lỗi SDK thật nào không? | S12 |
| S17 · P2 | Đóng gói và nộp Portal | ZIP theo `distHash` có qua được khâu kỹ thuật của Portal không, và lỗi nộp lần đầu thường nằm ở bước nào ngoài code game? | S14 |
| S18 · P2 | CLI factory còn lại | Sau S04, các lệnh `tick`, `next`, `report`, `export-log` và `docs-check` có lệnh nào đo sai, che rò rỉ yếu hoặc tốn công hơn giá trị không? | S03, S04 |
| S19 · P2 | Máy kiểm vòng R&D và tài liệu factory | `docs-check`, `questions.md`, `answers.md`, `raw/` và nhịp ADR có bắt được lỗi thật đã xảy ra không, hay đang nhân bản luật ở `AGENTS.md`, `bots/` và `skills/`? | Không |
| S20 · P2 | Luật mặc định cho code game | Các giới hạn như 250 dòng, đổi cấu trúc save và ràng buộc asset có căn cứ chứng nhận không, hay là luật tự đặt gây tốn vòng sửa? | S13 |

## Ngoài phạm vi

- Gỡ hẳn MausBot và VPS, vòng này chỉ thu hẹp vai trò của chúng xuống mặt planning.
- Game lên sóng được YouTube duyệt xong, mốc của MVP là nộp Portal được tiếp nhận.
- Creator cung cấp ý tưởng hay asset, game mẫu do người vận hành chọn.
- Tự động nộp Portal, quyết định không đảo ngược vẫn chờ người.
- Đổi model hàng loạt, mỗi lần đổi phải là một tranh luận có số riêng.
- Đánh giá mức hay để bán hàng của game, MVP chỉ đòi chơi được và hiểu cách chơi.

## Phạm vi co giãn

- Thứ tự rà soát co giãn theo phát hiện, spike nào cho thấy cổng sai lệch lớn được kéo lên trước.
- Bộ việc đóng băng không dựng sẵn, chỉ dựng năm đến mười việc khi một ADR cần số để phân xử.
- Nếu một cổng không kịp rà soát sâu trước game đầu, plan ghi rủi ro chấp nhận và game đầu không được dùng làm bằng chứng cho cổng đó.
- Nếu thời gian thiếu, cắt số cổng rà soát ở mức đọc bằng chứng sẵn có, không cắt hai game mẫu và không cắt đo phút người.

## Xong khi

- Từng điều kiện cứng trong mục điều kiện hoàn thành MVP có bằng chứng hoặc ghi rõ là chưa đạt kèm lý do.
- Mọi ADR trên đường MVP đã được duyệt hoặc ghi rủi ro chấp nhận trong tổng kết vòng.
- Hai game mẫu đều có số đo phút người, thời gian, chi phí và lỗi lọt đọc lại bằng lệnh.
- `review.md` của vòng tuyên bố MVP đạt hay chưa đạt theo từng điều kiện, không tuyên bố gộp chung chung.
- [factory.md](../../factory.md) mô tả đúng factory đang chạy sau vòng, kể cả khi kết luận là chưa đạt MVP.
