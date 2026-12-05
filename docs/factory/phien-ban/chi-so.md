# Bảng chỉ số qua các phiên bản

> Bảng sống · cập nhật mỗi lần hồi cứu xong một phiên bản
> Quy trình: [vòng lặp phiên bản](README.md)

Mỗi phiên bản thêm một cột "thực tế" và một cột "đích" cho phiên bản kế tiếp.
Định nghĩa và nguồn của từng chỉ số nằm ở mục 3; không đổi định nghĩa mà không tính lại cột cũ.

## 1. Chỉ số chính

| Chỉ số                                  | v0.1 Tap Dot     | Đích v0.2    | v0.2 Color Slide |
| --------------------------------------- | ---------------- | ------------ | ---------------- |
| Lần người tự chẩn đoán                  | 5                | ≤ 1          | Chờ hồi cứu      |
| Tin nhắn của người ngoài kế hoạch       | 13               | ≤ 3          | Chờ hồi cứu      |
| Phút đứng im, không tính đêm            | 57               | ≤ 10         | Chờ hồi cứu      |
| Việc phát sinh vì test chập chờn        | 2                | 0            | Chờ hồi cứu      |
| Gộp trước khi có verdict                | 1                | 0            | Chờ hồi cứu      |
| Test bị xoá hay làm yếu lọt qua công cụ | 1 (Reviewer bắt) | 0 (cổng bắt) | Chờ hồi cứu      |
| Thời gian làm việc                      | 306 phút         | ≤ 150 phút   | Chờ hồi cứu      |
| Tỉ lệ chi phí của Chief                 | 74%              | ≤ 40%        | Chờ hồi cứu      |
| Số liệu tự sinh bằng một lệnh           | Không            | Có           | Chờ hồi cứu      |

## 2. Chỉ số phụ và bối cảnh

Những dòng này không có đích, nhưng cần để hiểu vì sao chỉ số chính đổi.

| Mục                                   | v0.1 Tap Dot                                                                 | v0.2 Color Slide                        |
| ------------------------------------- | ---------------------------------------------------------------------------- | --------------------------------------- |
| Game                                  | Một màn, một thao tác, ván 30 giây, chấm co lại theo thời gian thật          | Lưới 4x4 trượt khối, 3 màn, lưu tiến độ |
| Issue kế hoạch / phát sinh            | 4 / 2                                                                        | 4 / chờ hồi cứu                         |
| Tổng chi phí theo giá API             | 8,45 USD                                                                     | Chờ hồi cứu                             |
| Chi phí mỗi issue                     | 1,41 USD                                                                     | Chờ hồi cứu                             |
| Phút làm việc mỗi issue               | 51                                                                           | Chờ hồi cứu                             |
| Tin nhắn ngoài kế hoạch mỗi issue     | 2,2                                                                          | Chờ hồi cứu                             |
| Qua Reviewer ngay lần đầu             | 5/6                                                                          | Chờ hồi cứu                             |
| Lượt chẩn đoán của bot (`DIAGNOSIS:`) | 0 (chưa có vai chẩn đoán)                                                    | Chờ hồi cứu                             |
| Lượt CI                               | 13: 10 xanh, 2 đỏ, 1 khác                                                    | Chờ hồi cứu                             |
| Hạn mức gói dùng cho game             | Builder khoảng 2% tuần; Claude chưa đo                                       | Chờ hồi cứu                             |
| Máy chạy bot                          | Máy cá nhân                                                                  | Cần điền                                |
| Model Chief / Builder / Reviewer      | Opus 5.5 / GPT-6-Luna / Sonnet 5.5                                           | Cần điền                                |
| Tài khoản của bot                     | Dùng chung với người vận hành                                                | Cần điền                                |
| Sự cố môi trường                      | GitHub sự cố 18 phút; máy tắt qua đêm, bot bị giữ                            | Cần điền                                |
| Nguồn                                 | [case study](v0.1/case-study-tap-dot.md), [báo cáo](v0.1/bao-cao-tap-dot.md) | [kế hoạch](v0.2/ke-hoach.md)            |

## 3. Định nghĩa

