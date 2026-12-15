# Bằng chứng game cho tài nguyên manifest (GCA 05, #146)

Tài liệu này ghi phần game của đợt áp dụng GCA số 05 theo GitHub #146.
Hợp đồng hình ảnh nền tảng đến từ #142 trong `docs/gca-contracts.md`.
Ticket này nối hợp đồng đó vào template, cổng kiểm trước build và kiểm thử trên bản build thật.
Ticket này không tạo ảnh sản xuất và không chọn nhà cung cấp tạo ảnh.

## Đã làm

Template tải PNG từ manifest bằng `import.meta.glob` eager tùy chọn cho `public/generated/manifest.json`.
Glob này là phân tích tĩnh lúc build chứ không phải `fetch` hay `import()` động lúc chạy.
Khi manifest tồn tại thì mỗi id trong manifest được queue bằng `load.image(id, "generated/<id>.png")`.
Id trong manifest là texture key nên scene hiển thị ảnh bằng đúng id đó.
URL runtime là đường tương đối `generated/<id>.png` nên game chạy đúng dưới đường dẫn con của Pages.
Vite chép PNG từ `public/generated/` vào `dist/generated/` trong bản build với `base: "./"`.
Ảnh mẫu trong `art/` chỉ để tham chiếu thiết kế và không bao giờ được tải lúc runtime.
Game cũ không có plan và manifest thì glob rỗng và vẫn build chạy như baseline trước đây.
Template không thêm manifest rỗng vì manifest như vậy không đúng schema của hợp đồng.
Scene chính đặt ảnh đã tải ở góc phải trên theo hàng ô vuông.
Mỗi ảnh dùng `contain-fit` theo kích thước thật của texture để không bị kéo méo hay cắt.
Layout được tính lại khi resize theo `this.scale.width` và `this.scale.height`.
`window.__phaserGame` chỉ được công khai khi hook E2E (`__FANPLAY_E2E__`) đang bật.
Production không công khai đối tượng điều khiển toàn bộ game trên `window`.
Driver E2E mở game bằng `page.goto("./")` để tôn trọng baseURL có đường dẫn con.
Driver E2E có thêm `game.sceneTextures()` để tự duyệt scene đang chạy.
Probe này liệt kê texture key đã tải và image đang hiển thị có bounds giao với khung camera.
Probe cũng truyền trạng thái `visible` và `alpha` từ container cha xuống ảnh con.
Probe không gọi `scene.start` và không sửa gameplay để dò tài nguyên.
Shared Playables contract có thêm test `loads every manifest PNG asset in the browser and displays it`.
Test hợp đồng đó được gọi qua wrapper khóa `e2e/contract.spec.ts` hiện hữu mà không cần sửa wrapper.
Test hợp đồng đọc `public/generated/manifest.json` bằng Node từ thư mục game suy ra từ `testInfo.config.configFile`.
Kỳ vọng của test hợp đồng lấy từ manifest trên đĩa chứ không lấy từ `gameState` mà game tự công bố.
Game không có manifest thì test hợp đồng giữ hành vi cũ và qua ngay.
Game có manifest thì mọi id đã khai báo đều phải có request PNG thật do trình duyệt tải trước khi khẳng định.
Listener `response` được bật trước `game.open()` để bắt request tương đối `generated/<id>.png` của chính trình duyệt.
Test hợp đồng kiểm tra trạng thái HTTP thành công và sha256 của byte nhận được khớp manifest khi manifest có hash hợp lệ.
Test hợp đồng kiểm tra texture đã tải và image có bounds giao camera cho từng id kỳ vọng.
Ảnh chụp `manifest-assets` chỉ được chụp sau các khẳng định trên bằng `game.evidence`.
`packages/pipeline/src/asset-integration.ts` là cổng chạy trước bước build trong `verifyGame`.
Cổng này gọi `checkVisualContract` bất đồng bộ trên file thật trước khi build.
Cổng này chặn file thiếu, sai hash, sai kích thước và manifest lệch plan.
Cổng này dùng TypeScript AST để lấy string literal và mẫu gọi loader trong `src/`.
Tham chiếu chỉ trong comment không được tính vì parser không đưa comment thành literal.
Cổng chấp nhận literal id, literal đường dẫn `generated/<id>.png` hoặc loader theo manifest.
Loader theo manifest gồm glob hay import tĩnh của manifest kèm `load.image(<asset>.id, ...)`.
Cổng chặn texture key trong các lời gọi loader và hiển thị mà manifest không khai báo.
Cổng cũng chặn đường dẫn `generated/<id>.png` trỏ tới id manifest không có.
Nhánh `make.image({ key: ... })` nhận cả property key dạng identifier lẫn dạng chuỗi.
Texture do code tự sinh bằng `generateTexture` được loại khỏi danh sách key phải có trong manifest.

