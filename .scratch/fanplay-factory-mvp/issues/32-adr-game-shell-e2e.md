# Chốt ADR cho game-shell và gói e2e

Type: grilling
Status: resolved
Blocked by: 16

## Question

Dựa trên prototype cài mới, ADR chốt template game-shell đóng gói kèm lockfile và ngữ cảnh workspace ra sao, fake SDK bổ sung các hành vi bị che gồm từ chối async và pause ngắn ở mức nào, và test fixture tối thiểu nào chạy trong CI của factory mới?

## Answer

Đóng ở dạng đặc tả đóng gói và fixture theo brief thay vì thành ADR, vì mọi mục đều là hợp đồng cài đặt của template và gói e2e sửa được trong code mà không đổi kiến trúc factory.
Template không mang lockfile riêng và lockfile gốc repo là nguồn khóa duy nhất, template chỉ tái lập trong workspace với ngữ cảnh tối thiểu gồm pnpm-workspace.yaml, pnpm-lock.yaml, package.json gốc, .npmrc, tsconfig.base.json và ba gói nội bộ, rồi cài đóng băng tại gốc workspace trong CI.
Fake SDK bổ sung ngay đợt đầu việc tiêm từ chối async bằng SdkError có cấu hình theo từng lời gọi với mặc định giữ nguyên phân giải thành công, kiểm hạn mức 3 MiB và UTF-16 hợp lệ cho saveData ở tầng host, ca pause rồi trục xuất không resume để kiểm flush save, từ chối sendScore vượt MAX_SAFE_INTEGER, gắn enum ContentType khớp hằng số kit đang dùng, và cấu hình từ chối getLanguage kèm ca rơi về en.
Mô phỏng tải SDK chậm và lỗi chỉ bật theo lựa chọn cho test riêng chứ không mặc định trong contract.
Test fixture tối thiểu trong CI giữ bảy test contract cộng monkey có seed trên ba khung, với ca lỗi mới chủ yếu ở unit test của fake.
Chi tiết từng quyết định kèm hiện trạng nằm ở [adr-game-shell-brief.md](../../../factory/raw/adr-game-shell-brief.md).
