# Biên bản Spike V03-8: API cục bộ OpenMausBot `0.1.195` và vai trò của MausBot

> Biên bản spike kỹ thuật · Đợt 3 (`V03-8`, issue #64) · ngày 06/12/2026
> Cơ sở: [Kế hoạch v0.3](plan.md) · [ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md) · [ADR-006](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md) · [ADR-007](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-007-factory-kpis.md) · [Phân tích v0.2, B7 & D3](../v0.2/analysis.md)
> Phạm vi khảo sát: chỉ đọc (read-only) trực tiếp trên VPS cố định của factory, không sửa dịch vụ hay cấu hình đang chạy.

**Kết luận chốt:** Chọn **Đường A** — `pnpm factory tick <slug>` giao việc trực tiếp vào đúng thread của game trong group `"Factory"` qua HTTP API loopback cục bộ của OpenMausBot `0.1.195` (`POST http://127.0.0.1:8799/api/groups/<channelId>/messages`, tương đương lệnh CLI `openmausbot send`), **không đánh thức Chief** ở các bước của Builder/Reviewer và **không dùng bot LLM làm cầu nối**.
**Vai trò MausBot ở v0.3:** **Giữ MausBot** làm lớp chạy 3 engine đã xác thực, cổng giao diện Web/điện thoại qua tunnel cho người vận hành và nguồn log/telemetry duy nhất (`usage.jsonl`, `spans.jsonl`, `messages.db`) cho `export-log` và `report`; **loại MausBot khỏi vai trò điều phối chuyển trạng thái** (`coordinate_bots`).
Vì quyết định là giữ MausBot với phạm vi thu hẹp rõ ràng trong v0.3, **chưa cần mở `ADR-010` để gỡ bỏ MausBot** ở đợt này.

---

## 1. Bằng chứng khảo sát trực tiếp trên VPS

### 1.1. Phiên bản, tiến trình và cổng lắng nghe

| Thành phần             | Phiên bản thực tế | Đường dẫn / Cấu hình đã xác minh (đã che đường dẫn máy)                                                      |
| ---------------------- | ----------------- | ------------------------------------------------------------------------------------------------------------ |
| `openmausbot`          | `0.1.195`         | `<home>/.npm-global/lib/node_modules/openmausbot` (`cli.js` → `dist-server/openmausbot.js`, Node `>=24`)     |
| Dịch vụ `systemd`      | `mausbot.service` | Chạy dưới user riêng không có `sudo`: `openmausbot serve --tunnel --no-open --no-pair`                       |
| Cổng HTTP cục bộ chính | `127.0.0.1:8799`  | API điều khiển, SSE sự kiện và giao diện Web cục bộ (`OMB_PORT`, không mở ra internet)                       |
| Cổng phụ nội bộ        | `127.0.0.1:8800`  | Webhook ingress cục bộ; kèm `127.0.0.1:8812` và Unix socket `origin.sock` riêng cho tiến trình giữ tunnel    |
| Claude Code CLI        | `2.1.337`         | `<home>/.npm-global/bin/claude` (phục vụ `Chief`, driver `claudeAgent`, model `claude-sonnet-5-5`)           |
| Codex CLI              | `0.174.0`         | `<home>/.npm-global/bin/codex` (phục vụ `Reviewer`, driver `codex`, model `gpt-6.1-terra`)                   |
| Command Code CLI       | `1.95.0`          | `<home>/.npm-global/bin/cmd` / `command-code` (phục vụ `Builder`, driver `commandCodeAgent`, DeepSeek flash) |

OpenMausBot `0.1.195` không mở Unix domain socket IPC riêng cho client điều khiển.
Toàn bộ nhóm lệnh CLI điều khiển không tương tác (`openmausbot status`, `bots`, `channels`, `send`, `run`, `wait`, `interrupt`, `events`, `export`, `set-model`, `team apply`) trong `dist-server/main-B2Z2QJVG.js` và `dist-server/mcp-server-HYLP426C.js` đều gọi trực tiếp HTTP JSON tới `http://127.0.0.1:8799`.

### 1.2. Xác thực cục bộ và ranh giới môi trường chạy

Khảo sát hàm `resolveRequestAuth` (`dist-server/chunk-D252WFRX.js`) và `inBotShell` (`dist-server/chunk-KSNQM2Z6.js`) cùng kiểm chứng thực tế bằng lệnh chỉ đọc cho thấy:

1. **Xác thực loopback tự động cho tiến trình cùng máy:** Trên máy Linux tự vận hành (`DESKTOP_MANAGED = false`, chế độ mặc định `loopbackTrust = "owner"`), mọi request HTTP tới `http://127.0.0.1:8799` không đi qua proxy ngoài và không mang header trình duyệt `Origin` đều được cấp phiên `{ kind: "loopback", scopes: ["admin", "client"] }` mà không cần mã ghép nối hay token.
2. **Kiểm chứng thực tế:** Chạy `openmausbot status --json`, `openmausbot channels --json`, `openmausbot token list --json` và `curl -s http://127.0.0.1:8799/api/threads/<threadId>/job` dưới user dịch vụ đều trả HTTP `200` ngay lập tức với `session.kind = "loopback"` và `botShell = false`.
3. **Đường dự phòng khi siết `OMB_LOOPBACK_TRUST=service`:** CLI có sẵn `openmausbot token create <name> --out <file> [--expires 90d]` để cấp Bearer token tĩnh gửi qua header `Authorization: Bearer <token>` hoặc biến môi trường `OPENMAUSBOT_TOKEN`.
4. **Hàng rào `inBotShell`:** Khi chạy bên trong shell công cụ của một bot (có một trong các biến `OMB_ENGINE_TAG`, `OMB_COMMS_TOKEN`, `OMB_HOOK_TOKEN_FILE`, `OMB_HOOK_URL`, `OMB_HARNESS_URL`, `OMB_BOT_ID`), CLI tự chặn thao tác quyền chủ máy; tiến trình `pnpm factory tick` chạy từ `systemd` độc lập nằm ngoài shell bot nên không vướng rào này.

### 1.3. Cơ chế giao lượt vào đúng thread mà không đánh thức Chief

Câu hỏi cốt lõi của `V03-8` là: trong group `"Factory"` (nơi `Chief` đang giữ vai `defaultResponder: { kind: "member", botId: "<chiefBotId>" }`), liệu một tiến trình cục bộ có gọi được đúng `Builder` hoặc `Reviewer` vào đúng thread của game mà **không đánh thức Chief** lúc bắt đầu lẫn lúc kết thúc lượt hay không.

Kiểm tra trực tiếp mã nguồn `dist-server/index.js` (`POST /api/groups/:id/messages`, `startGroupTurn`, `runGroupMemberTurn`) và `dist-server/chunk-AT37XEF7.js` (`roomResponders`) xác nhận **CÓ, hoàn toàn tất định**:

1. **Lúc bắt đầu lượt (`startGroupTurn`, `index.js:15504` & `roomResponders`, `chunk-AT37XEF7.js:235`):**
   - `roomResponders(text, members, defaultResponder, options.mentions)` giải quyết danh sách bot được chỉ định qua mảng `mentions` (`[<botId>]`) và thẻ `@<BotName>` trong `text` trước tiên.
   - Chỉ khi `mentioned.length === 0`, hàm mới rơi về `defaultResponder` (`Chief`).
   - Do đó, khi `tick` gửi tin có `@Builder` kèm `mentions: ["<builderBotId>"]` (hoặc `@Reviewer` kèm `mentions: ["<reviewerBotId>"]`), chỉ đúng một bot đó được khởi chạy trong `threadId` của game; `Chief` hoàn toàn đứng ngoài.
2. **Lúc kết thúc lượt (`runGroupMemberTurn`, `index.js:15492`):**
   - Ở v0.2, `Chief` tự thức dậy sau mỗi lượt của đồng đội là vì `Chief` giao việc qua công cụ `coordinate_bots`, tạo một assignment con trong `runtime.db` có `parentId` trỏ ngược về lượt của `Chief`.
   - Ngược lại, tin nhắn gửi qua `POST /api/groups/<channelId>/messages` (hoặc `openmausbot send`) tạo một **lượt gốc độc lập trong phòng** (`hop = 0`, `roomRoot2.parentId === undefined`).
   - Khi lượt gốc này kết thúc, `runGroupMemberTurn` chỉ tìm người trả lời kế tiếp bằng `roomResponders(replyText2, members, { kind: "mentions" })` (chỉ xét `@mention` trong câu trả lời, **không** xét `defaultResponder`).
   - Vì `Builder` và `Reviewer` kết thúc lượt bằng khối bàn giao không gắn thẻ `@Chief`, danh sách responder kế tiếp là rỗng (`[]`): lượt đóng lại sạch sẽ ở trạng thái `idle`, **Chief không bị đánh thức**, và giới hạn `MAX_GROUP_HOPS = 3` không bao giờ bị chạm tới vì mỗi bước kế tiếp do `tick` phát đi đều là một lượt gốc mới ở `hop = 0`.
3. **Kiểm chứng lệnh gửi chế độ `--dry-run`:**
   Chạy thử chỉ đọc `openmausbot send --channel Factory --task <threadId> --send-id spike-dry-run-test --dry-run --json "@Builder dry run test"` xác nhận CLI ánh xạ thẳng sang công cụ `send_channel_message` với đúng `channel_id`, `task_id`, `text` và khóa chống gửi trùng `send_id`.

### 1.4. Đối chứng khả năng chạy headless trực tiếp của 3 engine CLI (Đường B)

Để có cơ sở đối chiếu đầy đủ với phương án không qua MausBot, cả 3 CLI cài sẵn trên VPS cũng đã được kiểm tra tài liệu và mã nguồn tại chỗ:

| Vai      | CLI & phiên bản  | Lệnh không tương tác đã xác minh trên VPS                                                                                               | Đầu ra log / token / `costUsd`                                                                                                |
| -------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| Builder  | `cmd 1.95.0`     | `cmd -p "<prompt>" --output-format json --yolo --skip-onboarding --model deepseek/deepseek-v4.1-flash` (chạy tại `<worktree:builder>`)  | Xuất dòng NDJSON `{"type":"result","subtype":"success","usage":{...},"durationMs":...,"finalText":"..."}`; không có `costUsd` |
| Reviewer | `codex 0.174.0`  | `codex exec --json --dangerously-bypass-approvals-and-sandbox -C <worktree:review> -m gpt-6.1-terra "<prompt>"`                         | Xuất luồng sự kiện JSONL trên `stdout` và hỗ trợ `-o <file>` lưu tin nhắn cuối; không tự quy đổi `costUsd` gói thuê bao       |
| Chief    | `claude 2.1.337` | `claude -p "<prompt>" --output-format json --permission-mode bypassPermissions --model claude-sonnet-5-5` (chạy tại `<worktree:chief>`) | Xuất JSON kết quả kèm token, thời lượng và chi phí ước tính từ SDK                                                            |

---

## 2. So sánh Đường A và Đường B — Lý do chốt Đường A

`ADR-005` đặt quy tắc quyết định rõ ràng: nếu OpenMausBot `0.1.195` có API hoặc CLI cục bộ giao lượt vào đúng thread mà không đánh thức Chief thì `tick` gọi nó; nếu không có thì chuyển sang chạy Builder/Reviewer headless; tuyệt đối không dùng bot LLM làm cầu nối.

| Tiêu chí đánh giá                         | Đường A: `tick` gọi HTTP API cục bộ của OpenMausBot `0.1.195`                                                                      | Đường B: `tick` tự spawn 3 CLI headless (`cmd -p`, `codex exec`, `claude -p`)                                                                                                                                                         |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Không đánh thức Chief ở bước cơ học       | **Đạt 100%** (chỉ gọi `@Builder` / `@Reviewer` với `mentions: [<botId>]`; `Chief` chỉ được gọi khi `SHIP_GAME` / `ESCALATE_HUMAN`) | **Đạt 100%**                                                                                                                                                                                                                          |
| Mã mới phải viết & bảo trì ở `factory`    | **Rất nhỏ:** 1 client HTTP mỏng dùng `fetch` sẵn có của Node 24 gọi 3 route cục bộ trên `127.0.0.1:8799`                           | **Nặng:** phải tự viết 3 adapter spawn/timeout/kill, chuẩn hóa 3 định dạng NDJSON khác nhau và tự quản lý session                                                                                                                     |
| Tương thích `export-log` & `report`       | **Tương thích nguyên bản:** mọi lượt tự động ghi vào `usage/*.jsonl`, `usage/spans/*.jsonl` và `messages.db` theo đúng `threadId`  | **Vỡ chuỗi đo v0.3:** `export-log` (`V03-1`) không thấy lượt chạy ngoài MausBot nếu không viết lại bộ thu thập log                                                                                                                    |
| Đo `promptBytes.stable` & span (`V03-12`) | **Đo trực tiếp cùng thang với v0.2** từ `usage.jsonl` và `spans.jsonl`                                                             | Không có trường `promptBytes.stable` tương đương để so trước/sau với baseline v0.2                                                                                                                                                    |
| Theo dõi trực tiếp & can thiệp của người  | Người vận hành và mentor vẫn xem trực tiếp tiến độ từng bước trong cùng luồng chat `"Factory"` trên trình duyệt/điện thoại         | Mất khung chat thời gian thực cho các lượt của Builder và Reviewer ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md)) |
| Xử lý `costUsd: null` của Builder         | Không có `costUsd` từ engine, nhưng ghim đúng model `deepseek/deepseek-v4.1-flash` để `report` tính `estimated` + đếm token        | **Vẫn không có `costUsd`** (mã nguồn `command-code/dist/cli.mjs` xác nhận CLI gốc không xuất `costUsd` cho gói này)                                                                                                                   |
| Kiểm soát biến thực nghiệm v0.3           | **Giữ nguyên môi trường chạy bot của v0.2**, cô lập đúng tác động của `ADR-003` + `ADR-004` + `ADR-005`                            | Đổi đồng thời cả bộ điều phối lẫn harness chạy agent, làm nhiễu phép so KPI với v0.2                                                                                                                                                  |