## Bằng chứng đã xem thật

Ảnh xem tay đến từ một lượt chạy tạm trên template ở lượt trước.
Fixture trong lượt đó là PNG 8x6 do sharp sinh theo repo fixture của #142.
Fixture đó chỉ là dữ liệu kiểm thử chứ không phải hình nghệ thuật sản xuất thật.
Người viết đã mở ảnh `visual-assets.png` thật ở cả ba khung hình sau lượt chạy đó.
Ở `phone-portrait` ảnh fixture hiện ở góc phải trên và không chồng tiêu đề hay lưới ô.
Ở `desktop-landscape` ảnh fixture hiện ở góc phải trên và không chồng chữ hướng dẫn hay lưới ô.
Ở `square` ảnh fixture hiện ở góc phải trên với đúng tỷ lệ ngang 8x6 và không che nút hay lưới.
Ảnh fixture bị mờ khi phóng từ 8x6 lên lớn là đặc tính của dữ liệu kiểm thử chứ không phải lỗi bố cục.
Sau lượt xem tay đó thì các file fixture tạm đã được gỡ khỏi `templates/game`.
Trạng thái hiện tại đã được xác nhận lại bằng cách đọc thư mục template.
Cụ thể là `templates/game/art/` vắng mặt và `templates/game/public/` vắng mặt.
Thư mục `templates/game/design/` chỉ còn `spec.json` như baseline cũ.
Test tích hợp hiện tại tự copy template vào thư mục tạm và không ghi gì vào template thật.
Test tích hợp liên kết `node_modules` đã cài bằng junction thay vì chạy cài đặt mới.
Đường dẫn cấu hình chỉ được sửa trong bản copy tạm của test.
File khóa của template thật được giữ nguyên trong suốt đợt này.
Test tích hợp còn một ca xấu chỉ sửa bản copy tạm để BootScene không queue PNG nào.
Ca xấu đó vẫn qua cổng tĩnh và vẫn qua HTTP Node vì file PNG còn nằm trong bản build.
Ca xấu đó bị test hợp đồng mới làm trượt vì trình duyệt không hề tải hay hiển thị PNG.
Bằng chứng bền vững của lượt tốt mới nhất nằm ở `.playtest/asset-fixture-evidence/217f0795-6fac-49f9-beb8-a7ceb1462199/`.
Người viết đã mở xem lại ba ảnh `*-manifest-assets.png` trong thư mục bền vững đó.
Ba ảnh đó cho thấy fixture ở góc phải trên của cả ba khung và không chồng tiêu đề hay lưới ô.
Thư mục đó còn chứa `manifest.json` và `report.json` với sourceHash, distHash và buildDigest của đúng lượt đó.
`buildDigest` trong report đó là `195b78a70766b163da7538f53e3adb1c59c66a8a9e322378d89872b7e284952e`.
Report ghi rõ đây là fixture do Sharp sinh chứ không phải ảnh FLUX hay bằng chứng phát hành.

## Kiểm thử đã chạy trong lượt này

