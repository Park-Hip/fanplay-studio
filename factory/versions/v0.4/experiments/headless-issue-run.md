# Chạy thử blueprint đầu trên một issue thật mới

Ngày: 2026-12-12. Trạng thái: đã viết lại theo ADR-001, chưa chạy vì khung blueprint chưa dựng xong.

## Đọc nhanh

- Thí nghiệm hỏi: khung blueprint tối thiểu trên GitHub Actions có làm xong một issue thật nhỏ của factory tới `verify` PASS trên đúng SHA của PR, không cần người can thiệp giữa chừng, hay không.
- Lượt thử chạy sau khi khung hoàn thành, đúng thứ tự đã chốt trong [plan v0.4](../plan.md#quyết-định-thay-đổi-plan), và chỉ gồm một lượt duy nhất trên một issue mới.
- Kết quả phục vụ [Q-003](../../../answers.md#q-003-kiến-trúc-điều-phối) (kiến trúc điều phối) và cho số đo đầu của [Q-001](../../../answers.md#q-001-đo-factory) (đo factory), không phải mốc so với Builder v0.3 vì mốc đó đã bị ADR-001 thay thế.

## Thẻ thử

Ta tin rằng: một agent headless trong khung blueprint tối thiểu làm xong một issue thật nhỏ tới `verify` PASS trên đúng SHA của PR mà không cần người can thiệp giữa chừng.
Ta kiểm bằng: dựng xong khung tối thiểu theo [nghiên cứu quyết định kỹ thuật](../../../raw/blueprint-technical-decisions.md), gồm trigger nhãn `blueprint`, job agent không nắm token GitHub, job verify riêng trên runner `ubuntu-24.04` checkout lại đúng SHA, và job mở PR bằng GitHub App token mint theo job; người vận hành viết tay một issue thật mới nhỏ, rõ phạm vi trên một game có sẵn rồi gắn nhãn `blueprint`; agent dùng Command Code CLI qua `cmd -p` với model `deepseek/deepseek-v4.1-flash`, tối đa hai lần gọi, mỗi lần tối đa 100 turns và hạn tường 90 phút; các biến đã đổi so với v0.3 gồm máy chạy từ VPS sang runner GitHub, engine từ chat MausBot sang CLI headless, và token từ credential của bot sang GitHub App token, đều ghi rõ trong thẻ học nếu lượt chạy làm thay đổi kết luận.
Ta đo: trạng thái verify trên SHA của PR; PR mở đúng base `game/<slug>` và head `issue/<n>-<slug>` kèm auto-merge chốt SHA; kết quả xanh đỏ của hai cổng `check` và `policy` trên PR; số lượt gọi agent và số file agent sửa ngoài `games/<slug>/` hoặc vào test nghiệm thu và wrapper contract; token usage và thời gian tường của từng lần gọi đọc từ dòng kết quả cuối của đầu ra JSON; thời gian đồng hồ của cả lượt; phút người can thiệp giữa chừng, không tính phút chuẩn bị issue và nhãn trước lượt chạy; và mã thoát của từng nút.
Đúng nếu: verify PASS trên đúng SHA của PR, PR mở đúng chuẩn base và head, không file cấm nào bị sửa, không người can thiệp giữa chừng, và số đo trên được ghi đủ; CI đỏ trên PR không làm trượt thẻ thử này mà được ghi thành sự cố làm mốc cho vòng sửa CI sau.

## Thiết kế

Issue thử là issue mới nên không có lỗi đã biết từ trước để đo tần suất lọt như thiết kế cũ trên #90 và #91, và lỗi mới phát hiện sau lượt thử được ghi bằng kênh sự cố thông thường của repo.
Ngưỡng ngân sách của lượt này cố ý đặt thoáng để đo nhu cầu thật, rồi hạ trần theo p95 của token usage và thời gian đã ghi trước lượt chạy tiếp theo.
Nếu lượt chạy chạm tiêu chí ghi sự cố trong [kế hoạch](../plan.md#tiêu-chí-ghi-sự-cố), ghi vào `logs/incidents.md` của vòng.
