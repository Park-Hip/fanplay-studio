# Kế hoạch áp dụng GCA trong ba ngày

**Phạm vi và mốc nghiệm thu đã chốt.**

## Mục tiêu

Phiên bản kế tiếp phải biến một ý tưởng puzzle mới thành bản chơi thử qua GitHub Actions.
Người vận hành đưa ý tưởng và mở link chơi, còn pipeline tự thiết kế, tạo tài nguyên, dựng game, kiểm và bàn giao.
Quy trình theo cách GCA chuyển ảnh mẫu và dữ liệu thiết kế thành đầu vào dùng chung cho các công đoạn phía sau.
Fanplay điều phối lượt và nghiệm thu bản Playables theo [quyết định dùng GCA làm chuẩn](adr/0001-gca-as-production-reference.md).

## Công đoạn và quyền ghi

1. Pipeline tạo khung game từ template Playables.
2. Design-agent viết GDD, spec của puzzle và kế hoạch hình ảnh cho một màn chơi chính.
   Kế hoạch hình ảnh chỉ rõ vùng tham chiếu trong ảnh mẫu, định danh tài nguyên và nơi nó xuất hiện trong game.
3. Pipeline tạo ảnh mẫu và ít nhất một PNG dựa trên vùng tham chiếu.
   Pipeline ghi file và manifest chứa định danh, đường dẫn tương đối, kích thước và hash.
4. Implement-agent đọc thiết kế và manifest rồi viết game sử dụng đúng định danh tài nguyên.
   Pipeline kiểm file được khai báo và tham chiếu cần thiết trước khi build.
5. Playwright kiểm gameplay và hợp đồng Playables ở ba khung hình trên bản build.
   Critic dùng ảnh mẫu và ảnh của lượt verify để kiểm tài nguyên đã xuất hiện và bố cục thể hiện đúng thiết kế.
6. Pipeline chỉ bàn giao bản đã qua kiểm và có `buildDigest` khớp.

Ba phần triển khai có thể giao cho ba subagent song song khi đã thống nhất đầu vào và đầu ra.
Trong một lượt làm game, các công đoạn ghi file chạy lần lượt để mỗi artifact có một người ghi.
Khi cần sửa, pipeline giao lỗi theo chủ của đầu ra và kiểm lại bản build đã đổi.

[GCA mô tả công cụ tạo tài nguyên, đối chiếu ảnh và thu bằng chứng](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/README.md#L86-L154).

## Chọn công cụ ảnh trong ngày một

Ưu tiên thử FLUX.2 Klein 4B trên Cloudflare Workers Free bằng hai lần gọi thật.
Lần đầu tạo ảnh mẫu, lần sau dùng vùng cắt từ mẫu để tạo tài nguyên.
Công cụ của pipeline lấy thông tin xác thực từ GitHub Actions Secrets và chuẩn hóa ảnh nhận được thành PNG.

Nếu đến giữa ngày một API chưa chạy được, chọn cách dựng ảnh mẫu tại chỗ từ bố cục thiết kế rồi cắt PNG để game dùng.
Hai cách dùng chung hợp đồng đầu ra, còn phiên bản này triển khai một cách sau khi thử khả năng truy cập.
Bản game đóng gói tài nguyên cùng build và tải bằng đường dẫn tương đối.

[Cloudflare mô tả cách gửi ảnh tham chiếu](https://developers.cloudflare.com/changelog/post/2026-01-15-flux-2-klein-4b-workers-ai/) và [hạn mức Workers Free](https://developers.cloudflare.com/workers-ai/platform/pricing/).

## Phân công và mốc tích hợp

- Một subagent phụ trách điều phối, quyền ghi, cổng tích hợp và test của pipeline.
- Một subagent phụ trách kế hoạch hình ảnh, prompt và công cụ tạo ảnh cùng manifest.
- Một subagent phụ trách cách game dùng tài nguyên, bằng chứng Playwright và đầu vào của critic.
- Ngày một thống nhất định danh và đầu ra, chọn cách tạo ảnh, rồi triển khai song song trên các phần đã chia.
- Ngày hai ghép các phần, kiểm trường hợp thiếu tài nguyên và chạy `pnpm check`.
- Ngày ba chạy workflow `Idea` trên nhánh triển khai, xử lý lỗi của lượt thật và mở link trên Pages để xác nhận chơi được.

## Nghiệm thu

Dùng một brief mới về puzzle xoay ống dẫn nước tới cây, với ba màn theo phạm vi đang được template hỗ trợ.
Lượt nghiệm thu phải đi từ brief đến link Pages qua Actions mà không cần người vận hành chép ảnh, sửa code hay chạy lại từng công đoạn.
Kết quả gồm ảnh mẫu, tài nguyên game thực sự dùng, ảnh chơi thật và báo cáo verify của đúng bản đã đăng.
Nếu lượt dừng ở một cổng, báo cáo phải chỉ ra công đoạn, nguyên nhân và đầu ra còn thiếu.