**Quyết định kỹ thuật bên trong Đường A (HTTP trực tiếp vs gọi tiến trình CLI `openmausbot send`):**
`pnpm factory tick <slug>` sẽ gọi **trực tiếp HTTP API loopback (`http://127.0.0.1:8799`) bằng `fetch` của Node 24**, đồng thời tài liệu hóa lệnh `openmausbot` CLI tương đương 1-1 cho người vận hành:

1. Gọi thẳng `POST /api/groups/<channelId>/messages` truyền được mảng `mentions: ["<botId>"]` tường minh theo ID bot bên cạnh `@<BotName>` trong văn bản, loại bỏ hoàn toàn rủi ro lệch tên hiển thị (`sameNameRefusal`).
2. Không tốn chi phí khởi tạo tiến trình CLI mới (nạp ~40 chunk ESM và native addon) mỗi 60 giây cho từng game.
3. Gọi `GET /api/threads/<threadId>/job` ngay trước khi gửi chỉ mất vài mili-giây để kiểm tra chính xác cờ `conversation.busy` và `conversation.queued`.

---

## 3. Hợp đồng giao diện cho `V03-9` (`pnpm factory tick <slug>`)

### 3.1. Chữ ký lệnh và biến môi trường

```sh
pnpm factory tick <slug> [--thread <threadId>] [--dry-run] [--json]
```

