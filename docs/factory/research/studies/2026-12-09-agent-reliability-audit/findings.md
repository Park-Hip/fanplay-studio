# Phát hiện: kiểm toán độ tin cậy agent sau v0.3

Nguồn nội bộ: S-019 (dữ liệu lần chạy v0.3), S-020 (mã trên `main` `87043d5`), S-021 (phân tích v0.2).
Số liệu v0.3 là sơ bộ cho tới khi có `versions/v0.3/analysis.md`.

### F-040 Cả 7 lỗi Reviewer bắt đều nằm trên SHA đã xanh CI

| PR  | Commit    | Lỗi                                                      | Nhóm      |
| --- | --------- | -------------------------------------------------------- | --------- |
| #93 | `f4b8297` | Va chạm mép được test ở tâm diều                         | Hình học  |
| #94 | `e3c6c89` | Điểm được tính theo tâm diều                             | Hình học  |
| #94 | `996ca94` | HUD đè lên diều ở khung `square`                         | Bố cục    |
| #94 | `996ca94` | Test không lái diều vào khe                              | Test yếu  |
| #96 | `5c3f5b6` | Test `startSpeed` 600 không chứng minh tiêu chí "< 30 s" | Test yếu  |
| #96 | `5c3f5b6` | Gỡ hook `gapSize` mà spec cần                            | Lệch spec |
| #96 | `6824f41` | Vùng va chạm của dây diều quá lớn                        | Hình học  |

Các SHA được duyệt cuối cùng là `96ac2ad`, `32bbe40`, `03d0d82`, `e1d2623`.
Nguồn: S-019.
Cấp bằng chứng: A.
Ý nghĩa: cổng `check` chứng minh test của Builder qua, không chứng minh game đúng spec; mọi lỗi chất lượng đều dựa vào một Reviewer LLM.

### F-041 Thời gian dồn vào Builder và vòng sửa

v0.3 có 4 issue trong 423,6 phút; chỉ 1/4 PR được duyệt ngay lần đầu.
Builder dùng 326,6 trong 340,9 phút chạy bot; có 15 run CI, 10 xanh.
Nguồn: S-019.
Cấp bằng chứng: A.
Ý nghĩa: giảm vòng sửa (bằng spec và test rõ hơn từ đầu) có tác dụng lớn hơn tối ưu Chief hay Reviewer.

### F-042 Không có hạn chót cho trạng thái chờ

Khoảng đứng im dài nhất là 41,3 phút; không có cơ chế nào chuyển việc khi một trạng thái kéo dài quá mức.
Nguồn: S-019.
Cấp bằng chứng: A.
Ý nghĩa: `tick` cần hạn chót theo từng trạng thái và đường leo thang rõ.

### F-043 `tick` từng chọn nhầm run CI bị huỷ

Khi hai run CI cùng head SHA, run bị huỷ do concurrency được coi là lỗi và giao `FIX_CI`; vá giữa lần chạy bằng PR #95 (`f66113e`).
Nguồn: S-019, S-020.
Cấp bằng chứng: A.
Ý nghĩa: cần phân loại kết quả CI (huỷ, hạ tầng, code) trước khi giao việc sửa.

### F-044 Chạy Playwright trực tiếp để sót tiến trình

Đường `verify` dọn được tiến trình mồ côi (12:25 UTC, dọn bằng `verify-stop` lúc 12:36), nhưng các lần bot chạy Playwright trực tiếp để sót `vite preview` trên cổng 4173 lúc 11:54 và 12:01 UTC.
Nguồn: S-019.
Cấp bằng chứng: A.
Ý nghĩa: luật R12 chỉ đứng vững trên đường có công cụ; bot vẫn có đường vòng.

### F-045 Cổng chính sách chạy từ code của PR

Job `check` checkout code của PR rồi chạy `pnpm factory pr-policy` từ chính bản đó, nên một PR sửa `tools/factory/` có thể đổi luật mà nó đang bị chấm.
Nguồn: S-020.
Cấp bằng chứng: A.
Ý nghĩa: luật cứng 2, 3, 4 hiện dựa vào việc PR game không được sửa `tools/` (do `pr-policy` của chính PR kiểm), tức là vòng tròn.

### F-046 `CODEOWNERS` chỉ phủ `games/**` và trỏ về tài khoản bot

`.github/CODEOWNERS` chỉ có `games/** @parkhip-bot-junior`; thay đổi ở `tools/`, `packages/`, `templates/`, `.github/` không đòi Code Owner nào.
Nguồn: S-020.
Cấp bằng chứng: A.
Ý nghĩa: vào `main` thì người vẫn gộp, nhưng mặc định an toàn hơn là người sở hữu mọi đường dẫn, bot chỉ sở hữu `games/**`.

### F-047 Logic game gắn với kích thước cửa sổ

`play-scene.ts` của `paper-kite` dài 311 dòng (tính cả dòng trống và comment) và tính tốc độ, khe hở theo `window.innerWidth` / `window.innerHeight` ngay trong scene.
Nguồn: S-019.
Cấp bằng chứng: A.
Ý nghĩa: không unit test được hình học va chạm; ba lỗi hình học ở F-040 chỉ lộ qua E2E và mắt Reviewer.

### F-048 Test nghiệm thu dài và do chính Builder viết

`gameplay.spec.ts` của `paper-kite` dài 373 dòng, có vòng lặp chờ qua lại với trang; test và code do cùng một Builder viết trong cùng PR.
Nguồn: S-019.
Cấp bằng chứng: A.
Ý nghĩa: test có thể khớp với code thay vì khớp với spec; đây là gốc của nhóm "test yếu" và "lệch spec" ở F-040.

### F-049 Ngữ cảnh của bot phình to

MausBot thêm khoảng 18-19 KB prompt cố định mỗi lượt; ngữ cảnh của Builder tăng từ khoảng 112K lên 296K token trong lần chạy.
Nguồn: S-019.
Cấp bằng chứng: A.
Ý nghĩa: một phiên kéo dài qua nhiều issue làm loãng chỉ dẫn; nên mỗi đơn vị việc một phiên mới.

### F-050 Đường chẩn đoán hoạt động

v0.3 có 2 comment `DIAGNOSIS:` của Reviewer sau khi `FIX_CI` lặp; ở v0.2 đường này kích hoạt 0 lần.
Nguồn: S-019, S-021.
Cấp bằng chứng: A.
Ý nghĩa: trần vòng sửa cộng chẩn đoán độc lập đã có tác dụng; nên mở rộng sang vòng sửa theo review.

### F-051 Luật chỉ nằm trong chữ hoặc cổng mềm thì bị vượt

Qua v0.1 và v0.2, mọi luật chỉ có lời dặn hoặc cổng mềm ngoài CI đều bị vượt ít nhất một lần (ví dụ gộp tay PR #54 trước verdict ở v0.2).
Nguồn: S-021.
Cấp bằng chứng: A.
Ý nghĩa: practice chỉ được coi là áp dụng khi phần luật của nó có cổng; xem [sổ luật](../../../rule-ledger.md).
