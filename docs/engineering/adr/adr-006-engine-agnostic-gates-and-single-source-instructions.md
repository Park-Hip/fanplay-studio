# ADR-006: Cổng độc lập engine và hướng dẫn một nguồn

- **Trạng thái:** Accepted (người vận hành chốt 06/12/2026)
- **Ngày:** 06/12/2026
- **Phạm vi:** `AGENTS.md`, `bots/*.md`, `skills/*.md`, `templates/*/AGENTS.md`, phần mở đầu dispatch trong `tools/factory/`, `docs/factory/operations.md`
- **Liên quan:** [ADR-004](adr-004-split-pr-policy-and-native-merge-gate.md) · [ADR-007](adr-007-factory-kpis.md) · [ADR-008](adr-008-simplify-factory-tooling.md) · [Phân tích v0.2, D5](../../factory/versions/v0.2/analysis.md#d5-tinh-gọn-hướng-dẫn--cổng-độc-lập-engine-adr-006)

## Bối cảnh

- Đội bot dùng nhiều engine: Builder chạy `commandCodeAgent`, Reviewer chạy `codex`, Chief chạy `claudeAgent`.
  Hook riêng của một CLI, như `.claude/settings.json`, không áp cho bot khác.
- Git hook ở máy bỏ qua được bằng `--no-verify`.
- Bộ hướng dẫn (`AGENTS.md`, `bots/`, `skills/`, `templates/*/AGENTS.md`) khoảng 75 KB, có luật lặp tới 10 nơi, và có mâu thuẫn: thứ tự verify và commit, mẫu `BRIEF.md` cũ, tên model sai, `bots/producer.md` và `docs/factory/operations.md` lỗi thời.
- Câu mở đầu của dispatch làm bot đọc lại tài liệu ở mỗi lượt.

## Phương án đã cân nhắc

- **A. Hướng dẫn một nguồn, cổng gồm ESLint, `pr-policy`, `verify` và git hook.**
  Không chọn nguyên dạng: git hook và `verify` ở máy không phải cổng.
- **B. Chỉ sửa 3 mâu thuẫn gây lỗi trực tiếp.**
  Không chọn: giữ prompt phình và việc đọc lại tài liệu.
- **C. Tách hai tầng phản hồi sớm và cổng, hướng dẫn một nguồn, bỏ lời nhắc đọc lại, đo bằng `promptBytes.stable`.**
  Được chọn.

## Quyết định

1. **Hai tầng kiểm tra:**
   - **Cổng:** chỉ required check trên CI và Ruleset trên GitHub.
     Một luật chỉ là luật cứng khi có cổng thi hành nó.
   - **Phản hồi sớm:** ESLint, typecheck, `verify` và git hook ở máy; chúng giúp bot sửa sớm nhưng không được coi là cổng.
   - Không dùng `.claude/settings.json` hay hook riêng của engine nào để thi hành luật của factory.
2. **Mỗi luật có đúng một nơi có thẩm quyền:** luật repo ở `AGENTS.md`, quy trình ở `skills/*.md`, vai trò ở `bots/*.md`; nơi khác chỉ trỏ link.
3. **Dọn hướng dẫn:**
   - Bỏ câu "Làm theo charter của bạn và AGENTS.md" khỏi phần mở đầu dispatch.
   - Sửa các mâu thuẫn đã liệt kê ở Bối cảnh.
   - Xóa hoặc gắn nhãn lỗi thời cho `bots/producer.md` và `docs/factory/operations.md`.
4. **Làm sau nhóm sửa lỗi P0, từng bước.**
   Chỉ bỏ lời nhắc của một luật khi luật đó đã có cổng thi hành.
5. **Đo trước và sau** bằng `promptBytes.stable` trong `usage.jsonl` và số lần bot đọc lại tài liệu.

## Lý do

- Đội bot đa engine là chủ đích (tránh tự chấm bài, tối ưu chi phí), nên cổng gắn với một engine sẽ mất tác dụng ở các bot còn lại.
- Gọi phản hồi sớm là cổng tạo cảm giác an toàn giả, vì agent bỏ qua được.
- Hướng dẫn một nguồn bỏ được mâu thuẫn và giảm prompt mỗi lượt.

## Đánh đổi

- Lỗi chỉ bị chặn ở CI tốn thêm một vòng CI; phản hồi sớm ở máy bù phần này.
- Rút gọn quá tay có thể làm bot quên bước chưa có công cụ thi hành; điểm 4 của Quyết định giảm rủi ro này.

## Kiểm chứng

1. Mỗi luật cứng trong `AGENTS.md` trỏ được tới check CI hoặc rule của Ruleset thi hành nó, và có ca test bị chặn mà không cần hook ở máy.
2. Không còn mâu thuẫn giữa `AGENTS.md`, `bots/`, `skills/` và template.
3. `promptBytes.stable` và số span đọc lại tài liệu ở lần chạy đo sau thấp hơn v0.2.

## Điều kiện xem lại

- Một engine mới không chạy được ESLint hoặc `verify` ở máy, làm mất tầng phản hồi sớm.
- Bot bỏ sót bước sau khi rút gọn hướng dẫn.