| Chỉ số                                  | Định nghĩa                                                                                             | Nguồn                                                   |
| --------------------------------------- | ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------- |
| Lần người tự chẩn đoán                  | Số lần người đọc lỗi và chỉ ra nguyên nhân hoặc cách sửa thay cho bot                                  | Nhật ký, dòng loại `CHAN`                               |
| Tin nhắn của người ngoài kế hoạch       | Tin và thao tác của người, trừ ba lần trong kế hoạch: đặt hàng, duyệt BRIEF, duyệt đưa game vào `main` | Nhật ký, cột "Trong kế hoạch"                           |
| Phút đứng im, không tính đêm            | Tổng các khoảng cả đội bot không ai làm gì, chờ nhau hoặc chờ người, trừ lúc người chủ động nghỉ       | Nhật ký, dòng loại `KET`, đối chiếu log chat            |
| Việc phát sinh vì test chập chờn        | Issue mở thêm ngoài kế hoạch mà nguyên nhân là test lúc qua lúc trượt                                  | Báo cáo đếm issue phát sinh; người lọc theo nguyên nhân |
| Gộp trước khi có verdict                | PR việc được gộp trước `VERDICT: PASS` trên đúng SHA                                                   | Báo cáo, dòng "Merge trước khi có VERDICT"              |
| Test bị xoá hay làm yếu lọt qua công cụ | Test bị xoá, đổi thành `.skip`/`.only` hoặc làm yếu mà `pr-check` và `merge-pr` không chặn             | Hồi cứu, từ verdict của Reviewer                        |
| Thời gian làm việc                      | Từ sự kiện GitHub đầu tiên tới PR vào `main`, trừ các khoảng nghỉ từ 60 phút trở lên                   | Báo cáo, phần "hoạt động" của dòng "Tổng thời gian"     |
| Tỉ lệ chi phí của Chief                 | Chi phí các lượt của Chief chia tổng chi phí, theo giá API                                             | Báo cáo chạy kèm `--mausbot-log`, bảng chi phí theo bot |
| Số liệu tự sinh bằng một lệnh           | Bảng thời gian, PR và chi phí ra từ `pnpm factory report` mà không phải đọc lại chat                   | Có file `bao-cao-<slug>.md` kèm phần chi phí            |
| Chi phí, phút, tin nhắn mỗi issue       | Chỉ số tương ứng chia tổng số issue đã đóng (kế hoạch cộng phát sinh), để so game khác cỡ              | Tính từ các dòng trên                                   |
| Qua Reviewer ngay lần đầu               | PR việc nhận `VERDICT: PASS` ở lượt chấm đầu tiên                                                      | Báo cáo                                                 |
| Lượt chẩn đoán của bot                  | Comment bắt đầu bằng `DIAGNOSIS:` trên issue hoặc PR; khác với "lần người tự chẩn đoán"                | Báo cáo                                                 |
| Hạn mức gói dùng cho game               | Phần trăm khung 5 giờ và khung tuần của từng gói, sau trừ trước                                        | Kế hoạch mục "Cấu hình lần chạy" và tổng kết nhật ký    |

## 4. Ghi chú khi so

- **Hai cách đo thời gian đứng im cho kết quả khác nhau, không thay cho nhau được.**
  Báo cáo đếm mọi khoảng hơn 5 phút không có sự kiện GitHub, kể cả lúc bot đang làm mà chưa commit, nên là cận trên.
  Với Tap Dot, báo cáo cho 160 phút trong ca (9 khoảng), còn log chat cho 57 phút đứng im thật (5 khoảng).
  Chỉ số chính dùng cách đo từ nhật ký.
- **Thời gian làm việc của v0.1** trong case study ghi "khoảng 5 giờ", cộng tay từng việc ra khoảng 250 phút; báo cáo cho 306 phút vì tính cả khoảng giữa các việc.
  Từ v0.2 chỉ dùng số của báo cáo; đích "≤ 2,5 giờ" trong kế hoạch v0.2 được quy thành 150 phút.
- **Chi phí theo giá API không phải tiền đã trả**, vì factory dùng gói đăng ký; đó là thước đo hao hạn mức để so giữa các lần chạy.
- **Game khác cỡ thì so bằng các dòng "mỗi issue"**, và đọc kèm dòng "Game" ở mục 2.