| Biến môi trường            | Mặc định                 | Vai trò trong `tick`                                                                               |
| -------------------------- | ------------------------ | -------------------------------------------------------------------------------------------------- |
| `OPENMAUSBOT_URL`          | `http://127.0.0.1:8799`  | Địa chỉ máy chủ OpenMausBot cục bộ (chỉ cho phép loopback trừ khi có token tường minh)             |
| `OPENMAUSBOT_TOKEN`        | _(rỗng — dùng loopback)_ | Bearer token tùy chọn nếu máy chủ đặt `OMB_LOOPBACK_TRUST=service`                                 |
| `FACTORY_CHANNEL`          | `Factory`                | Tên hoặc UUID của room chứa đội bot (`Chief`, `Builder`, `Reviewer`)                               |
| `FACTORY_BUILDER_MENTION`  | `@Builder`               | Tên bot Builder trong room (bỏ `@` để đối chiếu tên bot khi tra `botId`)                           |
| `FACTORY_REVIEWER_MENTION` | `@Reviewer`              | Tên bot Reviewer trong room                                                                        |
| `FACTORY_CHIEF_MENTION`    | `@Chief`                 | Tên bot Chief trong room (chỉ dùng cho `SHIP_GAME` và `ESCALATE_HUMAN`)                            |
| `FACTORY_REVIEWER_LOGIN`   | _(bắt buộc như `next`)_  | Tài khoản GitHub của Reviewer (`parkhip-bot-junior`) để kiểm tính hợp lệ khi đọc trạng thái GitHub |

