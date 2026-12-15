# Tạo ảnh bằng Cloudflare FLUX.2 Klein 4B

Tài liệu này mô tả adapter ảnh, producer chạy smoke hai lần gọi và workflow `Asset Smoke` cho kế hoạch hình ảnh phiên bản 1.
Adapter dùng model `@cf/black-forest-labs/flux-2-klein-4b` trên Cloudflare Workers AI qua REST API.
Ticket này chỉ triển khai một provider là FLUX trên Cloudflare và không tự chuyển sang cách dựng ảnh tại chỗ khi API lỗi.
Chứng cứ thật của ticket là artifact của workflow `Asset Smoke` do supervisor chạy, không phải kết quả của transport giả trong unit test.

## Phạm vi và file sở hữu

Adapter nằm tại `packages/pipeline/src/image-cloudflare.ts`.
Producer nằm tại `packages/pipeline/src/asset-producer.ts`.
CLI smoke nằm tại `packages/pipeline/src/image-smoke.ts`.
Workflow nằm tại `.github/workflows/asset-smoke.yml`.
Adapter không đọc môi trường trực tiếp mà nhận `accountId` và `apiToken` qua tham số của `createCloudflareFluxClient`.
Chỉ CLI đọc hai biến `CLOUDFLARE_ACCOUNT_ID` và `CLOUDFLARE_API_TOKEN` từ môi trường rồi truyền vào adapter.
Producer ghi kế hoạch hình ảnh, ảnh mẫu, vùng cắt, PNG runtime và manifest trong đúng một thư mục đầu ra do người gọi chọn.
Producer không nối vào `pipeline.ts` hay `cli.ts` vì ticket này không được sửa các file đó.

## Adapter REST

Endpoint là `https://api.cloudflare.com/client/v4/accounts/{accountId}/ai/run/@cf/black-forest-labs/flux-2-klein-4b`.
Request dùng `multipart/form-data` với các trường `prompt`, `width` và `height`.
Request có ảnh tham chiếu thì gửi thêm trường nhị phân `input_image_0` dưới tên file `reference.png`.
Model chưng cất này có quy trình suy luận cố định bốn bước nên adapter không bao giờ gửi trường `steps`.
Mỗi cạnh đầu ra phải là số nguyên từ 256 đến 1920 và adapter kiểm điều kiện này trước khi gọi transport.
Ảnh tham chiếu phải nhỏ hơn 512x512 ở cả hai cạnh nên adapter từ chối ảnh có cạnh từ 512 trở lên trước khi gọi transport.
Adapter giải mã toàn bộ PNG tham chiếu bằng bộ giải mã PNG dùng chung nên ảnh chỉ có header hoặc ảnh bị cắt ngắn đều bị từ chối trước khi gửi.
Adapter kiểm `success` và mã HTTP của envelope trước khi đọc ảnh.
Trường `result.image` phải là chuỗi base64 và adapter giải mã chuỗi đó thành bytes ảnh.
Adapter từ chối giá trị dạng URL thay vì tải URL tùy ý từ đầu ra của provider.
Adapter chuẩn hóa bytes ảnh nhận được thành PNG bằng sharp.
Kích thước PNG đã chuẩn hóa phải bằng đúng kích thước đã yêu cầu thì adapter mới trả kết quả.
Thông điệp lỗi của adapter chỉ chứa mã HTTP, mã lỗi và thông điệp lỗi đã rút gọn nếu có.
Adapter thay thế chính xác token, account id và mẫu `Authorization` hoặc `Bearer` trong mọi chuỗi do provider trả về trước khi đưa chuỗi đó vào thông điệp lỗi.
Adapter chỉ giữ mã định danh request khi giá trị có dạng định danh an toàn và không chứa credential.
Adapter không ghi token, header hay toàn bộ body thô vào log, báo cáo hay thông điệp lỗi.
Transport được tiêm vào adapter nên unit test chạy hoàn toàn ngoại tuyến bằng transport giả.
Kết quả từ transport giả chỉ là chứng cứ kiểm thử cục bộ và không được tính là bằng chứng đã gọi API thật.

## Smoke hai lần gọi

