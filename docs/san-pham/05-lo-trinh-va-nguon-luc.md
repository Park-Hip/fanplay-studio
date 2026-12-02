# Lộ trình, nguồn lực và chi phí

## Lộ trình 12 tháng

```mermaid
gantt
    title Lộ trình 12 tháng dự kiến, bắt đầu 07/12/2026
    dateFormat YYYY-MM-DD
    axisFormat %m/%Y
    section Phase 0
    Xin quyền phát hành Playables          :p0a, 2026-12-07, 6w
    Phỏng vấn 20 creator, chốt 5 pilot     :p0b, 2026-12-07, 5w
    Spike Channel DNA và prompt-to-game    :p0c, 2026-12-14, 4w
    2 Playable mẫu làm tay có AI hỗ trợ    :p0d, 2026-12-14, 5w
    Gate 0                                 :milestone, g0, 2027-01-18, 0d
    section Phase 1
    Genre kit và Playables wrapper         :p1a, 2027-01-18, 8w
    Channel DNA v1 và Concept Engine v1    :p1b, 2027-01-18, 7w
    Nghỉ Tết Nguyên đán dự kiến            :tet, 2027-02-04, 9d
    AI Builder v1 chat-to-edit             :p1c, 2027-02-15, 8w
    QA tự động v1                          :p1d, 2027-03-01, 7w
    Pilot 5-10 creator, nộp 10 game        :p1e, 2027-03-22, 6w
    Gate 1                                 :milestone, g1, 2027-05-03, 0d
    section Phase 2
    OAuth Analytics sau API audit          :p2a, 2027-05-03, 8w
    Creator portal tự phục vụ              :p2b, 2027-05-03, 10w
    Live-ops theo lịch video của creator   :p2c, 2027-06-01, 10w
    Beta 30-50 creator                     :p2d, 2027-06-14, 11w
    Gate 2                                 :milestone, g2, 2027-08-30, 0d
    section Phase 3
    Mở rộng creator Việt Nam               :p3a, 2027-09-06, 8w
    Mở rộng SEA và Partner API             :p3b, 2027-10-04, 12w
```

## Phase 0: Kiểm chứng (07/12/2026 – 15/01/2027, 6 tuần)

Trả lời ba câu hỏi: có đường phát hành không, creator có muốn và có sẵn sàng chi trả không, và pipeline AI có làm ra game đạt chuẩn trong thời gian hợp lý không.

- Nộp Playables interest form bằng pháp nhân Gamota; tìm kết nối với YouTube và Google tại Việt Nam để có Partner Manager.
- Lập danh sách 40 creator (100K+ sub, không made-for-kids, khán giả 13+), phỏng vấn 20, ký thư cam kết pilot với 5.
- Làm 2 Playable mẫu "bằng tay có AI hỗ trợ" cho 2 kiểu kênh; chạy Test Suite chính thức; đo thời gian và chi phí.
- Spike Channel DNA trên 10 kênh, chỉ dùng dữ liệu công khai và Gemini; creator chấm độ đúng.
- Spike prompt-to-game với 2 genre kit và Playables Kit.
- Pháp lý: mẫu hợp đồng cấp phép với creator (tên, hình ảnh, giọng nói, mascot, nhạc), chính sách dữ liệu, rà soát Luật Trí tuệ nhân tạo và Luật Bảo vệ dữ liệu cá nhân của Việt Nam.