**Chốt an toàn môi trường:** Nếu phát hiện bất kỳ biến môi trường shell nội bộ nào của lượt bot (`OMB_BOT_ID`, `OMB_HARNESS_URL`, `OMB_COMMS_TOKEN`, `OMB_ENGINE_TAG`, `OMB_HOOK_TOKEN_FILE`, `OMB_HOOK_URL`), `tick` phải từ chối chạy ngay với mã thoát `2` để không bot nào tự gọi `tick` từ bên trong lượt của mình.

### 3.2. Khóa độc quyền, file trạng thái và gắn kết `threadId`

- **Khóa chống chồng lấn:** Dùng `flock -n` (hoặc khóa file độc quyền không chặn) trên `<fanplay>/repo/.factory/tick/<slug>.lock` để tại mọi thời điểm chỉ có tối đa 1 tiến trình `tick` chạy cho mỗi `<slug>`.
  Nếu không lấy được khóa, `tick` ghi nhận `noop_locked` và thoát `0` ngay.
- **File trạng thái chống giao trùng (`<fanplay>/repo/.factory/tick/<slug>.json`, ghi nguyên tử qua file tạm + `rename`):**
  ```json
  {
    "version": 1,
    "slug": "<slug>",
    "channelId": "<uuid>",
    "threadId": "<uuid>",
    "lastDispatchedKey": "<action>:<prOrIssue>:<headSha>:<lastEventId>",
    "lastSendId": "<sendId>",
    "dispatchedAt": "2026-12-06T09:00:00.000Z"
  }
  ```
