# Tài liệu Fanplay Studio

## Sản phẩm

Đề xuất "Creator tool for YouTube Playable Games", chia theo chủ đề.

1. [Tổng quan](san-pham/01-tong-quan.md): đề xuất trong 1 phút, bối cảnh Playables, đối thủ, khoảng trống cho Gamota.
2. [Mục tiêu và người dùng](san-pham/02-muc-tieu-va-nguoi-dung.md): các cổng go/no-go, phạm vi, chân dung người dùng, quy mô thị trường.
3. [Giải pháp](san-pham/03-giai-phap.md): định vị, luồng end-to-end, năm module.
4. [Phương án và kinh doanh](san-pham/04-phuong-an-va-kinh-doanh.md): so sánh bốn phương án, mô hình doanh thu.
5. [Lộ trình và nguồn lực](san-pham/05-lo-trinh-va-nguon-luc.md): các phase, đội ngũ, chi phí.
6. [Đo lường và rủi ro](san-pham/06-do-luong-va-rui-ro.md)
7. [Quyết định và bước tiếp](san-pham/07-quyet-dinh-va-buoc-tiep.md)

## Kỹ thuật

- [Kiến trúc](ky-thuat/kien-truc.md): kiến trúc đề xuất và những gì repo đã có.
- [Checklist Playables](ky-thuat/playables-checklist.md): yêu cầu chứng nhận và nơi repo kiểm từng yêu cầu.
- [Tuân thủ dữ liệu](ky-thuat/tuan-thu-du-lieu.md): Channel DNA, chính sách YouTube API, quy tắc cho bot.

## Game factory

- [Vòng lặp phiên bản](factory/phien-ban/README.md): mỗi phiên bản ghi gì, lúc nào, theo mẫu nào; danh sách các phiên bản.
  - [Bảng chỉ số](factory/phien-ban/chi-so.md): chỉ số chính của mọi phiên bản đặt cạnh nhau, kèm định nghĩa và nguồn.
  - [Sổ luật](factory/phien-ban/so-luat.md): luật nào đã có công cụ chặn, luật nào bị vượt ở lần chạy nào.
  - v0.1: [spec](factory/phien-ban/v0.1/ke-hoach.md), [case study Tap Dot](factory/phien-ban/v0.1/case-study-tap-dot.md), [phân tích Tap Dot](factory/phien-ban/v0.1/hoi-cuu.md), [báo cáo số liệu](factory/phien-ban/v0.1/bao-cao-tap-dot.md).
  - v0.2: [kế hoạch](factory/phien-ban/v0.2/ke-hoach.md), [nhật ký Color Slide](factory/phien-ban/v0.2/nhat-ky.md).
- [Vận hành](factory/van-hanh.md): cách đội bot làm game, theo phương pháp của Lauren Tan.
- [Cài MausBot](factory/mausbot-setup.md): cài đặt, tạo bot, nhóm chat, chạy thử.
- [Chạy L0](factory/chay-l0.md): checklist cho lần người tự điều phối một game, kèm mẫu nhật ký can thiệp và báo cáo đo.
- [Chính sách `@quarantine` và bộ eval cổng kiểm tra](factory/quarantine.md): quy tắc cách ly test chập chờn tối đa 7 ngày và bộ kiểm thử hồi quy 4 ca cho `lint`, `pr-check`, `merge-pr`.
- [Luật viết trước](factory/luat-viet-truoc.md): 100 luật của charter và skill, đánh số làm mốc trước khi làm tay game đầu tiên.
- Charter của bot: [`bots/`](../bots/README.md).
- Quy trình lặp lại: [`skills/`](../skills/README.md).

## Nghiên cứu

- [Từ tự điều phối agent đến game factory tự động](nghien-cuu/factory-tu-dong/README.md): thang L0-L4, bài học từ software factory, đối thủ, kiểm chứng và công cụ.

## Khác

- [Nguồn tham khảo](tham-khao.md)
