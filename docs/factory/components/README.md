# Thành phần của factory

Factory được chia thành 11 thành phần để mỗi nghiên cứu, practice, chỉ số và vấn đề có một chỗ đứng rõ.
Mỗi file thành phần có cùng các mục: mục đích và ranh giới, bản đồ mã, thiết kế hiện tại, practice, chỉ số, vấn đề đã biết, câu hỏi mở, giả định.

## Bảng độ trưởng thành

Chấm ngày 2026-12-09, sau lần chạy v0.3 (sơ bộ cho tới khi có phân tích v0.3).

| Thành phần                                   | Độ trưởng thành | Phạm vi                                                                                                        |
| -------------------------------------------- | --------------- | -------------------------------------------------------------------------------------------------------------- |
| [Điều phối](orchestration.md)                | 2 Có công cụ    | Quyết định việc gì chạy tiếp, giao cho bot nào, khi nào dừng và khi nào gọi người.                             |
| [Môi trường chạy agent](agent-runtime.md)    | 1 Thủ công      | Nơi agent chạy: engine, model, phiên, worktree, công cụ và quyền mà agent có trong một lượt.                   |
| [Hướng dẫn cho agent](agent-instructions.md) | 2 Có công cụ    | Mọi chữ mà agent đọc để biết làm gì: luật chung, vai trò, quy trình, và kho tri thức này.                      |
| [Spec và chia việc](spec-planning.md)        | 1 Thủ công      | Biến ý tưởng game thành `BRIEF.md` và các issue có tiêu chí nghiệm thu kiểm được.                              |
| [Runtime game](game-runtime.md)              | 2 Có công cụ    | Mã chạy trong game: engine, lớp bọc SDK Playables, vỏ game và cấu trúc thư mục game.                           |
| [Kiểm chứng](verification.md)                | 2 Có công cụ    | Mọi kiểm tra tự động trả lời câu hỏi "game có chạy đúng không": contract, gameplay, monkey, readiness.         |
| [Duyệt](review.md)                           | 2 Có công cụ    | Đánh giá độc lập những gì cổng tự động chưa bắt: đúng spec, chất lượng test, bố cục, nội dung.                 |
| [Cổng và tin cậy](gates-trust.md)            | 2 Có công cụ    | Những gì máy chủ thi hành bất kể agent nói gì: required check `check`, Ruleset, `CODEOWNERS`, quyền tài khoản. |
| [Phát hành](release.md)                      | 1 Thủ công      | Đưa bản đã kiểm lên trang chơi thử và đóng gói nộp; không gồm nộp Developer Portal (việc của người).           |
| [Hạ tầng](infrastructure.md)                 | 1 Thủ công      | Máy, dịch vụ hệ thống, tài khoản và tiến trình mà factory chạy trên đó.                                        |
| [Đo lường và học](measurement.md)            | 2 Có công cụ    | Ghi lại, đo và học từ mỗi lần chạy: log, báo cáo, chỉ số, sổ luật, nghiên cứu và kho tri thức này.             |

## Thang độ trưởng thành

| Điểm             | Nghĩa                                                                             |
| ---------------- | --------------------------------------------------------------------------------- |
| **0 Chưa có**    | Chưa có gì, hoặc chỉ có ý tưởng                                                   |
| **1 Thủ công**   | Chạy được nhưng dựa vào lời dặn, thao tác tay hoặc một agent tự giữ               |
| **2 Có công cụ** | Có công cụ hoặc cổng, đã qua ít nhất một lần chạy đo, còn lỗ hổng đã biết         |
| **3 Vững**       | Có công cụ, có test hoặc ca eval, qua ít nhất hai lần chạy đo liên tiếp không gãy |

Chấm lại ở bước phân tích của mỗi phiên bản, kèm lý do trong file thành phần.
