# Lộ trình factory

Ngày: 2026-12-14. Trạng thái: người vận hành duyệt ngày 2026-12-14; v0.4 đang dựng.

## Đọc nhanh

- Lộ trình chia factory thành sáu phiên bản từ v0.4 tới v1.0, mỗi phiên bản là một vòng R&D khoảng một tuần theo [README của vòng](README.md#một-vòng-phiên-bản).
- Kiến trúc tham khảo là Tencent Game-Creation-Agents (GCA): một lượt đi qua các giai đoạn thiết kế, dựng khung, làm game, verify bằng bằng chứng thật, Critic chấm, và lỗi được gửi về đúng vai chịu trách nhiệm ([ADR-011](decisions/adr-011-one-job-pipeline.md)).
- Từ v0.4 khung lượt không đổi nữa; mỗi phiên bản sau chỉ thêm một giai đoạn hoặc một cổng, không dựng lại.
- Hạn của từng phiên bản cố định, phạm vi co giãn: việc chưa xong chuyển sang phiên bản sau và ghi trong `review.md`.
- Kế hoạch chi tiết chỉ viết cho phiên bản đang chạy; các phiên bản sau ở đây chỉ là dự kiến.

## Các phiên bản

| Phiên bản               | Thời gian     | Thêm vào                                                                                                                                                    | Xong khi                                                                                          | Cần trước                                         |
| ----------------------- | ------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------- |
| v0.4 Lượt tự chạy       | 14-16/12/2026 | Khung lượt một job: code điều phối, Planner, Builder, verify, Critic, sửa lỗi theo vai, trần 2 vòng ([kế hoạch](versions/v0.4/plan.md))                     | Mở issue `idea` thì nhận link bản chơi thử mà không ai đụng tay; game vẫn vẽ bằng code            | Bật GitHub Pages                                  |
| v0.5 Game có hình       | 17-21/12/2026 | Giai đoạn Asset chạy song song với Build: sinh hình, tách nền bằng color key, manifest asset, cổng kiểm asset; BRIEF có ảnh concept                         | Bản chơi thử có hình vẽ thật                                                                      | Key API sinh ảnh                                  |
| v0.6 Chấm chất lượng    | 22-28/12/2026 | Verify so màn hình thật với ảnh concept ở mức toàn màn và từng phần tử, cổng bố cục, cổng hiệu năng; Critic chấm theo rubric có ngưỡng                      | Critic bắt được lỗi mà CI không bắt, đo trên 3 ý tưởng                                            | Kết quả nghiên cứu rubric và mẫu thiết kế của GCA |
| v0.7 Vòng trả lại       | 29/12-04/01   | Nhãn `revise` mở lượt mới trên cùng game; Chief of Staff trên MausBot làm cửa vào và cửa ra trong chat ([ADR-010](decisions/adr-010-mausbot-front-door.md)) | Gửi ý tưởng hoặc góp ý trong chat thì nhận bản chơi thử mới trong chat                            | MausBot trên VPS                                  |
| v0.8 Sản xuất hàng loạt | 05-11/01/2027 | Nhiều lượt song song; bộ ý tưởng đóng băng chạy lặp để so phiên bản; chi phí mỗi game; component dùng chung rút từ các game đã làm                          | Một tuần ra nhiều bản chơi thử, có tỉ lệ ra bản chơi thử và chi phí đo bằng `pnpm factory report` | Ít nhất 5 game từ v0.4 đến v0.7                   |
| v1.0 Sẵn sàng phát hành | 12-18/01/2027 | Đóng ZIP, checklist chứng nhận Playables tự động, Test Suite chính thức, PR phát hành vào `main`                                                            | Một game đi từ ý tưởng tới gói nộp được lên Developer Portal                                      | Quyền truy cập Playables phía sản phẩm            |

## Vì sao theo thứ tự này

- v0.4 đứng trước tất cả vì thiếu một lượt tự chạy ổn định thì không tầng nào sau đo được.
- v0.5 đứng trước v0.6 vì hình là bước nhảy lớn nhất về thứ nhìn thấy được, và cổng so màn hình với concept của v0.6 cần có ảnh concept trước.
- v0.7 đứng trước v0.8 vì factory chỉ hữu ích khi sửa được một game sau khi chơi thử, và chạy song song chỉ có nghĩa khi từng game đã đạt.
- v1.0 để cuối vì gói nộp Portal chỉ đáng làm khi đã có game đạt chuẩn.

## Phần của GCA không lấy

- Video bằng Seedance và verify bằng video.
- VLM Doubao: Critic là Claude đọc ảnh trực tiếp.
- Stack Python và MCP server làm control plane; code điều phối bằng TypeScript giữ trạng thái và bằng chứng, và MCP chỉ được cân nhắc khi thấy agent làm giả bằng chứng mà code không chặn được.

## Quan hệ với sản phẩm

Hạn của v1.0 trùng Gate 0 (2027-01-18) là trùng hợp.
Factory vẫn độc lập với các cổng sản phẩm như [README của vòng](README.md) đã ghi.
