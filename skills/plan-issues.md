# Skill: plan-issues

**Ai dùng:** Chief (trong worktree `chief`), sau khi người duyệt `BRIEF.md` hoặc khi cần mở issue sửa lỗi phát sinh.
**Đầu vào:** `<slug>` có `BRIEF.md` đã duyệt trên `game/<slug>`.
**Đầu ra:** 3–6 issue nhãn `game:<slug>` theo thứ tự phụ thuộc; sau khi kết thúc lượt, `pnpm factory tick` tự giao issue đầu tiên cho Builder ([`wait-ci.md`](wait-ci.md)).

## Nguyên tắc chia issue

- Issue 1 luôn là **khung chơi được** trên vỏ `templates/game-shell/` (menu, vòng chơi cốt lõi, thắng/thua, chơi lại) kèm test nghiệm thu đầu tiên trong `e2e/gameplay.spec.ts`.
- Mỗi issue tiếp theo gắn với 1–2 tiêu chí của `BRIEF.md` (kèm trường `DebugState.game` / hook ở cột `Kiểm được thế nào`), cỡ khoảng dưới 300 dòng thay đổi, luôn có bằng chứng kiểm được.
- Hai issue chạm cùng file thì issue sau ghi `Phụ thuộc: #<số>` để bộ điều phối mở khóa đúng thứ tự.

## Các bước

1. Tạo nhãn game:

   ```sh
   gh label create "game:<slug>" --color 5319e7 --description "<Tên game>" --force
   ```

2. Tạo từng issue theo thứ tự:

   ```sh
   gh issue create --label "game:<slug>" --title "[<slug>] <số thứ tự>. <một câu>" --body-file - <<'EOF'
   Game: <slug> (nhánh game/<slug>)
   Phụ thuộc: #<số> (hoặc "không")

   ## Tiêu chí
   <trích nguyên văn dòng tiêu chí 5 cột trong BRIEF.md, hoặc mô tả khung chơi được>

   ## Bằng chứng
   Test "<tên test>" trong games/<slug>/e2e/gameplay.spec.ts (và ảnh chụp nếu có).

   ## Phạm vi
   Chỉ trong games/<slug>/. Gợi ý file: <danh sách>.

   ## Ngoài phạm vi
   <những gì issue này không làm>
   EOF
   ```

3. Kiểm lại bằng `gh issue list --label "game:<slug>" --state open`, xác nhận tiêu đề luồng là `[<slug>] <Tên game>`, gửi danh sách issue cho người rồi kết thúc lượt (không gọi `coordinate_bots`, không gắn thẻ bot).

## Mẫu bắt buộc cho issue sửa test chập chờn (flaky test)

Khi mở issue riêng sửa test E2E chập chờn (chưa có cổng CI kiểm điều kiện tải nên bắt buộc ghi đủ):

- Phải có mục `## Điều kiện tái hiện` nêu rõ lệnh chạy, số worker song song / mức tải, `--repeat-each` và khung màn hình gây lỗi.
- Mục `## Bằng chứng` bắt buộc đủ cả hai mục: (1) chạy qua ở **đúng điều kiện tải / song song đó với `--retries=0`** (cấm dùng `--workers=1` hoặc chạy lẻ một mình cho lỗi máy bận), và (2) chạy `pnpm factory verify <slug>` **3 lần liên tiếp** đều `PASS`.

```sh
gh issue create --label "game:<slug>" --title "[<slug>] <số thứ tự>. Sửa test chập chờn: <tên test>" --body-file - <<'EOF'
Game: <slug> (nhánh game/<slug>)
Phụ thuộc: #<số> (hoặc "không")

## Điều kiện tái hiện
<lệnh chạy, số worker song song / mức tải, --repeat-each và tần suất lỗi; phải tái hiện thấy lỗi trước khi sửa>

## Tiêu chí
<nguyên nhân cần xử lý, ưu tiên game.advance(ms) tất định và đồng bộ trạng thái rõ ràng>

## Bằng chứng
1. Chạy đúng điều kiện ở mục "Điều kiện tái hiện" với `--retries=0` qua 100% (cấm dùng `--workers=1` cho lỗi do tải máy).
2. Chạy `pnpm factory verify <slug>` 3 lần liên tiếp đều PASS.

## Phạm vi
Chỉ trong games/<slug>/. Gợi ý file: <danh sách>.

## Ngoài phạm vi
Không sửa wrapper contract, không thêm .skip/.fixme hay nới assertion.
EOF
```
