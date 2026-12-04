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

- [Spec v0.1](factory/spec-v0.1.md): prototype factory trên MausBot server ở VPS, chia việc bằng GitHub issue và PR, mentor dùng qua trình duyệt.
- [Vận hành](factory/van-hanh.md): cách đội bot làm game, theo phương pháp của Lauren Tan.
- [Cài MausBot](factory/mausbot-setup.md): cài đặt, tạo bot, nhóm chat, chạy thử.
- [Chạy L0](factory/chay-l0.md): checklist cho lần người tự điều phối một game, kèm mẫu nhật ký can thiệp và báo cáo đo.
- [Case study Tap Dot](factory/case-study-tap-dot.md): lần đầu đội bot đưa một game từ lời đặt hàng tới bản chính, kèm số liệu, chỗ người phải gỡ kẹt và bài học.
- [Phân tích Tap Dot](factory/phan-tich-tap-dot.md): điểm nghẽn, so với best practice, bài học và đợt cập nhật v0.2.
- [Kế hoạch v0.2](factory/ke-hoach-v0.2.md): phạm vi, đối chiếu luật sau v0.1, và kế hoạch 11 issue sẵn sàng mở trên GitHub.
- [Chính sách `@quarantine` và bộ eval cổng kiểm tra](factory/quarantine.md): quy tắc cách ly test chập chờn tối đa 7 ngày và bộ kiểm thử hồi quy 4 ca cho `lint`, `pr-check`, `merge-pr`.
- [Luật viết trước](factory/luat-viet-truoc.md): 100 luật của charter và skill, đánh số làm mốc trước khi làm tay game đầu tiên.
- Charter của bot: [`bots/`](../bots/README.md).
- Quy trình lặp lại: [`skills/`](../skills/README.md).

## Nghiên cứu

- [Từ tự điều phối agent đến game factory tự động](nghien-cuu/factory-tu-dong/README.md): thang L0-L4, bài học từ software factory, đối thủ, kiểm chứng và công cụ.

## Khác

- [Nguồn tham khảo](tham-khao.md)
