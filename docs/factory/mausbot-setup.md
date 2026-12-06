# Dựng đội bot trên MausBot

Hướng dẫn này dùng cho cả máy cá nhân (chạy thử) và VPS (bản cho mentor).
Cài server trên VPS xem [`deploy/vps/README.md`](../../deploy/vps/README.md); thiết kế tổng thể xem [spec v0.1](versions/v0.1/plan.md).

MausBot là ứng dụng chat mã nguồn mở (Apache 2.0) cho một đội agent AI.
Mỗi bot chạy trên agent CLI đã cài và đăng nhập trên máy (Claude Code, Codex...), dùng gói đăng ký của chủ máy.
Tài liệu chính thức: <https://docs.openmausbot.com/docs>.

## 1. Chuẩn bị máy

- Node 22.12 trở lên, pnpm (qua `corepack enable`), Git, GitHub CLI `gh`.
- Claude Code và Codex CLI đã đăng nhập: chạy `claude` và `codex login` một lần trong terminal.
- Chạy `gh api user --jq .login` trong môi trường của từng bot để kiểm danh tính GitHub.
  Builder và Chief có thể dùng `parkhip-bot` với quyền Write (không Admin).
  Reviewer dùng tài khoản GitHub riêng có quyền comment issue và PR.

## 2. Tạo ba worktree

Mỗi bot làm trong một worktree riêng, nên bot không bao giờ đụng vào bản clone bạn đang dùng.
Chạy ở thư mục gốc repo:

```sh
pnpm install
pnpm exec playwright install chromium
git fetch origin
for w in chief builder review; do
  git worktree add --detach "../fanplay-worktrees/$w" origin/main
  (cd "../fanplay-worktrees/$w" && pnpm install)
done
git worktree list
```

Đặt tên tác giả commit cho từng worktree.
Email là email noreply của tài khoản `gh` đang đăng nhập, để GitHub gắn commit với đúng tài khoản đã push; tên cho biết bot nào viết.
Không dùng danh tính của tài khoản khác như `github-actions[bot]`: commit như vậy không gắn được với ai, lịch sử mất dấu ai viết gì, và ruleset `Fanplay main review` đòi thêm một approval.

```sh
git config extensions.worktreeConfig true
email="$(gh api user --jq '"\(.id)+\(.login)@users.noreply.github.com"')"
git -C ../fanplay-worktrees/chief config --worktree user.name "Fanplay Chief"
git -C ../fanplay-worktrees/builder config --worktree user.name "Fanplay Builder"
git -C ../fanplay-worktrees/review config --worktree user.name "Fanplay Reviewer"
for w in chief builder review; do
  git -C "../fanplay-worktrees/$w" config --worktree user.email "$email"
done
```

Bằng chứng: trong mỗi worktree, `git config user.name` ra đúng tên bot và `git config user.email` ra email noreply của tài khoản `gh`.
`git worktree list` có ba dòng `fanplay-worktrees/chief`, `builder`, `review`.

## 3. Tạo bot và dán charter

Với mỗi bot: **New bot**, đặt tên đúng như bảng (group gọi nhau bằng tên), chọn engine và model, rồi mở **Bot settings → Instructions** để dán toàn bộ nội dung khối `## Instructions` tương ứng.

| Bot      | Engine | Model      | Effort | Instructions                                 | Working folder                             |
| -------- | ------ | ---------- | ------ | -------------------------------------------- | ------------------------------------------ |
| Chief    | Claude | Opus 5.5   | high   | Khối "Instructions" trong `bots/chief.md`    | `<cha của repo>/fanplay-worktrees/chief`   |
| Builder  | Codex  | GPT-6-Luna | medium | Khối "Instructions" trong `bots/builder.md`  | `<cha của repo>/fanplay-worktrees/builder` |
| Reviewer | Claude | Sonnet 5.5 | medium | Khối "Instructions" trong `bots/reviewer.md` | `<cha của repo>/fanplay-worktrees/review`  |

Lưu ý quan trọng: MausBot lưu phần **Instructions** trong cơ sở dữ liệu riêng của ứng dụng, không tự đọc lại `bots/*.md` từ đĩa.
Mỗi khi nâng cấp quy trình (ví dụ lên luồng v0.2) hoặc sửa bất kỳ file nào trong `bots/`, bạn **phải dán đè lại** khối `## Instructions` vào **Bot settings → Instructions** của từng bot (xem mục 7).

