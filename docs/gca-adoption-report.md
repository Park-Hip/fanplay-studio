# Báo cáo áp dụng GCA

Phiên giám sát bắt đầu ngày 2026-12-15 trên nhánh `feat/gca-adoption`.
Người vận hành đã duyệt tám ticket và yêu cầu các worker OpenCode dùng `openrouter/meta/muse-ember-1.1:free` để triển khai.
Nguồn tham chiếu là [GCA tại commit ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824](https://github.com/Tencent/Game-Creation-Agents/tree/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824).

## Tiến độ và bằng chứng

| Ticket                                                        | Kết quả cần có                                  | Trạng thái                                   |
| ------------------------------------------------------------- | ----------------------------------------------- | -------------------------------------------- |
| [#142](https://github.com/Park-Hip/fanplay-studio/issues/142) | Hợp đồng và bộ tài nguyên tham chiếu được kiểm  | Đã qua review và `pnpm check`.               |
| [#143](https://github.com/Park-Hip/fanplay-studio/issues/143) | Hai lần gọi FLUX thật và quyết định công cụ ảnh | Code đã review; chờ Cloudflare Secrets.      |
| [#144](https://github.com/Park-Hip/fanplay-studio/issues/144) | Ý tưởng sinh kế hoạch hình ảnh hợp lệ           | Đã đóng; có lượt design-agent thật qua gate. |
| [#145](https://github.com/Park-Hip/fanplay-studio/issues/145) | Pipeline tạo và bảo vệ tài nguyên               | Chờ #143.                                    |
| [#146](https://github.com/Park-Hip/fanplay-studio/issues/146) | Game thực sự dùng tài nguyên                    | Đã qua review, 202 unit test và 36 E2E.      |
| [#147](https://github.com/Park-Hip/fanplay-studio/issues/147) | Critic đối chiếu ảnh mẫu với game               | Chờ #146.                                    |
| [#148](https://github.com/Park-Hip/fanplay-studio/issues/148) | Vòng sửa và bằng chứng đồng bộ                  | Chờ #144, #145 và #147.                      |
| [#149](https://github.com/Park-Hip/fanplay-studio/issues/149) | Brief mới đi trọn Actions tới Pages             | Chờ #148.                                    |

Các quan hệ chặn đã được tạo và đọc lại bằng native issue dependencies của GitHub.
Preflight của Muse Ember trả lời thành công bằng model đã chỉ định.
Template hiện hành build được và qua 30/30 bài kiểm Playwright trên ba khung hình sau khi cài đủ workspace dependencies.
Worker game và supervisor đã mở ảnh chơi thật để kiểm chữ, bố cục và trạng thái thắng.
Đây là bằng chứng baseline của template, chưa phải bằng chứng nghiệm thu game hoặc pipeline mới.
Các mốc `0e9d82b`, `7025e9e` và `e16d6a2` đã được đẩy lên [PR nháp #150](https://github.com/Park-Hip/fanplay-studio/pull/150).
[CI của mốc e16d6a2](https://github.com/Park-Hip/fanplay-studio/actions/runs/49500341469) đã xanh trên Ubuntu.
Supervisor đã kiểm lại 43 focused test của thiết kế và adapter ảnh, cùng lint và format của phần thay đổi.
Một lượt OpenCode dùng chính design-agent và Muse Ember đã tạo thiết kế gương dẫn sáng ba màn, sáu tiêu chí và kế hoạch hình ảnh `1024x768` rồi qua gate thiết kế mới.
Lượt thiết kế đó chưa dựng gameplay và không dùng brief ống nước tới cây dành cho nghiệm thu cuối.

## Những điều học từ GCA

Ảnh mẫu là đầu vào dùng chung cho thiết kế, sản xuất tài nguyên và đánh giá hình ảnh.
GCA tách vùng cắt tham chiếu khỏi vị trí và kích thước hiển thị trong game; một hộp cắt không thể tự trở thành hợp đồng bố cục.
Manifest giữ định danh, file và metadata thật, còn một người ghi có thẩm quyền tổng hợp đầu ra của các công đoạn.
Tài nguyên cần được giải mã, đo kích thước và gắn hash thay vì chỉ tin tên file hoặc khai báo của worker.
Sau khi code, ảnh hoặc thiết kế đổi, các cổng cần kiểm lại bằng chứng của đúng bản build mới.
Tài nguyên đã tải và tài nguyên thực sự hiển thị là hai điều cần được chứng minh riêng.

Nguồn chi tiết là [hướng dẫn ảnh mẫu](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/skills/game-pipeline/references/design/concept-art-guide.md), [agent tích hợp](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/asset-integration-agent.md) và [danh mục công cụ](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/README.md).

## Những phần chưa áp dụng

Không đưa tám vai của GCA và MCP server của GCA vào runtime của Fanplay vì phạm vi đã duyệt giữ bộ điều phối cùng ba agent hiện có.
Không dùng CDN hay tài nguyên tải từ ngoài khi chơi vì game Playables phải đóng gói tài nguyên cùng build.
Không thêm video, Seedance, spritesheet động, RMBG hoặc nhiều ảnh mẫu cho nhiều màn vì phiên bản này chỉ yêu cầu PNG tĩnh từ một màn chơi chính.
Không chuyển chữ giao diện thành ảnh vì Fanplay cần chuỗi tiếng Anh và tiếng Việt co giãn theo ba khung hình.
Không áp dụng toàn bộ hệ thống quality profile và thể loại của GCA vào puzzle ba màn của lượt nghiệm thu này.
Không coi báo cáo của worker, ảnh mẫu hoặc kết quả mock là bằng chứng game đã chạy hay API ảnh đã gọi thật.

## Quyết định và việc còn chờ

Người vận hành đã chọn thử FLUX.2 Klein 4B trước và sẽ cấu hình `CLOUDFLARE_ACCOUNT_ID` cùng `CLOUDFLARE_API_TOKEN` trong GitHub Secrets.
Chưa có bằng chứng hai lần gọi API thật và chưa có quyết định dùng phương án dựng ảnh tại chỗ.
[Workflow smoke trên nhánh](https://github.com/Park-Hip/fanplay-studio/actions/runs/49500334017) đã chạy đúng job thử ảnh và upload artifact, rồi dừng với `status: blocked` vì thiếu cả hai Cloudflare Secrets.
Báo cáo của lượt đó xác nhận chưa gọi request nào; kết quả này chỉ chứng minh đường chạy và báo lỗi của workflow.
Supervisor đã tải artifact về đọc và giữ issue #143 mở.
Review adapter đã thêm test loại credential phản chiếu trong lỗi provider khỏi thông báo và report artifact.
Diagnostic cho lỗi bất ngờ dùng số đếm request không xác định thay vì ghi số không như một sự thật.
Người vận hành đã thêm hai Cloudflare Secrets và supervisor đã [chạy lại smoke](https://github.com/Park-Hip/fanplay-studio/actions/runs/49538932896).
Kết quả hai lần gọi API đang được kiểm, chưa tính là đạt cho đến khi ảnh và manifest thật được đọc lại.
Review đầu tiên đã thay kiểm PNG chỉ đọc header bằng giải mã đầy đủ qua Sharp, thêm ràng buộc manifest với nội dung kế hoạch và chốt vùng đầu ra do pipeline sở hữu.
`pnpm check` đã xanh cho mốc hợp đồng, gồm format, lint, typecheck, 152 unit test, build, readiness và 30/30 bài kiểm Playwright.
Đây chưa phải kết quả kiểm cuối của toàn bộ tám ticket.
Mốc tích hợp PNG đã qua `pnpm check` với 202 unit test và 36 bài kiểm Playwright.
Test hợp đồng lấy danh sách kỳ vọng từ manifest độc lập với game state, kiểm request PNG thật của trình duyệt, hash bytes, texture và ảnh trong camera.
Ca xấu giữ PNG trong build nhưng game không tải ảnh bị test hợp đồng chặn.
Supervisor đã mở ảnh fixture ở cả ba khung của lượt `6e6e6110-1bc0-460c-adec-7f8c1de2b3ff`, gắn buildDigest `d41d52b6de30fda1757b7b5388dc6a9a02e05c74f44cca8316a57575b3d52e4d`.
Các ảnh này là fixture Sharp để kiểm cơ chế tích hợp, không phải hình FLUX hoặc bằng chứng phát hành.
Chưa có workflow nghiệm thu hoặc link Pages của phiên bản mới.