- **Quy tắc xác định `threadId` của game trong room `"Factory"`:**
  1. Nếu truyền `--thread <threadId>`, xác minh `threadId` thuộc danh sách `tasks` của channel `"Factory"` rồi lưu vào `<slug>.json`.
  2. Nếu `<slug>.json` đã có `threadId` và task đó vẫn tồn tại trong channel `"Factory"`, dùng lại `threadId` đó.
  3. Nếu chưa có, gọi `GET /api/bots?messages=0`, lấy channel `"Factory"` và tìm duy nhất một task chưa lưu trữ (`archivedAt === undefined`) có tiêu đề bắt đầu bằng `[<slug>]` (hoặc khớp duy nhất qua `GET /api/search?q=game/<slug>`).
  4. Cập nhật `skills/new-game.md` ở `V03-9` để khi mở game mới trong group `"Factory"`, luồng chat của game luôn có tiêu đề chuẩn `[<slug>] <Tên game>` (nếu tìm thấy `0` hoặc `> 1` thread khớp, `tick` báo lỗi rõ và thoát `2`, tuyệt đối không đoán).

### 3.3. Luồng thực thi một nhịp `tick` và giao thức HTTP cục bộ

Mỗi lượt `tick` không bao giờ ngủ chờ CI mà chạy trọn vẹn trong vài giây theo đúng 6 bước:

1. **Đọc nhanh trạng thái GitHub và đóng bù issue sau auto-merge:**
   - Truy vấn nhánh `game/<slug>`, danh sách issue nhãn `game:<slug>`, các PR đang mở hoặc vừa gộp vào `game/<slug>`, trạng thái check `check` trên `headSha` và review gốc (`ADR-004`).
   - Vì GitHub chỉ tự chạy `Closes #<n>` khi PR gộp vào nhánh mặc định `main`, nếu phát hiện PR vào `game/<slug>` đã `merged` mà issue `#<n>` của PR đó vẫn `open`, `tick` gọi GitHub API đóng issue `#<n>` ngay trước khi tính bước tiếp theo.
2. **Tính quyết định tất định `decideNextStep`:**
   - Nếu có PR đang mở mà CI trên `headSha` vẫn đang `pending` / `in_progress`: không làm gì, thoát `0` (`noop_ci_pending`).
   - Ánh xạ `decision.action` sang người nhận trong room `"Factory"`:
     - `BUILD_ISSUE`, `FIX_PR`, `FIX_CI`, `FIX_REVIEW` → `Builder` (`mentions: [builderBotId]`, mở đầu bằng `@Builder`).
     - `REVIEW_PR`, `DIAGNOSE` → `Reviewer` (`mentions: [reviewerBotId]`, mở đầu bằng `@Reviewer`).
     - `SHIP_GAME`, `ESCALATE_HUMAN` → `Chief` (`mentions: [chiefBotId]`, mở đầu bằng `@Chief`).
3. **Kiểm tra khóa chống giao trùng `dedupKey`:**
   - Lập `dedupKey = "${decision.action}:${decision.pr ?? decision.issue ?? 0}:${decision.sha}:${lastEventId}"`, trong đó `lastEventId` là định danh sự kiện cuối tạo ra trạng thái đó trên GitHub (ID lượt CI `run_id`, ID review/comment mới nhất, hoặc SHA nhánh `game/<slug>` khi mở issue mới).
   - Nếu `dedupKey === state.lastDispatchedKey`: trạng thái này đã được giao rồi, thoát `0` (`noop_same_key`).
4. **Kiểm tra trạng thái rảnh của thread trên MausBot (`GET /api/threads/<threadId>/job`):**
   - **Bẫy kỹ thuật đã phát hiện trong mã nguồn (`index.js:13083`):** Endpoint `POST /api/groups/<channelId>/messages` khi thấy `threadWorking === true` với một `sendId` mới sẽ **tự xếp tin vào hàng đợi** (`202 { ok: true, queued: true }`) thay vì trả `409`.
   - Vì vậy `tick` **bắt buộc** gọi `GET http://127.0.0.1:8799/api/threads/<threadId>/job` trước khi gửi: nếu `conversation.busy === true`, `conversation.queued > 0`, hoặc `state` thuộc `["running", "waiting", "needs-input"]`, `tick` **không gửi tin** và **không ghi `lastDispatchedKey`**, chỉ ghi log `noop_thread_busy` rồi thoát `0` để nhịp 60 giây kế tiếp kiểm lại sau khi lượt hiện tại hoàn tất.
