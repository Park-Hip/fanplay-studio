# Factory trên VPS

Một VPS chạy MausBot server và đội bot; người dùng (bạn và mentor) mở trình duyệt, không cài gì.
Thiết kế tổng thể: [spec v0.1](../../docs/factory/versions/v0.1/plan.md); quy trình MausBot: [mausbot-setup.md](../../docs/factory/mausbot-setup.md).

Đã chạy thử và kiểm chứng trên **AWS Lightsail Ubuntu 24.04.5 LTS** (2 vCPU, 8 GB RAM + 4 GB swap, 160 GB SSD, `Node v24.23`, `pnpm 10.19`, `openmausbot 0.1.195`).

## Cần có

- VPS Ubuntu 24.04 x86-64, tối thiểu 2 vCPU, 8 GB RAM (nên bật thêm 4 GB swap nếu chạy song song nhiều dịch vụ), 20 GB đĩa trở lên, có IP công khai.
- Tài khoản agent CLI cho từng vai: Claude (`claude`), ChatGPT/Codex (`codex`), và tuỳ chọn Command Code (`cmd`, hỗ trợ DeepSeek V4.1 Flash).
- **Hai tài khoản GitHub máy quyền Write (không Admin)** trên repo:
  - `parkhip-bot`: dùng cho Chief và Builder (`FACTORY_CHIEF_LOGIN`).
  - `parkhip-bot-junior`: dùng riêng cho Reviewer (`FACTORY_REVIEWER_LOGIN`) để tách độc lập danh tính review và tác giả PR.
- Tài khoản MausBot (`openmausbot account login`) cho `serve --tunnel`.

## 1. Cài đặt (khoảng 15 phút)

```sh
ssh ubuntu@<ip>
curl -fsSL https://raw.githubusercontent.com/Park-Hip/fanplay-studio/main/deploy/vps/setup.sh -o setup.sh
sudo bash setup.sh
```

Script chạy an toàn nhiều lần và làm tự động:

- Cài Node 24, pnpm, `gh`, Caddy, `python3-pil`, Claude Code, `@anthropic-ai/claude-agent-sdk` (bắt buộc cho bot Claude trên `openmausbot 0.1.195`), Codex CLI, Command Code CLI và `openmausbot`.
- Cài Chromium và thư viện hệ thống qua `pnpm --filter @fanplay/playables-e2e exec playwright ...` (vì `@playwright/test` nằm ở package `@fanplay/playables-e2e`, không nằm ở root).
- Tạo user `factory`, clone repo vào `/srv/fanplay/repo`, dựng 3 worktree `/srv/fanplay/worktrees/{chief,builder,review}`.
- Cài wrapper `/home/factory/.local/bin/gh` tự chuyển `GH_CONFIG_DIR=~/.config/gh-reviewer` khi chạy trong `/srv/fanplay/worktrees/review` (hoạt động độc lập với engine Claude/Codex/Command Code), khoá quyền `0700` cho `~/.config/gh*`, và nạp sẵn các biến môi trường vào `/etc/profile.d/fanplay.sh`.
- Kiểm tra `PUBLIC_IP` hợp lệ trước khi cấu hình preview (có thể truyền tay `sudo PUBLIC_IP=<ipv4> bash setup.sh`), bọc `(umask 077; ...)` khi ghi `/etc/caddy/preview.env` và `/root/preview-password.txt`, ghi site preview vào `/etc/caddy/sites.d/fanplay-preview.caddy` và nạp qua `import /etc/caddy/sites.d/*.caddy` trong `/etc/caddy/Caddyfile` — **không ghi đè** các site khác nếu VPS chạy chung dịch vụ.

> Lưu ý firewall: ngoài `ufw` trong Ubuntu, cần mở thêm **TCP 80 và 443** trên firewall của nhà cung cấp VPS (ví dụ AWS Lightsail → Networking) để trình duyệt ngoài mở được `https://play.<ip-gach-noi>.sslip.io/<slug>/`. MausBot tunnel chạy outbound nên không cần mở cổng.

## 2. Đăng nhập các công cụ (khoảng 10 phút)

```sh
sudo -iu factory
claude                                                    # đăng nhập Claude Code
codex login --device-auth                                 # đăng nhập Codex
cmd login                                                 # tuỳ chọn: đăng nhập Command Code (DeepSeek)
cmd config set --scope user image-vision enabled          # cho phép bot tự xem ảnh 3 khung không hỏi tay

gh auth login                                             # GitHub.com, HTTPS, tài khoản parkhip-bot
gh auth setup-git
GH_CONFIG_DIR=~/.config/gh-reviewer gh auth login         # GitHub.com, HTTPS, tài khoản parkhip-bot-junior

openmausbot account login                                 # giữ địa chỉ tunnel cố định *.mausbot.si
cd /srv/fanplay/repo && pnpm check                        # phải xanh 100%
```

