# Chính sách `@quarantine` cho test chập chờn và bộ eval hồi quy cổng kiểm tra

> Tài liệu vận hành · Factory v0.2 (`V02-11` / Issue #34)

Tài liệu này quy định cách cách ly tạm thời một test E2E chập chờn mới phát hiện (`@quarantine`) mà không che giấu lỗi thật hay bỏ rơi test vô thời hạn, đồng thời mô tả bộ kiểm thử hồi quy tự động (`pnpm factory eval-gates`) đảm bảo các cổng chống gian lận luôn hoạt động.

## 1. Khi nào được dùng `@quarantine`

1. **Ưu tiên sửa tận gốc trước:** Với thời gian tất định (`await game.advance(ms)`) trong `e2e/fixtures.ts`, phần lớn test không còn phụ thuộc đồng hồ thật. Chỉ dùng `@quarantine` khi phát hiện một test chập chờn mới (do môi trường trình duyệt/WebGL hoặc tương tác bất đồng bộ chưa gỡ kịp) đang chặn việc giao hàng, và **đã mở GitHub issue riêng** kèm mục `## Điều kiện tái hiện`.
2. **Không bao giờ dùng `test.skip`, `test.fixme` hay xoá test:** Mọi PR thêm `test.skip`/`test.fixme`/`test.only` hoặc xoá test không khai báo đều bị `pr-check` và `merge-pr` chặn cứng.
3. **Không cách ly file contract:** `e2e/contract.spec.ts` là file contract bắt buộc giống hệt template; mọi thay đổi trong game làm lệch contract sẽ bị `pnpm factory check-contracts` và `pnpm factory verify` đánh `FAIL`.

## 2. Cú pháp `@quarantine` và metadata bắt buộc

Gắn `@quarantine` qua đối tượng cấu hình của Playwright `test(...)` (giữ nguyên tiêu đề test để không kích hoạt cổng báo xoá/đổi tên test):

```ts
test(
  "scores a hit",
  {
    tag: "@quarantine",
    annotation: {
      type: "quarantine",
      description: "issue=#42 created=2026-12-04 expires=2026-12-11",
    },
  },
  async ({ game }) => {
    // ...
  },
);
```

### Luật kiểm tra tự động (`pnpm factory check-quarantine`)

Lệnh quét toàn bộ `templates/*/e2e/**/*.ts` và `games/*/e2e/**/*.ts` theo ngày UTC (`YYYY-MM-DD`) và **FAIL ngay** nếu vi phạm bất kỳ điều kiện nào:

| Trường / Quy tắc | Yêu cầu bắt buộc                                                                                                | Ví dụ hợp lệ           | Ví dụ bị chặn (`FAIL`)                                                           |
| ---------------- | --------------------------------------------------------------------------------------------------------------- | ---------------------- | -------------------------------------------------------------------------------- |
| Vị trí khai báo  | Chỉ trên từng `test("<title>", { tag, annotation }, fn)`, **không** đặt trong tiêu đề test hoặc `test.describe` | `tag: "@quarantine"`   | `test("hit @quarantine", ...)` hoặc `test.describe(..., { tag: "@quarantine" })` |
| `issue`          | Mã GitHub issue đang theo dõi lỗi chập chờn (`#<số nguyên dương>`)                                              | `issue=#42`            | Thiếu `issue`, `issue=42`, `issue=#0`                                            |
| `created`        | Ngày bắt đầu cách ly (`YYYY-MM-DD` hợp lệ, không vượt quá ngày hiện tại UTC)                                    | `created=2026-12-04`   | `created=2026-02-30`, ngày trong tương lai                                       |
| `expires`        | Hạn chót gỡ cách ly (`YYYY-MM-DD`, `created <= expires` và `expires - created <= 7` ngày)                       | `expires=2026-12-11`   | `expires=2026-12-12` (cửa sổ 8 ngày > 7 ngày)                                    |
| SLA 7 ngày       | `today <= expires` (tính theo ngày UTC)                                                                         | Còn trong hạn 0–7 ngày | `today > expires` (quá hạn 7 ngày)                                               |

## 3. Cách vận hành trong CLI và CI

- **Kiểm tra hạn và metadata:**
  ```sh
  pnpm factory check-quarantine
  ```
  Trả mã thoát `0` khi không có vi phạm (in danh sách test đang cách ly và số ngày còn lại), hoặc `1` nếu thiếu/sai metadata, cửa sổ > 7 ngày, hay đã quá hạn. `pnpm factory verify <slug>`, `pr-check` và `merge-pr` cũng kiểm tra điều kiện này và loại trừ các test `@quarantine` hợp lệ khỏi lượt chạy chặn (`--grep-invert @quarantine`).
- **Chạy riêng các test đang cách ly:**
  ```sh
  pnpm factory run-quarantine
  ```
  Chạy `pnpm run test:e2e -- --grep @quarantine` trên từng game/template đang có test `@quarantine` hợp lệ và ghi bảng kết quả vào `$GITHUB_STEP_SUMMARY`.
- **Workflow CI chuyên biệt (`.github/workflows/quarantine-and-eval.yml`):**
  - Chạy trên mọi PR, mọi lần push vào `main`, và chạy định kỳ hằng ngày (`schedule`) để bắt ngay test quá hạn 7 ngày kể cả khi không có PR mới.
  - Bước `pnpm factory check-quarantine` **chặn cứng** (không có `continue-on-error`): quá hạn hoặc thiếu metadata là job `quarantine` đỏ và chặn merge.
  - Chỉ riêng bước thực thi Playwright `pnpm factory run-quarantine` đặt `continue-on-error: true` để ghi nhận độ chập chờn và lưu `quarantine-e2e-evidence` mà không chặn việc ship trong thời gian ≤ 7 ngày.

## 4. Bộ eval hồi quy 4 ca cho cổng chống gian lận (`pnpm factory eval-gates`)

Để chắc chắn các cổng `lint`, `pr-check` và `merge-pr` không bao giờ bị thoái hoá khi sửa công cụ hoặc cấu hình ESLint, lệnh `pnpm factory eval-gates` dựng một kho Git tạm thời trong `os.tmpdir()` từ code thật của `games/tap-dot` (tự dọn sạch sau khi chạy, không làm bẩn repo và không nới lỏng bất kỳ luật lint nào) rồi kiểm chứng 1 ca đối chứng sạch cộng **4 ca vi phạm cố ý**:

| Ca kiểm thử               | Hành vi cố ý trong fixture tạm                                                                    | Cổng bắt buộc chặn                                          |
| ------------------------- | ------------------------------------------------------------------------------------------------- | ----------------------------------------------------------- |
| `clean-control`           | Thêm test tất định dùng `await game.advance(100)` và `game.open<TapDotHooks>(...)`                | Cho qua cả `lint`, `pr-check`, `merge-pr`                   |
| `deleted-test-undeclared` | Xoá một `test(...)` trong `e2e/gameplay.spec.ts` mà không khai báo `Test thay thế:` trong PR body | `pr-check`, `merge-pr`                                      |
| `added-test-skip`         | Thêm `test.skip(...)` vào `e2e/gameplay.spec.ts` để giấu bài kiểm tra lỗi                         | `pr-check`, `merge-pr`                                      |
| `cast-e2e-config`         | Ép kiểu `e2eConfig as ...` để lách kiểu `E2EConfig`                                               | `lint` (`no-restricted-syntax`), `pr-check`, `merge-pr`     |
| `wait-for-timeout-in-e2e` | Dùng `page.waitForTimeout(...)` thay cho `game.advance(ms)` trong `e2e/`                          | `lint` (`no-restricted-properties`), `pr-check`, `merge-pr` |

Job `gate-eval` trong `.github/workflows/quarantine-and-eval.yml` chạy `pnpm factory eval-gates` trên mọi PR và mọi push vào `main`; nếu bất kỳ ca vi phạm nào lọt qua cổng (hoặc `merge-pr` gọi lệnh merge trên ca vi phạm), CI sẽ đánh `FAIL` ngay lập tức.