5. **Sinh `sendId` tất định và gửi HTTP `POST /api/groups/<channelId>/messages`:**
   - Theo `sendIdSchema` (`index.js:5808`), `sendId` bắt buộc khớp biểu thức chính quy `/^[A-Za-z0-9_-]{16,80}$/` (không chứa dấu `:` hay khoảng trắng).
   - Lập `sendId = "tick-" + sha256("${slug}:${dedupKey}").slice(0, 32)` (dài 37 ký tự, chỉ gồm `[a-f0-9-]`).
   - Giới hạn độ dài `text` của `POST /api/groups/<channelId>/messages` là `100.000` ký tự (rộng hơn mức `12.000` của `coordinate_bots`), nhưng vẫn giữ hàm cắt gọn log lỗi CI để tiết kiệm ngữ cảnh.
   - Request gửi đi:
     ```http
     POST http://127.0.0.1:8799/api/groups/<channelId>/messages HTTP/1.1
     Host: 127.0.0.1:8799
     Content-Type: application/json

     {
       "threadId": "<threadId>",
       "mentions": ["<targetBotId>"],
       "sendId": "tick-<32-hex>",
       "text": "@Builder\n<khối bàn giao + hướng dẫn hành động ngắn gọn>"
     }
     ```
   - Lệnh CLI tương đương khi người vận hành muốn kiểm tra hoặc gửi tay trên VPS:
     ```sh
     openmausbot send --thread <threadId> --send-id tick-<32-hex> --message-file <path> --json
     ```
6. **Xác nhận HTTP `202` và lưu nguyên tử `<slug>.json`:**
   - Khi nhận `202` với `{ "ok": true, "threadId": "<threadId>", "message": { "id": "..." } }`, cập nhật `lastDispatchedKey`, `lastSendId` và `dispatchedAt` vào `<slug>.json`.
   - **An toàn khi dừng đột ngột (`SIGKILL` giữa bước 5 và bước 6):** Nếu tiến trình bị giết ngay sau khi MausBot đã nhận HTTP `202` nhưng trước khi kịp ghi `<slug>.json`, lượt `tick` sau 60 giây tính lại cùng `dedupKey` và cùng `sendId`: nếu bot đang chạy thì bước 4 (`busy === true`) tự hoãn; nếu bot đã chạy xong mà trạng thái GitHub chưa đổi thì `acceptedSendMatch` của OpenMausBot nhận ra đúng `sendId` đã có trong `messages.db` và trả lại bản nhận cũ mà **không khởi chạy lượt trùng**, cho phép `tick` ghi bù `<slug>.json` an toàn.

### 3.4. Mã thoát, nhật ký vận hành và theo dõi token/chi phí

| Mã thoát | Ý nghĩa                                                                                                                                  | Hành vi của `systemd` / lượt sau                               |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| `0`      | Thành công: đã giao việc (`dispatched`) hoặc không cần hành động (`noop_locked`, `noop_ci_pending`, `noop_thread_busy`, `noop_same_key`) | Chờ nhịp timer 60 giây kế tiếp                                 |
| `1`      | Lỗi tạm thời: lỗi mạng/GitHub API, `127.0.0.1:8799` chưa phản hồi, HTTP `5xx` hoặc xung đột `409`                                        | Không ghi `lastDispatchedKey`; nhịp 60 giây kế tiếp tự thử lại |
| `2`      | Lỗi cấu hình/cú pháp: sai `<slug>`, thiếu nhánh `game/<slug>`, không tìm thấy hoặc trùng `threadId`, chạy trong bot shell                | Ghi lỗi rõ ra `stderr` / `journalctl` để người vận hành xử lý  |

- **Log điều phối:** Mỗi lượt `tick` in đúng 1 dòng JSON (khi `--json`) hoặc 1 dòng tóm tắt có mốc thời gian ra `stdout`, đọc trực tiếp qua `journalctl -u fanplay-tick.service`.
  Độ trễ bàn giao `p50` / `p95` (`ADR-005`, `ADR-007`) đo chính xác từ mốc hoàn tất CI/review trên GitHub tới `startedAt` của lượt bot tương ứng trong `usage.jsonl`.
