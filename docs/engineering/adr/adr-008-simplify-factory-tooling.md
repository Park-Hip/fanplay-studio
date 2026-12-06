# ADR-008: Đơn giản hóa công cụ factory: quét test bằng Playwright, gỡ quarantine, chốt Node 24

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** `tools/factory/`, `.github/workflows/`, `.nvmrc`, `package.json`, `tsconfig.base.json`, `deploy/vps/setup.sh`, `docs/factory/quarantine.md`
- **Liên quan:** [ADR-001](adr-001-monorepo-phaser-playables-kit.md) · [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) · [ADR-005](adr-005-deterministic-state-coordinator.md) · [Phân tích v0.2, D4](../../factory/versions/v0.2/analysis.md#d4-refactor-toolsfactory-quarantine-và-chốt-node-adr-008)

## Bối cảnh

- `tools/factory/src/` tăng từ khoảng 800 lên hơn 6.000 dòng production giữa v0.1 và v0.2.
- Cổng chống làm yếu test dùng 2 lexer viết tay để đọc tiêu đề test và tag `@quarantine`, dù repo đã có `typescript`.
  Lexer từng để `https://` che mất `test.skip` cùng dòng, và cổng chỉ quét một file spec.
- Cơ chế `@quarantine` (lệnh, workflow, cron hằng ngày, tài liệu) dùng 0 lần, và hỏng trên CI chính vì thiếu `--grep-invert`.
- `gate-eval` chạy đúp, trong `pnpm test` và trong một workflow riêng, và gắn cứng vào `games/tap-dot/`.
- Phiên bản Node lệch giữa `.nvmrc`, `engines` và VPS; CLI chạy qua `tsx`.

## Phương án đã cân nhắc

- **A. Thay lexer bằng một module AST `ts.createSourceFile`, giữ cron quarantine, đồng bộ Node.**
  Không chọn: tự parse vẫn là sao chép kém điều Playwright đã biết, còn giữ quarantine là giữ mã không dùng.
- **B. Chỉ vá lỗi, hoãn refactor sang v0.4.**
  Không chọn: giữ cơ chế không dùng và lexer dễ lỗi.
- **C. Quét bằng `playwright test --list`, gỡ quarantine, Node 24 với `erasableSyntaxOnly`.**
  Được chọn.

## Quyết định

1. **Bộ quét test là `playwright test --list --reporter=json`,** chạy ở base và head của PR.
   Đây là nguồn duy nhất cho danh sách test, tiêu đề và annotation `skip`/`fixme` trên mọi file spec.
   Xóa 2 lexer viết tay.
   Spike trước để xác nhận output có annotation `skip`; nếu không đủ, dùng một module AST duy nhất trên `ts.createSourceFile`.
2. **Gỡ cơ chế `@quarantine`:** lệnh, workflow `quarantine-and-eval.yml`, cron, `docs/factory/quarantine.md` và các tham chiếu trong `AGENTS.md`, `bots/`, `skills/`.
   Test flaky là lỗi phải sửa ở game hoặc ở fixtures, không có lối thoát cách ly.
3. **`gate-eval` chỉ chạy trong `pnpm test`,** dùng fixture tự chứa thay vì `games/tap-dot/`, và giữ độ phủ end-to-end qua ESLint và `pr-policy` thật.
4. **Node 24 ở mọi nơi:** `.nvmrc`, `engines`, CI và `deploy/vps/setup.sh`.
   Bật `"erasableSyntaxOnly": true` để `tsc` chặn cú pháp TypeScript sinh mã runtime (`enum`, `namespace`, parameter properties), rồi chạy CLI bằng `node` và bỏ `tsx`.
5. **Không mở dự án refactor riêng và không đặt mục tiêu theo phần trăm dòng mã.**
   Phần đơn giản hóa còn lại đến từ [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) (xóa parser `VERDICT:` và phần lớn `merge-pr`) và [ADR-005](adr-005-deterministic-state-coordinator.md).

## Lý do

- Playwright là nguồn chân lý về test nào sẽ chạy; tự parse mã nguồn chỉ xấp xỉ điều đó.
- Gỡ lối thoát cách ly là siết cổng, không nới; đồng hồ tất định đã giữ flaky ở 0 trong lần chạy đo.
- Node 24 tự bỏ kiểu TypeScript khi chạy, và `erasableSyntaxOnly` bắt cú pháp không tương thích ngay lúc typecheck.

## Đánh đổi

- `playwright test --list` chậm hơn đọc file vì phải nạp config và spec, và chạy 2 lần mỗi PR.
- Không còn cách cách ly test flaky: một test flaky chặn mọi PR của game đó đến khi được sửa.
- Mã chạy trực tiếp bằng `node` không được dùng `enum`, `namespace` hay parameter properties.

## Kiểm chứng

1. Có biên bản spike `--list`.
2. Các ca bị phát hiện: xóa test, đổi tiêu đề, thêm `test.skip` (kể cả sau `https://` cùng dòng), và test trong file spec khác `gameplay.spec.ts`.
3. Không còn tham chiếu tới `@quarantine` trong mã, workflow và hướng dẫn hiện hành.
4. `pnpm check` xanh trên Node 24, và `node tools/factory/src/cli.ts --help` chạy không cần loader.
5. `gate-eval` vẫn chạy trong `pnpm test` sau khi xóa workflow riêng.

## Điều kiện xem lại

- Một test flaky không sửa được trong một ngày và chặn nhiều PR: xét cơ chế cách ly có hạn và có cổng bằng một ADR mới.
- Playwright đổi định dạng JSON của `--list`.