> Mẹo đăng nhập `cmd login` từ xa: `cmd login` nghe callback ở `127.0.0.1:<port>` trên VPS; chạy `ssh -N -L <port>:127.0.0.1:<port> ubuntu@<ip>` từ máy cá nhân trước khi mở link, hoặc dán API key trực tiếp trong terminal SSH.

## 3. Chạy MausBot nền bằng systemd

Tạo `/etc/systemd/system/mausbot.service` với đủ `PATH` (đưa `/home/factory/.local/bin` lên đầu để wrapper `gh` có hiệu lực) và toàn bộ biến môi trường:

```ini
[Unit]
Description=OpenMausBot Server (Fanplay Studio)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=factory
Group=factory
WorkingDirectory=/home/factory
Environment=HOME=/home/factory
Environment=PATH=/home/factory/.local/bin:/home/factory/.npm-global/bin:/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin
Environment=COREPACK_ENABLE_DOWNLOAD_PROMPT=0
Environment=FACTORY_PREVIEW_DIR=/srv/fanplay/previews
Environment=FACTORY_PREVIEW_URL=https://play.<ip-gach-noi>.sslip.io
Environment=FACTORY_CHIEF_LOGIN=parkhip-bot
Environment=FACTORY_REVIEWER_LOGIN=parkhip-bot-junior
Environment=FACTORY_CHIEF_MENTION=@Chief
Environment=FACTORY_BUILDER_MENTION=@Builder
Environment=FACTORY_REVIEWER_MENTION=@Reviewer
ExecStart=/home/factory/.npm-global/bin/openmausbot serve --tunnel --no-open --no-pair
Restart=always
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Bật dịch vụ và kiểm tra:

```sh
sudo systemctl daemon-reload
sudo systemctl enable --now mausbot.service
sudo -iu factory openmausbot doctor
```

Không bao giờ mở cổng `8799` ra ngoài internet.

## 4. Ghép nối trình duyệt và cấp quyền mentor

```sh
sudo -iu factory openmausbot pair --label "Hiep" --ttl 24h
sudo -iu factory openmausbot access add @appota.com   # cho phép nhân sự @appota.com tự lấy mã tại /pair
```

## 5. Dựng đội bot và Group "Factory"

Có thể dựng bằng UI theo [mausbot-setup.md](../../docs/factory/mausbot-setup.md) mục 3–4, hoặc dùng `openmausbot team apply` / `openmausbot set-model` với working folder `/srv/fanplay/worktrees/{chief,builder,review}`.

Hai thiết lập bắt buộc trên VPS Ubuntu 24.04 không có màn hình:

- **`computer: off`** cho cả 3 bot (tắt điều khiển màn hình desktop; bot vẫn chạy đầy đủ shell/file trong worktree).
- **`approval: full`** cho cả 3 bot (Codex ở chế độ `auto` gọi sandbox `bwrap`, bị AppArmor Ubuntu 24.04 chặn với lỗi `bwrap: loopback: Failed RTM_NEWADDR: Operation not permitted`; ranh giới an toàn đã khoá bằng user Linux không có `sudo` và ruleset GitHub trên `main`).

## Kiểm tra nhanh

| Kiểm                            | Lệnh                                                                                       | Kỳ vọng                                                                       |
| ------------------------------- | ------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- |
| MausBot hoạt động               | `sudo -iu factory openmausbot doctor`                                                      | `ready`, thấy đủ engine đã đăng nhập                                          |
| Danh tính Chief & Builder       | `sudo -iu factory bash -lc 'cd /srv/fanplay/worktrees/chief && gh api user --jq .login'`   | `parkhip-bot`                                                                 |
| Danh tính Reviewer tách biệt    | `sudo -iu factory bash -lc 'cd /srv/fanplay/worktrees/review && gh api user --jq .login'`  | `parkhip-bot-junior`                                                          |
| `factory next` chạy từ Chief    | `sudo -iu factory bash -lc 'cd /srv/fanplay/worktrees/chief && pnpm factory next tap-dot'` | In `Action: SHIP_GAME` và khối bàn giao chuẩn                                 |
| Worktree và tác giả commit      | `sudo -iu factory git -C /srv/fanplay/worktrees/review config user.email`                  | `364461973+parkhip-bot-junior@users.noreply.github.com`                       |
| Trang chơi thử (cần mở TCP 443) | Mở `https://play.<ip-gach-noi>.sslip.io/<slug>/`                                           | Tải được game (nếu giữ `basic_auth`, mật khẩu ở `/root/preview-password.txt`) |
