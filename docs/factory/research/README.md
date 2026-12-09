# Nghiên cứu của factory

Thư mục này giữ mọi thứ factory học được từ bên ngoài (bài viết, mã nguồn, paper) và từ chính dữ liệu của mình (log, báo cáo, kiểm toán mã).
Mục tiêu là mỗi practice và mỗi quyết định đều truy ngược được về một phát hiện cụ thể, và mỗi phát hiện truy ngược được về một nguồn có cấp bằng chứng rõ ràng.

## Cấu trúc

```
research/
├── README.md        File này: quy trình, cấp bằng chứng, quy ước mã
├── sources.md       Danh mục nguồn S-NNN
├── questions.md     Câu hỏi mở Q-NNN
└── studies/
    └── YYYY-MM-DD-slug/
        ├── README.md     Câu hỏi, phạm vi, cách làm, kết luận ngắn
        ├── findings.md   Các phát hiện F-NNN
        └── raw/          Đầu vào thô, giữ nguyên như lúc thu thập
```

## Quy trình

1. **Câu hỏi.** Mở một dòng trong [questions.md](questions.md) trước khi nghiên cứu; câu hỏi phải nói rõ quyết định nào đang chờ câu trả lời.
2. **Study.** Tạo `studies/YYYY-MM-DD-slug/` theo ngày bắt đầu; `README.md` ghi câu hỏi (Q-NNN), phạm vi, công cụ và prompt đã dùng.
3. **Nguồn.** Mỗi nguồn được đọc lần đầu thì thêm một dòng vào [sources.md](sources.md); không cấp lại mã cho nguồn đã có.
4. **Phát hiện.** Ghi vào `findings.md` của study, mỗi phát hiện một mục `### F-NNN`, có nguồn, cấp bằng chứng và ý nghĩa với Fanplay.
5. **Practice.** Khi một hoặc nhiều phát hiện gợi ra cách làm, tạo hoặc cập nhật file trong [practices/](../practices/README.md) với trạng thái ban đầu `assess`.
6. **Quyết định.** Chỉ khi chọn làm thật mới viết ADR trong [decisions/](../decisions/README.md); ADR trích practice và phát hiện.
7. **Kiểm chứng.** Kế hoạch phiên bản (`versions/vX.Y/plan.md`) đặt giả thuyết H cho practice; phân tích phiên bản ghi kết quả và cập nhật trạng thái practice, [thành phần](../components/README.md), [sổ luật](../rule-ledger.md) và [chỉ số](../metrics.md).
8. **Đóng câu hỏi.** Ghi study và kết luận vào dòng Q-NNN, đổi trạng thái sang `Đã trả lời`.

## Cấp bằng chứng

Cấp gắn vào từng phát hiện, không gắn vào nguồn, vì cùng một nguồn có thể nói chắc ở chỗ này và chỉ phỏng đoán ở chỗ khác.

| Cấp   | Nghĩa                                                                                                  | Ví dụ                                                     |
| ----- | ------------------------------------------------------------------------------------------------------ | --------------------------------------------------------- |
| **A** | Dữ liệu hoặc mã của chính Fanplay, hoặc mã / đặc tả của bên thứ nhất mà mình đọc trực tiếp             | Log v0.3, `tools/factory/src/`, `ARCHITECTURE.md` của eve |
| **B** | Bài blog, tài liệu hay paper của chính tổ chức làm ra hệ thống, đã đọc bản gốc                         | Bài kỹ thuật của Anthropic, Stripe, OpenAI                |
| **C** | Nguồn thứ cấp, bản tóm tắt của công cụ nghiên cứu, hoặc nguồn gốc mà mình chưa đọc lại để đối chiếu số | Báo cáo TinyFish, con số chỉ thấy qua bài trích dẫn       |

- Một phát hiện cấp C không đủ để một practice lên `adopt`; cần đối chiếu bản gốc hoặc tự đo.
- Con số trích dẫn phải ghi đúng như nguồn, kèm ngày của nguồn; khi nguồn tự mâu thuẫn thì ghi cả hai.

## Quy ước mã

| Mã      | Định nghĩa ở                                      | Ghi chú                                                      |
| ------- | ------------------------------------------------- | ------------------------------------------------------------ |
| `S-NNN` | Một dòng bảng trong [sources.md](sources.md)      | Một mã cho một tài liệu gốc                                  |
| `Q-NNN` | Một dòng bảng trong [questions.md](questions.md)  | Câu hỏi mở hoặc đã trả lời                                   |
| `F-NNN` | Tiêu đề `### F-NNN` trong `studies/*/findings.md` | Đánh số chung cho mọi study, không đánh lại từ đầu mỗi study |
| `P-NNN` | Frontmatter `id` của `practices/p-NNN-*.md`       | Số trong tên file phải khớp `id`                             |

- Mã chỉ cấp tăng dần, không dùng lại khi xoá; phát hiện sai thì giữ mục và ghi `Đã bác bỏ` kèm lý do.
- `pnpm factory docs-check` kiểm: mã nào được nhắc trong `docs/factory/` (trừ `versions/`) đều đã định nghĩa đúng một lần, phát hiện có nguồn và cấp, practice có trạng thái, thành phần và bằng chứng hợp lệ.

## Luật cho `raw/`

- Không sửa tay sau khi thu thập; `docs-check` và Prettier bỏ qua thư mục này.
- Ghi trong `README.md` của study: công cụ đã dùng, prompt hoặc câu hỏi đã gửi, ngày thu thập.
- Repo công khai: trước khi commit, che email, token, IP, đường dẫn máy và tên người vận hành.
- Với nội dung có bản quyền của bên thứ ba, chỉ giữ tóm tắt và trích dẫn ngắn, kèm link gốc trong [sources.md](sources.md).

## Các study

| Study                                                                                 | Ngày       | Câu hỏi             | Kết luận ngắn                                                                                 |
| ------------------------------------------------------------------------------------- | ---------- | ------------------- | --------------------------------------------------------------------------------------------- |
| [Thang tự động hoá](studies/2026-12-02-automation-ladder/README.md)                   | 2026-12-02 | Trước hệ mã Q       | Đi theo thang L0-L4, dựng hạ tầng kiểm chứng trước khi cho bot tự chạy                        |
| [Thực tiễn software factory](studies/2026-12-09-software-factory-practices/README.md) | 2026-12-09 | Q-001 đến Q-008     | Bước tất định xen bước agent, oracle độc lập, cổng tin cậy ngoài tầm agent, giới hạn vòng sửa |
| [Kiểm toán độ tin cậy agent](studies/2026-12-09-agent-reliability-audit/README.md)    | 2026-12-09 | Q-001, Q-002, Q-004 | Mọi lỗi Reviewer bắt ở v0.3 đều nằm trên SHA đã xanh CI; cổng còn chạy từ code của chính PR   |
