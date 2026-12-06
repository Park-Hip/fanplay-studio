# Fanplay Studio: hướng dẫn cho agent

Repo này là một "game factory": các bot (chạy qua MausBot) làm game YouTube Playables cho creator, con người duyệt và phát hành.
File này là luật chung cho mọi agent làm việc trong repo, bất kể engine (Claude, Codex, Grok...).
Vai trò cụ thể của từng bot nằm trong `bots/`, quy trình lặp lại nằm trong `skills/`.

## Bản đồ repo

| Đường dẫn                   | Là gì                                                                               | Ai được sửa                         |
| --------------------------- | ----------------------------------------------------------------------------------- | ----------------------------------- |
| `games/<slug>/`             | Một game, tự chứa hoàn toàn                                                         | Builder được giao game đó           |
| `templates/game-shell/`     | Vỏ tối giản mọi game bắt đầu từ đó, không có gameplay mẫu, kèm wrapper contract     | Chỉ khi task nói rõ là sửa template |
| `packages/playables-kit/`   | Lớp bọc YouTube Playables SDK (vòng đời, lưu game, âm thanh, ngôn ngữ) + test-hooks | Chỉ khi task nói rõ                 |
| `packages/playables-e2e/`   | Fake SDK, Playwright fixtures, cấu hình và bộ Playables contract E2E dùng chung     | Chỉ khi task nói rõ                 |
| `packages/readiness-check/` | Kiểm tra bản build theo yêu cầu chứng nhận Playables                                | Chỉ khi task nói rõ                 |
| `tools/factory/`            | CLI `pnpm factory`: tạo, kiểm chứng, đóng gói game                                  | Chỉ khi task nói rõ                 |
| `bots/`, `skills/`          | Mô tả vai trò bot và quy trình                                                      | Con người, hoặc bot khi được giao   |
| `docs/`                     | Đề xuất sản phẩm và tài liệu vận hành                                               | Con người, hoặc bot khi được giao   |

Tên thư mục và tên file dùng tiếng Anh, viết thường, nối bằng gạch ngang (`analysis.md`, không `phan-tich.md`); nội dung tài liệu vẫn viết tiếng Việt.

## Lệnh

```sh
pnpm install                                                                 # một lần, ở thư mục gốc
pnpm factory new <slug> --title "<Tên game>"                                 # tạo games/<slug> từ template
pnpm factory verify <slug|template> [--timeout <sec>]                       # kiểm đầy đủ một lượt, có tiến độ; deadline mặc định 1200 giây
pnpm factory verify-status <slug|template> [--json]                         # xem lượt verify hiện tại/gần nhất và đường dẫn log đầy đủ
pnpm factory verify-stop <slug|template>                                    # hủy đúng lượt verify và chờ dọn cây tiến trình
pnpm factory pr-policy [--pr <n>]                                            # kiểm chính sách PR game (nhánh, phạm vi, contract, readiness.allow.json, body, test)
pnpm factory pr-body <slug> --issue <n> --summary "<câu>" [--output <file> | --stdout] # sinh body PR vào games/<slug>/.factory/pr-body.md (thêm --replaced-test "<cũ>=><mới>" nếu đổi test)
pnpm factory pr-check <pr> [--allow-merged]                                  # kiểm mẫu PR, phạm vi diff, cổng bảo vệ test và CI cho Reviewer
pnpm factory tick <slug> [--thread <id>] [--dry-run] [--json]                # đối soát 1 game từ GitHub và giao việc qua OpenMausBot API cục bộ (không chờ CI)
pnpm factory tick --all [--dry-run] [--json]                                 # đối soát mọi nhánh game/* đang mở (chạy qua systemd timer 60s)
pnpm factory next <slug> [--timeout <sec>] [--interval <sec>] [--json]       # kiểm tra / chờ CI tương tác và in khối bàn giao chẩn đoán
pnpm factory package <slug>                                                  # ZIP đúng bản build đã PASS
pnpm factory preview <slug>                                                  # đăng bản build đã PASS lên trang chơi thử (cần FACTORY_PREVIEW_DIR)
pnpm factory list                                                            # danh sách game và kết quả verify gần nhất
pnpm check                                                                   # toàn bộ kiểm tra của repo, giống CI
```

Trong thư mục một game: `pnpm dev` để chạy thử, `pnpm test:e2e` để chạy riêng e2e.
Lần đầu trên máy mới cần `pnpm exec playwright install chromium`.

## Luật cứng

1. **Không có bằng chứng thì chưa xong.** Mọi kết quả phải kèm commit SHA và một trong hai: CI xanh trên đúng SHA đó, hoặc báo cáo `pnpm factory verify` (file `.factory/verify-report.md`).
   Nói "đã test" mà không có bằng chứng thì coi là BLOCKED.
2. **Một người viết cho mỗi nhánh.** Mỗi bot làm trong worktree riêng của mình; mỗi nhánh `issue/*` do đúng một Builder sửa.
   Không sửa nhánh hay game của bot khác.
