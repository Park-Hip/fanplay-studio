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
- [Checklist Playables](engineering/playables-checklist.md): yêu cầu chứng nhận và nơi repo kiểm từng yêu cầu.
- [Tuân thủ dữ liệu](engineering/data-compliance.md): Channel DNA, chính sách YouTube API, quy tắc cho bot.

## Game factory

- [Vòng lặp phiên bản](factory/versions/README.md): mỗi phiên bản ghi gì, lúc nào, theo mẫu nào; danh sách các phiên bản.
  - [Bảng chỉ số](factory/versions/metrics.md): chỉ số chính của mọi phiên bản đặt cạnh nhau, kèm định nghĩa và nguồn.
  - [Sổ luật](factory/versions/rule-ledger.md): luật đang theo dõi, viết ở file nào, chặn bằng gì, và bị vượt ở lần chạy nào.
  - v0.1: [spec](factory/versions/v0.1/plan.md), [case study Tap Dot](factory/versions/v0.1/case-study-tap-dot.md), [phân tích Tap Dot](factory/versions/v0.1/retrospective.md), [báo cáo số liệu](factory/versions/v0.1/report-tap-dot.md), [mốc luật trước v0.1](factory/versions/v0.1/rules-baseline.md) (đã lỗi thời, chỉ để tra lịch sử).
  - v0.2: [kế hoạch](factory/versions/v0.2/plan.md), [nhật ký Color Slide](factory/versions/v0.2/intervention-log.md).
- [Vận hành](factory/operations.md): cách đội bot làm game, theo phương pháp của Lauren Tan.
- [Cài MausBot](factory/mausbot-setup.md): cài đặt, tạo bot, nhóm chat, chạy thử.
- [Chạy L0](factory/run-l0.md): checklist cho lần người tự điều phối một game, kèm mẫu nhật ký can thiệp và báo cáo đo.
- [Chính sách `@quarantine` và bộ eval cổng kiểm tra](factory/quarantine.md): quy tắc cách ly test chập chờn tối đa 7 ngày và bộ kiểm thử hồi quy 4 ca cho `lint`, `pr-check`, `merge-pr`.
- Charter của bot: [`bots/`](../bots/README.md).
- Quy trình lặp lại: [`skills/`](../skills/README.md).

## Nghiên cứu

- [Từ tự điều phối agent đến game factory tự động](research/automated-factory/README.md): thang L0-L4, bài học từ software factory, đối thủ, kiểm chứng và công cụ.

## Khác

- [Nguồn tham khảo](references.md)
