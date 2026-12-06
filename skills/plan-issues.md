# Skill: plan-issues

**Ai dùng:** Chief, sau khi người duyệt BRIEF (hoặc khi cần mở issue mới sửa lỗi phát sinh).
**Đầu vào:** slug của game có `BRIEF.md` đã duyệt trên nhánh `game/<slug>`.
**Đầu ra:** 3–6 issue trên GitHub có nhãn `game:<slug>`, làm được theo thứ tự; sau khi tạo xong, `pnpm factory tick` tự giao issue đầu tiên cho Builder.

## Cách chia

- Issue 1 luôn là **khung chơi được**: thay vòng chơi Star Catcher bằng vòng chơi của game, có menu, thắng hoặc thua, chơi lại, và test cho các việc đó trong `e2e/gameplay.spec.ts`.
  Hành vi dùng chung của mọi game (khôi phục `bestScore`, đóng băng đồng hồ khi YouTube `pause`) thuộc `e2e/contract.spec.ts`; khi thay các test mẫu Star Catcher ở issue 1, nhắc Builder khai báo ánh xạ qua `--replaced-test "<tên cũ>=><tên mới>"` trong `pnpm factory pr-body`.
- Mỗi issue sau gắn với một hoặc hai tiêu chí nghiệm thu của BRIEF, kèm các trường `DebugState.game` / hook đã chốt ở cột `Kiểm được thế nào`.
- Mỗi issue đủ nhỏ để Builder làm xong trong một lượt: khoảng dưới 300 dòng thay đổi.
- Hai issue sửa cùng file thì issue sau ghi `Phụ thuộc: #<số>` trỏ vào issue trước (`pnpm factory next` đọc dòng này để chọn issue đủ điều kiện).
- Không có issue nào chỉ để "dọn dẹp" hay "làm đẹp" chung chung; mọi issue phải có bằng chứng kiểm được.

## Các bước

Chạy trong worktree `chief`.

1. Tạo nhãn (chạy lại không sao):

   ```sh
   gh label create "game:<slug>" --color 5319e7 --description "<Tên game>" --force
   ```

2. Với mỗi issue tính năng, theo thứ tự:

   ```sh
   gh issue create --label "game:<slug>" --title "[<slug>] <số thứ tự>. <một câu>" --body-file - <<'EOF'
   Game: <slug> (nhánh game/<slug>)
   Phụ thuộc: #<số> (hoặc "không")

   ## Tiêu chí
   <trích nguyên văn dòng tiêu chí trong BRIEF.md (kể cả cột Kiểm được thế nào), hoặc mô tả khung chơi được>

   ## Bằng chứng
   Test "<tên test>" trong games/<slug>/e2e/gameplay.spec.ts (hoặc ảnh <tên ảnh>).

   ## Phạm vi
   Chỉ trong games/<slug>/. Gợi ý file: <danh sách>.

   ## Ngoài phạm vi
   <những gì issue này không làm>
   EOF
   ```

   Bằng chứng: lệnh in link issue.

3. Kiểm danh sách:

   ```sh
   gh issue list --label "game:<slug>" --state open
   ```

4. Xác nhận luồng chat hiện tại trong group `"Factory"` có tiêu đề bắt đầu bằng `[<slug>]`, gửi danh sách issue vừa mở cho người trong luồng rồi kết thúc lượt (không gọi `coordinate_bots`; nhịp `pnpm factory tick` 60 giây trên máy chủ sẽ tự đọc GitHub và giao `BUILD_ISSUE` đầu tiên cho `@Builder` theo `skills/wait-ci.md`).

## Mẫu bắt buộc cho issue sửa test chập chờn (flaky test)

Nếu trong quá trình làm game phát sinh test E2E chập chờn cần mở issue riêng để sửa:

- **Bắt buộc có mục `## Điều kiện tái hiện`:** ghi rõ lệnh chạy, mức tải / chạy song song nhiều worker, số lần lặp (`--repeat-each`) và khung màn hình đã làm lỗi xuất hiện; Builder phải tái hiện thấy lỗi trước khi sửa.
- **Mục `## Bằng chứng` bắt buộc đủ cả hai điều kiện:**
  1. Chạy qua bài kiểm tra trong **đúng điều kiện tải / song song đã gây lỗi** với `--retries=0` (ví dụ `pnpm --filter @fanplay/game-<slug> exec playwright test --repeat-each=20 --retries=0`).
  2. Chạy `pnpm factory verify <slug>` **3 lần liên tiếp** đều `PASS`.
- **Cấm tuyệt đối** ghi hoặc chấp nhận `--workers=1` (hay chạy tách lẻ một mình để giảm tải) làm bằng chứng cho lỗi chập chờn do máy bận / chạy song song.

```sh
gh issue create --label "game:<slug>" --title "[<slug>] <số thứ tự>. Sửa test chập chờn: <tên test>" --body-file - <<'EOF'
Game: <slug> (nhánh game/<slug>)
Phụ thuộc: #<số> (hoặc "không")

## Điều kiện tái hiện
<ghi rõ lệnh, số worker song song / mức tải và tần suất lỗi xuất hiện; tái hiện thấy lỗi trước khi sửa>

## Tiêu chí
<nguyên nhân cần xử lý, ưu tiên chuyển sang thời gian tất định game.advance(ms) và trạng thái đồng bộ rõ ràng>

## Bằng chứng
1. Chạy đúng điều kiện ở mục "Điều kiện tái hiện" với `--retries=0` qua 100% (cấm dùng `--workers=1` cho lỗi do tải máy / chạy song song).
2. Chạy `pnpm factory verify <slug>` 3 lần liên tiếp đều PASS.

## Phạm vi
Chỉ trong games/<slug>/. Gợi ý file: <danh sách>.

## Ngoài phạm vi
Không sửa file contract, không thêm test.skip hay nới điều kiện kiểm tra.
EOF
```
