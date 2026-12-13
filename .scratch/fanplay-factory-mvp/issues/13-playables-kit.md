# playables-kit

Type: research
Status: resolved
Blocked by: 09

## Question

Yêu cầu chứng nhận Playables chính thức đòi lớp bọc SDK ở mức nào cho các đường vòng đời, lưu, âm thanh và ngôn ngữ mà game MVP cần, và kit hiện tại thừa hay thiếu gì so với mức đó?

## Answer

Phần lõi của kit đã phủ đúng các yêu cầu cứng liên quan gồm máy trạng thái vòng đời chặn trùng, chặn ghi trước khi tải xong, envelope có migrate kèm trần 3 MiB, âm thanh theo YouTube và ngôn ngữ qua getLanguage.
Phần thừa lớn nhất là ads, openVideo và openPlayable cùng một danh sách dài getter và export có 0 file gọi trong 33 file nguồn của hai game và game-shell, trong khi nhóm lõi như vòng đời, save, ngôn ngữ, pause và audio subscribe đều được dùng ở cả ba nơi.
Phần thiếu quan trọng nằm ở bảo đảm xuyên tầng chứ không phải số lượng API, gồm flush khi pause chỉ ghi lệnh đã xếp hàng sẵn, hằng mềm 500 KiB chưa có căn cứ trong tài liệu đã đọc, fallback ngôn ngữ chưa ép về en, và thời điểm gameReady đúng lúc tương tác được vẫn do scene quyết.
Các bảo đảm xuyên tầng đó hiện nằm trong bridge và scene của game-shell nên ADR riêng cho kit phải ghi rõ ranh giới trách nhiệm thay vì tuyên bố kit tự đạt chứng nhận.
Chi tiết bảng API và số đếm nơi dùng nằm ở [playables-kit-audit.md](../../../factory/raw/playables-kit-audit.md).
