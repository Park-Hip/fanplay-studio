# Secret cho blueprint trên GitHub Actions

Ngày: 2026-12-12. Trạng thái: script wizard đã sẵn sàng, người vận hành chưa chạy.

## Cách chạy

Chạy wizard từ thư mục gốc repo bằng Git Bash:

```sh
bash factory/runbooks/setup-blueprint-secrets.sh
```

Wizard đi qua năm stage gồm đăng ký GitHub App, lưu Client ID và private key, cài app vào repo, tạo API key Command Code và kiểm chứng cuối.
Chạy lại wizard là an toàn, các giá trị công khai đã lưu được giữ bằng phím Enter và secret được đặt lại từ đầu.

## Giá trị được tạo

| Tên                    | Loại           | Nơi lưu                                                    | Cho bước nào dùng                                           |
| ---------------------- | -------------- | ---------------------------------------------------------- | ----------------------------------------------------------- |
| `APP_CLIENT_ID`        | Biến công khai | GitHub variable của repo, thêm một bản trong `.env` cục bộ | Đầu vào `client-id` của `actions/create-github-app-token`   |
| `APP_SLUG`             | Biến công khai | GitHub variable của repo, thêm một bản trong `.env` cục bộ | Danh tính bot khi ký commit do workflow tạo                 |
| `APP_PRIVATE_KEY`      | Bí mật         | GitHub secret của repo                                     | Đầu vào `private-key` của `actions/create-github-app-token` |
| `COMMAND_CODE_API_KEY` | Bí mật         | GitHub secret của repo                                     | Đăng nhập Command Code CLI headless trong job agent         |

Cả hai secret không được ghi vào `.env` cục bộ và không được commit dưới dạng file trong repo.
Chỉ slug của app và Client ID được wizard ghi vào `.env` cục bộ để nhớ giữa các lần chạy lại.

## Kiểm tra nhanh không lộ giá trị

```sh
gh secret list
gh variable list
```

Việc app đã cài lên repo được kiểm tra bằng mắt ở trang <https://github.com/settings/installations>, vì các endpoint installation của GitHub chỉ chấp nhận token được ủy quyền bởi chính app.

## Xoay khóa

Private key của GitHub App xoay bằng cách tạo key mới ở trang app, đặt lại secret `APP_PRIVATE_KEY` bằng file mới rồi xóa key cũ ở trang app.
API key Command Code xoay bằng cách tạo key mới trong Studio, đặt lại secret `COMMAND_CODE_API_KEY` rồi thu hồi key cũ.
