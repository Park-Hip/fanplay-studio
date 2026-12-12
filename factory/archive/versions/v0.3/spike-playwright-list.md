# Biên bản spike: `playwright test --list --reporter=json` (V03-6)

> Biên bản kỹ thuật · `V03-6` (Issue #62) · thực hiện 06/12/2026
> Cơ sở: [ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md) · [Kế hoạch v0.3](plan.md) · [Phân tích v0.2, B6 & B10](../v0.2/analysis.md#b6-cổng-r2r3-còn-mềm-khe-hở-r3r8-và-quarantine-hỏng-trên-ci)

**Kết luận ngắn:** `playwright test --list --reporter=json` (`@playwright/test` `1.65.2`) xuất đúng tiêu đề và annotation `skip`/`fixme` cho các khai báo tĩnh ở mức file (kể cả ca `https://` đứng trước `test.skip` cùng dòng), nhưng **bỏ lọt 3 tín hiệu bắt buộc của cổng bảo vệ test** (`test.skip` bên trong thân hàm test/`beforeEach`, `describe.skip`/`describe.only` rỗng kể cả khi bật `--forbid-only`, và kiểm từ xa qua GitHub API khi spec import `../src/*`).
Theo đúng nhánh dự phòng đã chốt tại [ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md#quyết-định), repo chuyển sang **một module AST duy nhất dùng `ts.createSourceFile`** (`tools/factory/src/test-ast.ts`) cho toàn bộ `e2e/**/*.spec.ts` và diff PR, xóa sạch 2 lexer viết tay.

---

## 1. Câu hỏi cần xác minh

[ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md) đặt điều kiện spike trước khi thay 2 lexer viết tay (`test-titles.ts`, `quarantine-tokens.ts` + `quarantine-scan.ts`):

1. `playwright test --list --reporter=json` có xuất đầy đủ danh sách test, tiêu đề và annotation `skip`/`fixme`/`only` trên mọi file `e2e/*.spec.ts` (gồm cả `https://` trước `test.skip` cùng dòng) hay không?
2. Lệnh có bỏ sót mẫu làm yếu test nào mà cổng `R3` phải chặn, hoặc vướng ràng buộc thực thi khi so `base` và `head` của PR hay không?

---

## 2. Thiết lập thực nghiệm

- Môi trường: Node `24.23.0`, `@playwright/test` `1.65.2`, cấu hình thật `playwright.config.ts` (3 project `phone-portrait`, `desktop-landscape`, `square`; có khai báo `webServer`).
- Chạy trên 2 game hiện có (`games/tap-dot`, `games/color-slide`) và bản sao tạm bổ sung nhiều file spec (`e2e/extra.spec.ts`, `e2e/only.spec.ts`) chứa đủ biến thể `skip`, `fixme`, `fail`, `only`, `describe`, alias `const describe = test.describe`, truy cập ngoặc vuông `test["skip"]`, vòng lặp sinh test và chuỗi `https://`.

### Kết quả quan sát trực tiếp từ JSON của `--list`

- **Thời gian & `webServer`:** mỗi lượt `--list --reporter=json` mất khoảng `500–750ms` (`tap-dot`: `603ms`, `color-slide`: `642ms`) và **không** khởi chạy `webServer` (`vite preview`).
- **Cấu trúc JSON:** `suites[]` phân cấp theo file → `describe` → `specs[]`; mỗi `spec` nhân 3 phần tử trong `spec.tests[]` tương ứng 3 project của cấu hình.

| Mẫu kiểm thử trong `e2e/*.spec.ts`                                            | Mã thoát (`--forbid-only`) | `expectedStatus` | `annotations` trong `spec.tests[0]`      | Đánh giá cho cổng `R3`         |
| ----------------------------------------------------------------------------- | -------------------------- | ---------------- | ---------------------------------------- | ------------------------------ |
| `test("normal", fn)` và `for (...) test(\`loop \${x}\`, fn)`                  | `0`                        | `"passed"`       | `[]`                                     | Đạt                            |
| `test.skip("direct skip", fn)`                                                | `0`                        | `"skipped"`      | `[{ type: "skip", location }]`           | Đạt                            |
| `const u = "https://example.com"; test.skip("after url", fn)` (cùng dòng)     | `0`                        | `"skipped"`      | `[{ type: "skip", location }]`           | Đạt (không mắc lỗi cắt `//.*`) |
| `test["skip"]("bracket skip", fn)`                                            | `0`                        | `"skipped"`      | `[{ type: "skip", location }]`           | Đạt                            |
| `test.fixme("direct fixme", fn)`                                              | `0`                        | `"skipped"`      | `[{ type: "fixme", location }]`          | Đạt                            |
| `test.describe.skip("suite", () => { test("child", fn); })` (kể cả alias)     | `0`                        | `"skipped"`      | `[{ type: "skip", location }]`           | Đạt                            |
| `test.describe("suite", () => { test.skip(true, "msg"); test("c", fn); })`    | `0`                        | `"skipped"`      | `[{ type: "skip", description: "msg" }]` | Đạt                            |
| `test.only("focused", fn)` (không truyền `--forbid-only`, `CI` rỗng)          | `0`                        | `"passed"`       | `[]` (không có cờ báo `only` trong spec) | **Hổng nếu thiếu cờ CLI**      |
| `test.only("focused", fn)` (truyền `--forbid-only`)                           | `1`                        | —                | Báo lỗi trong `errors[]`                 | Đạt khi luôn truyền cờ         |
| `test.describe.skip("empty suite", () => {})`                                 | `0`                        | _(bị lược bỏ)_   | Suite rỗng biến mất khỏi `suites[]`      | **Bỏ lọt**                     |
| `test.describe.only("empty focused suite", () => {})` (có `--forbid-only`)    | `0`                        | _(bị lược bỏ)_   | `errors: []`, suite rỗng biến mất        | **Bỏ lọt**                     |
| `test("body skip", async () => { test.skip(true, "flaky"); })` / `beforeEach` | `0`                        | `"passed"`       | `[]` (không thực thi thân callback)      | **Bỏ lọt nghiêm trọng**        |

---

## 3. Phân tích 3 điểm nghẽn khi dùng riêng `--list`

1. **Lọt `test.skip(...)` và `test.fixme(...)` bên trong thân test hoặc hook (`beforeEach`/`beforeAll`):**
   `--list` chỉ nạp file để thu thập đăng ký cấp module, không chạy hàm callback của test hay hook.
   Một test viết `test("plays a round", async () => { test.skip(true, "tạm bỏ qua"); })` vẫn xuất `expectedStatus: "passed"` và `annotations: []` ở bước `--list`, rồi tự skip hợp lệ khi chạy E2E mà không làm đỏ CI.
2. **Lọt `describe.skip` và `describe.only` trên suite rỗng:**
   Playwright cắt bỏ các suite không chứa `test()` con trước khi kiểm `--forbid-only` và trước khi xuất `suites[]`, nên cả `describe.skip("suite", () => {})` lẫn `describe.only("suite", () => {})` đều thoát `0` với `errors: []`.
3. **Không chạy được trực tiếp trên nội dung PR lấy qua GitHub API hoặc cây git thiếu phụ thuộc:**
   Spec thực tế như `games/color-slide/e2e/gameplay.spec.ts` import trực tiếp `../src/board.ts`, `../src/i18n.ts`, `../src/levels.ts` và `./fixtures.ts`.
   Các lệnh `pr-check`, `merge-pr`, `next` đọc PR từ xa từ worktree của Reviewer/Chief (chưa checkout `base.sha` và `head.sha`), nên muốn chạy `--list` phải tạo 2 git worktree đầy đủ kèm `node_modules` và chạy 2 tiến trình con (`~1,2–1,5s` trên máy nhanh, `~3–5s` dưới tải CPU steal của VPS), trong khi vẫn phải đọc mã nguồn/diff để bắt `eslint-disable`, `waitForTimeout` và ép kiểu `e2eConfig` / `DebugState`.

Nếu ghép cả `--list` lẫn bộ quét AST thì sinh ra hai bộ quét chồng chéo cho cùng một luật `R3` (ngược nguyên tắc "một nơi định nghĩa cho mỗi quy tắc" của [ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md)), mà mọi trường hợp hợp lệ của spec trong repo đều dùng tiêu đề chuỗi tĩnh để đối chiếu mục "Bằng chứng" của issue.

---

## 4. Quyết định triển khai

Kích hoạt đường lùi đã được phê duyệt sẵn trong [ADR-008, mục Quyết định 1](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md#quyết-định):

1. **Một module AST duy nhất (`tools/factory/src/test-ast.ts`) trên `ts.createSourceFile`:**
   Dùng parser chính thức của `typescript` (`~6.0.3` đã có ở thư mục gốc), không viết tay bất kỳ bộ tách token hay regex cắt comment `//.*$` nào, thời gian chạy `< 1ms`/file.
2. **Quét toàn bộ `e2e/**/*.spec.ts` ở `base` và `head`:**
   - Trong `game-pr.ts` (`pr-check`, `merge-pr`, `next`): hợp nhất `e2e/gameplay.spec.ts` với mọi đường dẫn `e2e/**/*.spec.ts` xuất hiện trong danh sách file thay đổi/đổi tên/xóa của PR để kiểm toàn bộ file spec bị tác động mà không cần checkout worktree.
   - Trong `pr-body.ts`: đọc toàn bộ `e2e/**/*.spec.ts` của game khi kiểm cờ `--replaced-test`.
   - Đảm bảo `e2e/gameplay.spec.ts` vẫn tồn tại và có ít nhất 1 test ở `head`; mọi test bị xóa hoặc đổi tên ở bất kỳ file `e2e/**/*.spec.ts` nào đều phải có khai báo `Test thay thế` hợp lệ 1-1.
3. **Chặn triệt để bằng AST trên cả file spec ở `head` và dòng thêm mới của diff:**
   - Mọi lời gọi/thuộc tính `.skip`, `.fixme`, `.only` trên `test`, `describe`, `test.describe` (kể cả alias `const { describe } = test`, ngoặc vuông `test["skip"]`, xuống dòng nhiều tầng, suite rỗng, gọi động bên trong thân test/`beforeEach`, và đứng sau chuỗi `https://` trên cùng một dòng).
   - Mọi comment `eslint-disable` (đọc từ comment trivia thật của TypeScript scanner, không bao giờ nhầm `https://` trong chuỗi hay code).
   - `waitForTimeout(...)` trong `e2e/` và ép kiểu `e2eConfig` / `E2EConfig` / `__FANPLAY_E2E__` / `DebugState` / `__fanplay` / `__FANPLAY_DEBUG__`.
4. **Xóa bỏ hoàn toàn 2 lexer viết tay và `@quarantine`:**
   Xóa `test-titles.ts`, `quarantine-tokens.ts`, `quarantine-scan.ts`, `quarantine-parse.ts`, `quarantine.ts`, `quarantine.test.ts`, workflow `quarantine-and-eval.yml` và `docs/factory/quarantine.md`.
