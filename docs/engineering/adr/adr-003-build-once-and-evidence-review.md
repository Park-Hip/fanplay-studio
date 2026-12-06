# ADR-003: Build một lần và Reviewer duyệt bằng bằng chứng CI

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** `.github/workflows/ci.yml`, cấu hình Playwright của game, lệnh `verify`, `preview`, `package` trong `tools/factory/`, `skills/{build-issue,review-pr,ship-game}.md`
- **Liên quan:** [ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md) · [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) · [ADR-007](adr-007-factory-kpis.md) · [Phân tích v0.2, D1](../../factory/versions/v0.2/analysis.md#d1-build-1-lần-kiểm-chứng-trên-ci-và-vai-reviewer-adr-003)

## Bối cảnh

- Một game ở v0.2 chạy 31 lượt full E2E: Builder 16, CI 9, Reviewer 5 và Chief lúc ship 1.
  Mỗi lượt build `dist/` hai lần: ở bước build, rồi lại trong `webServer` của Playwright.
- VPS của factory là cố định, nên giảm tải phải đến từ việc chạy ít hơn trên VPS, không từ đổi máy.
- `package` và `preview` đã khóa vào đúng `dist/` từng PASS ở máy qua `distHash`, nên factory không phát hành bundle chưa kiểm.
  Điều còn thiếu là bằng chứng phát hành đến từ lượt verify ở máy chứ không từ CI, và `hashSources` chỉ băm thư mục game.
- Reviewer chạy lại full verify thay vì dùng kết quả CI.
  Lỗi kiểu chữ vẽ sai trên canvas chỉ thấy qua ảnh, còn cảm giác chơi chỉ người đánh giá được.

## Phương án đã cân nhắc

- **A. CI build một lần, artifact có manifest phân biệt 3 loại SHA, Reviewer chơi khám phá 1-2 phút, thêm một lượt CI sau mỗi squash merge.**
  Không chọn: nhiều thành phần, và phần chơi khám phá của bot khó kiểm lại.
- **B. Giữ Reviewer chạy full verify, chỉ bỏ build đúp.**
  Không chọn: giữ khoảng 22 phút E2E lặp mỗi game trên VPS.
- **C. Build một lần, `verify --fast` cho Builder, monkey test trong CI, Reviewer dùng bằng chứng CI, release artifact theo định danh đầu vào ở v0.4.**
  Được chọn.

## Quyết định

Từ v0.3:

1. **Build một lần mỗi lượt.**
   `webServer` không chạy `pnpm build` nữa; `vite build` chạy đúng một lần trước readiness và E2E (qua `createPlayablesConfig()` ở [ADR-002](adr-002-minimal-game-shell-and-shared-e2e-contract.md)).
2. **`verify --fast` cho vòng lặp Builder:** 1 tỉ lệ màn hình và chỉ spec liên quan.
   Builder chạy full verify một lần sau commit cuối, trước khi push; `pr-body` chỉ nhận báo cáo full verify.
3. **CI là nguồn chân lý cho hồi quy:** build, readiness, full E2E trên 3 tỉ lệ màn hình, monkey test, và tải ảnh evidence lên thành artifact `e2e-evidence`.
4. **Monkey test:** input ngẫu nhiên (chạm, kéo, pause/resume, đổi kích thước) với seed cố định trên 3 tỉ lệ màn hình.
   Test fail khi có lỗi console, exception, hoặc vi phạm bất biến mà game khai báo (ví dụ luôn còn nước đi hợp lệ, hoặc trạng thái không đứng yên quá N giây khi đang chơi).
   Seed được in ra log để tái tạo.
5. **Reviewer không chạy full verify.**
   Reviewer đọc diff, tải `e2e-evidence` của đúng lượt CI trên head SHA và xem ảnh; chỉ chạy lại E2E ở máy khi điều tra (`DIAGNOSE`).
6. **Người playtest theo checklist cố định sau khi Reviewer duyệt.**
   Lỗi tìm thấy được tính vào KPI lỗi lọt ([ADR-007](adr-007-factory-kpis.md)).

Từ v0.4:

7. **Release artifact theo định danh đầu vào.**
   - Định danh đầu vào là băm các git object ID (`git rev-parse <commit>:<path>`) của `games/<slug>`, `packages/*`, `pnpm-lock.yaml`, `.nvmrc` và config gốc.
   - CI lưu artifact gồm `dist/`, evidence và manifest (định danh đầu vào, digest của `dist/`, id lượt chạy).
   - `preview` và `package` tìm artifact theo định danh đầu vào của commit hiện tại và kiểm digest; nếu không có artifact thì chạy CI, không build ở máy.
   - Định danh này thay cho `hashSources`.
     PR merge ref, squash commit và commit trên `main` có cùng đầu vào thì có cùng định danh, nên dùng chung artifact.
   - Cho đến v0.4, `distHash` ở máy tiếp tục bảo vệ đường phát hành.

## Lý do

- Cắt phần lặp lớn nhất trên VPS cố định: build đúp, full verify của Reviewer và lượt verify lúc ship; vòng lặp của Builder cũng nhanh hơn.
- Monkey test tất định bắt soft-lock và lỗi ngoài kịch bản Builder viết, lặp lại được và rẻ hơn để bot chơi tự do.
- Định danh đầu vào gắn "đã kiểm" với nội dung thay vì SHA, nên bỏ được việc phân biệt 3 loại SHA và lượt CI thêm sau squash.
- Release artifact để sang v0.4 vì `distHash` đã bảo vệ phát hành; v0.3 tập trung vào phần tốn thời gian.

## Đánh đổi

- Reviewer không chơi trực tiếp; cảm giác chơi phụ thuộc người playtest.
- `verify --fast` có thể bỏ lỡ lỗi chỉ xảy ra ở tỉ lệ màn hình khác; full verify trước khi push và CI bắt lại lỗi đó.
- Bất biến của monkey test do game khai báo; game khai báo yếu thì monkey test chỉ bắt được lỗi console.
- Từ v0.4, đường phát hành phụ thuộc thời hạn lưu artifact của GitHub Actions; hết hạn thì chạy lại CI.

## Kiểm chứng

1. Mỗi lượt verify hoặc CI có đúng một lần `vite build`.
2. CI xuất `e2e-evidence` chứa ảnh PNG thật, và bàn giao của Reviewer ghi id lượt CI đã xem.
3. Monkey test fail trên một game cố ý có soft-lock, và seed in ra tái tạo được lỗi.
4. Báo cáo của `verify --fast` ghi rõ chỉ chạy 1 tỉ lệ màn hình, và `pr-body` từ chối báo cáo đó.
5. Từ v0.4: `package` từ chối khi digest không khớp hoặc khi không có artifact cho định danh đầu vào hiện tại, và hai commit khác SHA nhưng cùng đầu vào cho cùng định danh.

## Điều kiện xem lại

- Lỗi lọt qua review tăng sau khi Reviewer thôi chạy verify.
- Hạn mức phút hoặc hàng đợi của GitHub Actions trở thành nút thắt.
- Monkey test cho kết quả khác nhau với cùng seed: đó là lỗi phải sửa, không nới cổng.
