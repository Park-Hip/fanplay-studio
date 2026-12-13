# Chốt ADR cho intake và chia issue

Type: grilling
Status: resolved
Blocked by: 09

## Question

Dựa trên findings intake, ADR chốt mẫu BRIEF và thân issue gồm các cột bắt buộc nào, phép đếm cảnh báo số dòng trừ những file nào, phần checklist độ rõ nào máy tự kiểm được còn phần nào do người và Reviewer kiểm, và ngoại lệ cho issue khung chơi đầu được ghi ra sao?

## Answer

Đóng ở dạng đặc tả intake theo brief thay vì thành ADR, vì mẫu BRIEF và thân issue sửa trực tiếp được trong template và skill mà không đổi kiến trúc đã chốt ở ticket Intake và chia issue.
Mẫu BRIEF giữ bảng tiêu chí năm cột rồi thêm ba cột điều kiện đại diện, kết quả quan sát được và bất biến, cộng mục dừng và hỏi người riêng ở cuối BRIEF.
Thân issue bắt buộc đủ phụ thuộc đã phân giải, tiêu chí trích trọn ba cột mới, điều kiện đại diện và trường hợp âm, phạm vi, ngoài phạm vi, bằng chứng test, bất biến phải giữ và dấu hiệu dừng hỏi.
Phép đếm cảnh báo số dòng tính additions cộng deletions chỉ trong games/<slug>/ và trừ pnpm-lock.yaml ở gốc cùng games/<slug>/src/data/**, với khoảng 300 dòng là cảnh báo mềm và hơn gấp đôi kèm lý do ghi rõ.
Máy kiểm cấu trúc và trường trống trong checklist độ rõ, Chief kiểm ngữ nghĩa lúc lập BRIEF và chia issue, người chốt mơ hồ và rủi ro cao, còn Reviewer kiểm kết quả nhìn thấy khớp tiêu chí ở tầng PR.
Issue khung chơi đầu được phép ôm các hành vi nền nhưng bắt liệt kê từng hành vi kèm test riêng và lý do không tách được, và cùng một nhóm lỗi chia việc ở hai game khác nhau thì mở việc sửa mẫu riêng do người vận hành duyệt.
Chi tiết từng quyết định nằm ở [adr-intake-brief.md](../../../factory/raw/adr-intake-brief.md).