Chế độ duyệt:

- Lần chạy thử đầu tiên: **Ask** cho cả ba, để đọc từng lệnh trước khi bot chạy.
- Khi đã thấy bot làm đúng một issue trọn vẹn: chuyển **Auto**.

Bot dùng Claude đọc `CLAUDE.md`, file này nạp `AGENTS.md`; bot dùng Codex đọc `AGENTS.md` trực tiếp.

## 4. Group "Factory"

1. Tạo group gồm Chief, Builder, Reviewer.
2. Đặt Chief làm Chief of Staff.
3. Dán luật chung trong `bots/README.md` (mục `Nhóm chat "Factory"`) vào instructions của group.

Trong group, bot khác chỉ đọc tin nhắn cuối của mỗi bot, nên mẫu bàn giao phải nằm trong tin nhắn cuối.
Dừng một bot: `stop @Builder`; tiếp tục: `@Builder ...` hoặc `resume`.

### Chief giao việc bằng `coordinate_bots`, không bằng @mention

MausBot chỉ theo chuỗi @mention giữa các bot tối đa 3 lượt sau mỗi tin của người (`MAX_GROUP_HOPS = 3`, viết cứng trong OpenMausBot 0.1.195), rồi dừng mà không báo gì.
Một issue cần 5 lượt bot (Chief → Builder → Chief → Reviewer → Chief merge), nên chuỗi @mention luôn kẹt ngay sau verdict của Reviewer.

Vì vậy Chief giao từng bước bằng công cụ `coordinate_bots` của MausBot, với tham số do `pnpm factory next <slug>` dựng sẵn ở dòng `Giao việc`:

- Brief được đăng vào group; Builder hoặc Reviewer chạy lượt của mình như một assignment của Chief.
- Câu trả lời cuối của teammate tự quay về và đánh thức Chief trong cùng cuộc trò chuyện; Chief chạy lại `factory next` và giao bước tiếp.
- Assignment được lưu bền (`runtime.db`): MausBot khởi động lại thì lượt dở của teammate chạy lại một lần, Chief vẫn chờ kết quả.
- Giới hạn mặc định cho mỗi chuỗi việc: 24 lần giao và 48 lượt chạy tính từ lần có tiến triển gần nhất, tổng 300 lượt, dừng nếu 4 giờ không có tiến triển, và một lượt im lặng quá 20 phút bị coi là treo.
  Một game 4 issue cần khoảng 20 đến 40 lượt.
- `close_thread` không có `thread_id` sẽ đóng luồng group khi lượt kết thúc, và MausBot tự nhắc bot làm vậy khi "xong việc"; charter cấm mọi bot gọi nó trong group.

