# Skill: wait-ci

**Ai dùng:** Bộ điều phối tất định `pnpm factory tick` trên máy chủ / VPS (systemd timer 60 giây, ngoài shell của bot); người vận hành hoặc Chief chỉ dùng `pnpm factory next <slug>` khi cần kiểm tra chẩn đoán thủ công.
**Đầu vào:** `<slug>` của game (hoặc `--all` để quét mọi nhánh `game/*` đang mở).
**Đầu ra:** Đóng bù các issue có PR đã auto-merge vào `game/<slug>`, tính bước tiếp theo bằng `decideNextStep`, và (khi CI đã hoàn tất, trạng thái mới chưa giao và thread rảnh) gửi lượt trực tiếp cho đúng bot (`@Builder`, `@Reviewer`, hoặc `@Chief`) qua HTTP API cục bộ của OpenMausBot rồi thoát ngay (không ngủ chờ CI).

## Kiến trúc điều phối v0.3 (`ADR-005` & `spike-mausbot.md` Đường A)

Ở v0.3, LLM (`Chief` + `coordinate_bots`) được đưa hoàn toàn ra khỏi đường chuyển trạng thái cơ học:

1. **Systemd timer 60 giây (`fanplay-tick.timer` / `fanplay-tick@<slug>.timer`):** kích hoạt `pnpm factory tick --all --json` (hoặc `pnpm factory tick <slug> --json`) dưới user `factory` bên ngoài bot shell, bọc thêm `flock -n`.
2. **Khóa độc quyền và chống giao trùng mỗi game:**
   - Khóa không chặn `<repo>/.factory/tick/<slug>.lock` (`O_EXCL` + phát hiện PID chết) đảm bảo tại mọi thời điểm chỉ có tối đa 1 tiến trình `tick` chạy cho mỗi `<slug>` (`noop_locked` nếu đang bận).
   - File trạng thái nguyên tử `<repo>/.factory/tick/<slug>.json` lưu `dedupKey = "<action>:<pr|issue|0>:<headSha>:<lastEventId>"` và `lastSendId`; thấy lại đúng khóa đã giao thì thoát `0` (`noop_same_key`).
3. **Giao trực tiếp qua loopback HTTP API (`http://127.0.0.1:8799`):**
   - Kiểm tra `GET /api/threads/<threadId>/job` trước khi gửi: nếu `conversation.busy === true`, `conversation.queued > 0`, hoặc `state` thuộc `["running", "waiting", "needs-input"]` thì hoãn sang nhịp sau (`noop_thread_busy`), không xếp hàng đợi mù và không ghi `lastDispatchedKey`.
   - Gửi `POST /api/groups/<channelId>/messages` với `{ threadId, mentions: [targetBotId], sendId: "tick-<32-hex>", text }` tạo lượt gốc độc lập (`hop = 0`): chỉ đúng 1 bot đích chạy, **Chief không bị đánh thức** ở các bước của Builder/Reviewer, và `sendId` tất định bảo vệ chống chạy đúp cả khi tiến trình bị dừng đột ngột (`SIGKILL`) ngay trước bước lưu file.

## Lệnh `pnpm factory tick`

```sh
pnpm factory tick <slug> [--thread <threadId>] [--dry-run] [--json]
pnpm factory tick --all [--dry-run] [--json]
```

### Luồng 6 bước trong một nhịp `tick` (không chờ CI)

