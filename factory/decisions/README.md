# Quyết định

Ngày: 2026-12-14. Trạng thái: ADR-001 đã chấp nhận ngày 2026-12-12; ADR-008 và ADR-010 đã chấp nhận ngày 2026-12-13; ADR-011 đã chấp nhận ngày 2026-12-14; các ADR khác đã xóa ngày 2026-12-13 trong lượt dọn dẹp.

## Đọc nhanh

- Mỗi quyết định lớn của factory là một file ADR (bản ghi quyết định, architecture decision record) trong thư mục này, theo [format ADR của Matt Pocock](https://github.com/mattpocock/skills) đã điều chỉnh cho repo này.
- Thân bài của ADR gồm một đoạn 1 đến 3 câu nói bối cảnh, quyết định và lý do, cộng hai mục tùy chọn là Phương án đã xét và Hệ quả khi chúng thật sự đáng ghi.
- Chỉ mở ADR khi cả ba điều kiện cùng đúng: khó đảo ngược, người đọc sau này sẽ ngạc nhiên nếu thiếu bối cảnh, và là kết quả của một đánh đổi thật giữa các phương án.
- ADR giữ lý do của quyết định; factory hiện hành nằm ở [factory.md](../factory.md).

## Danh mục

| Mã                                             | Quyết định                                                                | Trạng thái   |
| ---------------------------------------------- | ------------------------------------------------------------------------- | ------------ |
| [ADR-001](adr-001-blueprint-github-actions.md) | Điều phối bằng GitHub Actions, mỗi issue một lượt agent                   | Đã chấp nhận |
| [ADR-008](adr-008-two-touches-ai-reviewer.md)  | Người vận hành chỉ chạm hai lần, Reviewer duyệt từng PR thay người        | Đã chấp nhận |
| [ADR-010](adr-010-mausbot-front-door.md)       | MausBot chỉ là cửa giao tiếp, mọi trạng thái nằm ở GitHub                 | Đã chấp nhận |
| [ADR-011](adr-011-one-job-pipeline.md)         | Một lượt chạy trọn trong một job theo pipeline kiểu GCA, sửa lỗi theo vai | Đã chấp nhận |

Mỗi dòng có dạng `| [ADR-NNN](adr-NNN-<slug>.md) | <quyết định trong một câu> | <trạng thái> |`.
Các ADR của giai đoạn trước vòng đã bị xóa và không còn hiệu lực; số đếm lại từ 001, và nội dung cũ chỉ còn trong lịch sử git.

## Đã xóa

Khi một quyết định bị thay, viết ADR mới ghi cách cũ trong mục Phương án đã xét, xóa file ADR cũ và giữ số của nó ở bảng dưới để không dùng lại.
ADR nào không còn đạt ngưỡng ba điều kiện ở trên thì cũng xóa theo cách này.
Nội dung cũ xem bằng `git log --all -- factory/decisions/<tên file>`.

| Mã      | Quyết định                                                                                    | Vì sao xóa                                                                                                                                              |
| ------- | --------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ADR-009 | Giữ trần 250 dòng mỗi file và chỉ miễn `src/data/**`                                          | ADR của giai đoạn trước vòng R&D đã bị xóa khi đánh số lại từ ADR-001 ngày 2026-12-12                                                                   |
| ADR-005 | Model và harness từng vai giữ ứng viên mặc định với hợp đồng đo lường cứng                    | Bị thay bằng ADR-007 hẹp hơn và phần hợp đồng cài đặt chuyển xuống tài liệu cài đặt ngày 2026-12-13 vì dạng cũ không đạt ngưỡng ADR                     |
| ADR-002 | Dựng lại lớp factory cho MVP với cổng được rà soát bằng spike và MausBot chỉ làm mặt planning | Xóa trong lượt dọn dẹp 2026-12-13: không đạt ngưỡng ba điều kiện hoặc là kế hoạch cho code chưa có; nội dung còn ở nhánh `archive/factory-mvp-research` |
| ADR-003 | readiness-check đo tải khởi đầu tới gameReady và tách mức Portal khỏi mức factory             | Xóa trong lượt dọn dẹp 2026-12-13: không đạt ngưỡng ba điều kiện hoặc là kế hoạch cho code chưa có; nội dung còn ở nhánh `archive/factory-mvp-research` |
| ADR-004 | Cổng verify cục bộ chỉ chống sửa đổi tình cờ, server trên head SHA là bằng chứng cứng         | Xóa trong lượt dọn dẹp 2026-12-13: không đạt ngưỡng ba điều kiện hoặc là kế hoạch cho code chưa có; nội dung còn ở nhánh `archive/factory-mvp-research` |
| ADR-006 | Contract E2E và monkey giữ có điều kiện với bằng chứng lượt đầu bắt buộc                      | Xóa trong lượt dọn dẹp 2026-12-13: không đạt ngưỡng ba điều kiện hoặc là kế hoạch cho code chưa có; nội dung còn ở nhánh `archive/factory-mvp-research` |
| ADR-007 | Cấm dùng điểm benchmark của hãng làm thước thắng thay model                                   | Xóa trong lượt dọn dẹp 2026-12-13: không đạt ngưỡng ba điều kiện hoặc là kế hoạch cho code chưa có; nội dung còn ở nhánh `archive/factory-mvp-research` |

## Trạng thái

| Trạng thái   | Nghĩa                                                                        |
| ------------ | ---------------------------------------------------------------------------- |
| Đề xuất      | Có căn cứ từ nguồn hoặc suy luận, chưa được duyệt                            |
| Đã chấp nhận | Người vận hành đã duyệt; ghi ngày, lý do, và số đo nếu có, ở dòng trạng thái |

Dòng trạng thái của file và cột trạng thái ở bảng trên phải khớp nhau.

## Cách viết

Tên file là `adr-NNN-<slug>.md`; quét thư mục này tìm số cao nhất rồi tăng một, và không dùng lại số đã xóa.
Thân bài theo format của Matt Pocock, giữ riêng dòng Ngày và Trạng thái của vòng ngay dưới tiêu đề:

```markdown
# ADR-NNN: <Quyết định trong một câu>

Ngày: YYYY-MM-DD. Trạng thái: đề xuất; <đang chờ gì>.

<1 đến 3 câu: bối cảnh là gì, ta quyết định gì, và vì sao.>

## Phương án đã xét

## Hệ quả
```

Đoạn quyết định gồm 1 đến 3 câu như trên là đủ cho phần lớn ADR, kể cả khi chỉ có một đoạn.
Mục Phương án đã xét chỉ thêm khi phương án bị loại đáng để nhớ, và mục Hệ quả chỉ thêm khi hệ quả phía sau không hiển nhiên.
Giá trị của ADR nằm ở việc ghi rằng quyết định đã được đưa ra và vì sao, không nằm ở việc điền đủ mục.

Khi một quyết định được duyệt, sửa dòng trạng thái thành `Trạng thái: đã chấp nhận ngày YYYY-MM-DD; <lý do, kèm số đo nếu có>.` và sửa cột ở bảng trên.
Khi một quyết định dựa vào suy luận chưa đo trên factory, dòng trạng thái ghi rõ "chưa đo".
PR nào đổi cách factory chạy thì sửa cả [factory.md](../factory.md).
