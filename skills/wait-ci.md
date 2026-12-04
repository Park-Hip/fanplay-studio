# Skill: wait-ci

**Ai dùng:** Chief, sau mỗi tin bàn giao của Builder hoặc Reviewer (và ngay sau khi chia xong issue hoặc merge xong PR).
**Đầu vào:** `<slug>` của game.
**Đầu ra:** CI (nếu đang chạy) đã hoàn tất trên SHA mới nhất, kèm `Action: <TRẠNG THÁI>` và khối tin bàn giao chuẩn để Chief chuyển bước tiếp theo.

## Vì sao dùng `pnpm factory next <slug>`

Bot trong MausBot chỉ chạy khi có tin nhắn gọi, và GitHub không báo vào group khi CI xong.
Ở luồng v0.2, toàn bộ việc kiểm cổng PR, chờ CI (polling mỗi 20 giây, tối đa 20 phút, không tốn token model), đọc `VERDICT:` / `DIAGNOSIS:` và ghép tên mention đúng được gói gọn trong một lệnh CLI duy nhất.
Chief không tự chạy vòng lặp `gh pr checks` thủ công, không tự viết lại trạng thái CI và không gõ tay tên mention.

## Các bước

Chạy trong worktree `chief`.

1. Chạy lệnh điều phối cho game:

   ```sh
   pnpm factory next <slug>
   ```

   Các cờ tuỳ chọn (khi cần kiểm tra nâng cao): `--timeout <sec>` (mặc định `1200` = 20 phút), `--interval <sec>` (mặc định `20` giây), `--json`.
   - Nếu có PR đang mở vào `game/<slug>` và CI đang chạy, lệnh tự in dòng tiến trình lên stderr, chờ job `check` của workflow `CI` hoàn tất trên SHA mới nhất, và tự kiểm lại nếu có commit mới được push trong lúc chờ.
   - Nếu tiến trình shell bị ngắt trước hạn 20 phút (ví dụ giới hạn thời gian một lệnh của công cụ chạy) trong khi CI vẫn đang chạy: **không kết thúc lượt**, chạy lại ngay `pnpm factory next <slug>` trong cùng lượt.

2. Đọc dòng `Action: <TRẠNG THÁI>` ở đầu kết quả và xử lý đúng theo bảng 8 trạng thái:

   | Trạng thái       | Ý nghĩa                                                                               | Hành động của Chief                                                                                                    |
   | ---------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
   | `BUILD_ISSUE`    | Chưa có PR mở; có issue mở đã thoả mãn hết phụ thuộc                                  | Dán nguyên văn khối bàn giao vào group để gọi Builder                                                                  |
   | `FIX_CI`         | PR qua cổng nhưng CI đỏ trên SHA mới nhất (đã đính kèm tên job và tối đa 30 dòng log) | Dán nguyên văn khối bàn giao vào group để trả Builder sửa CI                                                           |
   | `REVIEW_PR`      | PR qua cổng và CI xanh trên SHA mới nhất, chưa có `VERDICT:` hợp lệ cho SHA đó        | Dán nguyên văn khối bàn giao vào group để gọi Reviewer chấm PR                                                         |
   | `FIX_REVIEW`     | Có `VERDICT: FAIL` lần 1, hoặc đã có comment `DIAGNOSIS:` mới hơn lần `FAIL` trước đó | Dán nguyên văn khối bàn giao vào group để gọi Builder sửa                                                              |
   | `DIAGNOSE`       | Cùng issue nhận ≥ 2 lần `VERDICT: FAIL` liên tiếp và chưa có `DIAGNOSIS:` mới hơn     | Dán nguyên văn khối bàn giao vào group để giao Reviewer chẩn đoán (`DIAGNOSIS:` trên issue)                            |
   | `MERGE_PR`       | PR qua cổng, CI xanh và có `VERDICT: PASS` hợp lệ trên đúng SHA mới nhất              | Không gửi khối này vào chat; chạy `pnpm factory merge-pr <pr> --apply` (`skills/merge-pr.md`) rồi chạy lại `next` ngay |
   | `SHIP_GAME`      | Mọi issue nhãn `game:<slug>` đã đóng và không còn PR mở vào `game/<slug>`             | Thực hiện ngay `skills/ship-game.md` trong cùng lượt, rồi gửi người link chơi thử + PR vào `main`                      |
   | `ESCALATE_HUMAN` | Quá hạn chờ CI, PR vi phạm cổng, `VERDICT: BLOCKED`, hoặc sau `DIAGNOSIS:` vẫn `FAIL` | Dán nguyên văn khối bàn giao vào group để báo người vận hành quyết định                                                |

3. Nguyên tắc chống sai sót khi gửi tin:
   - Chỉ dán nguyên văn khối bàn giao (phần nằm sau dòng `Action: ...`) theo mẫu `AGENTS.md` mà lệnh đã in sẵn (tên mention lấy từ `FACTORY_CHIEF_MENTION`, `FACTORY_BUILDER_MENTION`, `FACTORY_REVIEWER_MENTION`).
   - Không đọc code hay diff; không tự biên tập lại trạng thái CI hay gõ tay `@Builder` / `@Reviewer`.

## Dự phòng thủ công (chỉ cho PR ngoài luồng `game/<slug>`)

Với các PR bảo trì không nhắm vào nhánh `game/<slug>` (ví dụ PR đồng bộ công cụ do người giao kiểm), `pnpm factory next <slug>` không áp dụng; khi đó có thể theo dõi trực tiếp bằng:

```sh
gh pr checks <pr> --watch --interval 20
```

Còn với mọi PR của game trên `game/<slug>`, luôn dùng `pnpm factory next <slug>`.