- **Ghi nhận token và chi phí:** Mọi lượt do `tick` kích hoạt đều được OpenMausBot ghi vào `<home>/.openmausbot/usage/YYYY-MM.jsonl` (với `trigger: { "kind": "owner" }` và tin nhắn gốc mang cờ `via: "api"` trong `messages.db`), `<home>/.openmausbot/usage/spans/YYYY-MM-DD.jsonl` và `messages.db`, nên `pnpm factory export-log <slug>` và `pnpm factory report <slug>` hoạt động liền mạch không cần sửa định dạng.

---

## 4. Trả lời câu hỏi: "Giữ MausBot để làm gì?"

### 4.1. Kiểm toán các ma sát runtime ở v0.2 và vấn đề `costUsd: null`

Trước khi quyết định giữ hay bỏ MausBot, đối chiếu từng ma sát thực tế đã ghi nhận ở v0.2 (`color-slide`):

1. **21 lượt chuyển tin cơ học của Chief (`B7`, `$1.96`), kẹt `MAX_GROUP_HOPS = 3` (`S5`, `76,8p`) và lỗi `coordinate_bots` từ chối `rework: false` (`S13`):**
   Cả ba sự cố này đều bắt nguồn từ việc dùng MausBot làm **máy trạng thái điều phối qua Chief và `coordinate_bots`**.
   Khi chuyển sang `tick` gọi thẳng `POST /api/groups/<channelId>/messages`, toàn bộ đường đi qua Chief và `coordinate_bots` bị cắt bỏ triệt để.
2. **Bot tự ý gọi `close_thread` khi kết thúc lượt (`S4`):**
   Mã nguồn `dist-server/chunk-RSX3LZVL.js` (`TOOL_SCOPE_SUPPORT`) và `dist-server/chunk-NFZHPK52.js` (`parseToolScope`) xác nhận cả 3 driver (`claudeAgent`, `codex`, `commandCodeAgent`) đều hỗ trợ chặn công cụ MCP ở tầng máy chủ qua `toolScope.deny`.
   Khóa cứng `mcp:agents:close_thread` cho cả 3 bot (và khóa thêm `mcp:agents:coordinate_bots` cho `Builder`, `Reviewer`, và cả `Chief` sau khi `tick` tiếp nhận điều phối) biến luật cấm trong prompt thành cổng kỹ thuật (`ADR-006`).
3. **Thao tác dán tay charter vào UI dễ lệch phiên bản (`mausbot-setup.md` mục 3 & 7):**
   OpenMausBot `0.1.195` đã có lệnh `openmausbot team apply <file>` (`main-B2Z2QJVG.js:199`) đọc trực tiếp file charter từ đĩa (`soul: { file: ... }`), model, `cwd`, `approval: full`, `computer: off` và `tools.deny`, loại bỏ việc mở trình duyệt dán đè thủ công.
4. **`costUsd: null` và `model: "agent-default"` ở mọi lượt của Builder (`B9`):**
   - Kiểm tra trực tiếp mã nguồn `command-code` `1.95.0` (`dist/cli.mjs`, các hàm `publishContextUsage` và `promptResult`) chứng minh: với model `deepseek/deepseek-v4.1-flash` chạy trên gói Command Code, **chính CLI `command-code` không trả về `costUsd`** ở cả giao thức ACP lẫn chế độ headless `cmd -p --output-format json` (chỉ xuất `inputTokens`, `outputTokens`, `cacheReadTokens`, `cacheWriteTokens`).
     Vì vậy, **bỏ MausBot sang chạy headless không khắc phục được `costUsd: null`**.
   - Ngược lại, việc `usage.jsonl` ở v0.2 ghi `"model": "agent-default"` là do cấu hình `Builder` trong MausBot để mặc định `agent-default` thay vì chọn mã model cụ thể, dù `openmausbot models --json` trên VPS đã liệt kê sẵn `deepseek/deepseek-v4.1-flash` trong danh sách model của `commandCode`.
   - Chỉ cần chạy một lần `openmausbot set-model Builder --model commandCode/deepseek/deepseek-v4.1-flash`, mọi dòng `usage.jsonl` ở v0.3 sẽ ghi đúng `"model": "deepseek/deepseek-v4.1-flash"`, khớp thẳng vào bảng giá `estimated` của `report-mausbot.ts` (`V03-1`) bên cạnh chỉ số chính là token và % hạn mức gói trước/sau lượt chạy (`ADR-007`).

### 4.2. Bốn giá trị thực tế mà MausBot đảm nhận ở v0.3

Sau khi gỡ bỏ vai trò điều phối, MausBot được giữ lại trong v0.3 cho đúng 4 việc mà nếu bỏ đi thì `tools/factory/` sẽ phải tự viết lại:

