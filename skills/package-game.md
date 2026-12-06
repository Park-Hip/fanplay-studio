# Skill: package-game

**Ai dùng:** con người (hoặc agent khi được người yêu cầu rõ ràng sau khi game đã merge vào `main`).
**Đầu vào:** `<slug>`.
**Đầu ra:** `games/<slug>/.factory/<slug>-<commit>.zip` để người nộp lên Playables Developer Portal.

## Các bước

1. Chuyển sang `main` sạch thay đổi, chạy full `verify` trên đúng commit phát hành rồi đóng gói:

   ```sh
   git switch main
   git pull
   test -z "$(git status --porcelain)"
   pnpm factory verify <slug>
   pnpm factory package <slug>
   ```

   `package` kiểm khóa `sourceHash`/`distHash` từ lượt `verify` `PASS` vừa chạy và từ chối nếu nguồn hay `dist/` thay đổi.

2. Con người nộp file ZIP lên Developer Portal (kèm metadata, thumbnail, xếp hạng IARC và tag accessibility), rồi cập nhật `"status": "submitted"` trong `games/<slug>/game.json` qua PR riêng nếu cần.