Cơ chế chi tiết: [runtime-contract.md](https://github.com/milind-soni/OpenMausBot/blob/main/docs/runtime-contract.md) và [room-coordination.md](https://github.com/milind-soni/OpenMausBot/blob/main/docs/verification/room-coordination.md).

Kiểm lần chạy đầu sau khi dán charter mới (một issue là đủ):

| Kiểm                                            | Thấy được ở đâu                                                                  |
| ----------------------------------------------- | -------------------------------------------------------------------------------- |
| Chief gọi `coordinate_bots`, không gõ @mention  | Group hiện brief "Sent to Builder" (hoặc Reviewer) và chip lý do `<slug> ...`    |
| Builder và Reviewer kết thúc bằng khối bàn giao | Câu trả lời cuối của họ trong group, không có `@Chief`                           |
| Chief tự được đánh thức sau mỗi kết quả         | Chief chạy `pnpm factory next <slug>` mà không cần người nhắn                    |
| Chuỗi đi qua merge sang issue kế tiếp           | PR được squash merge vào `game/<slug>`, issue đóng, Builder nhận issue tiếp theo |
| Không bot nào đóng luồng group                  | Luồng game vẫn ở danh sách mặc định, không có ghi chú "closed"                   |

## 5. Việc đầu tiên

Gửi cho Chief trong group:

```
Làm game "<Tên game>", slug <slug>: <ý tưởng một câu>.
Theo skills/new-game.md, gửi tôi BRIEF để duyệt trước khi chia issue.
```

Chief gửi lại tóm tắt BRIEF (bảng tiêu chí có cột `Kiểm được thế nào`) kèm checklist duyệt BRIEF 5 câu.
Sau khi bạn rà checklist và trả lời `"ok"`, Chief tự chạy tiếp: chia issue, gọi `pnpm factory next <slug>` để chờ CI và giao việc cho Builder / Reviewer bằng `coordinate_bots` (kể cả giao Reviewer chẩn đoán `DIAGNOSIS:` nếu kẹt), squash merge từng PR vào `game/<slug>`, và cuối cùng gửi link chơi thử cùng PR vào `main`.
Bạn chỉ cần nhắn lại khi Chief hỏi hoặc báo `ESCALATE_HUMAN`.

## 6. Biến môi trường cho `factory next`, `merge-pr` và bảo vệ nhánh

Đặt các biến môi trường dưới đây trong môi trường chạy Chief (ví dụ file môi trường của dịch vụ MausBot hoặc profile shell khởi chạy Chief):

| Biến                       | Mặc định     | Dùng ở lệnh        | Ý nghĩa                                                                                                            |
| -------------------------- | ------------ | ------------------ | ------------------------------------------------------------------------------------------------------------------ |
| `FACTORY_CHIEF_LOGIN`      | _(bắt buộc)_ | `merge-pr --apply` | Login GitHub của Chief (quyền Write, không Admin, khác `FACTORY_REVIEWER_LOGIN`)                                   |
| `FACTORY_REVIEWER_LOGIN`   | _(bắt buộc)_ | `merge-pr`, `next` | Login GitHub riêng của Reviewer (khác tác giả PR); dùng để nhận diện comment `VERDICT:` và `DIAGNOSIS:` hợp lệ     |
| `FACTORY_CHIEF_MENTION`    | `@Chief`     | `next`             | Tên bot Chief trong group MausBot (có `@`); đặt đúng tên hiển thị nếu khác `@Chief`                                |
| `FACTORY_BUILDER_MENTION`  | `@Builder`   | `next`             | Tên bot Builder (có `@`); `next` bỏ `@` để lấy `bot_ids` cho `coordinate_bots`; đặt đúng tên nếu khác `@Builder`   |
| `FACTORY_REVIEWER_MENTION` | `@Reviewer`  | `next`             | Tên bot Reviewer (có `@`); `next` bỏ `@` để lấy `bot_ids` cho `coordinate_bots`; đặt đúng tên nếu khác `@Reviewer` |
| `FACTORY_PREVIEW_DIR`      | _(tuỳ chọn)_ | `preview`          | Thư mục gốc của trang chơi thử tĩnh trên máy/VPS                                                                   |
| `FACTORY_PREVIEW_URL`      | _(tuỳ chọn)_ | `preview`          | URL gốc của trang chơi thử để `preview` in dòng `Play: <url>`                                                      |

Ví dụ cấu hình môi trường cho Chief:

```sh
export FACTORY_CHIEF_LOGIN="parkhip-bot"
export FACTORY_REVIEWER_LOGIN="fanplay-reviewer"
export FACTORY_CHIEF_MENTION="@Chief"
export FACTORY_BUILDER_MENTION="@Builder"
export FACTORY_REVIEWER_MENTION="@Reviewer"
```

Nếu trong MausBot bạn đặt tên bot khác mặc định (ví dụ `@Builder Luna`), chỉ cần sửa `FACTORY_*_MENTION` tương ứng: `pnpm factory next <slug>` sẽ tự điền đúng tên vào khối bàn giao và vào `bot_ids` của dòng `Giao việc` (ví dụ `["Builder Luna"]`), để Chief không bao giờ gõ lệch tên.

Về tài khoản GitHub và ruleset:

- Chạy Reviewer với thông tin đăng nhập `gh` riêng (chẳng hạn `GH_CONFIG_DIR` riêng cho môi trường Reviewer hoặc tài khoản hệ điều hành riêng), vì worktree chỉ tách mã nguồn chứ cấu hình `gh` mặc định dùng chung trong cùng tài khoản hệ điều hành.
- GitHub phải ghi đúng `FACTORY_REVIEWER_LOGIN` trên comment `VERDICT:` / `DIAGNOSIS:` và đúng `FACTORY_CHIEF_LOGIN` khi gọi `gh api user` từ Chief.
- Kiểm ruleset `game/*` yêu cầu check `check` từ GitHub Actions và yêu cầu cập nhật theo base mới nhất (cho phép tạo nhánh game mới trước khi có CI để Chief khởi tạo game).
- Giữ ruleset `main` bắt buộc PR, CI và một approval, cùng ruleset riêng giới hạn quyền merge PR vào `main` cho người bảo trì.
  Người bảo trì có thể tự duyệt PR do tài khoản máy mở, còn PR do người bảo trì mở cần một tài khoản GitHub khác duyệt.

Sau khi cấu hình xong, kiểm tra trong worktree `chief`: chạy thử `pnpm factory next <slug>` trên một nhánh game có sẵn và `pnpm factory merge-pr <pr>` (chưa có `--apply`) trên PR thử đã có verdict; chạy thêm với `--apply` từ Chief khi muốn thực hiện squash merge thật và đóng issue.

## 7. Cập nhật lên luồng v0.2 (dán lại charter và đồng bộ worktree)

Mỗi khi repo cập nhật charter/skill hoặc nâng cấp từ v0.1 lên v0.2, thực hiện đủ 4 bước sau trước khi giao việc mới:

1. Kéo `main` mới nhất và cập nhật cả ba worktree đang rảnh để có CLI `pnpm factory` mới nhất:

   ```sh
   git fetch origin
   for w in chief builder review; do
     git -C "../fanplay-worktrees/$w" switch --detach origin/main
     (cd "../fanplay-worktrees/$w" && pnpm install)
   done
   ```

2. Kiểm tra môi trường chạy Chief đã đặt đủ `FACTORY_CHIEF_LOGIN`, `FACTORY_REVIEWER_LOGIN`, `FACTORY_CHIEF_MENTION`, `FACTORY_BUILDER_MENTION`, `FACTORY_REVIEWER_MENTION`.
3. Mở MausBot và **dán đè lại charter**:
   - **Chief → Bot settings → Instructions:** dán toàn bộ khối `## Instructions` từ `bots/chief.md`.
   - **Builder → Bot settings → Instructions:** dán toàn bộ khối `## Instructions` từ `bots/builder.md`.
   - **Reviewer → Bot settings → Instructions:** dán toàn bộ khối `## Instructions` từ `bots/reviewer.md`.
   - **Group "Factory" → Instructions:** dán lại khối luật chung từ `bots/README.md`.
4. Nếu có nhánh `game/<slug>` đang làm dở từ trước khi cập nhật, hợp nhất `main` vào nhánh game theo mục 8 dưới đây để Builder/Reviewer cũng chạy trên phiên bản CLI và luật mới.

## 8. Khi bot làm sai

1. Ghi lại: bot nào, ở bước nào, bằng chứng gì.
2. Hỏi: luật nào lẽ ra phải bắt lỗi này?
   - Lỗi kỹ thuật tự phát hiện được: thêm luật lint, test contract, cổng `pr-check`/`merge-pr` hoặc luật readiness.
   - Hiểu sai vai: sửa charter trong `bots/` rồi dán đè lại vào **Bot settings → Instructions**.
   - Làm sai quy trình: sửa skill trong `skills/`, hoặc thêm kiểm tra vào `pnpm factory`.
3. Đưa bản sửa tới bot đang làm:
   - Merge PR sửa luật vào `main`.
   - Mở PR cập nhật mỗi nhánh `game/*` đang làm.
     Bot đọc luật và chạy `pnpm factory` từ nhánh game, nên người bảo trì dùng merge commit để đưa lịch sử `main` vào nhánh game sau khi CI xanh.

     ```sh
     git fetch origin
     git switch -c sync/<slug>-main origin/game/<slug>
     git merge --no-ff origin/main -m "[<slug>] Merge main: <luật vừa sửa>"
     git push -u origin sync/<slug>-main
     gh pr create --base game/<slug> --head sync/<slug>-main --title "[<slug>] Cập nhật công cụ và luật factory" --body "Đồng bộ nhánh main vào nhánh game."
     ```

   - Worktree `chief`, `builder` và `review` đang rảnh: `git switch --detach origin/main` rồi `pnpm install`.
   - Sửa charter thì dán lại khối `## Instructions` vào **Bot settings → Instructions** trong MausBot.
4. Rồi mới sửa game.
