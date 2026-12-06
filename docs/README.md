# Tài liệu Fanplay Studio

## Sản phẩm

Đề xuất "Creator tool for YouTube Playable Games", chia theo chủ đề.

1. [Tổng quan](product/01-overview.md): đề xuất trong 1 phút, bối cảnh Playables, đối thủ, khoảng trống cho Gamota.
2. [Mục tiêu và người dùng](product/02-goals-and-users.md): các cổng go/no-go, phạm vi, chân dung người dùng, quy mô thị trường.
3. [Giải pháp](product/03-solution.md): định vị, luồng end-to-end, năm module.
4. [Phương án và kinh doanh](product/04-options-and-business-model.md): so sánh bốn phương án, mô hình doanh thu.
5. [Lộ trình và nguồn lực](product/05-roadmap-and-resources.md): các phase, đội ngũ, chi phí.
6. [Đo lường và rủi ro](product/06-metrics-and-risks.md)
7. [Quyết định và bước tiếp](product/07-decisions-and-next-steps.md)

## Kỹ thuật

- [Kiến trúc](engineering/architecture.md): kiến trúc đề xuất và những gì repo đã có.
- [Quyết định kiến trúc (ADR)](engineering/adr/README.md): kiến trúc nền của factory R&D và các quyết định đã chốt cho `v0.3`.
- [Checklist Playables](engineering/playables-checklist.md): yêu cầu chứng nhận và nơi repo kiểm từng yêu cầu.
- [Tuân thủ dữ liệu](engineering/data-compliance.md): Channel DNA, chính sách YouTube API, quy tắc cho bot.

## Game factory

> Factory là dự án R&D, độc lập với các cổng Gate 0-2 và tài liệu ở mục [Sản phẩm](#sản-phẩm).
> Chỉ số của factory không dùng để đánh giá cổng nào, và tiêu chí của cổng không phải tiêu chí nghiệm thu của factory.

- [Vòng lặp phiên bản](factory/versions/README.md): mỗi phiên bản ghi gì, lúc nào, theo mẫu nào; danh sách các phiên bản.
  - [Bảng chỉ số](factory/versions/metrics.md): chỉ số chính của mọi phiên bản đặt cạnh nhau, kèm định nghĩa và nguồn.
  - [Sổ luật](factory/versions/rule-ledger.md): luật đang theo dõi, viết ở file nào, chặn bằng gì, và bị vượt ở lần chạy nào.
  - v0.1: [spec](factory/versions/v0.1/plan.md), [case study Tap Dot](factory/versions/v0.1/case-study-tap-dot.md), [phân tích Tap Dot](factory/versions/v0.1/analysis.md), [báo cáo số liệu](factory/versions/v0.1/report-tap-dot.md).
  - v0.2: [kế hoạch](factory/versions/v0.2/plan.md), [báo cáo số liệu](factory/versions/v0.2/report-color-slide.md), [phân tích Color Slide](factory/versions/v0.2/analysis.md).
  - v0.3: [kế hoạch](factory/versions/v0.3/plan.md).
- [Vận hành](factory/operations.md): cách đội bot làm game, theo phương pháp của Lauren Tan.
- [Cài MausBot](factory/mausbot-setup.md): cài đặt, tạo bot, nhóm chat, chạy thử.
- [Chính sách `@quarantine` và bộ eval cổng kiểm tra](factory/quarantine.md): quy tắc cách ly test chập chờn tối đa 7 ngày và bộ kiểm thử hồi quy 4 ca cho `lint`, `pr-check`, `merge-pr`.
- Charter của bot: [`bots/`](../bots/README.md).
- Quy trình lặp lại: [`skills/`](../skills/README.md).

## Nghiên cứu

- [Từ tự điều phối agent đến game factory tự động](research/automated-factory/README.md): thang L0-L4, bài học từ software factory, đối thủ, kiểm chứng và công cụ.

## Khác

- [Nguồn tham khảo](references.md)
