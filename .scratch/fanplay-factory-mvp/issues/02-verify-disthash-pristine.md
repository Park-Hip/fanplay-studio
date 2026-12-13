# Verify, distHash và dựng sạch

Type: prototype
Status: resolved
Blocked by: 01

## Question

Prototype tấn công cổng verify bằng bản build cũ, SHA lệch giữa các job, ghi nhận PASS giả và sửa sau commit cho thấy cổng hiện hành bắt được đường nào và lọt đường nào, rồi chốt verify phải dựng sạch ra sao trong ADR?

## Answer

Cổng bắt được sửa source sau verify, sửa dist sau verify, report fast mode, còn verify.lock hoặc status mới nhất chưa PASS, và thiếu report.
Cổng lọt ba đường gồm tự viết report PASS với hash tính lại đúng hiện trạng mà không chạy verify thật, report ghi commit giả không khớp HEAD, và sửa file ngoài thư mục game vì hash không bao quát các đầu vào đó.
Kết luận của prototype là cổng hiện tại chống sửa đổi tình cờ sau PASS chứ chưa chống được kẻ tấn công có quyền ghi cùng thư mục game, nên ADR verify phải chốt mô hình đe dọa, việc đối chiếu commit với HEAD, phạm vi hash và vai trò của cổng server chạy lại trên head SHA.
Chi tiết tám kịch bản kèm bằng chứng dòng code nằm ở [verify-gate-attack.md](../../../factory/raw/verify-gate-attack.md).