3. **Không sửa wrapper contract trong game.** `e2e/contract.spec.ts` và `playwright.config.ts` trong `games/<slug>/` chỉ là wrapper mỏng gọi `@fanplay/playables-e2e` và phải giống hệt `templates/game-shell/`; `pr-policy` và `verify` sẽ chặn nếu sửa hoặc lệch chuẩn.
   Muốn đổi contract, fixtures hay test hooks thì đề xuất sửa `@fanplay/playables-e2e`, `@fanplay/playables-kit/test-hooks` hoặc `templates/game-shell/`.
4. **Không làm yếu kiểm tra để cho qua.** Không xoá test, không thêm `eslint-disable`, không thêm mục vào `readiness.allow.json`, không nới giới hạn.
   Nếu một luật sai, dừng lại và báo con người.
5. **Không làm việc không đảo ngược được.** Không merge hay push vào `main`, không nộp lên Developer Portal, không gửi gì cho creator, không xoá dữ liệu.
   Những việc đó chờ con người.
   Ngoại lệ:
   - Builder bật auto-merge (`gh pr merge --auto --squash`) lúc mở PR vào `game/<slug>`, và Reviewer gửi review gốc (`gh pr review --approve` / `--request-changes`) theo `skills/review-pr.md` để GitHub tự squash merge khi qua Ruleset `game/*` + `CODEOWNERS` + CI `check`; bộ điều phối tự đóng issue sau khi PR được gộp.
   - Trong phiên làm việc tương tác trực tiếp tại máy người vận hành (không phải bot tự trị trên MausBot), agent được chạy `gh pr merge` vào `main` (không dùng `--admin` vượt ruleset) khi và chỉ khi người yêu cầu rõ ràng trong lượt chat đó và CI trên PR đã xanh.
6. **Không bí mật trong repo.** API key nằm trong `.env` (đã gitignore), không bao giờ trong code, log hay tin nhắn.

## Luật cho code game

Lint tự bắt phần lớn những luật này (`eslint.config.js`); thông báo lỗi nói cần làm gì thay thế.

- Mọi lời gọi SDK đi qua `kit` trong `src/kit.ts`, không gọi `ytgame` trực tiếp.
- Lưu game chỉ qua `kit.save`; dữ liệu có version và migrate được từ bản cũ.
- Ngôn ngữ từ `kit.language()`; có tiếng Anh và tiếng Việt cho mọi chuỗi hiển thị.
- Tạm dừng theo `onPause`/`onResume` của YouTube (đã nối sẵn trong `src/playables-bridge.ts`), không dùng Page Visibility API.
- Không gọi mạng, không `eval`, không Web Worker, không WebAssembly, không dynamic import.
  Mọi asset đóng gói sẵn trong game.
- Chạy được ở mọi tỉ lệ màn hình (dọc, ngang, vuông), bằng cả chạm và chuột.
- Không nút thoát, không lời nhắc chia sẻ, không link ra ngoài, không mã QR.
- Mỗi file tối đa 250 dòng code; tách theo trách nhiệm.
- Nội dung phù hợp 13+, không IP bên thứ ba; hình ảnh, giọng, nhạc của creator chỉ dùng khi `BRIEF.md` ghi có giấy phép.

Chi tiết từng game nằm trong `AGENTS.md` của game đó.

## Bàn giao

Mỗi lần chuyển việc giữa các bot (hoặc về con người) phải có đủ:

```
Game: <slug>   Issue: #<n>        Owner tiếp theo: <bot hoặc người>
PR / commit: <link PR> @ <sha>
Verdict: PASS | FAIL | BLOCKED    CI: xanh | đỏ | đang chạy
Đã làm: <1-3 dòng>
Chưa kiểm được: <những gì không có bằng chứng>
Bước tiếp: <một hành động cụ thể>
```

Có commit mới thì verdict cũ hết hiệu lực; phải verify lại.

Bot chỉ chạy khi được gọi, và GitHub không báo vào group, nên:

- Bộ điều phối tất định `pnpm factory tick` (chạy mỗi 60 giây qua `systemd` ngoài shell của bot) đọc trạng thái GitHub, tự đóng issue đã auto-merge, kiểm tra rảnh `/api/threads/<threadId>/job`, rồi giao việc trực tiếp vào đúng luồng `[<slug>]` qua HTTP API cục bộ của OpenMausBot (`skills/wait-ci.md`) mà không đánh thức Chief ở các bước của Builder / Reviewer.
- Không bot nào chuyền việc cho nhau bằng `@mention` hay `coordinate_bots` (đã khóa qua `toolScope.deny`).
- Builder và Reviewer kết thúc lượt bằng đúng khối bàn giao ở trên, không gắn thẻ bot nào (chỉ khi người gọi trực tiếp trong group mới kết thúc bằng `@Chief` hoặc giá trị `FACTORY_CHIEF_MENTION`).
- Chief chỉ chạy cho việc cần phán đoán: lập `BRIEF.md`, chia issue, `SHIP_GAME` và xử lý `ESCALATE_HUMAN` (hoặc xem xét `DIAGNOSE` khi được leo thang).
- Không bot nào gọi `close_thread` trong group; luồng của một game chỉ đóng khi người quyết định.
- Chi tiết (log, ảnh, lỗi, review gốc trên PR, comment `DIAGNOSIS:` và `BLOCKED:`) nằm trên GitHub, trong issue, PR và review; tin nhắn bàn giao chỉ giữ những dòng trên.
