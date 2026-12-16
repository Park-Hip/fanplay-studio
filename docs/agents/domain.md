# Tài liệu domain

Repo có một bounded context: pipeline làm game Fanplay.
Thuật ngữ nằm tại `GLOSSARY.md`; quyết định kiến trúc nằm tại `docs/adr/`.

## Trước khi khám phá code

Đọc `GLOSSARY.md` và các ADR liên quan đến phần đang làm.
Nếu có `GLOSSARY-MAP.md`, đọc glossary của context liên quan theo bản đồ và kiểm ADR tại `src/<context>/docs/adr/`.
Nếu tài liệu chưa tồn tại, tiếp tục mà không cảnh báo hoặc đề nghị tạo trước.
Skill `domain-modeling` chỉ tạo tài liệu khi một thuật ngữ hoặc quyết định thực sự được chốt.

## Dùng thuật ngữ thống nhất

Dùng tên trong glossary khi đặt tiêu đề issue, đề xuất, giả thuyết hoặc tên test.
Nếu thiếu thuật ngữ, kiểm lại khái niệm trước khi ghi nhận khoảng trống cho `domain-modeling`.
Glossary chỉ định nghĩa thuật ngữ, không chứa spec hoặc chi tiết triển khai.

## Xử lý quyết định

Nêu rõ khi đề xuất mâu thuẫn với ADR đang có, kèm lý do cần xem xét lại.
Chỉ đề nghị ADR khi đủ ba điều kiện: khó đảo ngược, gây ngạc nhiên nếu thiếu bối cảnh, và có đánh đổi giữa những lựa chọn thực sự.
Code và test là nguồn mô tả hành vi; ADR ghi lý do của quyết định.
