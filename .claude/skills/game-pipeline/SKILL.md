---
name: game-pipeline
description: Làm một game YouTube Playables từ một ý tưởng bằng pipeline của repo (design, implement, verify, critic, sửa theo chủ sở hữu), hoặc điều tra một lượt đã chạy. Dùng khi người dùng muốn tạo game, mô tả ý tưởng game, hỏi vì sao một lượt FAIL/BLOCKED, hoặc muốn chạy lại verify cho một game. Không dùng để sửa gói Playables hay chính pipeline.
---

# Game pipeline

Pipeline là code (`packages/pipeline`), không phải bạn. Bạn chạy nó, đọc kết quả và giải thích; bạn không tự viết GDD, code game hay phán quyết thay các agent.
Lý do: gate trong code và bằng chứng gắn build mới làm kết quả đáng tin; một agent điều phối bằng lời dễ bỏ qua bước.

## Làm một game

1. Ghi ý tưởng của người dùng nguyên văn vào một file tạm (dòng đầu là tên gợi ý).
2. Chạy từ gốc repo, chạy nền vì một lượt mất 30-90 phút:

   ```sh
   pnpm fanplay run --idea-file <file> --out <file kết quả>
   ```

3. Theo dõi tiến độ trong `games/<slug>/.playtest/audit.jsonl` (mỗi dòng một sự kiện) và `state.json`.
4. Khi xong, đọc file kết quả và báo: verdict, lý do, bảng tiêu chí, điểm critic, lỗi còn mở.
   Người dùng chơi thử bằng `pnpm --filter @fanplay/game-<slug> dev`.

Lượt tại máy không push, không mở PR. Trên GitHub, gắn nhãn `idea` cho issue để workflow `Idea` chạy và giao PR, bản chơi thử.

## Điều tra một lượt

| Câu hỏi                     | Mở file                                                                        |
| --------------------------- | ------------------------------------------------------------------------------ |
| Lượt đang ở đâu, dừng ở đâu | `.playtest/state.json`, `.playtest/audit.jsonl`                                |
| Agent đã làm gì, trả về gì  | `.playtest/logs/<nn>-<agent>.log`, `.playtest/returns/<nn>-<agent>.json`       |
| Agent ghi sai phạm vi       | sự kiện `returned` trong audit, trường `reverted`                              |
| Vì sao verify trượt         | `.playtest/verify/report.json`: `steps`, `failures`, `objectives`, `issues`    |
| Critic thấy gì              | `.playtest/critic/report.json` và ảnh trong `.playtest/verify/<run>/evidence/` |

Lỗi `infra` (trình duyệt thiếu, cổng bận, pnpm lỗi) dừng lượt với `BLOCKED`: sửa máy, không sửa game.

## Chạy lại một phần

- Verify một game: `pnpm fanplay verify <slug>`.
- Gọi một agent bằng tay, đúng như pipeline gọi: lệnh do `invocation()` trong `packages/pipeline/src/runtimes.ts` dựng theo runtime và model trong `fanplay.config.json`, đưa các trường dispatch (`MODE`, `GAME_DIR`, `ISSUES`, `RETURN_PATH`...) qua stdin; xem bảng đầu vào trong file của agent (`.opencode/agents/` hoặc `.claude/agents/`).

## Tham chiếu cho agent

`.opencode/references/`: mẫu GDD, schema `spec.json`, luật Playables, rubric critic.