**Gate 0 (18/01/2027):** tiêu chí ở [mục tiêu theo cổng](02-muc-tieu-va-nguoi-dung.md#mục-tiêu-theo-cổng).
Nếu không có đường phát hành, dừng hoặc chuyển hướng "web-first": vẫn làm game cho creator nhưng phát hành trên web và mini app, chờ YouTube mở rộng.

## Phase 1: MVP và pilot (18/01 – 30/04/2027, 15 tuần, gồm nghỉ Tết)

- **Phạm vi sản phẩm:** Channel DNA v1, Concept Engine v1, 5 genre kit và Playables Kit, AI Builder v1 (chat để sửa, preview), QA tự động v1, console nội bộ, cổng creator tối giản (gửi brief, chọn concept, góp ý, duyệt bản cuối).
- **Pilot:** 5–10 creator, nộp ít nhất 10 game.
- **Gate 1 (03/05/2027):** tiêu chí ở mục tiêu theo cổng; ngưỡng chỉ số chơi lấy từ 2 game mẫu của Phase 0.

## Phase 2: Beta đóng (05 – 08/2027)

- Cổng creator tự phục vụ, có designer hỗ trợ.
- OAuth YouTube Analytics sau khi qua API Compliance Audit; nộp đơn chương trình derived metrics nếu cần.
- Live-ops theo lịch video của creator; gói trả phí; mở rộng lên 30–50 creator.

## Phase 3: Mở rộng (quý 4/2027)

- Mở rộng tập creator Việt Nam; thử 1–2 thị trường Đông Nam Á có Playables như Thái Lan, Philippines.
- Partner API cho MCN và agency; game tài trợ bởi nhãn hàng nếu chính sách cho phép.

## Đội ngũ

Ưu tiên điều chuyển từ các đội game và HTML5 hiện có; chỉ tuyển ngoài cho vị trí AI engineer nếu nội bộ thiếu.

| Vai trò                    | Phase 0                      | Phase 1                       | Trách nhiệm                                          |
| -------------------------- | ---------------------------- | ----------------------------- | ---------------------------------------------------- |
| Product lead (owner)       | 1                            | 1                             | Chịu trách nhiệm các gate, quan hệ với YouTube       |
| Game designer              | 1                            | 2                             | Concept, genre kit, duyệt chất lượng và tính độc bản |
| AI engineer                | 1                            | 2                             | Agent, Channel DNA, model router                     |
| HTML5 game engineer        | 1                            | 2                             | Runtime, Playables Kit, genre kit, build pipeline    |
| Fullstack engineer         | 0                            | 1                             | Console nội bộ, cổng creator                         |
| 2D artist hoặc tech artist | 0,5                          | 1                             | Style guide, kiểm soát asset AI                      |
| QA                         | 0                            | 1                             | Test Suite, kiểm thử trên thiết bị thật              |
| Creator partnership, BD    | 1                            | 1                             | Tuyển creator, hợp đồng, đầu mối với YouTube         |
| Pháp lý                    | Theo vụ việc                 | Theo vụ việc                  | Hợp đồng cấp phép, chính sách dữ liệu                |
| **Tổng**                   | **khoảng 5,5 người, 7–9 MM** | **khoảng 11 người, 33–38 MM** | MM = man-month; quy đổi tiền theo đơn giá nội bộ     |

## Chi phí ngoài nhân sự (ước tính)

| Hạng mục                                   | Phase 0 (USD)          | Phase 1 (USD)           | Ghi chú                                       |
| ------------------------------------------ | ---------------------- | ----------------------- | --------------------------------------------- |
| API AI (LLM, ảnh, nhạc, video)             | 1.500–3.000            | 5.000–12.000            | Gồm cả thử nghiệm; giá model thay đổi nhanh   |
| Hạ tầng cloud (sandbox, storage, CDN)      | 300–800                | 1.500–3.000             |                                               |
| Công cụ AI cho đội ngũ                     | 500–1.000              | 1.500–3.000             | Coding agent, công cụ thiết kế                |
| Thiết bị test Android và iOS cấu hình thấp | 1.000–2.000            | 0                       | Mua một lần                                   |
| Ưu đãi cho creator pilot                   | 0                      | Chốt ở Gate 0           | Miễn phí sản xuất, quà hoặc chia sẻ doanh thu |
| **Tổng**                                   | **khoảng 3.300–6.800** | **khoảng 8.000–18.000** | Chưa gồm phí pháp lý theo báo giá             |

## Chi phí AI trên mỗi game

Ước tính theo bảng giá API công khai tại 11/2026, cần đo lại trong Phase 0.
Chi phí lớn nhất vẫn là thời gian của designer, mục tiêu tối đa 5 ngày công mỗi game.

| Bước                | Cách tính                                                                                                                  | Ước tính (USD)   |
| ------------------- | -------------------------------------------------------------------------------------------------------------------------- | ---------------- |
| Phân tích kênh      | Gemini xem 15–20 video, mỗi video khoảng 10 phút, độ phân giải thấp (khoảng 130 token/giây gồm audio): 1,2–1,6 triệu token | 0,5–3            |
| Concept và thiết kế | 0,2–0,5 triệu token                                                                                                        | dưới 2           |
| Code agent          | Build lần đầu và 10–20 vòng chỉnh sửa: 2–6 triệu token                                                                     | 5–30             |
| Asset               | 40–80 ảnh, 2–4 bản nhạc, SFX                                                                                               | 2–12             |
| Bot chơi thử        | 0,5–1 triệu token, có ảnh chụp màn hình                                                                                    | 1–5              |
| **Tổng**            | Mục tiêu tại Gate 1: tối đa 50 USD mỗi game                                                                                | **khoảng 10–50** |
