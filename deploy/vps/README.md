# Factory trên VPS

Một VPS chạy MausBot server và đội bot; người dùng (bạn và mentor) mở trình duyệt, không cài gì.
Thiết kế và lý do chọn cách này: [spec v0.1](../../docs/factory/phien-ban/v0.1/ke-hoach.md).

Trạng thái: viết trước khi có VPS; các lệnh MausBot lấy từ tài liệu chính thức nhưng chưa chạy thử.
Chạy xong lần đầu thì sửa file này theo những gì thực sự xảy ra.

## Cần có

- VPS Ubuntu 24.04 x86-64, 4 vCPU, 8 GB RAM, 20 GB đĩa trở lên, có IP công khai.
- Tài khoản Claude (cho Chief và Reviewer) và ChatGPT (cho Builder qua Codex).
- Tài khoản GitHub máy `parkhip-bot`, là collaborator quyền Write trên repo.
- Tài khoản MausBot (đăng nhập bằng mã gửi qua email) cho `serve --tunnel`.

## 1. Cài đặt (khoảng 15 phút)

```sh
ssh root@<ip>
curl -fsSL https://raw.githubusercontent.com/Park-Hip/fanplay-studio/main/deploy/vps/setup.sh -o setup.sh
bash setup.sh
```

Script cài Node 24, pnpm, gh, Caddy, Claude Code, Codex CLI, Chromium cho Playwright; tạo user `factory`; clone repo vào `/srv/fanplay/repo`; tạo ba worktree trong `/srv/fanplay/worktrees`; dựng trang chơi thử có mật khẩu.
Chạy lại an toàn nếu bị ngắt giữa chừng.

## 2. Đăng nhập (khoảng 10 phút, làm tay)

```sh
sudo -iu factory
claude                         # mở link hiện ra trên máy bạn, dán mã lại
codex login --device-auth      # mở link, nhập mã
gh auth login                  # chọn GitHub.com, HTTPS, đăng nhập bằng parkhip-bot
gh auth setup-git
cd /srv/fanplay/repo && pnpm check   # phải xanh
```

## 3. MausBot server

```sh
sudo -iu factory
npx openmausbot serve --tunnel
```

Lệnh in một địa chỉ công khai qua Cloudflare tunnel; không cần mở cổng.
Để chạy nền và tự bật lại khi VPS khởi động lại, tạo service theo tài liệu MausBot ([deploy-vps](https://docs.openmausbot.com/docs/self-hosting/deploy-vps), [networking](https://docs.openmausbot.com/docs/self-hosting/networking)) và nhớ nạp `/etc/profile.d/fanplay.sh` để bot có `FACTORY_PREVIEW_DIR`.
Không bao giờ mở cổng `8799` của harness ra ngoài.

## 4. Ghép nối trình duyệt

```sh
npx openmausbot pair --label "Hiep"
npx openmausbot pair --label "Mentor"
```

Mỗi mã dùng một lần, hết hạn sau 10 phút; gửi riêng cho từng người.
Phiên kéo dài 30 ngày và tự gia hạn khi dùng.

## 5. Tạo đội bot

Làm theo [mausbot-setup.md](../../docs/factory/mausbot-setup.md) từ mục 3, với working folder là `/srv/fanplay/worktrees/chief`, `builder`, `review`.
Bỏ qua mục 2 (worktree và tên tác giả commit đã có).

## Kiểm tra nhanh

| Kiểm                    | Lệnh                                                                                           |
| ----------------------- | ---------------------------------------------------------------------------------------------- |
| Trang chơi thử chạy     | Mở `https://play.<ip-gạch-nối>.sslip.io/`, đăng nhập `fanplay` + mật khẩu                      |
| Mật khẩu trang chơi thử | `sudo cat /root/preview-password.txt`                                                          |
| Bot thấy biến preview   | `sudo -iu factory bash -lc 'echo $FACTORY_PREVIEW_DIR'`                                        |
| Worktree                | `sudo -iu factory git -C /srv/fanplay/repo worktree list`                                      |
| Tên tác giả commit      | `sudo -iu factory git -C /srv/fanplay/worktrees/builder config user.name` ra `Fanplay Builder` |