1. **Cổng giao tiếp từ xa trên trình duyệt và điện thoại (`serve --tunnel`, `/pair`):** Người vận hành và mentor trao đổi với `Chief` ở 3 điểm chạm có kế hoạch (duyệt `BRIEF.md`, nhận kết quả `SHIP_GAME`, xử lý `ESCALATE_HUMAN`) và quan sát trực tiếp tiến độ của `Builder`/`Reviewer` mà không cần mở SSH vào VPS.
2. **Harness thống nhất cho 3 CLI khác họ (`claudeAgent`, `codex`, `commandCodeAgent`):** Quản lý phiên đăng nhập bền, khôi phục ngữ cảnh theo thread (`roomSessions`), phát hiện lượt treo không có tín hiệu sau 20 phút, dừng khẩn cấp (`openmausbot interrupt`) và khóa phạm vi công cụ MCP (`toolScope.deny`).
3. **Nguồn dữ liệu đo lường duy nhất (`usage.jsonl`, `spans.jsonl`, `messages.db`):** Cung cấp đầu vào chuẩn cho `pnpm factory export-log <slug>` (`V03-1`), `pnpm factory report <slug>` (`ADR-007`) và phép đo giảm `promptBytes.stable` cùng số lần đọc lại tài liệu ở `V03-12` (`ADR-006`).
4. **Giữ sạch biến kiểm soát của thí nghiệm v0.3:** Giữ nguyên runtime thực thi agent như v0.2 giúp đo tách biệt tác động thật sự của cổng PR gốc (`ADR-004`), bỏ kiểm lặp (`ADR-003`) và điều phối tất định `tick` (`ADR-005`).

### 4.3. Chi phí còn lại của MausBot và điều kiện mở ADR gỡ bỏ ở v0.4+

Khảo sát `index.js:15450-15475` cũng ghi nhận rõ hai chi phí cố hữu khi chạy qua room của MausBot:

1. OpenMausBot ghép thêm khoảng `18–19 KB` system prompt quản trị phòng chat (`File locations`, `People`, `Long-running commands`, `MCP servers`, `Computer`, `Recent work`...) vào `promptBytes.stable` của mỗi lượt.
2. Trong room dùng chung nhiều bot có `cwd` khác nhau, tiến trình engine khởi động tại `<home>/.openmausbot/workspaces/<botId>` và nhận đường dẫn `<worktree:builder|review|chief>` qua mục `File locations` trong system prompt thay vì đặt `cwd` tiến trình trực tiếp tại worktree.

Hai điểm này không gây lỗi ở v0.2 (nhờ prompt cache đạt `95–96,7%`), nhưng là giới hạn trần nếu muốn tối giản prompt xuống mức tối thiểu tuyệt đối.
Vì vậy, **không mở `ADR-010` gỡ bỏ MausBot ở v0.3**; quyết định này sẽ được xem lại bằng một ADR mới ở v0.4+ nếu thỏa một trong các điều kiện sau:

- Người vận hành quyết định thu gọn `Chief` thành công cụ lập kế hoạch chạy theo lệnh ở máy ([Phân tích v0.2, mục 4.2](../v0.2/analysis.md#42-quyết-định-nền-chưa-được-đặt-câu-hỏi-đề-xuất-xét-ở-v04)) và không còn nhu cầu dùng giao diện chat Web/điện thoại cho mentor.
- Sau `V03-12`, phần system prompt của bản thân MausBot chiếm tỉ trọng gây nghẽn hạn mức gói hoặc làm giảm chất lượng suy luận của model nhỏ.
- Bản cập nhật tương lai của OpenMausBot thay đổi chính sách xác thực loopback hoặc khóa API `/api/groups/<channelId>/messages`.

---

## 5. Danh mục việc cấu hình đi kèm khi triển khai `V03-9`

Để Đường A vận hành trơn tru ngay khi `V03-9` lên VPS (không làm trong lượt spike chỉ đọc này):

1. Ghim rõ model cho Builder trên MausBot: `openmausbot set-model Builder --model commandCode/deepseek/deepseek-v4.1-flash`.
2. Khóa cứng công cụ MCP không được phép dùng (`mcp:agents:close_thread` cho cả 3 bot; `mcp:agents:coordinate_bots` cho `Builder` và `Reviewer`, và cho cả `Chief` khi chuyển hẳn sang `tick`) qua `openmausbot team apply` hoặc `PATCH /api/bots/<botId>`.
3. Cài đặt `fanplay-tick@.service` + `fanplay-tick@.timer` (hoặc quét danh sách game đang mở mỗi 60 giây) chạy dưới cùng user `factory` ngoài bot shell, dùng đúng hợp đồng ở mục 3.
