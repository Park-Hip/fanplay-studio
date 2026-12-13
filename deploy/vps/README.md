# Factory webhook trên VPS

VPS hiện chỉ chạy MausBot cho Chief of Staff và dịch vụ webhook của factory.
MausBot là cửa giao tiếp duy nhất của người vận hành theo [ADR-010](../../factory/decisions/adr-010-mausbot-front-door.md).
Dịch vụ này nhận sự kiện GitHub rồi chạy Planner và Reviewer từng việc một như [kế hoạch v0.4](../../factory/versions/v0.4/plan.md) mô tả.
Mọi trạng thái của factory nằm trên GitHub nên dịch vụ không giữ dữ liệu nào không dựng lại được từ GitHub.
Dịch vụ chỉ nghe trên `127.0.0.1:8810`.
Caddy đứng sau Tailscale Funnel trên một cổng loopback và chuyển tiếp riêng đường `/factory/*` tới dịch vụ.
Mọi đường khác trên cổng đó đều trả 404.

## File môi trường

Tạo file `/etc/fanplay-factory/env` với quyền `640`, chủ sở hữu là `root` và nhóm là `factory`.
File chỉ chứa các khóa sau.

```sh
APP_CLIENT_ID=
APP_SLUG=
APP_PRIVATE_KEY=
GITHUB_REPOSITORY=
REVIEWER_GH_TOKEN=
FACTORY_WEBHOOK_SECRET=
```

`APP_CLIENT_ID` và `APP_PRIVATE_KEY` là khóa của GitHub App dùng để đối soát việc đang mở.
`APP_SLUG` là slug của GitHub App và phần mở đầu của tên đăng nhập bot dạng `<slug>[bot]`.
`GITHUB_REPOSITORY` có dạng `owner/repo` của repo factory.
`REVIEWER_GH_TOKEN` là token của tài khoản Reviewer dùng khi duyệt PR.
`FACTORY_WEBHOOK_SECRET` là secret chung của webhook repo và dịch vụ này.

## Đăng nhập Codex

Đăng nhập Codex cho người dùng `factory` trước khi bật dịch vụ.
Thông tin đăng nhập phải nằm trong file dưới thư mục gốc của người dùng `factory` thay vì trong bộ nhớ của một phiên đăng nhập.
Kiểm tra lại bằng cách chạy chính lệnh `codex` dưới người dùng `factory` sau khi đăng nhập.

## Cài dịch vụ

Đặt bản sao của repo tại `/srv/fanplay-factory/repo` nếu đường dẫn này chưa có trên VPS.
Sao chép `deploy/vps/fanplay-factory-webhook.service` vào `/etc/systemd/system/`.
Chạy `sudo systemctl daemon-reload` rồi chạy `sudo systemctl enable --now fanplay-factory-webhook.service`.
Dòng dịch vụ có in chữ `ready` khi cổng loopback đã nghe.

## Ghép Caddy với Tailscale Funnel

Sao chép nội dung của `deploy/vps/funnel-factory.caddy.snippet` vào site `http://:18443` có dòng `bind 127.0.0.1`.
Đặt khối `handle /factory/*` trước khối bắt mọi đường còn lại và trả 404 của site đó.
Nạp lại Caddy sau khi sửa site và kiểm tra đường `/factory/github` từ bên ngoài qua Funnel.

## Webhook của repo

Tạo webhook của repo với payload URL là `https://<funnel-host>/factory/github`.
Đặt kiểu nội dung là JSON.
Đặt secret trùng với `FACTORY_WEBHOOK_SECRET` trong file môi trường.
Chỉ bật hai nhóm sự kiện là "Issues" và "Workflow runs".

## Kiểm tra sức khỏe

Chạy `journalctl -u fanplay-factory-webhook` để xem nhật ký của dịch vụ.
Một lần chạy có một dòng bắt đầu và một dòng kết thúc cho mỗi việc, gồm loại việc, khóa việc, mã thoát và thời gian chạy.
Nhật ký không ghi thân webhook, header hay biến môi trường.
Gửi một webhook `ping` đã ký đúng từ GitHub để xác nhận đường `/factory/github` trả lời `200`.