1. **Hàng rào môi trường & khóa `<slug>.lock`:** từ chối ngay với mã thoát `2` nếu phát hiện biến môi trường của bot shell (`OMB_BOT_ID`, `OMB_HARNESS_URL`, `OMB_COMMS_TOKEN`, `OMB_ENGINE_TAG`, `OMB_HOOK_TOKEN_FILE`, `OMB_HOOK_URL`) hoặc `OPENMAUSBOT_URL` không phải loopback mà thiếu `OPENMAUSBOT_TOKEN`.
2. **Đọc GitHub & đóng bù issue sau auto-merge:** truy vấn nhánh `game/<slug>`, issue nhãn `game:<slug>` và PR vào `game/<slug>`; nếu PR đã `merged` mà issue `#<n>` vẫn `open`, tự đóng issue `#<n>` trước khi tính bước kế tiếp.
3. **Tính `decideNextStep` không chặn:**
   - Nếu PR đang mở mà CI trên `headSha` vẫn `pending` / `in_progress` (hoặc vừa `APPROVED` có `auto_merge` đang chờ GitHub gộp): thoát `0` (`noop_ci_pending`).
   - Nếu chưa tạo issue nào hoặc mọi issue đã đóng và đã có PR `game/<slug> -> main`: thoát `0` (`noop_done`).
   - Ánh xạ người nhận theo 8 hành động:

   | Hành động        | Ý nghĩa                                                                                          | Bot nhận trên room `"Factory"` |
   | ---------------- | ------------------------------------------------------------------------------------------------ | ------------------------------ |
   | `BUILD_ISSUE`    | Chưa có PR mở; có issue mở đã thỏa hết phụ thuộc                                                 | `@Builder`                     |
   | `FIX_PR`         | PR vi phạm cổng `pr-policy` (mẫu body, phạm vi file, chạm contract/`readiness`, làm yếu test)    | `@Builder`                     |
   | `FIX_CI`         | PR qua cổng nhưng CI đỏ lần 1 (hoặc đã có `DIAGNOSIS:` mới hơn lần CI đỏ trước)                  | `@Builder`                     |
   | `REVIEW_PR`      | PR qua cổng và CI xanh trên `headSha`, chưa có review gốc khớp `commit_id === headSha`           | `@Reviewer`                    |
   | `FIX_REVIEW`     | Có review `CHANGES_REQUESTED` lần 1, hoặc đã có `DIAGNOSIS:` mới hơn lần review trước            | `@Reviewer` -> `@Builder` sửa  |
   | `DIAGNOSE`       | Trượt `CHANGES_REQUESTED` ≥ 2 lần, trượt `FIX_CI` ≥ 2 lần liên tiếp, hoặc Builder báo `BLOCKED:` | `@Reviewer`                    |
   | `SHIP_GAME`      | Mọi issue nhãn `game:<slug>` đã đóng, chưa mở PR ship vào `main`                                 | `@Chief`                       |
   | `ESCALATE_HUMAN` | PR `sync/*`, Reviewer `BLOCKED:`, vướng phụ thuộc, hoặc sau `DIAGNOSIS:` vẫn lỗi / `BLOCKED:`    | `@Chief` (báo người vận hành)  |

4. **Kiểm `dedupKey`:** trùng `state.lastDispatchedKey` -> thoát `0` (`noop_same_key`).
5. **Giải quyết `threadId` & kiểm rảnh `/job`:** ưu tiên `--thread <id>`, sau đó `threadId` đã lưu trong `<slug>.json`, hoặc tìm duy nhất 1 luồng chưa lưu trữ có tiêu đề mở đầu bằng `[<slug>]` trong channel `FACTORY_CHANNEL` (mặc định `Factory`; nếu `0` hoặc `> 1` luồng khớp thì thoát `2`).
6. **Gửi tin kèm `sendId` tất định & ghi nguyên tử `<slug>.json`:** nhận HTTP `200`/`202` `{ ok: true }` thì ghi file tạm rồi `rename` sang `.factory/tick/<slug>.json`.

### Mã thoát

- `0`: Thành công (`dispatched`, `dry_run`, `noop_locked`, `noop_done`, `noop_ci_pending`, `noop_same_key`, `noop_thread_busy`).
- `1`: Lỗi tạm thời (mạng, GitHub API, `127.0.0.1:8799` chưa phản hồi, HTTP `5xx` / `409`) — **không** ghi `lastDispatchedKey`, nhịp 60 giây sau tự thử lại.
- `2`: Lỗi cấu hình/cú pháp (sai `<slug>`, thiếu nhánh `game/<slug>`, lệch/trùng `threadId`, chạy trong bot shell).

## Công cụ kiểm tra chẩn đoán thủ công (`pnpm factory next <slug>`)

Khi người vận hành cần xem trực tiếp khối bàn giao hoặc chờ CI tương tác trên terminal (hoặc Chief cần đọc nhanh trạng thái với `--timeout 0` khi người hỏi):

```sh
pnpm factory next <slug> [--timeout <sec>] [--interval <sec>] [--json]
```

Với các PR bảo trì ngoài nhánh `game/<slug>` (ví dụ PR công cụ vào `main`), theo dõi trực tiếp bằng `gh pr checks <pr> --watch --interval 20`.
