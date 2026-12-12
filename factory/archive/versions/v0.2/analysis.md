# Phân tích Factory v0.2: Color Slide

> Phân tích · v0.2 · viết 06/12/2026 từ [logs](logs/README.md), mã nguồn repo, GitHub Rulesets và đối chiếu nguồn ngoài qua TinyFish (đã cập nhật sau vòng phản biện kỹ thuật).
> Phạm vi: factory là dự án R&D, độc lập với các cổng Gate 0-2 và tài liệu sản phẩm trong `docs/product/`; phân tích này chỉ đánh giá factory theo câu hỏi nghiên cứu của chính nó, không theo tiêu chí của cổng nào.
> Trạng thái: **đã chốt quyết định ngày 06/12/2026** (mục 3 và [bộ ADR](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/README.md)); để đóng v0.2 còn sửa công cụ đo (nhóm P0), sinh lại [báo cáo](report-color-slide.md), rồi cập nhật metrics.md, rule-ledger.md và lập `v0.3/plan.md`.
> Chốt 06/12/2026: người vận hành chọn phương án **C** cho `D1`-`D5`, `D7` và [phản biện chung ở mục 4](#4-phản-biện-chung-06122026), trừ `D6` (VPS là cố định) và ý thử bộ khung theo thể loại ở `D7-C`; các câu hỏi ở mục 4.2 để ngỏ cho v0.4.

**Lần chạy `color-slide` không quan sát thấy lỗi flaky (0 issue phát sinh, 9/9 CI xanh)** và hoàn thành trọn vòng vào `main` với chi phí **ước tính `~$4.06`** theo giả định quy đổi giá `luna` cho Builder _(chưa có `costUsd` xác nhận từ engine Builder; thấp hơn mức `$8.45` ở v0.1)_.
**Tuy nhiên, v0.2 bộc lộ hai rủi ro lớn hơn chuyện tối ưu token:** (1) vận hành vẫn mất `8g 29p`, cần 8 tin chat + 10 thao tác GitHub ngoài kế hoạch, bằng chứng phát hành dựa trên lượt verify ở máy chứ không phải CI, và hệ thống đang phình nhanh (`tools/factory/src/` tăng 7,4× lên `6.175` dòng production); (2) bộ chỉ số H1–H9 lấy tỉ trọng chi phí Chief làm mục tiêu chính và còn lỗi đo, trong khi chưa đo trực tiếp phút người, độ trễ bàn giao và lỗi lọt qua review, nên chưa trả lời thẳng câu hỏi nghiên cứu: factory có giảm công người trên mỗi game không.
**Tín hiệu tích cực:** khi không vướng bẫy công cụ hay VPS, issue #45 đi trọn vòng từ mở nhánh đến merge trong **21 phút với 0 can thiệp**. Trọng tâm v0.3 là xóa bớt và dựa vào tính năng sẵn có (cổng merge gốc của GitHub, điều phối tất định, contract một nguồn, bỏ kiểm lặp) rồi đo lại bằng bộ KPI mới, thay vì đắp thêm lớp mới.

---

## 1. Bức tranh toàn cảnh v0.2

### Thời gian và chi phí đi đâu

- **Tổng thời gian đồng hồ (`509,3 phút` từ lúc mở #42 đến khi merge PR #56):** bot thực chạy `301,1 phút` (trong đó `~182 phút` = 60% chỉ để chạy/chờ `verify` và Playwright), đứng im chờ gỡ kẹt `181,1 phút` (S5 `76,8p`, S14–S15 `68,5p`, S10 `33,8p`, S12 `2,0p`), và chờ người duyệt PR #56 `27,2 phút`.
- **Chi phí ước tính (`~$4.06` theo giả định quy đổi):** Chief `$2.37` (`reported` từ `claudeAgent`, trong đó `$1.96` là 21 lượt chuyển tin cơ học), Reviewer `$0.77` (`estimated` từ `codex`), Builder ước tính `~$0.93` (cả 8 lượt đều `costUsd: null` vì dùng `commandCodeAgent` / `deepseek-v4.1-flash`; quy đổi tạm theo giá `luna` sau khi trừ `96,7%` `cachedInput`).
- **Lưu ý sai lệch của báo cáo thô:** [report-color-slide.md](report-color-slide.md) hiện in `$8.70` (Chief `27,2%`) và thời gian hoạt động `342,7p` vì hai lỗi đo: `report-mausbot.ts` bỏ sót `cachedInput` của Builder (đội `$0.93 → $5.57`), còn `report-timeline.ts` trừ nhầm `95,5p` Builder đang chạy verify thành "nghỉ dài" ([B9](#b9-sai-lệch-hệ-thống-đo-và-thiếu-export-log)).

### Đối chiếu 9 mục tiêu v0.2 (H1–H9) và điều chỉnh KPI cho v0.3

| Chỉ số (metrics.md)                     | v0.1 → Đích v0.2  | Quan sát ở v0.2 (`color-slide`)             | Ghi chú đánh giá                                                |
| --------------------------------------- | ----------------- | ------------------------------------------- | --------------------------------------------------------------- |
| H1. Issue phát sinh vì test chập chờn   | `2` → `0`         | **0** (9/9 CI xanh)                         | Không thấy flaky ở lần chạy này (`n = 1` game)                  |
| H2. Test bị xoá/làm yếu lọt qua công cụ | `1` → `0`         | **0 lần xảy ra**                            | Chưa bị thử thách thật; kiểm toán lộ 4 khe hở R3/R8             |
| H3. Tỉ lệ chi phí của Chief             | `73,6%` → `≤ 40%` | **`~58,2%`** _(ước tính)_                   | **Hạ thành chỉ số chẩn đoán** (tỉ lệ tăng ảo nếu Builder rẻ đi) |
| H4. Phút đứng im (không tính đêm)       | `57p` → `≤ 10p`   | **`181,1p`** (6 khoảng)                     | Chưa đạt; 104,3p sau 14:21 do kẹt quy trình & thiếu nhịp tim    |
| H5. Lần người tự chẩn đoán              | `5` → `≤ 1`       | **`2` hạ tầng** / **`0` lỗi game**          | `DIAGNOSIS:` của bot = `0` lượt (điều kiện kích hoạt quá hẹp)   |
| H6. Tin người ngoài kế hoạch            | `13` → `≤ 3`      | **`8` tin chat** + **`10` thao tác GitHub** | Chưa đạt                                                        |
| H7. Thời gian làm việc                  | `306p` → `≤ 150p` | **`509,3p` tổng** (`301,1p` bot chạy)       | Chưa đạt; nếu đổi định nghĩa phải tính lại baseline v0.1        |
| H8. Số liệu tự sinh 1 lệnh              | `Không` → `Có`    | **Một phần**                                | Thiếu `export-log`, sai `cachedInput` & `longBreak`             |
| H9. Gộp trước khi có verdict            | `1` → `0`         | **`1`** (người gộp tay PR #54 → S15)        | Chưa đạt                                                        |

**Điều chỉnh bộ KPI chính từ v0.3 ([ADR-007](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-007-factory-kpis.md)):** tách tỉ trọng Chief xuống chỉ số chẩn đoán; ưu tiên 4 chỉ số đo trực tiếp hiệu quả của factory: **(1) phút người vận hành/game**, **(2) tổng thời gian xong 1 game đạt nghiệm thu**, **(3) số lỗi lọt qua review/playtest**, **(4) tổng chi phí tách rõ nguồn (`reported` vs `estimated`)**.

---

## 2. Bốn vấn đề cốt lõi của v0.2

1. **Chạy lặp 31 lượt E2E trên VPS bị bóp CPU, trong khi bằng chứng phát hành vẫn chỉ dựa trên verify ở máy:** `color-slide` (~1.000 dòng thay đổi so với template, tổng 2.408 dòng) chạy tới **31 lượt full E2E** (Builder 16 + CI 9 + Reviewer 5 + Chief ship 1), kèm `vite build` lặp 2 lần trong mọi lượt. Trên VPS AWS Lightsail 2 vCPU (mức nền 30%/vCPU) chạy chung 7 container khác, CPU steal đạt `55–73,8%`. Dù chạy 31 lượt E2E, kết quả CI không phải bằng chứng cho bản phát hành: `preview`/`package` dựa vào `dist/` từng PASS ở máy (khóa bằng `distHash`), còn `hashSources` chỉ băm thư mục game (bỏ qua `playables-kit`, `pnpm-lock.yaml`, toolchain) ([B1](#b1-vps-lightsail-burstable-và-dịch-vụ-chạy-chung-gây-cpu-steal), [B2](#b2-31-lượt-full-e2e-trùng-lặp-double-vite-build-và-chuỗi-artifact-chưa-dựa-trên-ci)).
2. **Chief làm "keo cơ học" (82,8% chi phí Chief) và không có điều phối bền vững:** 4 lượt tư duy thật của Chief chỉ tốn `$0.41`; 21 lượt còn lại (`$1.96`) chỉ chạy `factory next` rồi dán JSON vào `coordinate_bots` sau khi prompt cache 5 phút hết hạn trên ngữ cảnh `29K–106K` token. Khi cả đội im hoặc restart, không có trạng thái bền và nhịp tim đối soát để tự phục hồi ([B7](#b7-chi-phí-keo-cơ-học-của-chief-và-thiếu-điều-phối-bền-vững)).
3. **Bẫy công cụ gây chuỗi kẹt S11–S15 và cổng PR trộn lẫn kiểm chính sách với kiểm CI:** 3 lỗi nhỏ - `game.evidence()` không xuất PNG ra `test-results/`, `pr-body` ép dùng `mktemp` qua nhiều lệnh, và `verify` không diệt tiến trình khác PGID - tạo ra nhánh rác `3,73 MB` và 104 phút kẹt. PR #54 vẫn gộp tay được lúc 18:50 (sau khi CI xanh lúc 18:42 nhưng trước verdict) vì `ci.yml` không kiểm chính sách PR và Ruleset `game/*` không đòi approval; hơn nữa `pr-check` hiện gọi `checkGameCi` nên không thể đưa nguyên xi vào job `check` mà sẽ tạo phụ thuộc vòng ([B3](#b3-lỗi-3-dòng-trong-gameevidence-ẩn-ảnh-panel-và-đẻ-nhánh-rác)–[B6](#b6-cổng-r2r3-còn-mềm-khe-hở-r3r8-và-quarantine-hỏng-trên-ci)).
4. **Template Star Catcher, contract copy-paste và quy ước "300 dòng" tạo ma sát cấu trúc:** copy cả game mẫu Star Catcher vào mỗi game mới ép Issue 1 luôn phải phá dỡ ~250 dòng + khai báo `--replaced-test`, rò rỉ `bestScore`/`roundSeconds` sang game puzzle, và tăng nguy cơ game na ná nhau. Sao chép 5 file contract khớp từng byte vào mọi game sẽ vỡ khi nhân lên 10–30 game; còn mã `tools/factory/src/` đã phình 7,4× (`810 → 6.175` prod LOC) và tài liệu hướng dẫn phình ~75 KB ([B10](#b10-phình-mã-cli-74-và-trùng-lặp-cấu-trúc), [B11](#b11-phình-prompt-lặp-luật-10-và-mâu-thuẫn-template)).

---

## 3. Các quyết định cho v0.3 (đã chốt 06/12/2026)

Mỗi quyết định dưới đây tóm gọn bối cảnh và các phương án, trỏ thẳng sang ADR tương ứng trong [factory/decisions/](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/README.md).
Phương án được chốt ghi ở dòng **Đã chốt** cuối mỗi quyết định.

### D1. Build 1 lần, kiểm chứng trên CI và vai Reviewer ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md))

**Bối cảnh:** Reviewer mất `22,4p` chạy lại full `verify` 5 lần và Chief mất `5,7p` verify lúc ship, nhưng rebuild cục bộ bằng `sourceHash` ([hash.ts:41](../../../../tools/factory/src/hash.ts#L41)) lại bỏ qua `playables-kit`, `pnpm-lock.yaml` và toolchain. Mặt khác, nếu Reviewer chỉ nhìn ảnh tĩnh CI thì không kiểm được cảm giác kéo thả, hitbox, soft-lock hay trạng thái ngoài kịch bản Builder viết (như S7) ([B2](#b2-31-lượt-full-e2e-trùng-lặp-double-vite-build-và-chuỗi-artifact-chưa-dựa-trên-ci), [B3](#b3-lỗi-3-dòng-trong-gameevidence-ẩn-ảnh-panel-và-đẻ-nhánh-rác)).

- **A (Đề xuất ban đầu):** **CI build 1 lần → chạy readiness + E2E trên chính `dist/` đó → lưu artifact (`dist/` + ảnh evidence + manifest ghi commit test thật, run/attempt, digest).** Reviewer tải đúng `dist/` đó để **chơi khám phá ngắn (~1–2p)** trên 3 khung (chỉ chạy lại full E2E khi `DIAGNOSE`); `preview`/`package` tiêu thụ đúng artifact đã duyệt và xác minh digest _(phân biệt rõ PR head, synthetic merge commit và squash commit trên `game/<slug>`)_.
- **B (Thay thế):** Giữ Reviewer tự chạy full E2E cục bộ mọi PR; chỉ bỏ double `vite build` và chuyển `preview`/`package` sang dùng artifact CI. _An toàn tối đa nhưng vẫn tốn ~22p/game trên VPS._
- **C (Phản biện 06/12):** giữ hướng A, sửa 4 điểm.
  - Khóa artifact bằng định danh đầu vào: băm git object ID của `games/<slug>`, `packages/*`, `pnpm-lock.yaml`, `.nvmrc` và config gốc, thay cho manifest phân biệt 3 loại SHA.
    PR merge ref, squash commit và commit trên `main` có cùng đầu vào thì dùng chung artifact, nên không cần thêm lượt CI sau squash, và thay luôn `hashSources`.
  - Thay "Reviewer chơi khám phá 1-2 phút" bằng monkey test tất định trong CI (input ngẫu nhiên có seed trên 3 khung, kiểm lỗi console và bất biến do game khai báo) cộng Reviewer xem ảnh evidence và diff; cảm giác chơi để người playtest và tính vào KPI lỗi lọt.
  - Thêm `verify --fast` (1 khung, spec liên quan) cho vòng lặp Builder, nơi chiếm 16/22 lượt E2E trên VPS; full verify chạy 1 lần trước khi push.
  - Vì `distHash` ở [verified-build.ts](../../../../tools/factory/src/verified-build.ts#L37) đã khóa `package`/`preview` vào đúng `dist/` từng PASS, chuỗi release artifact để v0.4; v0.3 chỉ bỏ build đúp và bỏ full verify của Reviewer.

**Đã chốt 06/12/2026:** phương án C ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md)).

### D2. Đưa `pr-policy` vào CI và cổng merge gốc của GitHub ([ADR-004](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md))

**Bối cảnh:** Đưa nguyên `pr-check` vào job `check` của `ci.yml` sẽ gây **phụ thuộc vòng** vì [game-pr.ts:171](../../../../tools/factory/src/game-pr.ts#L171) gọi `checkGameCi` đòi chính job `check` đã `SUCCESS`. Ngoài ra, chuyển Reviewer sang `gh pr review --approve` phải cập nhật đồng thời `next` và `merge-pr` (hiện đọc comment `VERDICT:`) và ràng buộc đúng danh tính Reviewer (`parkhip-bot-junior`), chứ một approval bất kỳ chưa đủ ([B5](#b5-bẫy-cli-pr-body-vòng-kẹt-nextpr-check-và-rework-false), [B6](#b6-cổng-r2r3-còn-mềm-khe-hở-r3r8-và-quarantine-hỏng-trên-ci)).

- **A (Đề xuất ban đầu):** Tách thành 2 cổng rõ trách nhiệm: (1) **`pr-policy`** chạy trong CI `check` (phạm vi file, contract, test-gate, `readiness.allow.json`, metadata PR); (2) **`merge-gate`** (chính sách đạt + CI xanh + native review approve từ đúng `FACTORY_REVIEWER_LOGIN` trên SHA hiện tại, khóa bằng Ruleset `game/*` + `CODEOWNERS`/`required_reviewers`, kèm kiểm thử các ca cấu hình). _Lưu ý: vì Ruleset `game/*` có `bypass_actors: []`, cần quyết định rõ cơ chế duyệt PR `sync/* → game/*` (Reviewer approve hay admin bypass)._
- **B (Thay thế):** Giữ comment `VERDICT:` và cổng CLI mềm, chỉ tách `pr-policy` đưa vào CI và thêm `--allow-merged` cho `pr-check`. _Chặn được PR hỏng body/xóa test trên CI, nhưng vẫn còn đường gộp tay trước verdict._
- **C (Phản biện 06/12):** giữ hướng A nhưng dựa vào tính năng sẵn có của GitHub thay vì tự viết.
  - Ràng danh tính Reviewer bằng `CODEOWNERS` + "Require review from Code Owners" thay vì kiểm `FACTORY_REVIEWER_LOGIN` trong code.
  - Bật auto-merge (`gh pr merge --auto --squash` lúc mở PR) để GitHub tự gộp khi CI xanh và có approval, bỏ trạng thái `MERGE_PR` và phần lớn `merge-pr`; bộ điều phối tự đóng issue vì `Closes #n` chỉ chạy khi gộp vào nhánh mặc định.
  - `pr-policy` đọc diff từ git trong CI (đã có `fetch-depth: 0`) và thêm `edited` vào `pull_request.types` để sửa thân PR là chạy lại.
  - Đưa `FIX_PR` vào cùng đợt với cổng cứng, vì gốc của S15 là thiếu đường tự sửa; cho admin bypass ở chế độ pull request và đếm mỗi lần bypass vào H9.

**Đã chốt 06/12/2026:** phương án C ([ADR-004](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md)).

### D3. Điều phối tất định bền vững thay vì dùng LLM chuyển JSON ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md))

**Bối cảnh:** Đổi Chief từ Sonnet sang Haiku cho việc chuyển trạng thái vẫn giữ LLM (ngữ cảnh, timeout, lỗi suy luận) nằm trên đường vận hành chính. Mục tiêu đúng không phải lời hứa "0 phút đứng im" mà là **độ trễ chuyển bước đo được** và **khả năng phục hồi sau restart, event trùng, event mất và CI đỏ** ([B7](#b7-chi-phí-keo-cơ-học-của-chief-và-thiếu-điều-phối-bền-vững)).

- **A (Đề xuất ban đầu):** Giữ `decideNextStep` làm lõi quyết định tất định; dựng bộ điều phối gọn (~200–300 LOC dạng `pnpm factory tick <slug>`, khóa theo từng game, ledger chống giao lặp, webhook đánh thức + heartbeat đối soát định kỳ); giữ MausBot làm runtime/UI và chỉ gọi LLM cho plan, build, review tương tác và chẩn đoán. _Điều kiện tiên quyết: spike 30 phút kiểm tra API cục bộ của OpenMausBot `0.1.195` để giao việc vào thread không cần đánh thức Chief._
- **B (Thay thế):** Nếu OpenMausBot `0.1.195` chưa mở API giao việc trực tiếp, tạm giữ Chief + Routine nhịp tim 10p trên model nhẹ, sửa `rework: true` và `FIX_PR`, đợi nâng cấp runtime.
- **C (Phản biện 06/12):** gọn hơn A và không có nhánh LLM dự phòng.
  - GitHub đã là kho trạng thái bền và `decideNextStep` đã đọc lại toàn bộ trạng thái mỗi lần, nên chỉ cần khóa chống giao trùng `(action, pr|issue, headSha, id sự kiện cuối)` lưu 1 file mỗi game cộng `flock`, không cần ledger đầy đủ.
  - Chỉ dùng vòng đối soát (systemd timer 60s) ở v0.3 và bỏ webhook: độ trễ không quá 60 giây, không cần endpoint công khai hay HMAC.
  - Nếu spike cho thấy MausBot không có API giao việc, chạy Builder/Reviewer headless bằng chế độ không tương tác của engine thay vì phương án B, vì B giữ nguyên LLM trên đường chuyển trạng thái.
  - Spike trả lời luôn câu "giữ MausBot để làm gì", vì S4, S5, S13 và `costUsd: null` là ma sát của runtime.
  - Lý do chính là độ trễ và độ tin cậy, không phải tiền (`$1.96` mỗi game trên gói thuê bao).

**Đã chốt 06/12/2026:** phương án C ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md)).

### D4. Refactor `tools/factory/`, quarantine và chốt Node ([ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md))

**Bối cảnh:** Giảm `% LOC` không phải tiêu chí kiến trúc; tiêu chí đúng là **1 nơi định nghĩa cho mỗi quy tắc, nhất quán CLI/CI và đủ kiểm thử đường lỗi**. Xóa trắng [quarantine-and-eval.yml](https://github.com/Park-Hip/fanplay-studio/blob/e9356534ea18c3db0d2f374c4ccc4b27c7f28375/.github/workflows/quarantine-and-eval.yml#L9-L10) sẽ làm mất cron hằng ngày kiểm hạn 7 ngày và lượt chạy quan sát `@quarantine`; còn bỏ `tsx` đòi hỏi chốt phiên bản Node vì type stripping không cần cờ chỉ có từ **Node `22.18`** (hiện repo lệch `.nvmrc` `22` / `package.json` `>=22.12` / `setup.sh` `24`) và không hỗ trợ cú pháp TS sinh runtime code ([B6](#b6-cổng-r2r3-còn-mềm-khe-hở-r3r8-và-quarantine-hỏng-trên-ci), [B10](#b10-phình-mã-cli-74-và-trùng-lặp-cấu-trúc)).

- **A (Đề xuất ban đầu):** Thay 2 lexer viết tay bằng 1 module AST `ts.createSourceFile`; gom parser `VERDICT`/CI/GitHub trùng lặp; giữ lịch cron hằng ngày & chạy quan sát trong `quarantine.yml` nhưng xóa job `gate-eval` chạy đúp (giữ nguyên độ phủ end-to-end trong `gate-eval.test.ts`, tách khỏi `games/tap-dot/`); đồng bộ Node `>=22.18` (hoặc `24`) trước khi bỏ `tsx`.
- **B (Thay thế):** Chỉ vá các bug P0 (`--grep-invert @quarantine` ở `ci-scope.ts`, `process-tree`, `report`, `next`), dời phần refactor sang v0.4.
- **C (Phản biện 06/12):**
  - Quét test bằng `playwright test --list --reporter=json` ở base và head thay vì AST, vì đó là nguồn chân lý của Playwright cho mọi file spec và `skip`/`fixme`/`only` (cần spike xác nhận annotation `skip` có trong output).
  - Gỡ hẳn cơ chế `@quarantine` (5 file, cron, workflow) thay vì giữ cron: 0 lần dùng, đồng hồ tất định đã đưa flaky về 0, và bỏ lối thoát là siết chứ không nới.
  - Chốt Node `24` mọi nơi và bật `"erasableSyntaxOnly": true` trong tsconfig để `tsc` chặn cú pháp TS sinh mã runtime, rồi mới bỏ `tsx`.
  - Phần refactor còn lại tự đến từ D2-C (xóa parser `VERDICT:`, phần lớn `merge-pr`), D3-C và việc gỡ quarantine, không cần thành dự án riêng.

**Đã chốt 06/12/2026:** phương án C ([ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md)).

### D5. Tinh gọn hướng dẫn & cổng độc lập engine ([ADR-006](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md))

**Bối cảnh:** Hướng dẫn hiện ~75 KB với quy tắc lặp 10 lần và 32 span đọc doc thừa. Tuy nhiên `.claude/settings.json` **không thể là cổng chung** vì Builder đang chạy `commandCodeAgent` và Reviewer chạy `codex` - cả hai đều không đọc cấu hình hook của Claude Code ([B11](#b11-phình-prompt-lặp-luật-10-và-mâu-thuẫn-template)).

- **A (Đề xuất ban đầu):** Rút hướng dẫn về 1 nguồn chân lý duy nhất, xóa `"Đọc AGENTS.md"`, cập nhật đúng model, dọn `producer.md`/`operations.md`; khóa luật bằng **cổng độc lập engine** (CI `pr-policy`, ESLint, `verify`, git hook). Làm từng bước sau khi chốt P0 để đo được tác động riêng.
- **B (Thay thế):** Trước mắt chỉ sửa 3 mâu thuẫn gây lỗi trực tiếp (`templates/game-phaser/AGENTS.md`, `BRIEF.md`, `build-issue.md`).
- **C (Phản biện 06/12):** giữ A, sửa 2 điểm.
  - Git hook không phải cổng vì agent bỏ qua được bằng `--no-verify`; phân 2 tầng: phản hồi sớm (ESLint, `verify`, hook ở máy) và cổng (chỉ CI required check và ruleset trên server).
  - Bỏ câu "Làm theo charter của bạn và AGENTS.md" trong intro của [next-dispatch.ts](../../../../tools/factory/src/next-dispatch.ts#L68), và đo trước/sau bằng `promptBytes.stable` đã có trong `usage.jsonl`.

**Đã chốt 06/12/2026:** phương án C ([ADR-006](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)).

### D6. Hạ tầng VPS theo benchmark thực tế

**Bối cảnh:** AWS Lightsail 2 vCPU / 8 GB có mức nền 30%/vCPU và chạy chung 7 container khác gây steal `55–73,8%` ([B1](#b1-vps-lightsail-burstable-và-dịch-vụ-chạy-chung-gây-cpu-steal)). Không thể cam kết "dedicated vCPU = 0% steal" trên giấy.

- **A (Đề xuất ban đầu):** Tách hẳn dịch vụ khác khỏi VPS factory, vá `umask 077` ở `deploy/vps/setup.sh`, chốt giới hạn concurrency Playwright, và chọn gói VPS bằng **benchmark thực tế (`3× verify` đo p95 và `%st`)**.
- **B (Thay thế):** Giữ VPS hiện tại sau khi tắt hẳn dịch vụ khác và áp dụng D1-A (đẩy build/E2E chính sang CI), rồi chạy lại benchmark `3× verify` để kiểm chứng có cần nâng máy không.
- **C (Phản biện 06/12):** rời máy burstable ngay, vì mức nền 30% là sai lớp máy cho tải kiểu CI và chênh vài chục USD/tháng so với hàng giờ người; dùng benchmark `3× verify` để chọn cỡ máy và làm baseline, và đổi máy trước lần chạy đo v0.3, ghi vào cấu hình lần chạy _(không áp dụng)_.

**Không áp dụng (06/12/2026):** VPS là cố định nên không có ADR cho quyết định này.
Sửa `umask 077` ở `setup.sh` vẫn nằm trong nhóm P0, và tải trên VPS giảm nhờ bỏ kiểm lặp ở [ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md).

### D7. Template `game-shell`, contract E2E và nhịp chia issue ([ADR-002](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-002-minimal-game-shell-and-shared-e2e-contract.md), [ADR-009](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-009-issue-size-and-file-line-limit.md))

**Bối cảnh:** Copy cả game mẫu Star Catcher và 5 file contract khớp từng byte ép Issue 1 phá dỡ ~250 dòng + rò rỉ `bestScore` sang puzzle + dễ làm game na ná nhau; còn mốc "dưới 300 dòng/issue" ép chia 4–6 PR nhỏ tốn vòng điều phối _(lưu ý: đổi số issue sẽ làm các chỉ số "mỗi issue" không còn so trực tiếp với v0.1/v0.2)_. Trong khi đó, luật `max-lines` mỗi file trong `eslint.config.js` phát huy tốt vai trò chống "God Scene" nhưng trần cứng `250` đã gần sát ngay ở `color-slide` (`play-scene.ts` 227 dòng, `hud.ts` 198 dòng), nên đề xuất ban đầu là tinh chỉnh 2 tầng: miễn dữ liệu tĩnh (`.json` / `src/data/**`, `src/i18n.ts`) và nới trần code sang `300–350` dòng.

- **A (Đề xuất ban đầu):** (1) Xây `templates/game-shell/` tối giản (0 gameplay mẫu, 0 test mẫu để xóa; giữ `tap-dot` làm mẫu tham chiếu riêng); (2) tách contract nền tảng Playables thành package có version `@fanplay/playables-e2e` (tách khỏi `bestScore`/`timeLeftMs`); (3) thử chia **2 mốc chơi được** ở v0.3 như một giả thuyết cần đo (giữ cố định model, môi trường và tiêu chí chất lượng khi so ở đơn vị **mỗi game**).
- **B (Thay thế):** Giữ template hiện tại và nhịp 4 issue nhỏ ở v0.3 để so 1-1 với v0.2, chỉ tách `bestScore` khỏi `contract.spec.ts`.
- **C (Phản biện 06/12):**
  - Thử giả thuyết vỏ nền tảng cộng bộ khung theo thể loại có test (ví dụ `grid-puzzle` rút từ `color-slide`, `tap-reflex` từ `tap-dot`) thay vì vỏ rỗng hoàn toàn; nỗi lo game na ná nhau đến từ hình ảnh và chủ đề, không từ code cơ chế _(không áp dụng)_.
  - Đặt `src/test-hooks.ts` (mã chạy trong bundle game) ở `@fanplay/playables-kit` dưới subpath riêng, còn fixtures, config và contract ở `@fanplay/playables-e2e`; gọi đúng là "một nguồn duy nhất" thay vì "có version", vì `workspace:*` luôn là bản mới nhất.
  - Hoãn thử milestone sang v0.4: D2 và D3 cắt đúng overhead mỗi issue (#45 xong trong 21 phút, 0 can thiệp), đổi cỡ issue cùng lúc sẽ trộn nhân quả, nên v0.3 giữ 4 issue làm biến kiểm soát.
  - Giữ `max-lines: 250` cho code vì chưa file nào chạm trần (`play-scene.ts` 227, `hud.ts` 198); chỉ miễn `src/data/**`.

**Đã chốt 06/12/2026:** phương án C trừ ý thử bộ khung theo thể loại; vỏ theo A, không có gameplay mẫu.
Vỏ và contract ở [ADR-002](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-002-minimal-game-shell-and-shared-e2e-contract.md), nhịp chia issue và giới hạn dòng ở [ADR-009](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-009-issue-size-and-file-line-limit.md).

### Phạm vi và thứ tự v0.3 (tránh đổi đồng loạt 7 trục cùng lúc)

_Đề xuất ban đầu, không chọn:_ ưu tiên **3 kết quả cốt lõi** (làm dọn prompt, AST và thử gộp milestone tuần tự theo từng bước để đo được nguyên nhân tăng/giảm):

1. **Chuỗi bằng chứng & cổng PR sạch (không phụ thuộc vòng):** CI build 1 lần ra `dist/` + manifest + ảnh `game.evidence()` đã sửa → tách `pr-policy` (trong CI) khỏi `merge-gate` (native approval đúng Reviewer) → `preview`/`package` dùng đúng artifact đã duyệt.
2. **Vỏ game sạch và game đo mới:** dựng `templates/game-shell/` sạch + `@fanplay/playables-e2e` → chạy **1 game đo mới** trên vỏ đó, Reviewer chơi khám phá độc lập trên artifact CI.
3. **Điều phối tất định chịu lỗi:** spike API OpenMausBot `0.1.195` → bộ điều phối gọn có khóa từng game, chống giao lặp, phục hồi được sau restart, event trùng, event mất và CI đỏ.

**Thứ tự đã chốt 06/12/2026:**

1. Nhóm P0 bên dưới, trong đó sửa công cụ đo ([ADR-007](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-007-factory-kpis.md)) rồi sinh lại báo cáo v0.2 để mọi con số của phân tích này trỏ được về công cụ, chốt Node 24 ([ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md)), và cho Reviewer dùng bằng chứng CI thay vì chạy lại full verify ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md)).
2. Cổng merge gốc của GitHub ([ADR-004](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md)) cùng bộ quét `playwright test --list` và gỡ quarantine ([ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md)), là đợt xóa được nhiều mã nhất.
3. Điều phối tất định ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md)): spike MausBot rồi vòng đối soát 60 giây.
4. Vỏ `game-shell` và package e2e ([ADR-002](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-002-minimal-game-shell-and-shared-e2e-contract.md)), kèm monkey test và `verify --fast` ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md)).
5. Dọn hướng dẫn ([ADR-006](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)), từng bước và đo bằng `promptBytes.stable`.
6. Chạy 1 game đo mới trên vỏ mới, giữ nguyên model của v0.2 và nhịp khoảng 4 issue ([ADR-009](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-009-issue-size-and-file-line-limit.md)).
7. Để sang v0.4: release artifact theo định danh đầu vào ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md)), thử mốc chơi được ([ADR-009](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-009-issue-size-and-file-line-limit.md)), và các câu hỏi ở [mục 4.2](#42-quyết-định-nền-chưa-được-đặt-câu-hỏi-đề-xuất-xét-ở-v04).

### Việc sửa lỗi P0 mặc định & những gì giữ nguyên

- **Sửa P0 mặc định (mọi phương án):** sửa 3 dòng `game.evidence()` dùng `testInfo.outputPath()` + thêm `game.drag()` ([B3](#b3-lỗi-3-dòng-trong-gameevidence-ẩn-ảnh-panel-và-đẻ-nhánh-rác)); bỏ double `pnpm build &&` trong `playwright.config.ts` ([B2](#b2-31-lượt-full-e2e-trùng-lặp-double-vite-build-và-chuỗi-artifact-chưa-dựa-trên-ci)); gắn `FANPLAY_VERIFY_RUN_ID` + `/proc` sweep + grace `5s` diệt `vite preview` khác PGID ([B4](#b4-verify-vẫn-sót-vite-preview-mồ-côi-sau-pr-51)); bỏ `mktemp` ở `pr-body`, thêm `FIX_PR`, sửa `rework: true`, sửa `sha === null` và đếm `FIX_CI` → `DIAGNOSE` ([B5](#b5-bẫy-cli-pr-body-vòng-kẹt-nextpr-check-và-rework-false), [B8](#b8-diagnosis-kích-hoạt-0-lần-và-bẫy-verdict-thiếu-sha)); chặn `readiness.allow.json` & `DebugState` (lỗi thiếu `--grep-invert @quarantine` trên CI tự hết khi gỡ quarantine theo [ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md)) ([B6](#b6-cổng-r2r3-còn-mềm-khe-hở-r3r8-và-quarantine-hỏng-trên-ci)); sửa `report-mausbot.ts`/`report-timeline.ts`, vá `umask 077` ở `setup.sh` và xóa nhánh rác `evidence/color-slide-43-panels` ([B9](#b9-sai-lệch-hệ-thống-đo-và-thiếu-export-log), [B12](#b12-lỗi-umask-077-ở-setupsh-ma-sát-template-và-dọn-dẹp)).
- **Giữ nguyên ([ADR-001](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-001-monorepo-phaser-playables-kit.md)):** TypeScript + Phaser 4 + Vite + pnpm monorepo, `@fanplay/playables-kit`, `@fanplay/readiness-check`, mô hình game tự chứa `games/<slug>/`, giới hạn `max-lines: 250` mỗi file, chỉ miễn `src/data/**` ([ADR-009](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-009-issue-size-and-file-line-limit.md)), `Playwright Clock` tất định, Reviewer khác họ model (`gpt-6.1-terra`) và tài khoản GitHub riêng `parkhip-bot-junior`.

---

## 4. Phản biện chung (06/12/2026)

Người vận hành chốt các điểm dưới đây ngày 06/12/2026 cùng mục **C** của `D1`-`D5` và `D7`, trừ `D6-C` và ý thử bộ khung theo thể loại ở `D7-C`; mục 4.2 vẫn là câu hỏi mở cho v0.4.
Hướng chung: ưu tiên xóa bớt và dựa vào tính năng sẵn có (GitHub là kho trạng thái, `CODEOWNERS`, auto-merge, git object ID, `playwright test --list`) thay vì tự viết lại cho tốt hơn.

### 4.1. Độ tin cậy của số liệu

- **Nhiều biến đổi cùng lúc:** từ v0.1 sang v0.2 đổi thể loại game, máy (máy cá nhân sang VPS bị bóp CPU), cả 3 model (Chief Opus sang Sonnet, Builder GPT-6-Luna sang DeepSeek flash, Reviewer Sonnet sang GPT-6.1-terra) và công cụ.
  Tỉ lệ qua Reviewer lần đầu tụt từ 5/6 xuống 2/4 có thể do Builder dùng model flash, nên v0.3 cần giữ nguyên model hoặc ghi rõ model là biến thay đổi.
- **Chi phí đo bằng đại lượng quy đổi:** `usage.jsonl` ghi `"billing": "subscription"`, nên ràng buộc thật là hạn mức gói, mà cả v0.1 và v0.2 đều không ghi lại.
  `~$4.06` dùng giá `luna` cho DeepSeek, tức là tùy ý; nên báo token (chưa cache, đã cache, output) làm số chính, USD là khoảng, và ghi hạn mức trước/sau mỗi lần chạy.
- **Số sửa tay chưa tái tạo được bằng công cụ:** `$4.06`, `58,2%` và `301,1p` không do `pnpm factory report` sinh ra, trái luật 1 của [vòng lặp phiên bản](../README.md), nên sửa B9 phải là P0 và làm trước khi chốt phân tích.
- **H7 lệch định nghĩa:** theo metrics.md, H7 là `342,7p`, còn bảng ở mục 1 ghi `509,3p`/`301,1p`.
  Định nghĩa hiện tại trừ nhầm 2 khoảng kẹt S5, S9 như giờ nghỉ, nên cần sửa định nghĩa và tính lại v0.1 thay vì dùng một con số khác định nghĩa.
- **Mức "gãy chuỗi bằng chứng" bị thổi phồng:** [verified-build.ts](../../../../tools/factory/src/verified-build.ts#L37) đã khóa `package`/`preview` vào đúng `dist/` từng PASS qua `distHash`.
  Vấn đề thật là kiểm lặp tốn thời gian và bằng chứng chuẩn (CI) không phải thứ được phát hành, không phải phát hành bundle chưa kiểm.
- **Phình mã không tự là bằng chứng xấu:** câu hỏi đúng là module nào đã có ích trong lần chạy thật; `quarantine-*` (khoảng 700 dòng và một workflow) dùng 0 lần.
- **Phương án B ở mục 3 thường là phương án rơm** ("an toàn nhưng chậm"), thiếu phương án đơn giản hóa triệt để và phương án hoãn; các mục C bù phần này.

### 4.2. Quyết định nền chưa được đặt câu hỏi (đề xuất xét ở v0.4)

1. **Nhánh `game/<slug>` sống lâu** sinh PR đồng bộ giữa lượt chạy (#48, #52), PR ship kèm `27,2p` chờ, và vấn đề 3 loại SHA ở D1.
   Phương án khác là trunk-based: PR của issue vào thẳng `main`, cổng người dời sang `package`/nộp là bước thật sự không đảo ngược được.
   Đánh đổi là phải viết lại luật cứng 5 trong `AGENTS.md` và `main` chứa game dở, nên đây là quyết định của người.
2. **Vai Chief:** sau D3, Chief chỉ còn lập kế hoạch và nhận leo thang, nên có thể thành Planner chỉ chạy khi được gọi.
3. **Cổng chống làm yếu test bằng so tiêu đề dễ lách** (giữ tiêu đề, rút ruột assertion).
   Phòng thủ mạnh hơn là test chấp nhận do vai khác viết trước và khóa lại, Builder chỉ hiện thực.
4. **Ma trận 3 khung cho mọi test** nhân 3 thời gian E2E.
   Vòng lặp Builder chạy 1 khung không đổi cổng; còn đổi ma trận trên CI là đổi cổng nên cần người chốt.

### 4.3. Quản trị bộ ADR

Phản biện: ADR gộp nhiều quyết định, ADR-001 tự đặt `Accepted` khi chưa có ghi nhận người duyệt, và ADR chứa chi tiết sớm lỗi thời như số dòng mã.
Đã áp dụng khi viết lại bộ ADR ngày 06/12/2026: mỗi ADR một quyết định (ADR-001 đến ADR-009), `Accepted` ghi ngày người chốt, và bằng chứng chỉ nằm ở phân tích này; xem [quy ước ADR](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/README.md#3-quy-ước).

---

## 5. Chi tiết bằng chứng và kiểm toán kỹ thuật

Phần này lưu số liệu gốc, bằng chứng dòng mã nguồn (`B1`–`B12`), dự kiến sổ luật và nguồn tham khảo để tra cứu khi lập issue v0.3.

### 5.1. Số liệu gốc theo bot và giai đoạn

Nguồn: [usage.jsonl](logs/usage.jsonl), [spans.jsonl](logs/spans.jsonl), [report-color-slide.md](report-color-slide.md).

| Bot      | Model thực tế           |   Lượt | Chạy (LLM/Tool)     | Input (Cache%)     |     Output | Chi phí (kèm nguồn)                 |    Lỗi |
| -------- | ----------------------- | -----: | ------------------- | ------------------ | ---------: | ----------------------------------- | -----: |
| Chief    | `claude-sonnet-5-5`     |     25 | 21,2p (6,9/14,3)    | 3,63M (88,3%)      |      33,1K | `$2.37` (reported)                  |      1 |
| Builder  | `deepseek-v4.1-flash`\* |      8 | 252,1p (78,6/173,9) | 53,26M (96,7%)     |     478,9K | `~$0.93` (ước tính giá `luna`)\*    |     10 |
| Reviewer | `gpt-6.1-terra`         |      8 | 27,8p (4,6/23,5)    | 7,22M (95,1%)      |      14,4K | `$0.77` (estimated)                 |      9 |
| **Tổng** | -                       | **41** | **301,1p**          | **64,11M (96,1%)** | **526,4K** | **`~$4.06` ước tính** (thô `$8.70`) | **20** |

_\*Cả 8 lượt Builder đều có `costUsd: null` (`usageStatus: "partial"`). Khi trừ `51,52M` `cachedInput` khỏi `53,26M` tổng `input`, phần chưa cache còn `1,74M`; quy đổi tạm theo đơn giá `luna` (`0,1 / 0,01 / 0,5` USD/M) ra `$0.93` thay vì `$5.57` (chưa phải đơn giá xác nhận của DeepSeek)._

| Giai đoạn                          |    Đồng hồ |           Lượt | Chi phí thô | Sự cố / Kết quả                                       |
| ---------------------------------- | ---------: | -------------: | ----------: | ----------------------------------------------------- |
| BRIEF & chia issue                 |       4,0p | 2 (+1 tiêu đề) |     `$0.19` | S1 tự sửa phụ thuộc `#1-#3 → #42-#44`                 |
| #42 khung chơi được (PR #46)       |     109,2p |              4 |     `$1.08` | PASS lần đầu; S2, S3, S4, S5 (`76,8p` im), S6         |
| #43 qua màn, 3 màn, par (PR #50)   |     238,6p |             16 |     `$4.36` | `FAIL → BLOCKED → PASS`; S7–S12                       |
| #44 lưu tiến độ & kỷ lục (PR #54)  |     105,1p |             14 |     `$2.13` | `BLOCKED → BLOCKED → TƯ VẤN: PASS`; S13–S15 (`68,5p`) |
| #45 chơi lại & tiếng Việt (PR #55) |      21,0p |              4 |     `$0.82` | PASS lần đầu, **0 sự cố**                             |
| Ship & đưa vào `main` (PR #56)     |      35,3p |              1 |     `$0.12` | Chief verify `5,7p`, duyệt sau `27,2p`                |
| **Tổng**                           | **509,3p** |         **41** | **`$8.70`** | 9/9 CI xanh; qua Reviewer lần đầu `2/4`               |

### 5.2. Chi tiết 12 vấn đề kỹ thuật (B1–B12)

#### B1. VPS Lightsail burstable và dịch vụ chạy chung gây CPU steal

- **Bằng chứng:** S8, S9 (`chat.md:1038–1056, 1233–1251, 1437–1444`). CPU steal `55–73,8%`, load `5,5–10,9` trên 2 core; Turn 12 của Builder kéo dài `94 phút` (`14,34M` input token). Dừng 7 container dự án khác lúc 17:28 giúp `lint` giảm `63,1s → 9,4s`, `typecheck` `55,0s → 8,1s`, `build` `15,4s → 2,0s`, nhưng steal vẫn ở `55–69%` trong E2E dài.
- **Nguyên nhân:** Tài liệu chính thức AWS Lightsail ghi gói `$44/tháng` (2 vCPU, 8 GB) chỉ có mức nền **30%/vCPU** (gói 4 vCPU `$84` cũng chỉ 40% burstable). Hết burst credit → hypervisor kìm về 30%.
- **Hướng xử lý:** VPS là cố định nên không đổi máy ([D6](#d6-hạ-tầng-vps-theo-benchmark-thực-tế) không áp dụng); tải giảm nhờ bỏ kiểm lặp ở [ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md), và CPU steal được ghi trong mỗi lần chạy đo ([ADR-007](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-007-factory-kpis.md)).

#### B2. 31 lượt full E2E trùng lặp, double `vite build` và chuỗi artifact chưa dựa trên CI

- **Bằng chứng:** `spans.jsonl` ghi Builder gọi `pnpm factory verify` 18 lần (2 fail nhanh 14s ở lint, **16 lần** chạy E2E), CI **9 lần**, Reviewer **5 lần** (`22,4p`), Chief ship **1 lần** (`5,7p`) → tổng **31 lượt full E2E**.
- **Nguyên nhân:**
  1. [playwright.config.ts](https://github.com/Park-Hip/fanplay-studio/blob/e9356534ea18c3db0d2f374c4ccc4b27c7f28375/templates/game-phaser/playwright.config.ts#L36) đặt `webServer.command: "pnpm build && pnpm exec vite preview ..."`, build đúp sau [verify.ts](../../../../tools/factory/src/verify.ts#L47) và [ci.yml](../../../../.github/workflows/ci.yml#L46), ghi đè `dist/` sau khi `readiness` đã kiểm.
  2. [templates/game-phaser/AGENTS.md](https://github.com/Park-Hip/fanplay-studio/blob/e9356534ea18c3db0d2f374c4ccc4b27c7f28375/templates/game-phaser/AGENTS.md#L28-L30) dặn `verify → xem ảnh → commit`, ngược [skills/build-issue.md](../../../../skills/build-issue.md#L33-L40) và [pr-body.ts](../../../../tools/factory/src/pr-body.ts#L97) (`commit → verify`), làm Builder tự tạo chuẩn `"2 PASS liên tiếp"` (`chat.md:770`, thêm `243,6s`).
  3. [hash.ts](../../../../tools/factory/src/hash.ts#L41) chỉ băm thư mục game (`games/<slug>/`), bỏ qua `packages/playables-kit`, `pnpm-lock.yaml` và toolchain; [verified-build.ts](../../../../tools/factory/src/verified-build.ts#L12-L43) buộc `.factory/verify-report.json` cục bộ, khiến Chief phải chạy lại `5,7p` E2E lúc ship.
  4. [skills/review-pr.md](../../../../skills/review-pr.md#L36-L44) bắt Reviewer chạy lại toàn bộ `verify` cục bộ thay vì dùng bằng chứng của CI.
- **Hướng xử lý:** [D1](#d1-build-1-lần-kiểm-chứng-trên-ci-và-vai-reviewer-adr-003), [ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md).

#### B3. Lỗi 3 dòng trong `game.evidence()` ẩn ảnh panel và đẻ nhánh rác

- **Bằng chứng:** S12 (`chat.md:1508, 1583–1774`): trên PR #50, Reviewer không thấy ảnh panel trong `test-results/` → `BLOCKED` → `ESCALATE_HUMAN`; Builder mất `9,7p` (`3,0M` token, 65 tool call) giải nén HTML report và đẩy nhánh rác `origin/evidence/color-slide-43-panels` (9 PNG, `3,73 MB`). Gây tìm kiếm lỗi trên PR #46 (`first-screen.png`), ép commit đảo thứ tự test + verify `281s` trên PR #54 (`chat.md:2105`), và mở 11 file băm trên PR #55 (`chat.md:2561–2581`).
- **Nguyên nhân:** [templates/game-phaser/e2e/fixtures.ts](https://github.com/Park-Hip/fanplay-studio/blob/e9356534ea18c3db0d2f374c4ccc4b27c7f28375/templates/game-phaser/e2e/fixtures.ts#L128-L130) gọi `testInfo.attach(name, { body })` (chỉ ghi blob băm vào `playwright-report/data/`), không tạo file trong `test-results/` như [verify.ts](../../../../tools/factory/src/verify.ts#L196-L200) và [playwright.config.ts](https://github.com/Park-Hip/fanplay-studio/blob/e9356534ea18c3db0d2f374c4ccc4b27c7f28375/templates/game-phaser/playwright.config.ts#L12) kỳ vọng.
- **Cách sửa (P0, R11):** lưu ra `testInfo.outputPath(...)` rồi truyền `{ path }` vào `testInfo.attach()`.

#### B4. `verify` vẫn sót `vite preview` mồ côi sau PR #51

- **Bằng chứng:** S8, S11 (`chat.md:1245–1251`): lượt verify `16e40dd7` hết deadline 1200s vẫn sót `vite preview` (`PID 1098285`).
- **Nguyên nhân:** [step-worker.ts](../../../../tools/factory/src/step-worker.ts#L11-L17) chạy bước trong PGID `P_step`, nhưng Playwright `WebServerPlugin` (`playwright-core/coreBundle.js:10328`) spawn `webServer.command` với `detached: true` (`setsid()`, PGID mới `P_web != P_step`); [process-tree.ts](../../../../tools/factory/src/process-tree.ts#L27) chỉ gửi signal tới `-P_step` với grace `1,5s` (dòng `35`) quá ngắn dưới CPU steal. `run.integration.test.ts:40` không kiểm ca `detached: true`; `verify-session.ts:176-188` không gửi signal tới `workerPid` khi owner chết. _(Tránh nâng lên `pnpm 11.27.1`/`12.6.0` do `pnpm/pnpm#15555`, đã vá từ `12.7.0`)._
- **Cách sửa (P0, R12):** gắn env `FANPLAY_VERIFY_RUN_ID=<uuid>`, tăng grace `SIGTERM` lên `5s`, quét `/proc/<pid>/environ` trên Linux; thêm test `detached: true`; cho `stopVerify` tự kết thúc `workerPid` khi owner chết.

#### B5. Bẫy CLI `pr-body`, vòng kẹt `next`/`pr-check` và `rework: false`

- **Bằng chứng:** S13 (`chat.md:1833`), S14 (`chat.md:2083–2120`), S15 (`chat.md:2126–2432`, `report-color-slide.md:56`): tốn **68,5 phút**, **9 lượt Chief (`$0.73`)**, **4 tin người** và 1 lần merge sớm ở #44.
- **Nguyên nhân:**
  1. [next-dispatch.ts](../../../../tools/factory/src/next-dispatch.ts#L76) chỉ đặt `rework: true` cho `FIX_CI`/`FIX_REVIEW`, bị OpenMausBot từ chối khi tái giao `BUILD_ISSUE` #44 trong cùng thread.
  2. [cli.ts](../../../../tools/factory/src/cli.ts#L198-L212) bắt buộc `--output <file>` và [skills/build-issue.md](../../../../skills/build-issue.md#L60-L63) dùng biến shell `body_file=$(mktemp)` qua nhiều shell call độc lập → Builder gửi nhầm chuỗi `/tmp/tmp.R1wjZtAo4v` làm thân PR #54.
  3. [next-ci.ts](../../../../tools/factory/src/next-ci.ts#L28-L55) và [next-state.ts](../../../../tools/factory/src/next-state.ts#L88-L100) đẩy thẳng mọi lỗi cổng PR sang `ESCALATE_HUMAN` (`issue: null`, ghi cứng `ci: "đang chạy"`), không có nhánh `FIX_PR`.
  4. CI trên PR #54 xanh lúc `18:42` (`11:42Z`), và người gộp tay lúc `18:50` (`11:50Z`) trước verdict _(Chief ghi nhầm "CI chưa xong" do lần kiểm lúc 18:40)_. Khi hậu kiểm, [game-pr.ts](../../../../tools/factory/src/game-pr.ts#L66,L166-L167) kiểm `parsePrBody` trước `pr.merged` rồi `pr-check` thoát mã 2 (`"The PR is already merged."`), làm Reviewer `BLOCKED` 2 lần.
- **Cách sửa (P0):** `pr-body` mặc định ghi `games/<slug>/.factory/pr-body.md` (hoặc `--stdout` / `pr-open`); thêm `FIX_PR`; sửa `rework: true`; thêm `--allow-merged` cho `pr-check`.

#### B6. Cổng R2/R3 còn mềm, khe hở R3/R8 và `@quarantine` hỏng trên CI

- **Bằng chứng & lỗ hổng xác minh:**
  1. **R2 mềm & phụ thuộc vòng:** Ruleset `Fanplay game CI` (`id: 28666028`, `bypass_actors: []`) chỉ đòi status check `check`, chưa đòi native review approve. [game-pr.ts:171](../../../../tools/factory/src/game-pr.ts#L171) gọi `checkGameCi` đòi chính job `check` đã `SUCCESS`, nên không thể chạy nguyên `pr-check` bên trong job `check` mà phải tách `pr-policy` và `merge-gate`.
  2. **`@quarantine` hỏng trên CI chính:** [verify.ts](../../../../tools/factory/src/verify.ts#L49) truyền `-- --grep-invert @quarantine`, nhưng [ci-scope.ts](../../../../tools/factory/src/ci-scope.ts#L56) và [package.json](../../../../package.json#L21) không truyền.
  3. **`readiness.allow.json` không bị chặn sửa** trong `game-pr.ts` và `test-gate.ts`.
  4. **R8 bỏ sót `DebugState`:** [eslint.config.js](../../../../eslint.config.js#L10-L26) và [test-gate.ts](../../../../tools/factory/src/test-gate.ts#L70-L85) chỉ chặn ép kiểu `e2eConfig`/`E2EConfig`; `no-restricted-properties` mới chặn `window.localStorage` (chưa chặn `window.fetch`, `globalThis.*`).
  5. **Phạm vi & regex `test-gate`:** [game-pr.ts](../../../../tools/factory/src/game-pr.ts#L154-L160) chỉ so tiêu đề test trong `e2e/gameplay.spec.ts`; [test-gate.ts](../../../../tools/factory/src/test-gate.ts#L94) cắt `//.*$` nên `https://` đứng trước che mất `test.skip` cùng dòng.
- **Hướng xử lý:** [D2](#d2-đưa-pr-policy-vào-ci-và-cổng-merge-gốc-của-github-adr-004), [ADR-004](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md), [ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md).

#### B7. Chi phí keo cơ học của Chief và thiếu điều phối bền vững

- **Bằng chứng:** `usage.jsonl` cho thấy Chief chạy 25 lượt tốn `$2.3655`: 4 lượt tư duy (`$0.4074` = 17,2%) và 21 lượt gọi `factory next` → `coordinate_bots` (`$1.9581` = 82,8%). Ngữ cảnh phình `29K → 106K` token; mỗi quãng chờ >5 phút làm `cache hit` tụt về `70–81%` (`$0.10–$0.15`/lượt). Đứng im tổng `181,1p`.
- **Nguyên nhân:** Anthropic prompt cache mặc định có TTL 5 phút (Foxl.ai 10/2026 & Tanay Shah 04/2026); hơn nữa đặt LLM (dù là Haiku) vào đường chuyển trạng thái cơ học vẫn giữ lỗi suy luận, ngữ cảnh và không tự phục hồi sau mất event/restart.
- **Hướng xử lý:** [D3](#d3-điều-phối-tất-định-bền-vững-thay-vì-dùng-llm-chuyển-json-adr-005), [ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md).

#### B8. `DIAGNOSIS:` kích hoạt 0 lần và bẫy verdict thiếu SHA

- **Bằng chứng & nguyên nhân trong [next-state.ts](../../../../tools/factory/src/next-state.ts):** dòng `226` chỉ kích hoạt `DIAGNOSE` khi `consecutiveFails >= 2`; dòng `134` (`FIX_CI`) lặp vô hạn không đếm; charter dặn Builder dừng sau 2 lần tự sửa nhưng `factory next` không có trạng thái cho Builder báo dừng; dòng `151-158` coi `latestVerdict.sha === null` là khớp mọi HEAD mới cho `FAIL`/`BLOCKED` (chỉ dòng `157` chặn riêng `PASS`).
- **Cách sửa (P0):** yêu cầu `sha === headSha` cho mọi verdict; thêm đếm `FIX_CI` → `DIAGNOSE`; nhận comment chuẩn `BLOCKED:` từ Builder.

#### B9. Sai lệch hệ thống đo và thiếu `export-log`

- **Bằng chứng:** [report-mausbot.ts](../../../../tools/factory/src/report-mausbot.ts#L106,L141,L160-L164) thiếu `"cachedInput"` và `"botName"`, không trừ `cachedInput` khỏi `input` tổng và âm thầm gán đơn giá `luna` cho `"agent-default"`; [report-timeline.ts](../../../../tools/factory/src/report-timeline.ts#L15,L220-L237) không nạp turn windows từ `usage.jsonl` nên trừ nhầm `95,5p` Builder chạy Turn 12 thành "nghỉ dài"; [report-github.ts](../../../../tools/factory/src/report-github.ts#L85-L90) paginate toàn bộ lịch sử repo; thiếu `pnpm factory export-log <slug>`.
- **Cách sửa (P1):** sửa parse `cachedInput` (trừ uncached) + `botName` + cột nguồn giá (`reported`/`estimated`/`fallback`), hợp nhất turn windows vào timeline (và tính lại baseline v0.1 nếu đổi định nghĩa H7), lọc truy vấn GitHub theo nhánh game, thêm `export-log`.

#### B10. Phình mã CLI 7,4× và trùng lặp cấu trúc

- **Bằng chứng:** `tools/factory/src/` tăng từ `18` file (`810` prod / `413` test LOC) lên `60` file `.ts` (`6.175` prod / `2.838` test LOC = `9.013` LOC): 2 JS/TS lexer viết tay (`test-titles.ts` 188 L + `quarantine-tokens.ts` 167 L + `quarantine-scan.ts` 198 L) dù đã có `typescript ~6.0.3`; `gate-eval*.ts` (`491` prod LOC) gắn cứng vào `games/tap-dot/` và chạy đúp ở cả `pnpm test` ([gate-eval.test.ts:7](../../../../tools/factory/src/gate-eval.test.ts#L7)) lẫn [quarantine-and-eval.yml](https://github.com/Park-Hip/fanplay-studio/blob/e9356534ea18c3db0d2f374c4ccc4b27c7f28375/.github/workflows/quarantine-and-eval.yml#L21-L38) (nhưng dòng `9-10` của workflow này vẫn đang gánh lịch cron hằng ngày kiểm hạn `@quarantine`!); 3 bản parser `VERDICT:`/`DIAGNOSIS:` khác nhau; `verify.ts:109-110` fork `step-worker` cho `git` và spawn 5 tiến trình cho `checkBuild()`; Node version lệch giữa `.nvmrc` (`22`), `package.json` (`>=22.12`) và `setup.sh` (`24`).
- **Hướng xử lý:** [D4](#d4-refactor-toolsfactory-quarantine-và-chốt-node-adr-008), [ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md).

#### B11. Phình prompt, lặp luật 10× và mâu thuẫn template

- **Bằng chứng:** `AGENTS.md` (`9,3 KB`) + `bots/` (`20,6 KB`) + `skills/` (`40,6 KB`) + `templates/game-phaser/AGENTS.md` (`4,5 KB`) = `~75 KB` (`stablePromptBytes ~22,5 KB/lượt`). Lặp luật cấm `close_thread` (10 nơi), `coordinate_bots` (10 nơi), test gate (7 nơi), `DIAGNOSE` (6 nơi), flaky (5 nơi). Dòng 1 ở 3 charter + `next-dispatch.ts:68` gây **32 span đọc doc** (Reviewer lặp `8/8` lượt). `bots/producer.md` và `docs/factory/operations.md` lỗi thời; model trong `bots/` sai thực tế; `templates/game-phaser/BRIEF.md` còn bảng 4 cột cũ.
- **Hướng xử lý:** [D5](#d5-tinh-gọn-hướng-dẫn--cổng-độc-lập-engine-adr-006), [ADR-006](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md).

#### B12. Lỗi `umask 077` ở `setup.sh`, ma sát template và dọn dẹp

- **[deploy/vps/setup.sh](../../../../deploy/vps/setup.sh#L113-L130) (cả `main` lẫn PR #41 `56f9186`):** `umask 077` ở top-level shell không được reset → `Caddyfile` và override systemd bị tạo quyền `0600 root:root`, user `caddy` không đọc được trên VPS mới. Cần bọc `(umask 077; ...)`, kiểm `PUBLIC_IP` rỗng rồi mới merge PR #41.
- **Ma sát template Star Catcher & contract ([ADR-002](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-002-minimal-game-shell-and-shared-e2e-contract.md)):** [contract.spec.ts:30-63](https://github.com/Park-Hip/fanplay-studio/blob/e9356534ea18c3db0d2f374c4ccc4b27c7f28375/templates/game-phaser/e2e/contract.spec.ts#L30-L63) gắn cứng `bestScore: 42` và `roundSeconds: 30` ép game puzzle giữ field giả; `fixtures.ts` thiếu `game.drag()`; VPS thiếu `python3-pil` làm Reviewer lỗi 4 lệnh ghép ảnh (`chat.md:1818–1819, 2668–2669`).
- **Dọn dẹp:** xóa nhánh rác `origin/evidence/color-slide-43-panels` (`3,73 MB`). Các sự cố nhỏ S1, S2 (đã vá PR #49), S4 (trước PR #47) và S6 (người merge #46 qua CLI) đã rõ nguyên nhân.

### 5.3. Dự kiến cập nhật sổ luật (`rule-ledger.md`)

| Mã              | Thực chiến v0.2                                                          | Khoá tiếp ở v0.3                                                                                                                                                                                                                                               |
| --------------- | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| R1              | Đứng vững (0 vi phạm)                                                    | Giữ nguyên                                                                                                                                                                                                                                                     |
| R2              | **Bị vượt** (S15: gộp tay PR #54)                                        | `pr-policy` trong CI, review gốc khóa bằng `CODEOWNERS`, auto-merge ([ADR-004](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-004-split-pr-policy-and-native-merge-gate.md))                   |
| R3              | 0 vi phạm thực tế, lộ 4 khe hở                                           | Đưa vào CI `pr-policy`, chặn `readiness.allow.json`, quét bằng `playwright test --list` ([ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md))            |
| R4              | Kẹt S5 (trước #47), S13, S4                                              | Điều phối tất định có khóa & dedup ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md))                                                          |
| R5              | 0 lượt kích hoạt                                                         | Đếm `FIX_CI` → `DIAGNOSE`, thêm `FIX_PR`, tín hiệu `BLOCKED:`                                                                                                                                                                                                  |
| R6              | Đứng vững (Chief 57p → 21p)                                              | Chuyển điều phối thường lệ sang code tất định ([ADR-005](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-005-deterministic-state-coordinator.md))                                               |
| R7              | Không thấy flaky (9/9 CI xanh)                                           | Giữ nguyên                                                                                                                                                                                                                                                     |
| R8              | 0 vi phạm thực tế, thiếu `DebugState`                                    | Thêm selector `DebugState` vào `eslint.config.js`                                                                                                                                                                                                              |
| R9              | Chưa gặp ca flaky                                                        | Giữ một nguồn trong `skills/`; quan trọng hơn khi không còn quarantine ([ADR-006](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-006-engine-agnostic-gates-and-single-source-instructions.md)) |
| R10             | Chưa dùng; **hỏng trên CI chính**                                        | Gỡ cơ chế quarantine; test flaky là lỗi phải sửa ([ADR-008](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-008-simplify-factory-tooling.md))                                                   |
| **R11** _(mới)_ | **Gãy ở S12** (`game.evidence()`)                                        | Khóa trong `@fanplay/playables-e2e` / `fixtures.ts` (`testInfo.outputPath`)                                                                                                                                                                                    |
| **R12** _(mới)_ | **Gãy ở S8, S11** (sót `vite preview`)                                   | Khóa bằng `FANPLAY_VERIFY_RUN_ID` + `/proc` sweep + test `detached`                                                                                                                                                                                            |
| **R13** _(mới)_ | **Chuỗi artifact chưa dựa trên CI** (`hashSources` thiếu gói dùng chung) | Release artifact theo định danh đầu vào từ v0.4 ([ADR-003](https://github.com/Park-Hip/fanplay-studio/blob/d6f68897c84a78001eb5abd198bf39e4e69906ca/factory/decisions/adr-003-build-once-and-evidence-review.md)); trước đó `distHash` ở máy bảo vệ phát hành  |

### 5.4. Câu hỏi v0.2 đã có lời giải & Nguồn ngoài

- **Câu 2a ([plan.md](plan.md)) - MausBot có nhận sự kiện ngoài / nhịp tim không?** **Có** theo docs chính thức OpenMausBot: hỗ trợ Routines định kỳ và Webhook receiver (`127.0.0.1:8800`, ký `X-Hub-Signature-256` tại `/hooks/<id>/github`). _(Cần kiểm tra API cục bộ trên bản `0.1.195` trước khi chốt thiết kế `D3`)._
- **Câu 2b ([plan.md](plan.md)) - MausBot có đổi model theo lượt không?** **Có cho Routines và `start_thread`** (`PATCH /api/routines/<id>` với `modelSelection`), cộng tool chỉ đọc **`usage_limits`** ghi % hạn mức gói.
- **Cấu hình thực tế v0.2:** Chief `claude-sonnet-5-5`, Builder `deepseek/deepseek-v4.1-flash` (`commandCodeAgent`), Reviewer `gpt-6.1-terra` (`codex`); AWS Lightsail Ubuntu 24.04.5 LTS, 2 vCPU (mức nền 30%), 7,6 GiB RAM.

**Nguồn tham khảo ngoài (kiểm chứng trực tiếp qua TinyFish):**

- Anthropic, [Harness design for long-running apps](https://www.anthropic.com/research/harness-design-long-running-apps) (2026-03-24) & [Effective harnesses for long-running agents](https://anthropic.com/engineering/effective-harnesses-for-long-running-agents) (2025-11-26)
- Stripe Engineering, [Minions - Part 2 (Blueprints)](https://stripe.dev/blog/minions-stripes-one-shot-end-to-end-coding-agents-part-2) & Ramp Builders, [Why We Built Our Own Background Agent](https://builders.ramp.com/post/why-we-built-our-background-agent) (2026-01-12)
- OpenMausBot Docs, [Routines and webhooks](https://docs.openmausbot.com/docs/features/automation) & [Runtime Contract](https://raw.githubusercontent.com/milind-soni/OpenMausBot/main/docs/runtime-contract.md)
- Foxl.ai, [When a one-hour prompt cache TTL pays off](https://foxl.ai/blog/agent-prompt-cache-hit-rate) (2026-10-23) & Tanay Shah, [Anthropic's Prompt Cache in Production](https://tanayshah.dev/blog/anthropic-prompt-cache-production-patterns) (2026-04-21)
- AWS Lightsail Docs, [Baseline CPU performance and burst capacity accrual](https://docs.aws.amazon.com/lightsail/latest/userguide/baseline-cpu-performance.html)
- Node.js Docs, [Running TypeScript Natively](https://nodejs.org/learn/typescript/run-natively) · pnpm, [Issue #15555](https://github.com/pnpm/pnpm/issues/15555) & [PR #15564](https://github.com/pnpm/pnpm/pull/15564) · Playwright, [TestInfo API](https://playwright.dev/docs/api/class-testinfo) · GitHub Docs, [Rulesets](https://docs.github.com/en/repositories/configuring-branches-and-merges-in-your-repository/managing-rulesets/available-rules-for-rulesets), [Workflow events](https://docs.github.com/en/actions/reference/workflows-and-actions/events-that-trigger-workflows), [Workflow artifacts](https://docs.github.com/en/actions/tutorials/store-and-share-data)