| Lệnh tập trung                                                                                                          | Kết quả                         |
| ----------------------------------------------------------------------------------------------------------------------- | ------------------------------- |
| `pnpm exec vitest run packages/pipeline/src/asset-integration-build.test.ts`                                            | 2 test đạt gồm ca tốt và ca xấu |
| `pnpm exec vitest run packages/pipeline/src/asset-integration.test.ts packages/playables-e2e/src/playables-e2e.test.ts` | 19 test đạt                     |
| `pnpm --filter @fanplay/template-game exec playwright test e2e/contract.spec.ts --project=phone-portrait -g manifest`   | 1 test đạt trên baseline legacy |
| `pnpm exec eslint <các file sở hữu của ticket> --max-warnings 0`                                                        | Sạch lỗi                        |
| `pnpm --filter @fanplay/template-game typecheck`                                                                        | Đạt                             |
| `pnpm --filter @fanplay/pipeline typecheck`                                                                             | Đạt                             |
| `pnpm --filter @fanplay/playables-e2e typecheck`                                                                        | Đạt                             |
| `pnpm --filter @fanplay/template-game exec playwright test e2e/gameplay.spec.ts --project=phone-portrait`               | 2 test đạt trên baseline legacy |

Test tích hợp trong `asset-integration-build.test.ts` build bản copy tạm bằng Vite thật.
Test đó kiểm tra PNG trong `dist/generated/` giống hệt PNG nguồn theo từng byte.
Test đó gửi HTTP request tới `/fixture-game/generated/<id>.png` và nhận đúng byte của fixture.
Test đó cũng kiểm tra cùng đường dẫn ở gốc máy chủ tạm trả về 404 vì server tạm chỉ phục vụ dưới prefix.
Sau đó test chạy Playwright trên chính prefix đó ở cả ba project khung hình.
Contract test chứng minh trình duyệt tự tải PNG, byte khớp manifest, texture đã tải và image đang hiển thị có bounds giao camera.
Playwright chụp `manifest-assets.png` và `visual-assets.png` cho cả ba project và test kiểm tra đủ các file PNG hợp lệ.
Test tích hợp chép ảnh, manifest và report nhận diện fixture sang thư mục bền vững trước khi dọn thư mục tạm.
Ca xấu chỉ sửa bản copy tạm để không queue PNG nào nên cổng tĩnh vẫn qua nhưng contract test bị trượt đúng id `pipe-source`.
Test tích hợp khẳng định bộ fixture sharp này là test fixture chứ không phải nghiệm thu pipeline.
Chưa chạy `pnpm check` trọn trong lượt worker này theo đúng giới hạn được giao.
Supervisor sẽ chạy kiểm tra trọn sau khi các worker khác dừng ghi source.
Chưa làm critic ở #147 vì ticket này dừng ở bước chờ supervisor duyệt.

## Điều học từ GCA

Mọi đường dẫn dưới đây trỏ tới GCA tại commit `ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824`.

| Điều học                                                                                | Nguồn upstream                                                                                                                                                                                                                                   | Cách áp dụng ở Fanplay                                                    |
| --------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------- |
| Đầu vào tích hợp phải được hợp nhất và kiểm chứng trước khi nối vào runtime             | [asset-integration-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/asset-integration-agent.md) mục Workflow 1                                                             | Cổng `asset-integration` kiểm hợp đồng và tham chiếu source trước build   |
| Mọi mục manifest cuối phải được loader tiêu thụ trực tiếp hoặc qua loader theo manifest | [asset-integration-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/asset-integration-agent.md) mục Workflow 4                                                             | Template queue mọi asset trong manifest bằng id làm texture key           |
| Ảnh không được bị kéo méo tỷ lệ và phải vừa khung theo `contain-fit` khi responsive     | [asset-integration-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/asset-integration-agent.md) mục Workflow 5                                                             | `layoutVisualImages` dùng contain-fit theo kích thước texture và màn hình |
| Tích hợp là giai đoạn một người ghi cho phần nối tài nguyên vào runtime                 | [asset-integration-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/asset-integration-agent.md) mục Role và Write boundary                                                 | Manifest và PNG trong `public/generated/` giữ một người ghi là pipeline   |
| Bằng chứng runtime phân biệt texture đã tải với binding đang hiển thị trên display list | [capture-runtime-assets.mjs](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/src/gca_mcp/runners/verify/capture-runtime-assets.mjs) hàm `collectRuntimeRegistry` và `collectSceneTextures` | `collectSceneTextureProbe` trả cả hai phía loaded và visible              |
| Visibility của binding phải xét cả cha chứa nó chứ không chỉ bản thân object            | [capture-runtime-assets.mjs](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/src/gca_mcp/runners/verify/capture-runtime-assets.mjs) hàm `visit` trong `collectSceneTextures`               | Probe truyền `visible` và `alpha` tích lũy từ container cha               |
| Bằng chứng chụp từ trình duyệt thật trên đúng bản build mới được sealed dùng            | [asset-integration-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/asset-integration-agent.md) mục Workflow 7                                                             | E2E trên bản build chụp ảnh ở ba khung và gắn với báo cáo verify hiện hữu |

