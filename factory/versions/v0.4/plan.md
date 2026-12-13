# Kế hoạch v0.4: workflow tối giản

Ngày: 2026-12-13. Trạng thái: kế hoạch đã duyệt, chưa dựng; hạn vòng 2026-12-20.

## Đọc nhanh

v0.4 dựng một workflow tối giản: gắn nhãn issue thì agent làm, code kiểm, mở PR, người duyệt.
Kế hoạch v0.5 cũ, bản đồ 38 ticket và các ADR-002 đến ADR-007 đã bị dừng và xóa ngày 2026-12-13 vì over-engineer khi chưa có lượt chạy nào.
Nội dung đã xóa còn ở nhánh `archive/factory-mvp-research`.
Hệ cũ (MausBot, `tick`, bot Chief và Reviewer, VPS) để nguyên, không dùng cho luồng mới, chỉ gỡ ở vòng sau khi luồng mới chạy ổn.

## Luồng

1. Người viết issue trên GitHub với tiêu đề `[<slug>] #<n>: <tóm tắt>` (có thể nhờ Claude Code soạn) và gắn nhãn `blueprint`.
2. GitHub Actions chạy một job: tạo nhánh `issue/<n>-<slug>` từ `game/<slug>`, agent Command Code với DeepSeek làm theo nội dung issue, code kiểm agent chỉ sửa trong `games/<slug>/` và không chạm file khóa, commit, chạy `verify` đầy đủ, nếu đỏ thì agent sửa thêm đúng một lượt, rồi push và mở PR.
3. Job comment kết quả lên issue: link PR hoặc lý do dừng, thời gian chạy và chi phí token nếu đọc được.
4. CI `check` và `policy` sẵn có chạy trên PR.
5. Người xem PR và ảnh trong artifact `e2e-evidence`, bấm Approve, GitHub tự gộp vào `game/<slug>`.
6. Nếu thất bại, người sửa issue rồi gắn lại nhãn.

## Việc trong vòng

| Việc                                                                                                                                                                                                                    | Ai                       | Trạng thái |
| ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------ | ---------- |
| Gộp `.github/workflows/blueprint.yml` từ ba job thành một job chạy `pnpm factory blueprint --phase full`, thêm bước comment kết quả lên issue, bỏ các phase không còn dùng                                              | Agent                    | Chưa làm   |
| Đổi `.github/CODEOWNERS` để `games/**` thuộc `@Park-Hip`, người vận hành duyệt PR thay Reviewer bot; sửa test liên quan nếu có                                                                                          | Agent                    | Chưa làm   |
| Chạy wizard `factory/runbooks/setup-blueprint-secrets.sh` để tạo GitHub App và khóa Command Code. Lý do cần GitHub App: PR mở bằng `GITHUB_TOKEN` mặc định không kích hoạt CI, nên check bắt buộc sẽ không bao giờ chạy | Người                    | Chưa làm   |
| Đưa workflow lên `main` qua PR, vì workflow chạy theo sự kiện issue chỉ có hiệu lực từ nhánh mặc định                                                                                                                   | Agent mở PR, người merge | Chưa làm   |
| Chạy thử một issue nhỏ trên game `color-slide`                                                                                                                                                                          | Người gắn nhãn           | Chưa làm   |
| Chạy năm issue thật và ghi bảng: issue, kết quả, thời gian, chi phí, số phút người phải chạm, lỗi gặp                                                                                                                   | Người                    | Chưa làm   |
| Chỉ sửa những gì năm lượt đó cho thấy hỏng                                                                                                                                                                              | Agent                    | Chưa làm   |

## Ngoài phạm vi

- Gỡ MausBot, `tick` hay VPS.
- Reviewer bằng AI.
- Tự động lập `BRIEF.md` hay chia issue.
- Hệ thống đo lường riêng.
- Mô hình đe dọa và các bất biến runner.
- Developer Portal.

## Xong khi

Năm issue liên tiếp ra PR được gộp mà người chỉ viết issue và duyệt PR, không phải gỡ kẹt giữa chừng.

## Rủi ro chấp nhận

Agent và token GitHub chạy trên cùng một máy job; token chỉ được tạo sau khi agent dừng và không nằm trong môi trường của agent.
Nhánh `main` và `game/*` có ruleset nên token có lộ cũng không gộp được code.
Chỉ maintainer gắn được nhãn nên người lạ không kích hoạt được workflow.
