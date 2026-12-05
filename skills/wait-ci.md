# Skill: wait-ci

**Ai dùng:** Chief, mỗi khi được đánh thức trong lúc làm một game: sau khi chia xong issue, khi Builder hoặc Reviewer trả kết quả về, và ngay sau khi merge xong PR.
**Đầu vào:** `<slug>` của game.
**Đầu ra:** CI (nếu đang chạy) đã hoàn tất trên SHA mới nhất, kèm `Action: <TRẠNG THÁI>`, khối tin bàn giao chuẩn, và (khi bước tiếp là của Builder hay Reviewer) tham số `coordinate_bots` dựng sẵn.

## Vì sao dùng `pnpm factory next <slug>` và `coordinate_bots`

Bot trong MausBot chỉ chạy khi được gọi, và GitHub không báo vào group khi CI xong.
Toàn bộ việc kiểm cổng PR, chờ CI (polling mỗi 20 giây, tối đa 20 phút, không tốn token model), đọc `VERDICT:` / `DIAGNOSIS:` và dựng nội dung giao việc được gói trong một lệnh CLI.

Chief giao việc bằng công cụ `coordinate_bots` của MausBot, không bằng @mention trong group.
MausBot chỉ theo chuỗi @mention giữa các bot tối đa 3 lượt sau mỗi tin của người (`MAX_GROUP_HOPS` trong OpenMausBot 0.1.195), rồi dừng im lặng: một issue cần 5 lượt nên chuỗi @mention luôn kẹt giữa chừng.
Việc giao qua `coordinate_bots` là một assignment bền (lưu trong `runtime.db`, chạy lại một lần nếu MausBot khởi động lại): brief được đăng vào group, câu trả lời cuối của Builder hay Reviewer tự quay về và đánh thức Chief trong cùng cuộc trò chuyện, không giới hạn số vòng.
Chi tiết cơ chế: [runtime-contract.md](https://github.com/milind-soni/OpenMausBot/blob/main/docs/runtime-contract.md).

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
   | `BUILD_ISSUE`    | Chưa có PR mở; có issue mở đã thoả mãn hết phụ thuộc                                  | Giao Builder bằng `coordinate_bots` (bước 3)                                                                           |
   | `FIX_CI`         | PR qua cổng nhưng CI đỏ trên SHA mới nhất (đã đính kèm tên job và tối đa 30 dòng log) | Giao Builder sửa CI bằng `coordinate_bots` (bước 3)                                                                    |
   | `REVIEW_PR`      | PR qua cổng và CI xanh trên SHA mới nhất, chưa có `VERDICT:` hợp lệ cho SHA đó        | Giao Reviewer chấm PR bằng `coordinate_bots` (bước 3)                                                                  |
   | `FIX_REVIEW`     | Có `VERDICT: FAIL` lần 1, hoặc đã có comment `DIAGNOSIS:` mới hơn lần `FAIL` trước đó | Giao Builder sửa bằng `coordinate_bots` (bước 3)                                                                       |
   | `DIAGNOSE`       | Cùng issue nhận ≥ 2 lần `VERDICT: FAIL` liên tiếp và chưa có `DIAGNOSIS:` mới hơn     | Giao Reviewer chẩn đoán (`DIAGNOSIS:` trên issue) bằng `coordinate_bots` (bước 3)                                      |
   | `MERGE_PR`       | PR qua cổng, CI xanh và có `VERDICT: PASS` hợp lệ trên đúng SHA mới nhất              | Không gửi khối này vào chat; chạy `pnpm factory merge-pr <pr> --apply` (`skills/merge-pr.md`) rồi chạy lại `next` ngay |
   | `SHIP_GAME`      | Mọi issue nhãn `game:<slug>` đã đóng và không còn PR mở vào `game/<slug>`             | Thực hiện ngay `skills/ship-game.md` trong cùng lượt, rồi gửi người link chơi thử + PR vào `main`                      |
   | `ESCALATE_HUMAN` | Quá hạn chờ CI, PR vi phạm cổng, `VERDICT: BLOCKED`, hoặc sau `DIAGNOSIS:` vẫn `FAIL` | Dán nguyên văn khối bàn giao vào group để báo người vận hành quyết định, rồi kết thúc lượt                             |

3. Giao việc cho Builder hoặc Reviewer:
   - Dòng cuối của kết quả là một object JSON, ngay sau dòng `Giao việc: gọi coordinate_bots ...`.
     Gọi công cụ `coordinate_bots` với **đúng** các trường đó (`bot_ids`, `reason`, `rework`, `done_when`, `message`), không thêm, bớt hay sửa chữ nào.
   - Sau khi gọi, kết thúc lượt bằng một dòng ngắn trong group, ví dụ `Đã giao Reviewer chấm PR #46 @ a745fad.`, không gắn thẻ ai.
     Kết quả của teammate sẽ tự đánh thức bạn; khi đó quay lại bước 1.
   - Khi được đánh thức bằng kết quả của teammate, không tin lời kể trong kết quả: luôn chạy lại bước 1 để quyết định từ GitHub.
   - Nếu `coordinate_bots` từ chối vì trùng việc đã giao (lần trước kết thúc mà không có kết quả trên GitHub), gọi lại đúng tham số đó với `"rework": true`.
   - Nếu `coordinate_bots` từ chối vì lý do khác (hết ngân sách, quá độ sâu, không tìm thấy bot) hoặc công cụ không có: dán nguyên văn khối bàn giao (phần giữa dòng `Action: ...` và dòng `Giao việc`) vào group kèm nguyên văn lỗi, và báo người.

4. Nguyên tắc chống sai sót:
   - Không đọc code hay diff; không tự biên tập lại trạng thái CI, nội dung giao việc hay tên bot.
   - Không gọi `close_thread` trong group.

## Dự phòng thủ công (chỉ cho PR ngoài luồng `game/<slug>`)

Với các PR bảo trì không nhắm vào nhánh `game/<slug>` (ví dụ PR đồng bộ công cụ do người giao kiểm), `pnpm factory next <slug>` không áp dụng; khi đó có thể theo dõi trực tiếp bằng:

```sh
gh pr checks <pr> --watch --interval 20
```

Còn với mọi PR của game trên `game/<slug>`, luôn dùng `pnpm factory next <slug>`.
