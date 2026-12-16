# Lộ trình Fanplay Studio

Ngày cập nhật: 2026-12-16.
Trạng thái: mốc ba ngày theo chuẩn GCA đã đóng bằng lượt nghiệm thu PASS ngày 16/12/2026.
Mốc tiếp theo trong tài liệu này là đề xuất, chờ người vận hành chốt phạm vi và thời hạn.

## Mốc đã đóng: một lượt puzzle trọn luồng trên Actions

Trong ba ngày, dự án dùng quy trình sản xuất của GCA làm chuẩn để hoàn thiện một lượt làm puzzle từ ý tưởng tới bản chơi thử.
Fanplay điều phối các bước và dùng các cổng Playables của mình để duyệt đúng bản đã kiểm.
Màn chơi chính có ảnh mẫu và ít nhất một tài nguyên hình ảnh dựa trên mẫu, được game sử dụng thực tế.

| Ngày | Mốc triển khai                                                                                                                                          | Kết quả                                                                                                                                  |
| ---- | ------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| 1    | Chốt đầu ra giữa các công đoạn, thử Cloudflare Workers Free trước giữa ngày, chọn cách dựng ảnh tại chỗ nếu cần và chia việc cho ba subagent song song. | Đạt: hợp đồng đầu ra giữa design, công đoạn ảnh, implement, verify và critic đã chốt, kèm workflow `asset-smoke` riêng cho bước tạo ảnh. |
| 2    | Ghép các phần, kiểm cổng khi thiếu tài nguyên và chạy `pnpm check`.                                                                                     | Đạt: vòng sửa đi theo chủ artifact, cổng từ chối bằng chứng cũ không khớp bản build, `pnpm check` xanh ở các mốc tích hợp.               |
| 3    | Chạy workflow `Idea` trên nhánh triển khai, xử lý lỗi của lượt thật và xác nhận link Pages chơi được.                                                   | Đạt ngày 16/12/2026: lượt nghiệm thu PASS và bản chơi thử đã lên Pages.                                                                  |

Phiên bản này được coi là hoàn thành khi **một brief puzzle mới đi trọn luồng trên GitHub Actions và ra link Pages chơi được**.
Người vận hành chỉ đưa ý tưởng và mở link.
Bằng chứng nghiệm thu gồm ảnh mẫu, tài nguyên game đã dùng, ảnh chơi thật và báo cáo verify của đúng bản đã đăng.

[Các ticket triển khai](https://github.com/Park-Hip/fanplay-studio/issues?q=is%3Aissue%20GCA) và [quyết định dùng GCA làm chuẩn](adr/0001-gca-as-production-reference.md).

## Bằng chứng nghiệm thu ngày 16/12/2026

- Idea run [49701110941](https://github.com/Park-Hip/fanplay-studio/actions/runs/49701110941) trên nhánh `feat/gca-adoption` chạy từ đầu tới cuối trên GitHub Actions trong 13 phút 12 giây và kết thúc thành công.
- Brief [#151 Garden Water Pipes](https://github.com/Park-Hip/fanplay-studio/issues/151) đạt PASS với 6/6 tiêu chí và 0 vòng sửa.
- Critic-agent chấm sẵn sàng cho bàn giao trên đúng bản đã kiểm, với clarity 4/5, rules_match_design 4/5, layout 4/5, feedback 4/5 và polish 3/5.
- PR [#152](https://github.com/Park-Hip/fanplay-studio/pull/152) đã merge game `games/garden-water-pipes` vào `main`, và check `check` trên commit merge `ec04eda` đã xanh.
- Bản chơi thử của game nằm tại https://park-hip.github.io/fanplay-studio/garden-water-pipes/ .
- Ảnh mẫu của màn chính nằm tại `games/garden-water-pipes/art/reference/garden-board.png`.
- Tài nguyên chậu cây do pipeline cắt từ ảnh mẫu và game sử dụng thực tế nằm tại `games/garden-water-pipes/art/crops/plant-pot.png` và `games/garden-water-pipes/public/generated/plant-pot.png`, kèm manifest sinh từ PNG đã giải mã.
- Cả tám ticket GCA 01 tới GCA 08, từ #142 tới #149, đã đóng.

## Chưa chứng minh và giới hạn còn lại

- Tính ổn định lặp lại chưa được chứng minh, vì mới có một lượt PASS trên Actions.
- Tiêu chí cũ của v0.4, gồm ba ý tưởng liên tiếp đi từ MausBot tới bản chơi thử mà không cần gỡ kẹt giữa chừng, chưa đạt.
- Chưa có lượt đối chứng mù với GCA trên cùng một tập ý tưởng cố định.
- Game thời gian thực chưa hỗ trợ được, vì playthrough hiện chỉ chơi được lời giải là chuỗi chạm hữu hạn.
- Công đoạn hình ảnh ở V1 mới có một ảnh mẫu cho màn chính và PNG tĩnh, chưa có video, nhiều concept hay spritesheet.
- Hai lỗi đã ghi nhận trước mốc này vẫn chưa có bằng chứng đóng sổ, gồm monkey test ở khung vuông đôi khi kết thúc với màn hình đen và phiên OpenCode bị ngắt có thể tự chạy tiếp ở nền rồi ghi đè file game.
- Điểm polish 3/5 của lượt nghiệm thu là điểm thấp nhất trong các mục critic và là ứng viên đầu tiên cần cải thiện khi có số liệu lượt lặp lại.

## Mốc tiếp theo đề xuất

1. Chạy thêm hai brief puzzle khác qua workflow `Idea` mà không can thiệp giữa chừng, để đạt ba lượt PASS liên tiếp trên Actions.
2. Tái hiện và đóng sổ hai lỗi còn mở về monkey test khung vuông và phiên agent bị ngắt, kèm issue theo dõi riêng cho từng lỗi nếu còn tái hiện.
3. Mở rộng công đoạn hình ảnh từ một màn chơi chính sang nhiều màn có cùng phong cách, với tài nguyên và ảnh đối chiếu riêng cho từng màn.
4. Dùng các hợp đồng đã ổn định để thêm một thể loại game, bắt đầu từ cách thiết kế và kiểm một ván chơi mới.

Người vận hành sẽ chọn phạm vi và thời hạn của mốc tiếp theo sau mốc ba ngày này.