Kế hoạch phiên bản 1 cho puzzle ống nước và cây dùng ảnh mẫu dọc 768x1024.
Ảnh mẫu có định danh ổn định là `pipe-tree-level` và đường dẫn là `art/reference/pipe-tree-level.png`.
Kế hoạch có đúng một tài nguyên bắt buộc với định danh là `tree`.
Vùng tham chiếu của cây là `{ "x": 0.58, "y": 0.58, "width": 0.36, "height": 0.32 }` trong ảnh mẫu.
Lần gọi thứ nhất tạo ảnh mẫu từ `prompt` của mẫu mà không gửi ảnh tham chiếu.
Producer cắt vùng cây thật từ ảnh mẫu vừa tạo bằng `cropRegionToPixels` rồi `extract` của sharp.
File cắt đầy đủ nằm tại `art/crops/tree.png`.
Producer thu nhỏ bản tham chiếu xuống trong khung 511x511 giữ tỷ lệ khi vùng cắt vượt quá giới hạn của provider.
Lần gọi thứ hai tạo PNG 512x512 cho cây từ bản tham chiếu đã cắt ở trên.
PNG runtime nằm tại `public/generated/tree.png`.
Lần gọi thứ nhất thất bại thì producer không gọi lần thứ hai và không đổi provider.
Manifest nằm tại `public/generated/manifest.json` và chứa `planDigest` tính từ kế hoạch bằng `computeVisualPlanDigest`.
Manifest ghi kích thước và SHA-256 đo từ bytes thật của ảnh mẫu và PNG runtime.
Trường `source` của tài nguyên buộc `sampleId`, `sampleSha256` và `referenceRegion` đúng với kế hoạch cùng ảnh mẫu.
Producer chạy `checkVisualContract` trên thư mục đầu ra trước khi báo `passed`.
Báo cáo smoke ghi model, số lần gọi thành công và thất bại, mã định danh request nếu có, kích thước và hash đã đo, digest của mẫu và vùng cắt, cùng lỗi cụ thể khi có.
Báo cáo không chứa secret ở mọi trạng thái.
CLI còn ghi báo cáo chẩn đoán với trạng thái `failed` khi lỗi filesystem hoặc lỗi bất ngờ thoát ra trước khi lượt chạy hoàn tất.
Báo cáo chẩn đoán đó không biến lỗi thành `passed` và không bịa số lần gọi provider.
Báo cáo chẩn đoán đặt `calls` là mảng rỗng, đặt `callsSucceeded` và `callsFailed` là `null`, đồng thời đặt `callCountsKnown` là `false`.
Các kết quả hoàn tất khác giữ số đếm thật với `callCountsKnown` là `true`, kể cả báo cáo `BLOCKED` trước provider với hai lần gọi chưa thử ở mức 0.

## Chạy smoke ở Actions

Workflow `Asset Smoke` chạy bằng `workflow_dispatch` trên nhánh được chọn lúc dispatch.
Workflow còn khai báo `workflow_call` với hai secret bắt buộc là `CLOUDFLARE_ACCOUNT_ID` và `CLOUDFLARE_API_TOKEN`.
Khai báo `workflow_call` cho phép một workflow đã đăng ký trên nhánh mặc định gọi reusable workflow này từ ref của nhánh tính năng theo cách mà `workflow_dispatch` trên nhánh tính năng không tự làm được.
Supervisor sở hữu phần nối từ workflow `Idea` và ticket này không sửa `idea.yml`.
Workflow chỉ xin quyền `contents: read` ở cấp workflow và ở job `smoke`.
Workflow checkout nhánh đã chọn bằng `actions/checkout@v7` với `persist-credentials: false`.
Workflow cài Node theo `.nvmrc` bằng `actions/setup-node@v7`.
Workflow cài dependencies bằng `pnpm install --frozen-lockfile`.
Workflow không cài và không chạy LLM agent nào.
Chỉ bước smoke nhận hai Cloudflare Secrets qua env của bước đó.
Lệnh smoke trong workflow là `node packages/pipeline/src/image-smoke.ts --out-dir asset-smoke-out`.
Bước tải artifact chạy kể cả khi smoke lỗi và tải báo cáo, kế hoạch, ảnh mẫu, vùng cắt, PNG runtime và manifest nếu các file đó tồn tại.
Supervisor chạy workflow này bằng tay sau khi đặt hai secret là `CLOUDFLARE_ACCOUNT_ID` và `CLOUDFLARE_API_TOKEN`.
Thiếu một trong hai secret thì CLI ghi kế hoạch và báo cáo `BLOCKED` rồi thoát với mã khác không.
Báo cáo `BLOCKED` chỉ nêu tên biến môi trường còn thiếu và không in giá trị của biến nào.
Workflow không push, không merge và không đăng Pages.

