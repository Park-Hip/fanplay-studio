# Spec: Factory v0.1 trên MausBot

Ngày: 2026-12-03 (cập nhật trạng thái 2026-12-04).
Trạng thái: đã hoàn thành chạy thử trên máy dev với game `tap-dot` (PR #20 vào `main`, xem [case study Tap Dot](case-study-tap-dot.md)); phần VPS và đợt nâng cấp tiếp theo chuyển sang [kế hoạch v0.2](../v0.2/ke-hoach.md).
Thay cho: kế hoạch chạy L0 trong [chay-l0.md](../../chay-l0.md) và lộ trình bốn tuần trong [van-hanh.md](../../van-hanh.md); hai file đó giữ làm tham khảo.

## 1. Mục tiêu

Một prototype chạy được, demo được cho mentor, và mentor tự dùng được mà không phải cài gì.

- Người gõ một câu ý tưởng vào group "Factory" trên MausBot.
- Chief chia game thành các issue nhỏ trên GitHub; Builder làm từng issue thành một PR; CI và Reviewer chấm từng PR.
- Người nhận về link chơi thử, PR cuối vào `main` và báo cáo verify ngay trong chat.
- Mentor mở link trên trình duyệt, ghép nối một lần, rồi tự giao việc cho đội bot; muốn xem chi tiết thì mở GitHub.

## 2. Ngoài phạm vi v0.1

Những thứ này có giá trị nhưng không cần để prototype chạy, nên bỏ hẳn khỏi v0.1:

- Eval hồi quy cho skill, bài kiểm giấu kín (holdout), giám khảo LLM chấm thiết kế.
- Automation theo lịch, tóm tắt mỗi sáng.
- Nhiều Builder song song; v0.1 làm một issue tại một thời điểm.
- Bot Producer riêng; Chief viết `BRIEF.md` và chia issue.
- Hook chặn sửa file contract; `verify` trong CI đã FAIL khi file contract bị đổi.
- Đóng gói và nộp Developer Portal.
- Đo đạc và nhật ký can thiệp kiểu L0.
- Cài MausBot trên máy mentor.

## 3. Chọn cách cho mentor dùng

Nguồn: tài liệu MausBot, đọc ngày 2026-12-03.

| Cách                                                   | Mentor phải làm                                                                 | Kết luận                |
| ------------------------------------------------------ | ------------------------------------------------------------------------------- | ----------------------- |
| Mentor tự cài MausBot và repo trên máy họ              | Cài MausBot, Node, pnpm, Chromium, agent CLI, clone repo, tạo 3 bot: 30-60 phút | Loại                    |
| MausBot server trên VPS, mentor dùng trình duyệt       | Mở link ghép nối một lần: khoảng 2 phút                                         | **Chọn**                |
| Team Cloud của MausBot                                 | Không rõ; tài liệu không mô tả cách mời người và giá                            | Loại vì không kiểm được |
| Tính năng "Computers" (desktop điều khiển VPS qua SSH) | Vẫn phải cài MausBot, Docker client và SSH trên máy mentor                      | Loại                    |

Những gì tài liệu MausBot xác nhận cho cách đã chọn ([deploy-vps](https://docs.openmausbot.com/docs/self-hosting/deploy-vps), [networking](https://docs.openmausbot.com/docs/self-hosting/networking)):

- Server chạy trên Linux VPS và tự phục vụ giao diện web.
- Mỗi thiết bị ghép nối bằng mã dùng một lần: `npx openmausbot pair --label "Mentor"`; phiên đăng nhập kéo dài 30 ngày và tự gia hạn khi dùng.
- Ba cách mở ra ngoài: `serve --tunnel` (Cloudflare tunnel, không mở cổng, cần tài khoản MausBot và Node 24+), Docker cộng Caddy trên domain riêng, hoặc `serve --tailscale`.
- Bot chạy bằng agent CLI đã đăng nhập trên server, nên mentor dùng chung gói Claude và ChatGPT của chủ VPS.
- "Ghép nối là đăng nhập": ai có phiên ghép nối là có quyền chat với bot.

## 4. Kiến trúc

```
Trình duyệt của bạn ─┐                      VPS Ubuntu 24.04 (4 vCPU, 8 GB)
Trình duyệt mentor ──┼── tunnel HTTPS ──▶  MausBot server (serve --tunnel)
                     │                        │  group "Factory"
                     │                        │  ├─ Chief    Opus 5.5 high   → /srv/fanplay/worktrees/chief
                     │                        │  ├─ Builder  GPT-6-Luna      → /srv/fanplay/worktrees/builder
                     │                        │  └─ Reviewer Sonnet 5.5      → /srv/fanplay/worktrees/review
                     │                        │
                     │                        ├─ Claude Code + Codex CLI, đã đăng nhập
                     │                        ├─ gh CLI, token của tài khoản máy parkhip-bot
                     │                        └─ Caddy: https://play.<ip>.sslip.io/<slug>/
                     │                             phục vụ /srv/fanplay/previews, có mật khẩu
                     │
                     └── GitHub: issue, PR, CI (pnpm check + verify), ruleset chặn main
```

Quyết định:

- **MausBot chạy thẳng trên host, không qua Docker.**
  Bot cần Node, pnpm và Chromium của Playwright để chạy `verify`; cài trên host đơn giản hơn tìm cách đưa chúng vào container của MausBot.
- **Mỗi bot một thư mục cố định.**
  Bot không phải đổi working folder theo từng game; nhánh mới tạo từ `origin`, nên thư mục không giữ trạng thái gì quan trọng.
- **GitHub là nơi chứa việc và bằng chứng; chat chỉ để điều phối.**
  Issue là đơn vị việc, PR là đơn vị bàn giao, CI là phán quyết kỹ thuật.
  Bot không thể tự cho code của mình qua, vì CI chạy trên máy của GitHub.
- **Builder và Reviewer khác họ model.**
  Builder dùng GPT-6-Luna, Reviewer dùng Sonnet 5.5, để Reviewer không cùng điểm mù và không thiên vị code do chính model mình viết.
  Chỉ Chief dùng Opus 5.5 high, vì chất lượng cả game phụ thuộc vào việc chia issue cho đúng.
- **Luật "bot không merge vào main" do GitHub ép, không nằm trong lời dặn.**
  Bot dùng tài khoản máy riêng có quyền Write, không phải Admin, nên không vượt được ruleset.
- **Link chơi thử dùng sslip.io.**
  `play.<ip-gạch-nối>.sslip.io` trỏ về IP của VPS mà không cần mua domain, và Caddy tự lấy chứng chỉ HTTPS.
  Template đã build với `base: "./"`, nên game chạy được ở đường dẫn con.

## 5. Đội bot

| Bot      | Engine và model            | Working folder                   | Chế độ |
| -------- | -------------------------- | -------------------------------- | ------ |
| Chief    | Claude, Opus 5.5, high     | `/srv/fanplay/worktrees/chief`   | Auto   |
| Builder  | Codex, GPT-6-Luna, medium  | `/srv/fanplay/worktrees/builder` | Auto   |
| Reviewer | Claude, Sonnet 5.5, medium | `/srv/fanplay/worktrees/review`  | Auto   |

Mọi bot chạy Auto vì VPS là máy riêng cho factory và các việc không đảo ngược được bị chặn ở GitHub.

### Chọn model để tiết kiệm token

Giá API mỗi triệu token (vào / ra), dùng để so sánh mức hao hạn mức của gói đăng ký, không phải số tiền phải trả:

| Model             | Giá           | Vai                            |
| ----------------- | ------------- | ------------------------------ |
| GPT-6-Luna        | $0,10 / $0,50 | Builder                        |
| GPT-6.1-Terra     | $1 / $5       | Builder dự phòng cho issue khó |
| Claude Sonnet 5.5 | $2 / $10      | Reviewer                       |
| Claude Opus 5.5   | $4 / $20      | Chief                          |

Nguồn: giá OpenAI theo dữ liệu model của MausBot (2026-11-20), giá Anthropic theo bảng giá API (2026-11-03).

- Chief giữ Opus 5.5 high, vì chất lượng chia issue quyết định cả game.
- Builder dùng hạng rẻ nhất; issue nào Luna làm hỏng hai lần liên tiếp thì Chief chuyển riêng issue đó sang GPT-6.1-Terra.
- Reviewer chỉ đọc một diff dưới 300 dòng và vài ảnh, nên effort medium là đủ.
- Đo theo chi phí mỗi issue làm xong, không theo mỗi lượt gọi: model rẻ mà phải chạy CI bốn lần có thể đắt hơn.
- Effort là điểm khởi đầu; chỉnh ở bước chạy thử nếu quá chậm hoặc sai nhiều.

### Luật tiết kiệm token

1. **Reviewer chỉ vào khi CI xanh.**
   Chief chờ CI (`skills/wait-ci.md`); CI đỏ thì Chief trả Builder tên bước và dòng lỗi, không tốn lượt Reviewer cho PR hỏng.
2. **Mỗi issue bắt đầu lại từ issue và nhánh mới.**
   MausBot không cho bot mở thread mới cho bot khác, nên trong group Builder giữ một phiên qua các issue.
   Luật trong charter bù lại: nguồn sự thật là issue, `BRIEF.md` và nhánh vừa tạo, không phải việc của issue trước.
3. **Chief không đọc code.**
   Chief chỉ đọc trạng thái CI và dòng `VERDICT` của Reviewer.
4. **Output của công cụ ngắn.**
   `pnpm factory verify` in mỗi bước một dòng và một bản tóm tắt; log đầy đủ, danh sách ảnh và output lỗi dài nằm trong `.factory/verify-report.md`.
5. **Giới hạn số lần thử.**
   Hai lần sửa liên tiếp không làm verify hay CI tốt lên thì báo BLOCKED và đưa cho người, không lặp tiếp.

**Chief** (Chief of Staff của group, chạy `skills/new-game.md`, `plan-issues.md`, `wait-ci.md`, `merge-pr.md`, `ship-game.md`):

- Nhận ý tưởng, chọn slug, tạo game từ template, viết `BRIEF.md` tối đa 5 tiêu chí nghiệm thu, push nhánh `game/<slug>`.
- Đưa BRIEF cho người duyệt trong chat; người trả lời "ok" hoặc yêu cầu sửa.
- Chia BRIEF thành 3-6 issue có nhãn `game:<slug>`, theo mẫu ở mục 6.
- Giao Builder từng issue theo thứ tự; chờ CI trên PR Builder vừa push; giao Reviewer khi CI xanh; merge PR khi đủ điều kiện; giao issue tiếp.
- Là bot duy nhất chờ CI và duy nhất gọi bot khác.
  Bot chỉ chạy khi được gọi và GitHub không báo vào group, nên nếu bot nào kết thúc lượt trong lúc CI đang chạy, cả group đứng im (đã gặp ở lần chạy thử đầu tiên, 2026-12-03).
- Hết issue: chạy `pnpm factory preview <slug>`, mở PR `game/<slug>` vào `main`, gửi người link chơi thử và link PR.

**Builder** (chạy `skills/build-issue.md`):

- Mỗi lần đúng một issue, trên nhánh `issue/<n>` tạo từ `origin/game/<slug>` mới nhất.
- Viết test cho tiêu chí của issue, code cho test qua, `pnpm factory verify <slug>` PASS trên máy.
- Mở PR vào `game/<slug>` bằng body do `pnpm factory pr-body` tạo, rồi bàn giao cho @Chief với SHA và trạng thái CI.
- Khi CI đỏ hoặc Reviewer FAIL: sửa trên cùng nhánh, push, bàn giao lại cho @Chief.

**Reviewer** (chạy `skills/review-pr.md`):

- Kiểm CI xanh trên commit mới nhất của PR (`gh pr checks <pr>`); chưa xanh là BLOCKED, báo @Chief, không đọc tiếp.
- Đọc diff theo tiêu chí của issue; diff chỉ được chạm `games/<slug>/` và `pnpm-lock.yaml`.
- Tải ảnh chụp từ artifact `e2e-evidence` của CI, xem cả ba khung và cả hai ngôn ngữ.
- Ghi verdict bằng một comment trên PR, dòng đầu là `VERDICT: PASS`, `VERDICT: FAIL` hoặc `VERDICT: BLOCKED`, kèm SHA đã chấm.
  Reviewer dùng tài khoản GitHub riêng để đăng verdict theo SHA.

Mọi bàn giao trong chat vẫn theo mẫu trong `AGENTS.md`, với trường "Báo cáo" là link PR.

## 6. Luồng một game

```
Người: "@Chief làm game <ý tưởng>"
  │
Chief: game/<slug> + BRIEF.md ──▶ Người duyệt ──▶ issue #1 … #k (nhãn game:<slug>)
  │
  └─ lặp cho từng issue theo thứ tự:
       Builder: nhánh issue/<n> → test + code → verify PASS → PR vào game/<slug>
       CI:      pnpm check + pnpm factory verify cho game có thay đổi
       Reviewer: comment VERDICT trên đúng SHA
       Chief:   CI xanh và VERDICT: PASS trên commit mới nhất → squash merge
                ngược lại → trả Builder kèm link comment
  │
Chief: preview ──▶ PR game/<slug> → main ──▶ Người: chơi thử, duyệt, merge
```

Điều kiện để Chief merge một PR vào `game/<slug>`:

1. CI xanh trên commit mới nhất của PR (ruleset ép).
2. Comment `VERDICT: PASS` mới nhất của Reviewer ghi đúng SHA của commit mới nhất.

Commit mới sau verdict làm verdict cũ hết hiệu lực, giống luật A17 trong `AGENTS.md`.

Mẫu issue do Chief viết:

```
Tiêu đề: [<slug>] AC-<n>: <một câu>
Phụ thuộc: #<số> (hoặc "không")
Tiêu chí: <trích nguyên văn từ BRIEF.md>
Bằng chứng: test "<tên test>" trong e2e/gameplay.spec.ts, hoặc ảnh <tên ảnh>
Phạm vi: chỉ những file trong games/<slug>/ sau: <danh sách gợi ý>
Ngoài phạm vi: <những gì issue này không làm>
```

Issue đầu tiên của mỗi game luôn là khung chơi được: scene chính, điều khiển, thắng thua, chơi lại.
Issue nào cũng phải đủ nhỏ để Builder xong trong một lượt, khoảng dưới 300 dòng thay đổi.

Thời gian dự kiến cho một game nhỏ: 1-2 giờ, phần lớn là Builder và CI (khoảng 5-8 phút mỗi lượt CI).

## 7. GitHub

- **Tài khoản máy `parkhip-bot`:** collaborator quyền Write trên repo, không phải Admin.
  Trên VPS đăng nhập bằng `gh auth login` qua trình duyệt; token do `gh` giữ, không bao giờ nằm trong repo hay chat.
  Không dùng token fine-grained: loại token này chỉ truy cập được repo của chính chủ token hoặc của tổ chức, không dùng được với repo cá nhân của người khác dù là collaborator.
- **Ruleset cho `main`:** ba ruleset, vì quyền vượt (bypass) áp cho mọi luật trong cùng một ruleset.

  | Ruleset                         | Luật                                                                                          | Ai được vượt                 |
  | ------------------------------- | --------------------------------------------------------------------------------------------- | ---------------------------- |
  | `Fanplay main pull requests`    | Bắt buộc PR, CI `check` xanh và nhánh PR đã cập nhật theo `main`; cấm force push và xoá nhánh | Không ai                     |
  | `Fanplay main review`           | Một approval, thêm một approval nếu PR có commit không gắn được với tài khoản GitHub          | `Park-Hip`, khi merge qua PR |
  | `Fanplay main maintainer merge` | Chặn mọi cập nhật vào `main`                                                                  | `Park-Hip`, khi merge qua PR |

  Người là thành viên duy nhất không phải bot, và GitHub không cho tự approve PR của mình, nên PR do người mở chỉ merge được bằng quyền vượt.
  Quyền vượt chỉ bỏ qua bước approval; CI đỏ thì không ai merge được.
  `parkhip-bot` không có trong danh sách vượt, nên kể cả khi được approve vẫn không cập nhật được `main`.

- **Ruleset cho `game/*`:** yêu cầu check `check` từ GitHub Actions, cấm force push và xoá nhánh, cho phép khởi tạo nhánh game trước khi có CI.
  Không bắt buộc PR, vì Chief push thẳng commit BRIEF; điều kiện merge PR nằm trong `skills/merge-pr.md`.
- **Tên tác giả commit:** mỗi commit phải mang email noreply của tài khoản đã push nó, theo dạng `<id>+<login>@users.noreply.github.com`.
  Không bao giờ dùng danh tính của tài khoản khác, ví dụ `github-actions[bot]`.
  Commit như vậy không gắn được với ai, lịch sử mất dấu ai viết gì, và ruleset `Fanplay main review` đòi thêm một approval.
  Mỗi worktree bot đặt tên riêng (`Fanplay Chief`, `Fanplay Builder`, `Fanplay Reviewer`) để biết commit nào của bot nào; cách đặt ở `mausbot-setup.md` mục 2.
- **Nhãn:** `game:<slug>`, Chief tạo khi tạo game.
- **Mentor:** repo đang public (kiểm ngày 2026-12-03), nên mentor xem được issue và PR mà không cần quyền gì.

Vì repo public, ruleset bật được ở gói Free và GitHub Actions không tính phút.
Đổi repo sang private thì cần gói GitHub Pro trở lên để giữ ruleset.

## 8. Thay đổi trong repo

Đã xong trên máy dev ngày 2026-12-03 và cập nhật thêm trong lần chạy Tap Dot (PR #9, #10, #13, #18), trừ phần đánh dấu "chờ VPS":

| File                                                      | Thay đổi                                                                                                                              |
| --------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------- |
| `tools/factory/`                                          | `preview`, `check-contracts`, `pr-body`, `pr-check`, `merge-pr`; `verify` chạy thêm format/lint và in gọn; `new --title` đặt tên game |
| `package.json`, `.github/workflows/ci.yml`                | `pnpm check` và CI chạy `pnpm factory check-contracts`, nên CI bắt được game sửa file contract                                        |
| `templates/game-phaser/`                                  | "Tap or click to play" / "Chạm hoặc bấm để chơi"; BRIEF do Chief điền                                                                 |
| `AGENTS.md`                                               | Luật 1, 2, 5 theo luồng PR (Chief chỉ merge vào `game/<slug>`); mẫu bàn giao dùng link PR; lệnh `preview`                             |
| `bots/chief.md`, `builder.md`, `reviewer.md`, `README.md` | Đội 3 bot, model và effort, worktree cố định, luật tiết kiệm token, Chief giữ nhịp chờ CI; `producer.md` ghi là chưa dùng             |
| `skills/`                                                 | `new-game`, `plan-issues`, `build-issue`, `wait-ci`, `review-pr`, `merge-pr`, `ship-game`; bỏ `verify-game`, `review-game`            |
| `docs/factory/mausbot-setup.md`                           | Dựng worktree, danh tính commit từng bot, ruleset, cổng `merge-pr`, nhóm chat trên máy bất kỳ                                         |
| `deploy/vps/setup.sh`, `Caddyfile`, `README.md` (chờ VPS) | Viết sẵn (đã thêm đặt danh tính commit bot), chưa chạy thử trên VPS thật                                                              |

`bots/producer.md` giữ nguyên.
Nhãn `charter-viet-truoc` giữ làm mốc so sánh.

Mọi bot làm trong worktree tách từ `origin/main`, nên các thay đổi này phải vào `main` trước khi đội bot chạy.

## 9. Thứ tự làm

Mỗi bước có điều kiện xong; chưa xong thì không sang bước sau.

| #   | Việc                                                                                                                                                       | Xong khi                                                                                                                                                             | Ước lượng |
| --- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------- |
| 0   | Trên máy dev: `pnpm check` xanh; tự chạy `new → verify → package` trên một game nhỏ                                                                        | Đã xong 2026-12-03: PASS, và `verify`, `package` chặn đúng khi sửa contract hoặc sửa code sau verify                                                                 | 2 giờ     |
| 0b  | Chạy thử đội bot trên MausBot của máy dev (theo `docs/factory/mausbot-setup.md`), chế độ Ask, một game rất nhỏ                                             | Đã xong 2026-12-04: `tap-dot` đi trọn 6 issue (#4-#7, #15, #17) vào `main` (PR #20); đã sửa luật chờ CI (PR #9), cổng `merge-pr` (PR #13), danh tính commit (PR #18) | 2-3 giờ   |
| 1   | Spike VPS: cài tay MausBot `serve --tunnel`, đăng nhập Claude Code và Codex (`codex login --device-auth`), `pnpm check` xanh, ghép nối trình duyệt thứ hai | Chuyển sang [kế hoạch v0.2](../v0.2/ke-hoach.md) (Issue V02-6)                                                                                                       | 2 giờ     |
| 2   | GitHub: tài khoản máy, token, ruleset (bước kiểm contract trong CI đã xong)                                                                                | Đã xong phần cấu hình GitHub (2026-12-03): `parkhip-bot`, ba ruleset `main`, ruleset `game/*`; kiểm thử PR từ VPS gộp vào V02-6                                      | 1-2 giờ   |
| 3   | Caddy và sslip.io trên VPS (lệnh `factory preview` đã xong và đã thử chạy game từ đường dẫn con)                                                           | Chuyển sang [kế hoạch v0.2](../v0.2/ke-hoach.md) (Issue V02-6)                                                                                                       | 1 giờ     |
| 4   | Sửa `deploy/vps/` (đã viết sẵn) theo những gì chạy thật; dựng lại VPS bằng script                                                                          | Chuyển sang [kế hoạch v0.2](../v0.2/ke-hoach.md) (Issue V02-6)                                                                                                       | 2 giờ     |
| 5   | Tạo 3 bot và group trên VPS (charter, skill, `AGENTS.md` đã xong)                                                                                          | Chuyển sang [kế hoạch v0.2](../v0.2/ke-hoach.md) (Issue V02-6)                                                                                                       | 1-2 giờ   |
| 6   | Chạy 2 game thật: một game tự nghĩ, một game puzzle trượt màu lấy cơ chế từ Blackgems; bot sai thì sửa charter, skill hoặc CLI trước                       | Game 1 (`tap-dot`) đã vào `main` trên máy dev; game 2 trên VPS chuyển sang [kế hoạch v0.2](../v0.2/ke-hoach.md) (Issue V02-9)                                        | 1 ngày    |
| 7   | Thử như mentor: ghép nối một trình duyệt chưa dùng bao giờ, làm theo một trang hướng dẫn ngắn                                                              | Chuyển sang [kế hoạch v0.2](../v0.2/ke-hoach.md) (Issue V02-6)                                                                                                       | 30 phút   |

Bước 1 quyết định cả kiến trúc.
Nếu `serve --tunnel` không chạy được, đổi sang Docker cộng Caddy trên domain sslip.io và cài Node, pnpm, Chromium vào image; các bước sau giữ nguyên.

## 10. Tiêu chí nghiệm thu v0.1

1. Mentor mở link, ghép nối, giao một ý tưởng cho Chief, mà không cài gì và không cần tài khoản riêng.
2. Một ý tưởng một câu ra một game mà mọi issue đều đi qua PR có CI xanh và `VERDICT: PASS` trên đúng SHA; người chỉ duyệt BRIEF và PR cuối.
3. Chief gửi trong chat: link chơi thử, link PR vào `main`, SHA, đường dẫn `verify-report.md`.
4. Link chơi thử mở được trên điện thoại và máy tính, ở khung dọc lẫn ngang.
5. Đã có 2 game đi trọn luồng trước buổi demo.
6. Bot không merge được vào `main`, kể cả khi cố tình thử.
7. Dựng lại VPS từ đầu theo `deploy/vps/README.md` được trong 30 phút.

## 11. Bảo mật và chi phí

- VPS chỉ dùng cho factory; không đăng nhập tài khoản cá nhân nào khác trên đó.
- Bot dùng gói Claude và gói ChatGPT của bạn; mentor dùng nhiều thì chuyển sang API key riêng để tách chi phí.
- Đăng nhập GitHub trên VPS thuộc tài khoản máy, chỉ là collaborator quyền Write của một repo; lộ thì thu hồi phiên hoặc xoá collaborator mà không ảnh hưởng tài khoản của bạn.
- Phiên ghép nối MausBot là quyền truy cập: chỉ tạo cho đúng người, thu hồi khi xong.
  Không bao giờ mở cổng harness `8799` ra ngoài.
- Link chơi thử có mật khẩu Caddy; mã nguồn game vẫn public trên GitHub, nên mật khẩu chỉ để bản chơi thử không bị chia sẻ lung tung.
- VPS: Ubuntu 24.04 x86-64; tài liệu MausBot yêu cầu tối thiểu 2 vCPU, 4 GB RAM, 20 GB đĩa; nên lấy 4 vCPU, 8 GB vì `verify` chạy build và Chromium.
- GitHub Actions: khoảng 5-8 phút mỗi lượt CI, khoảng 10-15 lượt mỗi game; repo public nên không tốn phí.

## 12. Rủi ro và câu hỏi mở

| Rủi ro                                                                                                                       | Xử lý                                                                                             |
| ---------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| Quy trình chưa từng ra game nào                                                                                              | Bước 0 trước mọi thứ                                                                              |
| Chief chia issue quá to hoặc chồng nhau, Luna làm sai hàng loạt                                                              | Mẫu issue cố định, giới hạn 300 dòng; sửa skill `new-game` sau mỗi lần sai                        |
| Các issue cùng sửa một file nên phải làm tuần tự                                                                             | Chấp nhận ở v0.1; song song chỉ khi có hai game cùng lúc                                          |
| Tài liệu MausBot không nói cách đăng nhập Claude Code trên máy không màn hình                                                | Kiểm ở bước 1; Claude Code in link đăng nhập để mở ở máy khác                                     |
| Phiên bản 0.1.151 và 0.1.152 của MausBot có lỗi chọn VPS                                                                     | Không dùng tính năng Computers; ghi lại phiên bản đã chạy được                                    |
| CI chậm làm vòng lặp dài                                                                                                     | Builder chạy `verify` trên VPS trước khi mở PR, để CI hiếm khi đỏ                                 |
| Nhánh `game/<slug>` giữ bản `AGENTS.md`, `skills/` và `tools/` của lúc tạo game, nên bot làm game đó không thấy luật sửa sau | Sửa luật xong thì merge `main` vào mọi nhánh `game/*` đang làm (đã làm với `tap-dot`, 2026-12-03) |
| Game lấy cơ chế từ Blackgems bị coi là sao chép                                                                              | Chỉ lấy luật chơi; tên, hình, màu, level là của mình (Trust & Safety 2.2, 2.3)                    |

Ngày demo: sớm nhất tối thứ Sáu 2026-12-04 nếu có VPS sáng hôm đó; an toàn hơn là thứ Hai 2026-12-07.
Nếu VPS trục trặc, demo bằng đội bot chạy trên máy dev qua chia sẻ màn hình (Bước 0b).

Cần chốt:

1. Nhà cung cấp VPS.
2. Giữ repo public không; game và tài liệu nội bộ đang ai cũng xem được.
3. Tài khoản máy: đã tạo `parkhip-bot` và mời làm collaborator quyền Write (2026-12-03).
