# Skill: wait-ci

**Ai dùng:** dịch vụ tất định `pnpm factory tick` trên máy chủ (systemd timer 60 giây, ngoài shell của bot); người vận hành hoặc Chief chỉ dùng `pnpm factory next <slug>` khi kiểm tra chẩn đoán thủ công.
**Đầu vào:** `<slug>` hoặc `--all`.
**Đầu ra:** đóng bù issue có PR đã auto-merge vào `game/<slug>`, tính `decideNextStep`, và (khi CI đã xong, khóa trạng thái mới và luồng rảnh) gửi lượt trực tiếp cho đúng bot qua HTTP API cục bộ của OpenMausBot rồi thoát ngay ([ADR-005](../factory/archive/decisions/adr-005-deterministic-state-coordinator.md), [biên bản spike](../factory/archive/versions/v0.3/spike-mausbot.md)).

## Lệnh và luồng 6 bước của `pnpm factory tick`

```sh
pnpm factory tick <slug> [--thread <threadId>] [--dry-run] [--json]
pnpm factory tick --all [--dry-run] [--json]
```

1. **Hàng rào môi trường & khóa `<repo>/.factory/tick/<slug>.lock`:** từ chối với mã thoát `2` nếu chạy bên trong shell của bot (`OMB_*`) hoặc `OPENMAUSBOT_URL` không phải loopback mà thiếu `OPENMAUSBOT_TOKEN`; nếu `<slug>.lock` đang được giữ bởi PID sống thì thoát `0` (`noop_locked`).
2. **Đóng bù issue sau auto-merge:** nếu PR vào `game/<slug>` đã `merged` mà issue `#<n>` vẫn `open`, tự đóng issue `#<n>` trước khi tính bước tiếp.
3. **Tính `decideNextStep` không ngủ chờ:**
   - Nếu CI trên `headSha` đang chạy (hoặc PR đã `APPROVED` kèm `auto_merge` đang chờ GitHub gộp) → thoát `0` (`noop_ci_pending`).
   - Nếu chưa có issue mở hoặc đã có PR `game/<slug> -> main` → thoát `0` (`noop_done`).
   - Ánh xạ 8 hành động sang người nhận trong room `"Factory"`:
     - `@Builder`: `BUILD_ISSUE`, `FIX_PR`, `FIX_CI` (lần 1 hoặc sau `DIAGNOSIS:`), `FIX_REVIEW` (lần 1 hoặc sau `DIAGNOSIS:`).
     - `@Reviewer`: `REVIEW_PR`, `DIAGNOSE` (trượt `CHANGES_REQUESTED` ≥ 2 lần, trượt `FIX_CI` ≥ 2 lần liên tiếp, hoặc Builder đăng `BLOCKED:`).
     - `@Chief`: `SHIP_GAME`, `ESCALATE_HUMAN` (PR `sync/*`, Reviewer `BLOCKED:`, vướng phụ thuộc, vẫn lỗi sau `DIAGNOSIS:`, hoặc PR đã `APPROVED` nhưng đổi file do người bảo trì sở hữu như `pnpm-lock.yaml` nên chờ Code Owner review của người).
4. **Chống giao trùng (`dedupKey`):** so `dedupKey = "<action>:<pr|issue|0>:<headSha>:<lastEventId>"` với `.factory/tick/<slug>.json`; nếu trùng → thoát `0` (`noop_same_key`).
5. **Giải quyết `threadId` & kiểm rảnh `/api/threads/<threadId>/job`:** ưu tiên `--thread`, `threadId` đã lưu, hoặc duy nhất 1 luồng chưa lưu trữ mở đầu bằng `[<slug>]` (nếu `0` hoặc `> 1` luồng khớp → thoát `2`). Nếu luồng đang `busy`, `queued > 0` hoặc `running`/`waiting`/`needs-input` → thoát `0` (`noop_thread_busy`), không ghi khóa.
6. **Gửi `POST /api/groups/<channelId>/messages` (`hop = 0`):** đính kèm `mentions: [targetBotId]` và `sendId: "tick-<32-hex>"` chống chạy đúp kể cả khi `SIGKILL`, rồi ghi nguyên tử `.factory/tick/<slug>.json`.

Mã thoát: `0` thành công / `noop_*`; `1` lỗi tạm thời (không ghi khóa, nhịp sau tự thử lại); `2` lỗi cấu hình/cú pháp.

## Kiểm tra chẩn đoán thủ công

```sh
pnpm factory next <slug> [--timeout <sec>] [--interval <sec>] [--json]
```

Với PR công cụ ngoài nhánh `game/*`, chờ CI trực tiếp bằng `gh pr checks <pr> --watch --interval 20`.
