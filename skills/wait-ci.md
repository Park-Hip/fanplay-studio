# Skill: wait-ci

**Ai dùng:** Chief, mỗi khi Builder bàn giao một PR vừa push.
**Đầu vào:** số PR.
**Đầu ra:** CI đã chạy xong trên SHA mới nhất, và tin gọi bot tiếp theo: @Reviewer nếu xanh, @Builder nếu đỏ.

## Vì sao Chief chờ

Bot trong MausBot chỉ chạy khi có tin nhắn gọi, và GitHub không báo vào group khi CI xong.
Nếu bot nào kết thúc lượt trong lúc CI đang chạy, không còn ai đánh thức group: cả đội đứng im.
Vì vậy chỉ một bot chờ CI, và bot đó là Chief, vì Chief luôn là người gọi bước tiếp theo.
Lệnh chờ không tốn token trong lúc chờ.

## Các bước

Chạy trong worktree `chief`.

1. Ghi lại SHA mới nhất:

   ```sh
   gh pr view <pr> --json headRefOid --jq .headRefOid
   ```

2. Chờ job `check` của workflow `CI` xuất hiện trên PR.
   Kiểm tra lại mỗi 20 giây nếu chưa thấy job, ngay cả khi các check khác đã PASS.

   ```sh
   gh pr checks <pr> --json name,workflow,state --jq '.[] | select(.name == "check" and .workflow == "CI") | .state'
   ```

3. Chờ CI chạy xong.
   CI mất khoảng 3-8 phút, đặt thời hạn cho mỗi lần chờ là 10 phút.

   ```sh
   gh pr checks <pr> --watch --interval 20
   ```

   Lệnh bị ngắt trước khi CI xong (hết thời hạn, mất mạng): chạy lại đúng lệnh đó.
   Không kết thúc lượt, không bàn giao khi `gh pr checks <pr>` còn báo `pending`.
   Chờ quá 20 phút: báo người kèm link PR.

4. Kiểm SHA không đổi trong lúc chờ (lặp lại lệnh ở bước 1).
   Khác SHA ở bước 1: quay lại bước 2 với SHA mới.

5. Gọi bot tiếp theo, theo mẫu bàn giao trong `AGENTS.md`:
   - **Xanh** (`gh pr checks <pr>` thoát với mã 0): "@Reviewer review PR #<pr> @ <sha>, theo skills/review-pr.md."
   - **Đỏ:** lấy bước lỗi, rồi "@Builder CI đỏ ở PR #<pr> @ <sha>, bước <tên bước>: <dòng lỗi>. Sửa trên cùng nhánh rồi bàn giao lại."

   ```sh
   gh run list --commit <sha> --limit 1 --json databaseId --jq '.[0].databaseId'
   gh run view <run-id> --log-failed | tail -n 40
   ```

   Chief không đọc code: chỉ chép tên bước và vài dòng lỗi cho Builder.
