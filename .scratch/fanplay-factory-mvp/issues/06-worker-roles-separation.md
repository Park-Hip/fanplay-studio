# Vai và tách nhiệm vụ

Type: grilling
Status: resolved
Blocked by: 05

## Question

Ba vai Chief, Builder, Reviewer có thật sự bắt được lỗi mà một agent tự làm tự chấm bỏ sót không, bằng chứng nào phân xử, và vai nào bỏ được nếu có?

## Answer

Giữ đủ ba vai theo stage cho MVP gồm Chief soạn BRIEF và checklist nghiệm thu, Builder hiện thực, và Reviewer review độc lập.
Reviewer dùng model khác họ với Builder và chỉ nhận PR, diff, bằng chứng verify và checklist AC trong ngữ cảnh sạch, không đọc hội thoại lúc build.
Bằng chứng archive gồm Reviewer bắt năm dòng sự cố mà Builder tự kiểm bỏ sót, trong đó có ba lỗi hành vi lọt qua CI xanh ở v0.2 S7, v0.3 S1 và v0.3 S3.
Phần điều phối cơ học của Chief đã có đủ bằng chứng để bỏ và archive v0.3 cho thấy phần này đã được thay bằng tick tất định, còn phần planning còn lại chưa đủ bằng chứng để gộp vào Builder.
Vai Reviewer chưa đủ bằng chứng để bỏ lâu dài vì đường thay thế bằng người chơi thử chưa từng được đo, và cũng chưa đủ bằng chứng để khẳng định giữ vĩnh viễn vì chưa có đối chứng trên cùng commit.
Phân xử tiếp theo là bộ việc đóng băng lấy từ lỗi archive gồm xóa test, sai chuỗi số bước, HUD che diều và hitbox lớn hơn hình vẽ, chạy cùng commit và cùng model chỉ đổi cấu hình vai, đo lỗi lọt, phút người và token theo vai.
Chi tiết bảng archive theo vai phát hiện và năm góc bằng chứng ngoài nằm ở [worker-roles-separation.md](../../../factory/raw/worker-roles-separation.md).
