# Skill: plan-issues

**Ai dùng:** Chief, sau khi người duyệt BRIEF.
**Đầu vào:** slug của game có `BRIEF.md` đã duyệt trên nhánh `game/<slug>`.
**Đầu ra:** 3-6 issue trên GitHub có nhãn `game:<slug>`, làm được theo thứ tự.

## Cách chia

- Issue 1 luôn là **khung chơi được**: thay vòng chơi Star Catcher bằng vòng chơi của game, có menu, thắng hoặc thua, chơi lại, và test cho các việc đó.
- Mỗi issue sau gắn với một hoặc hai tiêu chí nghiệm thu của BRIEF.
- Mỗi issue đủ nhỏ để Builder làm xong trong một lượt: khoảng dưới 300 dòng thay đổi.
- Hai issue sửa cùng file thì issue sau ghi "Phụ thuộc" vào issue trước.
- Không có issue nào chỉ để "dọn dẹp" hay "làm đẹp" chung chung; mọi issue phải có bằng chứng kiểm được.

## Các bước

1. Tạo nhãn (chạy lại không sao):

   ```sh
   gh label create "game:<slug>" --color 5319e7 --description "<Tên game>" --force
   ```

2. Với mỗi issue, theo thứ tự:

   ```sh
   gh issue create --label "game:<slug>" --title "[<slug>] <số thứ tự>. <một câu>" --body-file - <<'EOF'
   Game: <slug> (nhánh game/<slug>)
   Phụ thuộc: #<số> (hoặc "không")

   ## Tiêu chí
   <trích nguyên văn dòng tiêu chí trong BRIEF.md, hoặc mô tả khung chơi được>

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

4. Giao Builder issue đầu tiên theo mẫu bàn giao trong `AGENTS.md`.