## Điều không áp dụng và lý do

Không thêm vai asset-integration-agent riêng vì ticket cấm mở rộng vai và runtime.
Fanplay giữ implement-agent hiện hữu để nối tài nguyên và pipeline giữ cổng kiểm trước build.
Không dùng báo cáo tích hợp đóng dấu qua MCP vì Fanplay dùng báo cáo verify gắn digest hiện hữu.
Không sao chép `display-params.json` và helper hiển thị của GCA vì game Playables tự co giãn theo khung hình.
Không mang sổ spritesheet, sidecar khung hình, fps hay animation vì hợp đồng #142 chỉ gồm PNG tĩnh.
Không bắt đầu mọi scene đã đăng ký để chụp tài nguyên như GCA vì probe chỉ quan sát scene đang chạy.
Fanplay không sửa gameplay để phục vụ việc dò asset.
Không dùng xác minh danh tính runtime của GCA vì Fanplay đã có hook và digest của riêng mình.
Không coi probe là bằng chứng bố cục trọn vẹn vì probe không chứng minh được ảnh không bị vật khác che.
Ảnh chụp thật và critic vẫn là bằng chứng cuối cho bố cục và độ rõ ràng.

## Quyết định và giới hạn còn lại

Gate dùng gói `typescript` đã có trong workspace để phân tích AST.
Ticket không cho sửa khai báo phụ thuộc nên lượt này không thêm dòng nào vào `package.json` hay lockfile.
Pipeline hiện chạy trong workspace gốc nên việc phân giải gói này đi qua `node_modules` của workspace.
Contract test yêu cầu mọi id trong manifest phải được tải và hiển thị ngay ở trạng thái mở game.
Cách hiểu đó khớp vai trò của manifest là các tài nguyên của màn chính chứ không phải kho ảnh mở khóa dần.
Probe tính ảnh là hiển thị khi bounds của nó giao với khung camera đang hoạt động.
Ảnh nằm lệch ngoài màn hình hoặc bị cha ẩn hay cha trong suốt sẽ không được tính là hiển thị.
Ảnh chỉ giao một phần với mép khung hình vẫn được tính là đang hiển thị một phần.
Tham chiếu tĩnh không chứng minh được việc hiển thị thật.
Chỉ E2E trên bản build cùng ảnh chụp ở ba khung mới chứng minh phần hiển thị đó.
Chưa viết test đơn vị riêng cho điểm nối trong `verify.ts` vì `verifyGame` gọi pnpm và Playwright trên game thuộc workspace.
Thay vào đó logic cổng được kiểm trực tiếp trong `asset-integration.test.ts` và đường build được kiểm bằng test tích hợp bản copy tạm.
Các game hiện hữu sẽ cần supervisor đồng bộ lại file khóa `AGENTS.md` từ template mới ở bước duyệt.
Đồng bộ đó nằm ngoài quyền ghi của ticket này nên lượt này không tự sửa thư mục `games/`.
Fixture PNG 8x6 là dữ liệu kiểm thử sắc màu do sharp sinh chứ không phải hình nghệ thuật thật.
Nghiệm thu hình ảnh thật cho pipeline vẫn chờ ticket tạo ảnh và critic ở #147.
