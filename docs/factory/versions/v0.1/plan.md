# Kế hoạch Factory v0.1

> Kế hoạch · viết 03/12/2026 · đã đóng 04/12/2026
> Kết quả: [case study Tap Dot](case-study-tap-dot.md) · [phân tích](analysis.md) · [báo cáo số liệu](report-tap-dot.md)
> Phần chưa làm (VPS, game thứ hai, mentor tự dùng) chuyển sang [kế hoạch v0.2](../v0.2/plan.md).

**Ba bot trên MausBot biến một câu ý tưởng thành một game Playables, đi qua issue, PR và CI trên GitHub.**
**Người chỉ chạm ba lần: đặt hàng, duyệt BRIEF, duyệt PR cuối.**

| Mục         | Kế hoạch                                                                                          |
| ----------- | ------------------------------------------------------------------------------------------------- |
| Đích        | Prototype demo được cho mentor; mentor dùng qua trình duyệt, không cài gì                         |
| Đội bot     | Chief chia việc và gộp · Builder làm · Reviewer chấm                                              |
| Đơn vị việc | Issue dưới 300 dòng → PR vào `game/<slug>` → CI và Reviewer chấm                                  |
| Người chạm  | 3 lần mỗi game                                                                                    |
| Thời gian   | 1-2 giờ một game nhỏ                                                                              |
| Game đo     | 2 game: `tap-dot` tự nghĩ, và một puzzle trượt màu lấy cơ chế từ Blackgems                        |
| Nơi chạy    | MausBot server trên VPS, mở ra ngoài qua tunnel HTTPS                                             |
| Hạn demo    | Sớm nhất 04/12/2026, an toàn 07/12/2026; VPS trục trặc thì demo trên máy dev qua chia sẻ màn hình |

## 1. Tiêu chí nghiệm thu

Cột "Kết quả" điền lúc đóng phiên bản.

