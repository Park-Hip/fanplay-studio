# Skill: package-game

**Dùng khi:** con người đã duyệt và merge game vào nhánh chính, và muốn nộp lên Playables Developer Portal.
**Đầu vào:** slug.
**Đầu ra:** `games/<slug>/.factory/<slug>-<commit>.zip`.

Bot chỉ làm skill này khi người giao việc rõ ràng; bản thân việc nộp lên Portal luôn do người làm.

## Các bước

1. Trên nhánh chính, sạch thay đổi:

   ```sh
   git switch main
   git pull
   git status --porcelain     # phải rỗng
   ```

2. Verify lại trên chính commit sẽ nộp:

   ```sh
   pnpm factory verify <slug>
   ```

3. Đóng gói:

   ```sh
   pnpm factory package <slug>
   ```

   Lệnh từ chối nếu verify gần nhất không PASS, hoặc nguồn hay bản build đã đổi sau lần verify đó.
   Tên file có commit SHA; nếu lúc verify còn thay đổi chưa commit thì tên mang `src-<hash>` để dễ nhận ra.

4. Người nộp file ZIP lên Developer Portal, kèm metadata, thumbnail, xếp hạng IARC và tag accessibility.
   Sau khi nộp, cập nhật `status` trong `games/<slug>/game.json` thành `submitted` và commit.