## Điều học từ GCA

Mọi đường dẫn dưới đây trỏ tới mã GCA tại commit `ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824`.

| Điều học                                                                                                         | Nguồn upstream                                                                                                                                                                                                                                                                                                                      | Cách áp dụng ở Fanplay                                                                      |
| ---------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------- |
| `generate_image` tạo ảnh từ văn bản còn `edit_image` sửa ảnh theo ảnh tham chiếu cho tài sản từ vùng cắt         | [gca-mcp/README.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/README.md) mục Asset Generation and Validation                                                                                                                                                            | Lần gọi một tạo mẫu thuần văn bản và lần gọi hai dùng vùng cắt làm `input_image_0`          |
| `ground_crop` đổi hộp đã đo thành ảnh cắt xác định và buộc ảnh cắt vào hash của ảnh nguồn                        | [concept-art-guide.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/skills/game-pipeline/references/design/concept-art-guide.md) Step 4                                                                                                                                    | Producer cắt bằng tọa độ pixel suy từ vùng chuẩn hóa và manifest buộc hash mẫu cùng vùng đó |
| `produce_static_asset` gom tạo hoặc sửa rồi đóng dấu metadata trong một đường ống nguyên tử có nguồn gốc rõ ràng | [gca-mcp/README.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/README.md) dòng `produce_static_asset` và [assets-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/assets-agent.md) mục 5.0         | Producer đo file thật rồi mới ghi manifest trong cùng một lượt chạy                         |
| Manifest chung có một người ghi là bộ giảm riêng và worker sản xuất không tự ghi manifest                        | [assets-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/assets-agent.md) mục 1 và 2 cùng [gca-mcp/README.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/README.md) dòng `finalize_asset_manifest` | Pipeline ghi manifest còn design chỉ ghi kế hoạch hình ảnh                                  |

## Điều không áp dụng và lý do

Adapter không thêm renderer dựng ảnh tại chỗ làm phương án dự phòng vì người vận hành đã chọn thử FLUX trước và ticket cấm triển khai hai provider.
Producer không tạo video, không tách nền bằng matting và không đóng spritesheet vì phiên bản 1 chỉ có PNG tĩnh cho một màn chơi chính.
Producer không dùng `detect_layout` bằng mô hình thị giác vì kế hoạch smoke đã chốt sẵn một vùng cây và ticket chưa cấp ngân sách cho vòng gọi thị giác thứ hai.
Producer chưa xử lý nhiều ảnh mẫu, nhiều màn hay một loạt tài nguyên vì hợp đồng phiên bản 1 chỉ có một ảnh mẫu và smoke này chỉ chứng minh một tài nguyên bắt buộc.
Adapter không gửi `guidance` hay `seed` vì tập tham số nhỏ nhất giúp smoke dễ đối chiếu và model đã cố định bốn bước.
Adapter không tải ảnh từ URL đầu ra và không cần kho lưu ảnh trung gian vì kết quả base64 được giải mã trực tiếp trong tiến trình.
Tài liệu này không tuyên bố tài nguyên cây có nền trong suốt vì FLUX ở luồng này không có bước matting.

## Kiểm thử

Chạy `pnpm exec vitest run packages/pipeline/src/image-cloudflare.test.ts packages/pipeline/src/asset-producer.test.ts packages/pipeline/src/image-smoke.test.ts` để kiểm adapter, producer và CLI ngoại tuyến.
Chạy `pnpm exec tsc --noEmit -p packages/pipeline/tsconfig.json` để kiểm kiểu cho gói pipeline.
Chạy `pnpm exec eslint packages/pipeline/src/image-cloudflare.ts packages/pipeline/src/image-cloudflare.test.ts packages/pipeline/src/asset-producer.ts packages/pipeline/src/asset-producer.test.ts packages/pipeline/src/image-smoke.ts packages/pipeline/src/image-smoke.test.ts --max-warnings 0` để kiểm lint cho các file của ticket.
Bằng chứng API thật chỉ có khi artifact của workflow `Asset Smoke` chứa báo cáo với hai lần gọi thành công và cổng `checkVisualContract` đạt.
