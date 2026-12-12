# Câu trả lời theo câu hỏi

Ngày: 2026-12-11. Trạng thái: chưa có câu trả lời, vì danh mục câu hỏi đang trống.

## Đọc nhanh

- File này trả lời từng câu hỏi trong [danh mục](questions.md): trả lời ngắn, đã tìm hiểu gì, rút ra những ý nào và còn mở gì.
- Mỗi ý rút ra dựa trên ít nhất hai phát hiện, và nguồn được gọi bằng tên để người đọc nhận ra.
- Câu trả lời của giai đoạn trước đã bị xóa cùng câu hỏi; phần dưới chỉ còn khung để viết câu trả lời mới.
- Muốn kiểm lại một ý thì bấm vào tên nguồn để tới phát hiện gốc.

## Cách đọc và cách viết

Mỗi câu hỏi là một phần `## Q-NNN`, mở đầu bằng năm dòng:

```markdown
Trả lời: <câu thứ nhất>.
<câu thứ hai, mỗi câu một dòng>.

Trạng thái: <hướng sơ bộ | có hướng, chưa đo | đã đo>; <vì sao>.

Đã tìm hiểu: <các lượt nghiên cứu, lượt chạy và phát hiện, có link>.

Còn mở: <điều chưa trả lời và vòng sẽ trả lời>.

Trong factory: <link tới mục của factory.md, hoặc "chưa vào factory">.
```

Sau năm dòng là các ý rút ra, mỗi ý một mục `###`, mở bằng ý in đậm trong một câu, rồi ít nhất hai dòng phát hiện có link.
Phát hiện là mục nguồn trong `raw/`, thẻ học của thí nghiệm, sự cố trong `logs/incidents.md`, hoặc mục có tiêu đề trong `archive/`.
ADR dẫn căn cứ bằng link tới tên của ý, thay vì chép lại ý đó.
