# Cài MausBot và dựng đội bot

MausBot là ứng dụng chat mã nguồn mở (Apache 2.0) cho một đội agent AI, được giới thiệu như bản thay thế mã nguồn mở của Grok Bot.
Mỗi bot chạy trên agent CLI đã cài trên máy (Claude Code, Codex, Grok...), dùng chính tài khoản và gói đăng ký của mình, không qua proxy.
Tài liệu chính thức: <https://docs.openmausbot.com/docs>.

## 1. Cài đặt trên Windows

1. Cài ít nhất một agent CLI và đăng nhập: chạy CLI một lần trong terminal để hoàn tất đăng nhập.
   Claude Code và Codex là hai lựa chọn phổ biến nhất.
2. Tải bộ cài Windows từ trang tải chính thức của OpenMausBot.
   Bộ cài Windows chưa được ký số, nên Windows SmartScreen có thể báo "Unknown publisher".
   Chỉ chọn **More info → Run anyway** khi đã chắc file tải từ kho release chính thức của OpenMausBot.
3. Ứng dụng cài vào `%LOCALAPPDATA%\Programs\OpenMausBot`; không tự chuyển thư mục cài đặt.
4. Mở MausBot; nếu engine chưa hiện, khởi động lại MausBot sau khi đăng nhập CLI.

Dữ liệu của MausBot (transcript, key, sự kiện) nằm trong `~/.openmausbot` trên máy.
Đừng đăng nhập ngân hàng hay tài khoản nhạy cảm trên máy mà bot dùng chung.

## 2. Chuẩn bị repo

```sh
cd "<đường dẫn>/fanplay studio"
pnpm install
pnpm exec playwright install chromium              # trình duyệt cho e2e
pnpm check                                          # phải xanh trước khi giao cho bot
git worktree add --detach ../fanplay-worktrees/review
```

Bot làm việc qua git: mỗi game một nhánh `game/<slug>` và một worktree trong `../fanplay-worktrees/<slug>`.
Repo phải có ít nhất một commit chứa toàn bộ setup trước khi tạo worktree, vì worktree chỉ thấy những gì đã commit.

## 3. Tạo bot

Với mỗi file trong `bots/`, tạo một bot: **New or share → New bot**, đặt tên, chọn engine và model, rồi mở **Bot settings**:

| Bot      | Instructions                              | Working folder                                  | Chế độ                    |
| -------- | ----------------------------------------- | ----------------------------------------------- | ------------------------- |
| Chief    | Khối "Instructions" trong `bots/chief.md` | Thư mục gốc repo                                | Ask                       |
| Producer | `bots/producer.md`                        | Thư mục gốc repo                                | Ask                       |
| Builder  | `bots/builder.md`                         | `../fanplay-worktrees/<slug>` của game đang làm | Ask (tuần 1), sau đó Auto |
| Reviewer | `bots/reviewer.md`                        | `../fanplay-worktrees/review`                   | Ask (tuần 1), sau đó Auto |

Bot mới mặc định có toàn quyền.
Chọn **Ask for approval** để lệnh shell và việc sửa file của bot chờ **Allow** hoặc **Deny** trong chat.

Bot dùng Claude đọc `.claude/settings.json` trong working folder; `CLAUDE.md` ở thư mục gốc repo nạp `AGENTS.md`, nên mọi bot Claude tự đọc luật chung.
Bot dùng engine khác đọc `AGENTS.md` trực tiếp.

Gợi ý chọn engine: Builder dùng model code mạnh nhất đang có; Reviewer dùng engine khác Builder để không cùng điểm mù.

## 4. Nhóm chat và Chief of Staff

1. Tạo group "Factory" gồm bốn bot.
2. Đặt Chief làm Chief of Staff của group.
3. Dán luật chung trong `bots/README.md` (mục "Nhóm chat Factory") vào instructions của group.

Trong group, chỉ tin nhắn cuối của mỗi bot được bot khác đọc, nên mẫu bàn giao phải nằm trong tin nhắn cuối.
Muốn dừng một bot: gõ `stop @Builder`; tiếp tục: `@Builder ...` hoặc `resume`.

Hai bot không được cùng sửa một thư mục: MausBot báo tranh chấp thay vì cho chạy chồng, và repo này tránh hẳn bằng mỗi Builder một worktree.

## 5. Chạy thử việc đầu tiên

Gửi cho Chief:

```
Thử quy trình factory với một game nhỏ: "Chợ Đêm Rush", slug cho-dem-rush, game quản lý thời gian
phục vụ khách bằng các món ăn đường phố. Producer làm theo skills/new-game.md và viết BRIEF.md với
3-5 tiêu chí nghiệm thu. Builder làm theo skills/verify-game.md tới PASS. Reviewer làm theo
skills/review-game.md. Báo lại tôi khi có verdict của Reviewer, kèm đường dẫn báo cáo.
```

Trong tuần đầu, đọc mọi bước và sửa charter hoặc skill ngay khi bot hiểu sai.
Lộ trình các tuần sau ở [vận hành factory](van-hanh.md#lộ-trình-trao-quyền).

## 6. Automation

Automation tạo bằng một câu trong chat, chạy theo lịch hoặc webhook.
Trên máy cá nhân, automation chỉ chạy khi MausBot đang mở; MausBot Cloud chạy cả khi máy tắt.

Gợi ý cho Chief, bật từ tuần 3:

```
Mỗi ngày làm việc lúc 8:30, chạy `pnpm factory list`, rồi tóm tắt: game nào PASS đang chờ người duyệt,
game nào FAIL hoặc BLOCKED và lý do (lấy từ .factory/verify-report.md), ai đang giữ việc gì.
```