| #   | Tiêu chí                                                                                          | Kết quả                                                                                                  |
| --- | ------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| 1   | Mentor mở link, ghép nối, giao ý tưởng cho Chief; không cài gì, không cần tài khoản riêng         | **Dời v0.2**: chưa dựng VPS                                                                              |
| 2   | Mọi issue đi qua PR có CI xanh và `VERDICT: PASS` trên đúng SHA; người chỉ duyệt BRIEF và PR cuối | **Không đạt**: 6/6 việc qua PR, nhưng việc 3 gộp trước khi chấm; người gửi 16 tin, 13 tin ngoài kế hoạch |
| 3   | Chief gửi trong chat link chơi thử, link PR vào `main`, SHA và đường dẫn `verify-report.md`       | **Không đạt**: chưa có link chơi thử, vì trang chơi thử cần VPS                                          |
| 4   | Link chơi thử mở được trên điện thoại và máy tính, khung dọc lẫn ngang                            | **Dời v0.2**                                                                                             |
| 5   | 2 game đi trọn luồng trước buổi demo                                                              | **Một phần**: 1/2, `tap-dot` vào `main` (PR #20)                                                         |
| 6   | Bot không merge được vào `main`, kể cả khi cố tình thử                                            | **Đạt**: 3 ruleset `main` và tài khoản bot quyền Write (PR #18)                                          |
| 7   | Dựng lại VPS từ đầu theo `deploy/vps/README.md` trong 30 phút                                     | **Dời v0.2**                                                                                             |

Thời gian thật của `tap-dot`: khoảng 5 giờ làm việc, 6 việc thay vì 4, người tự chẩn đoán 5 lần.
Phân tích nguyên nhân ở [phân tích](analysis.md).

## 2. Phạm vi

**Làm trong v0.1**

- Đội 3 bot, mỗi lúc một issue.
- Luồng issue → PR → CI → verdict → squash merge vào `game/<slug>`.
- Cổng trong CLI: `verify`, `check-contracts`, `pr-body`, `pr-check`, `merge-pr`, `preview`.
- Ruleset GitHub chặn bot vào `main`.
- Script dựng VPS trong `deploy/vps/`.

**Không làm** (có giá trị, nhưng prototype chạy được mà không cần)

- Eval hồi quy cho skill, bài kiểm giấu kín, LLM chấm thiết kế.
- Automation theo lịch, tóm tắt mỗi sáng.
- Nhiều Builder song song: các issue cùng sửa một file nên phải làm tuần tự.
- Bot Producer riêng: Chief viết `BRIEF.md`.
- Hook chặn sửa file contract: `verify` trong CI đã FAIL khi contract bị đổi.
- Đóng gói và nộp Developer Portal.
- Đo đạc và nhật ký can thiệp.
- Cài MausBot trên máy mentor.

## 3. Kiến trúc

```
Trình duyệt của bạn ─┐                     VPS Ubuntu 24.04 (4 vCPU, 8 GB)
Trình duyệt mentor ──┼── tunnel HTTPS ──▶  MausBot server (serve --tunnel)
                     │                       ├─ group "Factory"
                     │                       │    ├─ Chief     → worktrees/chief
                     │                       │    ├─ Builder   → worktrees/builder
                     │                       │    └─ Reviewer  → worktrees/review
                     │                       ├─ Claude Code + Codex CLI, đã đăng nhập
                     │                       ├─ gh CLI, tài khoản parkhip-bot
                     │                       └─ Caddy: https://play.<ip>.sslip.io/<slug>/ (có mật khẩu)
                     │
                     └── GitHub: issue, PR, CI (pnpm check + verify), ruleset chặn main
```

| Quyết định                                           | Vì sao                                                               | Đã loại                                                                                                                |
| ---------------------------------------------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| Mentor vào MausBot server trên VPS bằng trình duyệt  | Ghép nối một lần, khoảng 2 phút                                      | Cài trên máy mentor (30-60 phút); Team Cloud (không rõ cách mời và giá); Computers (vẫn phải cài MausBot, Docker, SSH) |
| MausBot chạy thẳng trên host                         | Bot cần Node, pnpm và Chromium để chạy `verify`                      | Đưa các thứ đó vào container của MausBot                                                                               |
| Mỗi bot một worktree cố định                         | Nhánh mới luôn tạo từ `origin`, thư mục không giữ trạng thái         | Đổi thư mục theo từng game                                                                                             |
| GitHub giữ việc và bằng chứng; chat chỉ để điều phối | CI chạy trên máy GitHub, nên bot không tự cho code mình qua          | Bàn giao và chấm trong chat                                                                                            |
| Builder và Reviewer khác họ model                    | Reviewer không chung điểm mù, không thiên vị code của model mình     | Cùng một model                                                                                                         |
| Luật "bot không vào `main`" do ruleset ép            | Lời dặn có thể bị vượt; tài khoản bot chỉ có quyền Write             | Chỉ ghi trong charter                                                                                                  |
| Link chơi thử qua sslip.io và Caddy                  | Không cần mua domain, HTTPS tự động; template build với `base: "./"` | Domain riêng                                                                                                           |

Theo tài liệu MausBot, đọc ngày 03/12/2026 ([deploy-vps](https://docs.openmausbot.com/docs/self-hosting/deploy-vps), [networking](https://docs.openmausbot.com/docs/self-hosting/networking)):

- Ghép nối bằng mã dùng một lần `npx openmausbot pair --label "Mentor"`; phiên kéo dài 30 ngày, tự gia hạn khi dùng.
- Ai có phiên ghép nối là chat được với bot.
- Bot chạy bằng agent CLI đăng nhập trên server, nên mentor dùng chung gói Claude và ChatGPT của chủ VPS.
- `serve --tunnel` cần tài khoản MausBot và Node 24+.
  Nếu không chạy được thì đổi sang Docker cộng Caddy trên sslip.io; các bước khác giữ nguyên.

## 4. Đội bot

| Bot      | Model · effort             | Giá API vào / ra (USD mỗi triệu token) | Việc                                                                              | Skill                                                         |
| -------- | -------------------------- | -------------------------------------- | --------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Chief    | Claude Opus 5.5 · high     | 4 / 20                                 | Viết BRIEF, chia 3-6 issue, giao việc, chờ CI, gộp PR, ship                       | `new-game`, `plan-issues`, `wait-ci`, `merge-pr`, `ship-game` |
| Builder  | Codex GPT-6-Luna · medium  | 0,10 / 0,50                            | Mỗi lượt một issue: test trước, code, `verify` PASS, mở PR                        | `build-issue`                                                 |
| Reviewer | Claude Sonnet 5.5 · medium | 2 / 10                                 | CI xanh mới đọc; chấm diff, xem ảnh 3 khung và 2 ngôn ngữ, ghi `VERDICT` theo SHA | `review-pr`                                                   |

- **Dự phòng:** issue nào Luna làm hỏng hai lần liên tiếp thì Chief chuyển riêng issue đó sang GPT-6.1-Terra (1 / 5).
- **Vì sao Chief dùng model đắt nhất:** chất lượng cả game phụ thuộc vào việc chia issue cho đúng.
- **Chỉ Chief chờ CI và gọi bot khác:** bot chỉ chạy khi được gọi và GitHub không báo vào group, nên bot nào kết thúc lượt khi CI đang chạy thì cả group đứng im.
- **Chế độ:** Auto trên VPS, vì máy chỉ dùng cho factory và việc không đảo ngược được đã bị GitHub chặn; Ask khi chạy thử trên máy dev.
- **Nguồn giá:** OpenAI theo dữ liệu model của MausBot (20/11/2026), Anthropic theo bảng giá API (03/11/2026).
  Giá dùng để so mức hao hạn mức gói, không phải số tiền phải trả.

**Luật tiết kiệm token**

| #   | Luật                                        | Cách làm                                                                                 |
| --- | ------------------------------------------- | ---------------------------------------------------------------------------------------- |
| 1   | Reviewer chỉ vào khi CI xanh                | CI đỏ thì Chief trả Builder tên bước và dòng lỗi                                         |
| 2   | Mỗi issue bắt đầu lại từ issue và nhánh mới | Builder giữ một phiên qua các issue; nguồn sự thật là issue, `BRIEF.md` và nhánh vừa tạo |
| 3   | Chief không đọc code                        | Chỉ đọc trạng thái CI và dòng `VERDICT`                                                  |
| 4   | Output công cụ ngắn                         | `verify` in mỗi bước một dòng; log, ảnh, lỗi dài nằm trong `.factory/verify-report.md`   |
| 5   | Tối đa hai lần sửa không tiến bộ            | Báo BLOCKED cho người, không lặp tiếp                                                    |

Đo theo chi phí mỗi issue làm xong, không theo mỗi lượt gọi: model rẻ mà phải chạy CI bốn lần có thể đắt hơn.

## 5. Luồng một game

```
Người: "@Chief làm game <ý tưởng>"
  │
Chief: game/<slug> + BRIEF.md ──▶ Người duyệt ──▶ issue #1 … #k (nhãn game:<slug>)
  │
  └─ lặp từng issue theo thứ tự:
       Builder:  nhánh issue/<n> → test + code → verify PASS → PR vào game/<slug>
       CI:       pnpm check + pnpm factory verify
       Reviewer: comment VERDICT trên đúng SHA
       Chief:    CI xanh + VERDICT: PASS trên commit mới nhất → squash merge
                 ngược lại → trả Builder kèm link comment
  │
Chief: preview ──▶ PR game/<slug> → main ──▶ Người: chơi thử, duyệt, merge
```

**Điều kiện Chief gộp PR:** CI xanh trên commit mới nhất (ruleset ép), và `VERDICT: PASS` mới nhất ghi đúng SHA đó.
Có commit mới thì verdict cũ hết hiệu lực.

**Mẫu issue**

```
Tiêu đề: [<slug>] AC-<n>: <một câu>
Phụ thuộc: #<số> (hoặc "không")
Tiêu chí: <trích nguyên văn từ BRIEF.md>
Bằng chứng: test "<tên test>" trong e2e/gameplay.spec.ts, hoặc ảnh <tên ảnh>
Phạm vi: chỉ những file trong games/<slug>/ sau: <danh sách gợi ý>
Ngoài phạm vi: <những gì issue này không làm>
```

- Issue đầu tiên luôn là khung chơi được: scene chính, điều khiển, thắng thua, chơi lại.
- Mỗi issue đủ nhỏ để Builder xong trong một lượt, dưới 300 dòng thay đổi.
- Mỗi lượt CI khoảng 5-8 phút; một game nhỏ dự kiến 10-15 lượt.

## 6. GitHub

| Mục              | Cấu hình                                                                  | Vì sao                                                                                                   |
| ---------------- | ------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Tài khoản bot    | `parkhip-bot`, collaborator quyền Write; đăng nhập bằng `gh auth login`   | Không vượt được ruleset; lộ thì thu hồi mà không ảnh hưởng tài khoản người                               |
| Token            | Token do `gh` giữ, không dùng token fine-grained                          | Token fine-grained không truy cập được repo cá nhân của người khác, dù là collaborator                   |
| Ruleset `main`   | 3 ruleset, bảng dưới                                                      | Quyền vượt áp cho mọi luật trong cùng một ruleset, nên phải tách                                         |
| Ruleset `game/*` | Bắt buộc check `check`, cấm force push và xoá nhánh; không bắt buộc PR    | Chief push thẳng commit BRIEF; điều kiện gộp PR nằm trong `skills/merge-pr.md`                           |
| Danh tính commit | Email noreply của tài khoản đã push; mỗi bot một tên (`Fanplay Chief`...) | Commit mang danh tính khác (như `github-actions[bot]`) không gắn được với ai và bị đòi thêm một approval |
| Nhãn             | `game:<slug>`, Chief tạo khi tạo game                                     | Lọc issue theo game                                                                                      |
| Repo public      | Kiểm ngày 03/12/2026                                                      | Mentor xem issue và PR không cần quyền; ruleset dùng được ở gói Free; Actions không tính phút            |

| Ruleset `main`                  | Luật                                                                            | Ai được vượt                 |
| ------------------------------- | ------------------------------------------------------------------------------- | ---------------------------- |
| `Fanplay main pull requests`    | Bắt buộc PR, CI `check` xanh, nhánh cập nhật theo `main`; cấm force push và xoá | Không ai                     |
| `Fanplay main review`           | Một approval; thêm một nếu có commit không gắn được với tài khoản               | `Park-Hip`, khi merge qua PR |
| `Fanplay main maintainer merge` | Chặn mọi cập nhật vào `main`                                                    | `Park-Hip`, khi merge qua PR |

Người không tự approve được PR của mình, nên PR do người mở chỉ merge được bằng quyền vượt.
Quyền vượt chỉ bỏ qua approval; CI đỏ thì không ai merge được.

## 7. Các bước

Chưa xong bước trước thì không sang bước sau.
Bước 1 quyết định cả kiến trúc.

| #   | Việc                                                                                                    | Ước lượng | Kết quả                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------- | --------- | ----------------------------------------------------------------------------------------- |
| 0   | Máy dev: `pnpm check` xanh; tự chạy `new → verify → package` trên một game nhỏ                          | 2 giờ     | **Xong 03/12**: `verify` và `package` chặn đúng khi sửa contract hoặc sửa code sau verify |
| 0b  | Chạy thử đội bot trên MausBot của máy dev, chế độ Ask                                                   | 2-3 giờ   | **Xong 04/12**: `tap-dot` đi trọn 6 issue vào `main` (PR #20)                             |
| 1   | Spike VPS: `serve --tunnel`, đăng nhập Claude Code và Codex, `pnpm check`, ghép nối trình duyệt thứ hai | 2 giờ     | **Dời v0.2** (V02-6)                                                                      |
| 2   | GitHub: tài khoản bot, ruleset                                                                          | 1-2 giờ   | **Xong 03/12**; thử PR từ VPS dời V02-6                                                   |
| 3   | Caddy và sslip.io trên VPS                                                                              | 1 giờ     | **Dời v0.2** (V02-6); lệnh `preview` đã xong                                              |
| 4   | Dựng lại VPS bằng `deploy/vps/`                                                                         | 2 giờ     | **Dời v0.2** (V02-6)                                                                      |
| 5   | Tạo 3 bot và group trên VPS                                                                             | 1-2 giờ   | **Dời v0.2** (V02-6)                                                                      |
| 6   | Chạy 2 game thật; bot sai thì sửa charter, skill hoặc CLI trước                                         | 1 ngày    | **Một phần**: `tap-dot` trên máy dev; game 2 dời V02-9                                    |
| 7   | Thử như mentor: ghép nối một trình duyệt mới, làm theo một trang hướng dẫn ngắn                         | 30 phút   | **Dời v0.2** (V02-6)                                                                      |

## 8. Cấu hình lần chạy Tap Dot

| Mục                         | Giá trị                                                             |
| --------------------------- | ------------------------------------------------------------------- |
| Commit `main` lúc giao game | `756d8ad` (PR #3, 18:37 ngày 03/12); game giao lúc 20:06            |
| Đồng bộ vào game giữa chừng | PR #9 (21:05): Chief giữ việc chờ CI                                |
|                             | PR #10 (21:12): đưa luật mới vào nhánh game đang làm                |
|                             | PR #13 (23:36): cổng `merge-pr` và mẫu PR                           |
|                             | PR #18 (07:57 ngày 04/12): danh tính commit của bot, ruleset `main` |
| Máy chạy bot                | Máy cá nhân của người vận hành, MausBot chế độ Ask                  |
| Model                       | Như mục 4                                                           |
| Phiên bản MausBot, log chat | Không ghi lại                                                       |

## 9. Rủi ro

| Rủi ro                                                          | Xử lý                                                                          |
| --------------------------------------------------------------- | ------------------------------------------------------------------------------ |
| Quy trình chưa từng ra game nào                                 | Bước 0 trước mọi thứ                                                           |
| Chief chia issue quá to hoặc chồng nhau, Luna làm sai hàng loạt | Mẫu issue cố định, giới hạn 300 dòng; sửa skill `new-game` sau mỗi lần sai     |
| Nhánh `game/<slug>` giữ luật cũ của lúc tạo game                | Sửa luật xong thì merge `main` vào mọi nhánh `game/*` đang làm                 |
| CI chậm làm vòng lặp dài                                        | Builder chạy `verify` trên máy trước khi mở PR                                 |
| Chưa rõ cách đăng nhập Claude Code trên máy không màn hình      | Kiểm ở bước 1; Claude Code in link đăng nhập để mở ở máy khác                  |
| MausBot 0.1.151 và 0.1.152 có lỗi chọn VPS                      | Không dùng tính năng Computers; ghi lại phiên bản đã chạy được                 |
| Game lấy cơ chế từ Blackgems bị coi là sao chép                 | Chỉ lấy luật chơi; tên, hình, màu, level là của mình (Trust & Safety 2.2, 2.3) |

## 10. Bảo mật và chi phí

- VPS chỉ dùng cho factory; Ubuntu 24.04 x86-64, 4 vCPU, 8 GB RAM, vì `verify` chạy build và Chromium (MausBot tối thiểu 2 vCPU, 4 GB, 20 GB đĩa).
- Bot dùng gói Claude và ChatGPT của người vận hành; mentor dùng nhiều thì chuyển sang API key riêng.
- Phiên ghép nối là quyền truy cập: chỉ tạo cho đúng người, thu hồi khi xong.
- Không bao giờ mở cổng harness `8799` ra ngoài.
- Link chơi thử có mật khẩu Caddy để bản chơi thử không bị chia sẻ lung tung; mã nguồn vẫn public.
- GitHub Actions không tính phí vì repo public; chuyển private thì cần GitHub Pro để giữ ruleset.

## 11. Cần người chốt

| Câu hỏi               | Trạng thái lúc đóng                                        |
| --------------------- | ---------------------------------------------------------- |
| Tài khoản máy cho bot | Đã chốt 03/12: `parkhip-bot`, collaborator quyền Write     |
| Nhà cung cấp VPS      | Chuyển sang [kế hoạch v0.2](../v0.2/plan.md), quyết định 3 |
| Giữ repo public không | Chuyển sang [kế hoạch v0.2](../v0.2/plan.md), quyết định 3 |
