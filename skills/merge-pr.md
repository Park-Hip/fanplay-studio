# Skill: merge-pr

**Ai dùng:** Chief.
**Đầu vào:** số PR mà Reviewer vừa trả verdict.
**Đầu ra:** PR đã squash merge vào `game/<slug>`, hoặc PR được trả về Builder kèm lý do.

## Điều kiện merge

Đủ cả ba, kiểm bằng lệnh, không dựa vào trí nhớ:

1. Base của PR là `game/<slug>`, không bao giờ là `main`.
2. CI xanh trên commit mới nhất.
3. Comment `VERDICT:` mới nhất là `VERDICT: PASS` và dòng `SHA:` của nó đúng commit mới nhất.

## Các bước

1. Lấy SHA mới nhất và base:

   ```sh
   gh pr view <pr> --json headRefOid,baseRefName,state --jq '"\(.headRefOid) \(.baseRefName) \(.state)"'
   ```

2. Kiểm CI; mã thoát 0 nghĩa là mọi check đều xanh:

   ```sh
   gh pr checks <pr>
   ```

3. Lấy verdict mới nhất:

   ```sh
   gh pr view <pr> --json comments --jq '[.comments[].body | select(startswith("VERDICT:"))] | last'
   ```

4. Đủ điều kiện thì merge:

   ```sh
   gh pr merge <pr> --squash --delete-branch
   ```

   Rồi giao Builder issue tiếp theo, hoặc chạy `skills/ship-game.md` nếu hết issue (`gh issue list --label "game:<slug>" --state open` rỗng).

5. Không đủ điều kiện:
   - `VERDICT: FAIL`: trả Builder link comment đó.
   - SHA của verdict khác SHA mới nhất: nhờ Reviewer chấm lại.
   - CI đỏ hoặc đang chạy: làm `skills/wait-ci.md`.
   - Cùng một issue FAIL hai lần liên tiếp mà không tiến bộ: báo người, đề xuất chia nhỏ issue hoặc giao issue đó cho model mạnh hơn.
