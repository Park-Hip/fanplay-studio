# Sự cố có bằng chứng trong lần chạy Diều Giấy

Chỉ mục dựng lại ngày 09/12/2026 từ [chat](chat.md), [snapshot GitHub](github.json) và các nguồn liên kết bên dưới.
Giờ trong bảng là UTC ngày 08/12/2026, trừ dòng xuất log ngày 09/12.
Chưa có số phút can thiệp do người vận hành ghi nhận; không suy ra thời gian người từ thời lượng giữa các tin.

| Mã  | Thời điểm hoặc mốc                                     | Quan sát                                                                                                               | Bằng chứng và xử lý được ghi nhận                                                                                                                                                                               |
| --- | ------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| S1  | PR #94, SHA `996ca9494d355f9c3d4dd0e59f64b3037eed1b39` | Test cộng điểm chỉ kiểm tọa độ ngang; HUD có thể che diều ở khung vuông dù CI xanh                                     | [DIAGNOSIS #90](https://github.com/Park-Hip/fanplay-studio/issues/90#issuecomment-7510857042); Reviewer yêu cầu điều khiển theo khe và bố trí lại HUD; PR #94 nhận APPROVED lúc 09:35:23 rồi merge lúc 09:35:26 |
| S2  | Khoảng 08:53 đến 09:34                                 | Báo cáo tính khoảng đứng im 41,3 phút; trong lượt đo có bản sửa công cụ chọn CI bị hủy do concurrency                  | [Báo cáo](../report-paper-kite.md), [PR #95](https://github.com/Park-Hip/fanplay-studio/pull/95), merge 09:33:44; chưa quy toàn bộ khoảng đứng im cho một nguyên nhân                                           |
| S3  | PR #96, SHA `6824f41e52158afdcd65d3b738d8a8f7899b5719` | Vùng va chạm dây/hạt lớn hơn hình vẽ, có thể xử thua khi chưa chạm; CI xanh không bắt được                             | [DIAGNOSIS #91](https://github.com/Park-Hip/fanplay-studio/issues/91#issuecomment-7517590966); PR #96 nhận APPROVED lúc 13:21:20 rồi merge lúc 13:21:23                                                         |
| S4  | 09/12, khi xuất log                                    | Lệnh xuất trực tiếp làm trống hoạt động công cụ và gán nhãn `Người` cho tin bot do không đọc các trường JSON lồng nhau | [Cách xuất](README.md#nguồn-và-cách-xuất); dùng [script chuẩn hóa](export-source.py) rồi gọi exporter hiện có, giữ đủ 331 tin bot và 680 hoạt động                                                              |

15 hoạt động công cụ báo lỗi được giữ trong `chat.md`; chúng không tương đương 15 lỗi sản phẩm.
S1 và S3 là lỗi được Reviewer chẩn đoán, chưa phải lỗi do người tìm thấy sau khi duyệt.
Chưa có bằng chứng để điền số lỗi lọt playtest theo KPI-3.
