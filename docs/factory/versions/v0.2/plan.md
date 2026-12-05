# Kế hoạch Factory v0.2 và danh sách issue

> Kế hoạch triển khai · 2026-12-04
> Cơ sở: [case study Tap Dot](../v0.1/case-study-tap-dot.md), [phân tích Tap Dot](../v0.1/retrospective.md), [spec v0.1](../v0.1/plan.md).
> Trạng thái: đã tạo 5 issue P0 trên GitHub (#22–#26); các issue P1/P2 chờ chốt hạ tầng VPS và kết quả P0.

## 1. Mục tiêu v0.2

Đưa một game thứ hai cỡ Tap Dot đi trọn luồng trên VPS từ lời đặt hàng tới PR vào `main` mà người chỉ chạm vào đúng ba lần theo kế hoạch (đặt hàng, duyệt BRIEF, duyệt PR cuối), với các chỉ số mục tiêu:

| Chỉ số                                 | Tap Dot (v0.1)   | Mục tiêu v0.2 |
| -------------------------------------- | ---------------- | ------------- |
| Lần người tự chẩn đoán                 | 5                | ≤ 1           |
| Tin nhắn của người ngoài kế hoạch      | 13               | ≤ 3           |
| Phút đứng im, không tính đêm           | 57               | ≤ 10          |
| Việc phát sinh vì test chập chờn       | 2                | 0             |
| Gộp trước khi có verdict               | 1                | 0             |
| Test bị xoá lọt qua công cụ            | 1 (Reviewer bắt) | 0 (cổng bắt)  |
| Thời gian làm việc cho game cỡ Tap Dot | khoảng 5 giờ     | ≤ 2,5 giờ     |
| Tỉ lệ chi phí của Chief                | 74%              | ≤ 40%         |
| Số liệu case study tự sinh             | Không            | Có            |

## 2. Quyết định cần người chốt trước khi mở issue

Theo luật cứng trong [`AGENTS.md`](../../../../AGENTS.md), việc sửa `templates/`, `packages/`, `tools/` và `.github/` cần người giao rõ:

1. **Cho phép sửa `templates/game-phaser/` và file contract (`V02-1`, `V02-2`):** chấp nhận đồng bộ lại file contract của `games/tap-dot` và dọn ép kiểu `targetLifetimeMs` trong cùng đợt.
2. **Khả năng của MausBot (`V02-7`):** xác nhận (a) MausBot có nhận tin nhắn từ tiến trình ngoài (cho nhịp tim / webhook CI) không, và (b) có đổi model theo từng lượt không (nếu không thì tạo bot riêng `Builder Terra`).
3. **Hạ tầng VPS (`V02-6`):** chốt nhà cung cấp VPS (Ubuntu 24.04, 4 vCPU, 8 GB RAM), tài khoản Claude/ChatGPT tách riêng cho bot, và việc giữ repo public hay chuyển private.
4. **Đối chiếu số liệu v0.1:** xác nhận trong log chat ai là người gộp PR #16 (GitHub ghi `parkhip-bot`, [case study Tap Dot](../v0.1/case-study-tap-dot.md) ghi người gộp 5 việc đầu).

## 3. Đối chiếu mốc `rules-baseline.md` sau v0.1

[Luật viết trước](../v0.1/rules-baseline.md) giữ nguyên làm mốc bất biến tại nhãn `charter-viet-truoc`. Dưới đây là những thay đổi quan trọng nhất lộ ra sau Tap Dot:

| Nhóm luật                                 | Trạng thái ở mốc cũ (`charter-viet-truoc`) | Sau v0.1 (`tap-dot`)                                                                    | Khoá tiếp ở v0.2                                           |
| ----------------------------------------- | ------------------------------------------ | --------------------------------------------------------------------------------------- | ---------------------------------------------------------- |
| A5, CH10, CH12, BU15 (không merge `main`) | Lời dặn                                    | Đã khoá bằng 3 ruleset GitHub + tài khoản `parkhip-bot` (PR #18)                        | Giữ; kiểm thử lại từ VPS (`V02-6`)                         |
| A17, CH6, RV12 (chỉ merge khi có verdict) | Lời dặn                                    | Bị vượt ở việc 3; đã khoá bằng `pnpm factory merge-pr` (PR #13)                         | Mở rộng cổng sang chống xoá/làm yếu test (`V02-3`)         |
| A4, BU14 (không xoá hay làm yếu test)     | Lời dặn                                    | Bị vượt ở việc 1 (Reviewer bắt được, CI không bắt)                                      | Khoá bằng cổng so danh sách test + cấm `.skip` (`V02-3`)   |
| Giữ nhịp chờ CI                           | Chưa có                                    | Phát sinh ở việc 1; Chief nhận `skills/wait-ci.md` (PR #9) nhưng tốn 74% chi phí        | Đưa về `pnpm factory next` không tốn token (`V02-4`)       |
| Đường chẩn đoán khi Builder dừng (BU12)   | Chưa có                                    | Builder dừng đúng luật ở việc 4, nhưng Chief không đọc code nên mọi ca kẹt rơi về người | Giao bước chẩn đoán cho Reviewer (`V02-5`)                 |
| Chống lách kiểu dữ liệu & test chập chờn  | Chưa có                                    | Phát sinh ở việc 1, 4, 5, 6 (ép kiểu `e2eConfig`, chứng minh sai bằng `--workers=1`)    | Thời gian tất định (`V02-2`) + mẫu issue flaky (`V02-5`)   |
| Tên gọi khi bàn giao (A16)                | Lời dặn                                    | Gọi sai `@Chief` gây đứng im 57 phút                                                    | Sinh tin bàn giao tự động từ `pnpm factory next` (`V02-4`) |

## 4. Bản đồ issue v0.2

Nhãn đề xuất trên GitHub:

- `factory:v0.2` (màu `#0e8a16`) cho toàn bộ đợt cập nhật.
- `priority:p0`, `priority:p1`, `priority:p2` để lọc theo đợt.

### Tổng quan

| Mã     | Đợt | GitHub | Hạng mục `phan-tich` | Tiêu đề đề xuất                                                                                                 | Phụ thuộc                   | Phạm vi chính                                                 |
| ------ | --- | ------ | -------------------- | --------------------------------------------------------------------------------------------------------------- | --------------------------- | ------------------------------------------------------------- |
| V02-1  | P0  | #22    | A (spike)            | `[v0.2] 1. Spike Playwright Clock với Phaser 4 trên template và tap-dot`                                        | Chốt câu 1                  | Nhánh spike + báo cáo kỹ thuật                                |
| V02-2  | P0  | #24    | A, C                 | `[v0.2] 2. Thời gian tất định, mở rộng E2EConfig và chuyển test chung vào contract`                             | #22                         | `templates/game-phaser/`, `eslint.config.js`, `games/tap-dot` |
| V02-3  | P0  | #23    | B                    | `[v0.2] 3. Cổng chống xoá và làm yếu test trong pr-check và merge-pr`                                           | Không                       | `tools/factory/src/`                                          |
| V02-4  | P0  | #25    | D                    | `[v0.2] 4. Thêm lệnh pnpm factory next <slug> tự động chờ CI và sinh tin bàn giao`                              | #23                         | `tools/factory/src/`                                          |
| V02-5  | P0  | #26    | E, F, K              | `[v0.2] 5. Cập nhật charter và skill cho luồng v0.2 (next, chẩn đoán qua Reviewer, mẫu flaky, checklist BRIEF)` | #23, #25                    | `bots/`, `skills/`, `AGENTS.md`, `docs/factory/`              |
| V02-6  | P1  | —      | I                    | `[v0.2] 6. Triển khai đội bot trên VPS, tách tài khoản và bật trang chơi thử có mật khẩu`                       | Chốt câu 3                  | `deploy/vps/`, `docs/factory/mausbot-setup.md`                |
| V02-7  | P1  | —      | G, J                 | `[v0.2] 7. Tích hợp MausBot trên VPS: nhịp tim (heartbeat) và phân tuyến model theo độ khó`                     | V02-6, chốt câu 2           | `deploy/vps/`, `bots/`, `docs/factory/mausbot-setup.md`       |
| V02-8  | P1  | —      | H                    | `[v0.2] 8. Thêm lệnh pnpm factory report <slug> tự sinh bảng số liệu và chi phí`                                | V02-6                       | `tools/factory/src/`                                          |
| V02-9  | P1  | —      | Nghiệm thu           | `[v0.2] 9. Chạy game thứ 2 trên VPS và đối chiếu bảng chỉ số v0.2`                                              | #24, #25, #26, V02-6, V02-8 | `games/<game-2>/`, báo cáo đối chiếu trong `docs/factory/`    |
| V02-10 | P2  | —      | P2                   | `[v0.2] 10. Lọc CI e2e chỉ chạy game có thay đổi`                                                               | Trước game thứ 3            | `.github/workflows/ci.yml`                                    |
| V02-11 | P2  | —      | P2                   | `[v0.2] 11. Chính sách @quarantine cho test chập chờn và bộ eval hồi quy cho cổng kiểm tra`                     | #24, #23 (trước game thứ 3) | `tools/factory/`, `.github/workflows/`, `docs/factory/`       |

### Thứ tự chạy song song gợi ý

```
Chốt 4 câu hỏi mở
  ├─ Luồng 1 (Template & Test): V02-1 (spike) ──▶ V02-2 (clock + contract + lint)
  ├─ Luồng 2 (CLI & Quy trình): V02-3 (cổng test) ──▶ V02-4 (factory next) ──▶ V02-5 (bots + skills)
  └─ Luồng 3 (VPS & Đo đạc):   V02-6 (VPS + preview) ─┬─▶ V02-7 (heartbeat + model)
                                                       └─▶ V02-8 (factory report)
                                                              │
                   (Hội tụ sau P0 + V02-6 + V02-8) ───────────┴──▶ V02-9 (Game 2 + đo chỉ số)
                                                                        │
                                             (Trước game 3) ────────────┴──▶ V02-10, V02-11
```

## 5. Chi tiết từng issue (sẵn sàng tạo trên GitHub)

---

### V02-1: `[v0.2] 1. Spike Playwright Clock với Phaser 4 trên template và tap-dot`

- **Nhãn:** `factory:v0.2`, `priority:p0`
- **Phụ thuộc:** Người đồng ý câu hỏi 1 (cho phép thử nghiệm sửa template và contract).
- **Mục tiêu:** Kiểm chứng xem `page.clock` của Playwright có chạy ổn định và nhanh với vòng lặp Phaser 4 (WebGL/Canvas trên headless Chromium) hay không, đặc biệt với giới hạn delta mỗi khung của Phaser và thao tác chạy qua ván 30 giây.
- **Phạm vi:** Nhánh thử nghiệm riêng; đọc và thử trên `templates/game-phaser/e2e/` và `games/tap-dot/e2e/`. Không merge thẳng code thử nghiệm vào `main`.
- **Tiêu chí nghiệm thu:**
  1. Thử cài `page.clock.install()` trước `page.goto("/")` và điều khiển thời gian bằng `runFor` / `fastForward` trên `template` và `tap-dot`.
  2. Đo thời gian chạy và độ ổn định dưới `--repeat-each=20 --retries=0` với nhiều worker song song.
  3. Ghi kết luận rõ ràng trong comment issue (chọn `page.clock`, hay kết hợp bước `step` từ phía game) cùng thiết kế đề xuất cho `V02-2`.
- **Bằng chứng:** Log chạy `--repeat-each=20 --retries=0` (thời gian chạy, số pass/fail) và quyết định kỹ thuật chốt trong issue.
- **Ngoài phạm vi:** Không cập nhật contract chính thức hay sửa `eslint.config.js` trong issue này.

---

### V02-2: `[v0.2] 2. Thời gian tất định, mở rộng E2EConfig và chuyển test chung vào contract`

- **Nhãn:** `factory:v0.2`, `priority:p0`
- **Phụ thuộc:** V02-1.
- **Mục tiêu:** Loại bỏ nguyên nhân gốc của 4/6 lỗi trong Tap Dot (test phụ thuộc đồng hồ thật, ép kiểu `e2eConfig`, và cám dỗ xoá test lưu/tạm dừng ở việc 1).
- **Phạm vi:**
  - `templates/game-phaser/src/test-hooks.ts`
  - `templates/game-phaser/e2e/fixtures.ts`
  - `templates/game-phaser/e2e/contract.spec.ts`
  - `templates/game-phaser/e2e/gameplay.spec.ts`
  - `templates/game-phaser/src/scenes/play-scene.ts` (nếu cần khớp state quy ước)
  - `eslint.config.js`
  - `games/tap-dot/` (đồng bộ qua `pnpm factory sync-contract tap-dot` và cập nhật `play-scene.ts`, `gameplay.spec.ts`)
- **Tiêu chí nghiệm thu:**
  1. `fixtures.ts` hỗ trợ tiến thời gian tất định (`game.advance(ms)` hoặc API chốt ở `V02-1`).
  2. `E2EConfig` trong `src/test-hooks.ts` có chỗ khai báo hook riêng của từng game có kiểu (ví dụ generic hoặc `game?: Record<string, unknown>` kèm helper đọc có kiểm tra kiểu), bỏ nhu cầu ép kiểu `as ...` ở game.
  3. Hành vi dùng chung của mọi game (khôi phục `bestScore` từ dữ liệu đã lưu, tạm dừng đồng hồ khi YouTube `pause`) được kiểm trong `contract.spec.ts` qua tên trường quy ước; `gameplay.spec.ts` của template chỉ còn test riêng của Star Catcher.
  4. `eslint.config.js` thêm luật cấm `waitForTimeout` trong `**/e2e/**/*.ts` kèm thông báo hướng dẫn dùng API tiến thời gian.
  5. `games/tap-dot` được đồng bộ contract, không còn `waitForTimeout` và không còn ép kiểu `e2eConfig` cho `targetLifetimeMs`.
- **Bằng chứng:** `pnpm check` xanh; `pnpm exec playwright test --repeat-each=20 --retries=0` qua hết cho cả `templates/game-phaser` và `games/tap-dot`; `pnpm factory check-contracts` PASS.
- **Ngoài phạm vi:** Không thay đổi gameplay hay UI của Star Catcher hoặc Tap Dot.

---

### V02-3: `[v0.2] 3. Cổng chống xoá và làm yếu test trong pr-check và merge-pr`

- **Nhãn:** `factory:v0.2`, `priority:p0`
- **Phụ thuộc:** Không.
- **Mục tiêu:** Đưa luật "không xoá hay làm yếu test" từ lời dặn thành cổng tự động chặn ở cả `pr-check` (trước khi Reviewer chấm) và `merge-pr` (trước khi Chief gộp).
- **Phạm vi:**
  - `tools/factory/src/game-pr.ts`
  - `tools/factory/src/pr-body.ts`
  - `tools/factory/src/merge-pr.ts`
  - Module mới (ví dụ `tools/factory/src/test-gate.ts`) + unit test tương ứng.
- **Tiêu chí nghiệm thu:**
  1. Trích xuất danh sách tên test (`test("...", ...)`, `test('...', ...)`) trong `games/<slug>/e2e/gameplay.spec.ts` ở `base` và `head` của PR.
  2. Nếu có test ở `base` không còn ở `head`, cổng yêu cầu PR body có mục khai báo thay thế rõ ràng (ví dụ `Test thay thế: <tên cũ> -> <tên mới>` với `<tên mới>` thật sự tồn tại ở `head`); thiếu hoặc sai thì `pr-check` và `merge-pr` FAIL.
  3. Chặn mọi dòng thêm mới chứa `test.skip`, `test.fixme`, `test.only`, `describe.skip`, `describe.only` (và `eslint-disable`) trong diff `games/<slug>/`.
  4. `pnpm factory pr-body` hỗ trợ tùy chọn khai báo test thay thế (ví dụ `--replaced-test "old=>new"`) khi thực sự cần đổi tên test ở issue 1.
- **Bằng chứng:** `pnpm check` xanh; unit test phủ đủ 4 ca: xoá test không khai báo (FAIL), thêm `.skip`/`.only` (FAIL), đổi tên test có khai báo đúng (PASS), thêm test mới bình thường (PASS).
- **Ngoài phạm vi:** Không đụng vào luồng CI chung của repo ngoài phạm vi `tools/factory/`.

---

### V02-4: `[v0.2] 4. Thêm lệnh pnpm factory next <slug> tự động chờ CI và sinh tin bàn giao`

- **Nhãn:** `factory:v0.2`, `priority:p0`
- **Phụ thuộc:** V02-3.
- **Mục tiêu:** Chuyển các bước điều phối cố định (kiểm trạng thái issue/PR/CI/verdict, chờ CI, soạn tin bàn giao đúng tên mention) từ Chief (Opus) sang CLI để giảm chi phí Chief xuống dưới 40% và chấm dứt lỗi gõ sai `@Chief`.
- **Phạm vi:**
  - `tools/factory/src/cli.ts`
  - Module mới (ví dụ `tools/factory/src/next.ts` + `tools/factory/src/next.test.ts`)
  - Tái sử dụng helper GitHub từ `tools/factory/src/github.ts` và `game-pr.ts`.
- **Tiêu chí nghiệm thu:**
  1. Lệnh `pnpm factory next <slug>` đọc các issue mở có nhãn `game:<slug>`, PR đang mở vào `game/<slug>`, trạng thái job `check` của workflow `CI` trên SHA mới nhất, và comment `VERDICT` mới nhất của Reviewer.
  2. Nếu CI đang chờ hoặc đang chạy, lệnh tự chờ trong CLI (giới hạn mặc định 20 phút, polling mỗi 20 giây) rồi mới kết luận — không đốt token model.
  3. Xác định đúng 1 bước tiếp theo dạng máy trạng thái:
     - `BUILD_ISSUE`: chưa có PR mở → giao Builder làm issue kế tiếp đủ phụ thuộc.
     - `FIX_CI`: CI đỏ → kèm tên job lỗi + 20-40 dòng log lỗi cuối, trả Builder.
     - `REVIEW_PR`: CI xanh, chưa có verdict trên SHA mới nhất → gọi Reviewer.
     - `FIX_REVIEW`: có `VERDICT: FAIL` trên SHA mới nhất → trả Builder kèm link comment; nếu đã FAIL 2 lần liên tiếp cho cùng issue thì chuyển sang `DIAGNOSE` (gọi Reviewer chẩn đoán) hoặc `ESCALATE_HUMAN` (nếu đã có comment `DIAGNOSIS:` mà vẫn FAIL).
     - `MERGE_PR`: CI xanh + `VERDICT: PASS` trên đúng SHA → nhắc chạy `pnpm factory merge-pr <pr> --apply`.
     - `SHIP_GAME`: hết issue mở → nhắc chạy `skills/ship-game.md`.
     - `ESCALATE_HUMAN`: timeout CI quá 20 phút, PR sai mẫu/blocked, hoặc đã qua chẩn đoán vẫn tắc.
  4. In sẵn khối tin nhắn bàn giao đúng mẫu `AGENTS.md` với tên mention lấy từ biến môi trường (`FACTORY_CHIEF_MENTION`, `FACTORY_BUILDER_MENTION`, `FACTORY_REVIEWER_MENTION`; mặc định `@Chief`, `@Builder`, `@Reviewer`).
- **Bằng chứng:** `pnpm check` xanh; unit test phủ toàn bộ các trạng thái của máy trạng thái; chạy thử khô trên `tap-dot` (đã hết issue mở → báo đúng trạng thái).
- **Ngoài phạm vi:** `next` chỉ đọc, chờ và khuyến nghị hành động (không tự merge, không tự gọi MausBot).

---

### V02-5: `[v0.2] 5. Cập nhật charter và skill cho luồng v0.2 (next, chẩn đoán qua Reviewer, mẫu flaky, checklist BRIEF)`

- **Nhãn:** `factory:v0.2`, `priority:p0`
- **Phụ thuộc:** V02-3, V02-4.
- **Mục tiêu:** Đồng bộ vai trò đội bot và bộ skill với công cụ mới của v0.2, đóng lỗ hổng "không ai được giao việc chẩn đoán" và chặn tiêu chí kiểm chứng sai như issue #17.
- **Phạm vi:**
  - `bots/chief.md`, `bots/builder.md`, `bots/reviewer.md`, `bots/README.md`
  - `skills/new-game.md`, `skills/plan-issues.md`, `skills/build-issue.md`, `skills/wait-ci.md`, `skills/review-pr.md`, `skills/merge-pr.md`, `skills/README.md`
  - `AGENTS.md` (chỉ cập nhật bảng lệnh `pnpm factory` và mục bàn giao nếu cần)
  - `docs/factory/mausbot-setup.md` (ghi biến môi trường mention của `factory next` và hướng dẫn dán lại charter)
- **Tiêu chí nghiệm thu:**
  1. **Chief:** dùng `pnpm factory next <slug>` làm nguồn quyết định chính sau mỗi tin bàn giao; không tự viết lại trạng thái CI hay gõ tay tên mention.
  2. **Đường chẩn đoán (Reviewer):** `bots/reviewer.md` và `skills/review-pr.md` bổ sung chế độ chẩn đoán khi được giao ca kẹt: đọc code + log lỗi, tái hiện, đăng comment bắt đầu bằng `DIAGNOSIS:` trên issue (nguyên nhân gốc, cách tái hiện, hướng sửa) rồi bàn giao lại Chief để chuyển Builder; vẫn giữ luật cấm Reviewer tự sửa code.
  3. **Mẫu issue test chập chờn (`skills/plan-issues.md` & `skills/review-pr.md`):** bắt buộc mục `Điều kiện tái hiện`; bằng chứng phải chạy đúng điều kiện tải gây lỗi với `--retries=0` cộng 3 lần `pnpm factory verify <slug>` liên tiếp; cấm dùng `--workers=1` làm bằng chứng cho lỗi máy bận.
  4. **Chặn lách kiểu dữ liệu (`skills/review-pr.md`):** coi việc ép kiểu để lách `E2EConfig` / `DebugState` là lỗi FAIL.
  5. **Checklist duyệt BRIEF (`skills/new-game.md`):** bảng tiêu chí nghiệm thu thêm cột `Kiểm được thế nào` (trạng thái/hook cần có); thêm checklist 4-5 câu cố định để người rà trước khi gõ `ok`.
- **Bằng chứng:** `pnpm check` xanh; không còn tham chiếu lệnh hay bước mâu thuẫn giữa `AGENTS.md`, `bots/`, `skills/`, `docs/factory/mausbot-setup.md`.
- **Ngoài phạm vi:** Không thay đổi code trong `packages/` hay `templates/`.

---

### V02-6: `[v0.2] 6. Triển khai đội bot trên VPS, tách tài khoản và bật trang chơi thử có mật khẩu`

- **Nhãn:** `factory:v0.2`, `priority:p1`
- **Phụ thuộc:** Người chốt câu hỏi 3 (nhà cung cấp VPS, tài khoản riêng cho bot, chính sách public/private repo).
- **Mục tiêu:** Đưa toàn bộ đội bot lên VPS luôn bật để loại lỗi ngắt giữa đêm, bật link chơi thử `play.<ip>.sslip.io` có mật khẩu cho mentor, và tách tài khoản Claude/ChatGPT khỏi người vận hành để không tranh hạn mức và đo được chi phí từng game.
- **Phạm vi:** `deploy/vps/setup.sh`, `deploy/vps/Caddyfile`, `deploy/vps/README.md`, `docs/factory/mausbot-setup.md`.
- **Tiêu chí nghiệm thu:**
  1. Dựng VPS sạch bằng `deploy/vps/setup.sh` trong ≤ 30 phút tới bước tạo bot; ghi lại phiên bản MausBot chạy ổn định.
  2. `pnpm factory verify template` PASS trên VPS.
  3. Tách danh tính GitHub (`gh api user` và `git config user.name/email`) giữa Chief/Builder và Reviewer; xác nhận bot không merge được vào `main`.
  4. Trang chơi thử Caddy + sslip.io chạy HTTPS, có mật khẩu, mở được trên điện thoại và máy tính ở khung dọc/ngang (thử đăng bản build `tap-dot`).
  5. Ghép nối một trình duyệt mới (vai mentor) theo hướng dẫn ngắn và giao được việc thử cho Chief trong dưới 5 phút.
- **Bằng chứng:** Ảnh/log kiểm tra nhanh theo bảng cuối `deploy/vps/README.md`, link chơi thử `tap-dot` hoạt động trên điện thoại, và commit cập nhật `deploy/vps/` theo những gì chạy thật.
- **Ngoài phạm vi:** Không cấu hình nhiều Builder song song.

---

### V02-7: `[v0.2] 7. Tích hợp MausBot trên VPS: nhịp tim (heartbeat) và phân tuyến model theo độ khó`

- **Nhãn:** `factory:v0.2`, `priority:p1`
- **Phụ thuộc:** V02-6, người xác nhận câu hỏi 2 về khả năng MausBot.
- **Mục tiêu:** Tự phát hiện khi đội bot đứng im quá 10 phút (thay vì chờ người nhìn thấy sau 57 phút) và phân bổ đúng model cho đúng độ khó việc.
- **Phạm vi:** `deploy/vps/` (script/systemd timer nhịp tim), `bots/`, `docs/factory/mausbot-setup.md`.
- **Tiêu chí nghiệm thu:**
  1. **Nhịp tim:** nếu MausBot hỗ trợ nhận tin từ tiến trình ngoài (CLI/webhook/API), cài timer trên VPS: game có issue mở mà quá 10 phút không có sự kiện GitHub/chat thì nhắc Chief chạy `pnpm factory next <slug>`; quá 30 phút thì gửi cảnh báo cho người. Nếu MausBot chưa hỗ trợ, ghi rõ giới hạn và phương án cảnh báo thay thế (ví dụ webhook Telegram/Discord/email cho người).
  2. **Model theo độ khó:**
     - Nếu MausBot không đổi model theo lượt, tạo thêm bot `Builder Terra` (Codex, `GPT-6.1-Terra`, cùng worktree `builder`, chỉ chạy khi Chief giao việc đã qua bước chẩn đoán `DIAGNOSIS:`).
     - Thử nghiệm chuyển Chief sang `Sonnet 5.5` sau khi đã có `pnpm factory next` (hoặc giữ Opus cho bước viết BRIEF/chia issue và đo so sánh).
- **Bằng chứng:** Thử dừng giữa chừng một lượt Builder và xác nhận cảnh báo tới trong ≤ 10 phút; tài liệu hóa cấu hình cuối cùng vào `docs/factory/mausbot-setup.md`.
- **Ngoài phạm vi:** Không thay thế MausBot bằng orchestrator khác (Temporal/Agent SDK để cho bậc L3-L4).

---

### V02-8: `[v0.2] 8. Thêm lệnh pnpm factory report <slug> tự sinh bảng số liệu và chi phí`

- **Nhãn:** `factory:v0.2`, `priority:p1`
- **Phụ thuộc:** V02-6 (biết chính xác định dạng log token của MausBot trên VPS).
- **Mục tiêu:** Tự động sinh bảng "Theo số liệu" và "Chi phí" cho mỗi game để so sánh v0.1 → v0.2 mà không phải đọc thủ công log chat.
- **Phạm vi:**
  - `tools/factory/src/cli.ts`
  - Module mới (`tools/factory/src/report.ts` + `tools/factory/src/report.test.ts`).
- **Tiêu chí nghiệm thu:**
  1. `pnpm factory report <slug> [--mausbot-log <path>]` đọc dữ liệu từ GitHub (issue `game:<slug>`, PR vào `game/<slug>` và `main`, lượt CI, comment `VERDICT` / `DIAGNOSIS`, tác giả, người merge, mốc thời gian).
  2. Khi có `--mausbot-log`, tổng hợp thêm số lượt, token (`input`, `cache_read`, `output`) và chi phí ước tính theo từng bot và từng giai đoạn.
  3. In bảng Markdown gồm: thời gian từng issue, tổng thời gian, khoảng đứng im (> 5 phút giữa hai sự kiện), tỉ lệ qua Reviewer lần đầu, số issue phát sinh, ai merge từng PR, và bảng chi phí.
- **Bằng chứng:** `pnpm check` xanh; unit test bằng fixture; chạy `pnpm factory report tap-dot` ra bảng đối chiếu khớp dữ liệu GitHub.
- **Ngoài phạm vi:** Không tự động xuất bản hay sửa trực tiếp các bài case study cũ.

---

### V02-9: `[v0.2] 9. Chạy game thứ 2 trên VPS và đối chiếu bảng chỉ số v0.2`

- **Nhãn:** `factory:v0.2`, `priority:p1`
- **Phụ thuộc:** V02-2, V02-4, V02-5, V02-6, V02-8.
- **Mục tiêu:** Kiểm chứng toàn bộ nâng cấp v0.2 bằng một game thật trên VPS và đo đủ 9 chỉ số so với Tap Dot.
- **Phạm vi:** `games/<game-2>/`, báo cáo so sánh trong `docs/factory/`.
- **Tiêu chí nghiệm thu:**
  1. Giao ý tưởng cho Chief qua trình duyệt trên VPS (có thể dùng cơ chế game puzzle trượt màu như dự kiến ở [spec v0.1](../v0.1/plan.md), hoặc game cỡ Tap Dot để so trực tiếp trước).
  2. Mọi issue đi qua PR có CI xanh, cổng `pr-check`/`merge-pr` và `VERDICT: PASS` trên đúng SHA, đúng danh tính bot.
  3. Xuất báo cáo bằng `pnpm factory report <slug>`, ghi lại phần trăm hạn mức gói Claude/ChatGPT trước và sau game trên tài khoản riêng của bot.
  4. Đối chiếu cả 9 chỉ số ở mục 1; nếu chỉ số "lần người tự chẩn đoán" > 1, phân tích nguyên nhân công cụ trước khi thêm luật vào charter.
- **Bằng chứng:** PR game 2 vào `main` kèm link chơi thử hoạt động + file báo cáo đối chiếu trong `docs/factory/`.
- **Ngoài phạm vi:** Không nộp lên YouTube Developer Portal.

---

### V02-10: `[v0.2] 10. Lọc CI e2e chỉ chạy game có thay đổi`

- **Nhãn:** `factory:v0.2`, `priority:p2`
- **Phụ thuộc:** Làm trước khi có game thứ 3.
- **Mục tiêu:** Giữ thời gian CI ở mức 4-6 phút khi repo có nhiều game trong `games/`.
- **Phạm vi:** `.github/workflows/ci.yml` và script hỗ trợ (nếu cần) trong `tools/factory/` hoặc `package.json`.
- **Tiêu chí nghiệm thu:**
  1. PR chỉ chạm `games/<slug>/` (và `pnpm-lock.yaml`) chỉ chạy `verify` / `test:e2e` cho đúng `<slug>` đó, cộng `check-contracts`, format, lint, typecheck, unit test toàn repo.
  2. PR chạm `templates/`, `packages/`, `tools/`, `eslint.config.js`, `package.json` hoặc `.github/workflows/ci.yml` vẫn chạy đầy đủ cho template và mọi game.
  3. Push/merge trên `main` luôn chạy đầy đủ toàn bộ repo.
- **Bằng chứng:** Hai lượt CI thật trên PR: một PR chỉ sửa 1 game (chỉ chạy e2e game đó) và một PR chạm `templates/` (chạy đủ mọi game).
- **Ngoài phạm vi:** Không tắt `check-contracts`, lint hay typecheck cho bất kỳ game nào.

---

### V02-11: `[v0.2] 11. Chính sách @quarantine cho test chập chờn và bộ eval hồi quy cho cổng kiểm tra`

- **Nhãn:** `factory:v0.2`, `priority:p2`
- **Phụ thuộc:** V02-2, V02-3 (làm trước khi có game thứ 3).
- **Mục tiêu:** Ngăn test chập chờn mới chặn vô thời hạn việc ship mà không che giấu lỗi, đồng thời kiểm tra định kỳ để cổng chống gian lận không bị thoái hoá.
- **Phạm vi:** `tools/factory/`, `.github/workflows/`, `docs/factory/`.
- **Tiêu chí nghiệm thu:**
  1. Định nghĩa tag `@quarantine` kèm metadata bắt buộc (issue theo dõi + hạn xử lý tối đa 7 ngày); job CI riêng chạy các test `@quarantine` và báo cáo mà không chặn merge, nhưng FAIL nếu quá hạn 7 ngày.
  2. Tạo bộ fixture eval (tối thiểu 4 ca: xoá test, thêm `test.skip`, ép kiểu `e2eConfig`, dùng `waitForTimeout` trong `e2e/`) chạy tự động trong CI để đảm bảo `lint`, `pr-check` và `merge-pr` luôn bắt được.
- **Bằng chứng:** `pnpm check` xanh; CI chứng minh cả 4 ca eval cố ý đều bị chặn đúng luật.
- **Ngoài phạm vi:** Chưa xây giám khảo LLM chấm thiết kế (để cho giai đoạn sau khi có nhiều game).

## 6. Giả thuyết và cấu hình lần chạy

Mục này viết bổ sung ngày 05/12/2026, khi game đo của v0.2 đã chạy, theo khuôn trong [vòng lặp phiên bản](../README.md).
Giả thuyết rút từ mục 1 và mục 6 của [phân tích Tap Dot](../v0.1/retrospective.md); không thêm giả thuyết mới sau khi đã thấy kết quả.

### Giả thuyết

| #   | Thay đổi                                                     | Issue       | Chỉ số bị tác động                      | v0.1             | Dự kiến      |
| --- | ------------------------------------------------------------ | ----------- | --------------------------------------- | ---------------- | ------------ |
| H1  | Thời gian tất định trong template, lint cấm `waitForTimeout` | #22, #24    | Việc phát sinh vì test chập chờn        | 2                | 0            |
| H2  | Cổng chống xoá và làm yếu test                               | #23         | Test bị xoá hay làm yếu lọt qua công cụ | 1 (Reviewer bắt) | 0 (cổng bắt) |
| H3  | `pnpm factory next` chờ CI và sinh tin bàn giao              | #25         | Tỉ lệ chi phí của Chief                 | 74%              | ≤ 40%        |
| H4  | `next` và `coordinate_bots` thay cho gọi tên bằng chữ        | #25, PR #47 | Phút đứng im, không tính đêm            | 57               | ≤ 10         |
| H5  | Reviewer chẩn đoán (`DIAGNOSIS:`) trước khi gọi người        | #26         | Lần người tự chẩn đoán                  | 5                | ≤ 1          |
| H6  | H1 tới H5 cộng lại                                           | -           | Tin nhắn của người ngoài kế hoạch       | 13               | ≤ 3          |
| H7  | H1 tới H5 cộng lại                                           | -           | Thời gian làm việc                      | 306 phút         | ≤ 150 phút   |
| H8  | `pnpm factory report`                                        | #32         | Số liệu tự sinh bằng một lệnh           | Không            | Có           |
| H9  | Giữ cổng `merge-pr` từ v0.1                                  | PR #13      | Gộp trước khi có verdict                | 1                | 0            |

Không đo ở v0.2: lọc CI theo game (#33) và `@quarantine` (#34) chỉ có tác dụng khi có từ ba game, hoặc khi có test chập chờn chưa sửa được.

### Cấu hình lần chạy

| Mục                                       | Giá trị                                                                                                                                    |
| ----------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Game                                      | `color-slide`, 4 issue kế hoạch (#42-#45), PR đưa vào `main` #56                                                                           |
| Commit `main` lúc giao game               | `e705866` (issue #42 mở lúc 12:26 ngày 05/12/2026)                                                                                         |
| PR vào `main` đồng bộ vào game giữa chừng | PR #48 lúc 14:20 mang #47 (Chief giao việc bằng `coordinate_bots`); PR #52 lúc 16:52 mang #49, #51, #53 (vòng đời và tiến độ của `verify`) |
| Máy chạy bot                              | Cần điền                                                                                                                                   |
| Phiên bản MausBot                         | Cần điền                                                                                                                                   |
| Model của Chief, Builder, Reviewer        | Cần điền                                                                                                                                   |
| Tài khoản Claude và ChatGPT của bot       | Cần điền                                                                                                                                   |
| Hạn mức gói trước khi chạy                | Cần điền                                                                                                                                   |
| Đường dẫn log MausBot                     | Cần điền                                                                                                                                   |
