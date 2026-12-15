# Hợp đồng hình ảnh GCA: kế hoạch hình ảnh và manifest tài nguyên

Tài liệu này mô tả hợp đồng phiên bản 1 cho kế hoạch hình ảnh của một màn chơi chính và manifest tài nguyên ảnh đi kèm.
Hợp đồng nằm trong mã tại `packages/pipeline/src/visual-contract.ts`, còn bộ dựng dữ liệu mẫu thật nằm tại `packages/pipeline/src/visual-fixture.ts`.
Hợp đồng chỉ hỗ trợ một ảnh mẫu và PNG tĩnh trong phiên bản này.
Tài liệu này không chọn nhà cung cấp tạo ảnh và không mô tả cách dựng ảnh trong sản xuất, vì lựa chọn đó vẫn chờ thử thật ở ticket tạo ảnh.

## Phạm vi và người ghi

Kế hoạch hình ảnh nằm ở `design/visual-plan.json` trong thư mục game và do design-agent ghi.
Manifest tài nguyên nằm ở `public/generated/manifest.json` trong thư mục game và do pipeline ghi sau khi tạo file ảnh.
Design-agent chỉ viết kế hoạch hình ảnh trong hợp đồng này.
Thư mục `art/` do pipeline sở hữu và chứa ảnh mẫu cùng vùng cắt tham chiếu.
Thư mục `public/generated/` do pipeline sở hữu và chứa PNG runtime cùng manifest.
Vite đóng gói thư mục `public/` thành bản build nên runtime nạp tài nguyên bằng URL tương đối `generated/<id>.png`.
Đường dẫn trong game là `public/generated/<id>.png` và đường dẫn đó cũng là nơi cổng kiểm đọc file thật.
Mỗi artifact vẫn có một người ghi như luật chung của repo.
Ticket hợp đồng này chưa nối hợp đồng vào `spec.ts` hay `pipeline.ts`, nên worker tích hợp sẽ quyết định điểm gọi của cổng kiểm trong lượt làm game.

## Kế hoạch hình ảnh

Kế hoạch là một đối tượng JSON có `schemaVersion: 1`.
Trường `sample` ghi ảnh mẫu với `id` ổn định, `path` tương đối, `width` và `height` của ảnh mẫu, và `prompt` dùng để tạo ảnh mẫu.
Đường dẫn ảnh mẫu chỉ được nằm trong thư mục `art/`.
Mỗi tài nguyên trong `assets` ghi `id` ổn định, `role` là vai trò của tài nguyên trong game, `appearsIn` là nơi tài nguyên xuất hiện trong màn chơi chính, `required` cho biết tài nguyên có bắt buộc hay không, và `referenceRegion` là vùng tham chiếu trong ảnh mẫu.
`id` của ảnh mẫu và mọi tài nguyên dùng chung một không gian định danh nên không được trùng nhau.
Kế hoạch phải có ít nhất một tài nguyên.
Kế hoạch phải có ít nhất một tài nguyên với `"required": true`.

Ví dụ nhỏ đúng hợp đồng:

```json
{
  "schemaVersion": 1,
  "sample": {
    "id": "main-level",
    "path": "art/reference/main.png",
    "width": 16,
    "height": 12,
    "prompt": "Flat 2D puzzle level: pipes on the left, a sprout on the right."
  },
  "assets": [
    {
      "id": "pipe-source",
      "role": "pipe source the player rotates",
      "appearsIn": "main level, left third of the board",
      "required": true,
      "referenceRegion": { "x": 0.25, "y": 0.25, "width": 0.5, "height": 0.5 }
    }
  ]
}
```

## Vùng tham chiếu chuẩn hóa

`referenceRegion` là một hộp chuẩn hóa theo ảnh mẫu với gốc ở góc trên bên trái.
Bốn số `x`, `y`, `width` và `height` đều nằm trong khoảng từ 0 đến 1.
Chiều rộng và chiều cao phải lớn hơn 0.
Tổng `x + width` không được vượt quá 1 và tổng `y + height` không được vượt quá 1.
Vùng tham chiếu chỉ nói tài nguyên lấy hình từ đâu trong ảnh mẫu.
Vùng tham chiếu không phải là kích thước hiển thị hay vị trí trong game.
Hàm `cropRegionToPixels(region, sampleWidth, sampleHeight)` đổi vùng chuẩn hóa sang pixel bằng cách làm tròn cạnh trái và cạnh trên xuống, cạnh phải và cạnh dưới lên, rồi kẹp trong ảnh mẫu.
Hàm này trả về `undefined` khi vùng nằm ngoài ảnh mẫu hoặc kích thước ảnh mẫu không hợp lệ.

## Manifest tài nguyên

Manifest là một đối tượng JSON có `schemaVersion: 1` và `planDigest`.
Hàm `computeVisualPlanDigest(plan)` tính SHA-256 ổn định từ hợp đồng kế hoạch đã chuẩn hóa.
Hàm chuẩn hóa sắp xếp tài nguyên theo `id` và chọn trường theo thứ tự cố định.
Digest bao phủ `prompt`, `role`, `appearsIn`, `required` và `referenceRegion` của từng tài nguyên.
Digest cũng bao phủ định danh, đường dẫn và kích thước của ảnh mẫu.
Đổi bất kỳ trường nào trong kế hoạch đều làm digest đổi.
Cổng kiểm từ chối manifest cũ khi `planDigest` không khớp kế hoạch hiện tại, dù ảnh và hash của ảnh không đổi.
Trường `sample` ghi `id`, `path`, `width`, `height` và `sha256` của ảnh mẫu đã tạo thật.
Mỗi tài nguyên trong `assets` ghi `id`, `path`, `width`, `height` và `sha256` đo từ file PNG thật.
Đường dẫn PNG runtime của mỗi tài nguyên phải đúng dạng `public/generated/<id>.png` với `<id>` là `id` của tài nguyên đó.
Mỗi tài nguyên cũng ghi `source` gồm `sampleId`, `sampleSha256` và `referenceRegion`.
Trường `source.referenceRegion` phải bằng đúng vùng trong kế hoạch.
Trường `source.sampleSha256` phải bằng đúng hash của ảnh mẫu trong manifest.
Manifest phải chứa mọi tài nguyên bắt buộc trong kế hoạch.
Manifest không được chứa tài nguyên ngoài kế hoạch.
Tài nguyên không bắt buộc có thể vắng mặt trong manifest.
Cổng kiểm từ chối đường dẫn trùng giữa các đầu ra của hợp đồng.
Cổng kiểm cũng từ chối đường dẫn ảnh đè lên file kế hoạch hoặc file manifest.

Ví dụ nhỏ đúng hợp đồng:

```json
{
  "schemaVersion": 1,
  "planDigest": "64 ký tự hex thường",
  "sample": {
    "id": "main-level",
    "path": "art/reference/main.png",
    "width": 16,
    "height": 12,
    "sha256": "64 ký tự hex thường"
  },
  "assets": [
    {
      "id": "pipe-source",
      "path": "public/generated/pipe-source.png",
      "width": 8,
      "height": 6,
      "sha256": "64 ký tự hex thường",
      "source": {
        "sampleId": "main-level",
        "sampleSha256": "64 ký tự hex thường",
        "referenceRegion": { "x": 0.25, "y": 0.25, "width": 0.5, "height": 0.5 }
      }
    }
  ]
}
```

## Đường dẫn an toàn

Mọi đường dẫn trong kế hoạch và manifest phải là đường dẫn tương đối tính từ thư mục game.
Đường dẫn phải dùng dấu gạch chéo về phía trước và kết thúc bằng `.png`.
Đường dẫn không được chứa đoạn `..` hay `.`.
Đường dẫn không được chứa đoạn rỗng do dấu gạch chéo thừa.
Đường dẫn tuyệt đối, đường dẫn ổ đĩa, URL, mã hóa phần trăm, query và fragment đều bị chặn.
Hàm `pngPathProblem(value)` trả về lý do một đường dẫn không an toàn, hoặc `undefined` khi đường dẫn an toàn.
Đường dẫn ảnh mẫu phải nằm trong `art/`.
Đường dẫn PNG runtime phải đúng `public/generated/<id>.png`.
Cổng kiểm còn tự giải đường dẫn trên đĩa và từ chối thành phần symlink hoặc đích thoát khỏi thư mục game.
Hash SHA-256 phải là 64 ký tự hex thường.

## API kiểm tra

Hàm `validateVisualPlan(raw)` kiểm cấu trúc của một kế hoạch đã đọc vào bộ nhớ.
Hàm `validateVisualManifest(raw)` kiểm cấu trúc của một manifest đã đọc vào bộ nhớ.
Cả hai hàm trả về `{ plan, problems }` hoặc `{ manifest, problems }` theo mẫu của `validateSpec`.
Hàm chỉ trả đối tượng đã gõ kiểu khi mọi kiểm cấu trúc đều đạt.
Hàm `computeVisualPlanDigest(plan)` tính digest ổn định của một kế hoạch đã chuẩn hóa.
Hàm `checkVisualContract(gameDir)` là cổng bất đồng bộ đọc thư mục game thật.
Hàm `readPngDimensions(bytes)` giải mã toàn bộ PNG bằng sharp và trả kích thước thật.
Hàm `readPngDimensions` trả về `undefined` khi bytes không phải PNG hoặc khi giải mã thất bại.
File chỉ có chữ ký PNG và chunk IHDR không qua được hàm này.
File bị cắt ngắn cũng không qua được hàm này.
Hàm `cropRegionToPixels(region, sampleWidth, sampleHeight)` đổi vùng chuẩn hóa sang pixel như đã mô tả ở trên.

`checkVisualContract` trả về `{ present, problems, plan, manifest }`.
Kết quả `present: false` kèm `problems: []` nghĩa là game không có cả hai file hợp đồng.
Trường hợp đó là game cũ và tiếp tục được kiểm như trước.
Game có đúng một trong hai file là game chưa hoàn thiện và cổng kiểm báo lỗi.
Game có đủ hai file sẽ được kiểm cấu trúc, kiểm buộc giữa kế hoạch và manifest, rồi đo file thật.
Bước đo file thật đọc từng PNG được khai báo và giải mã toàn bộ pixel bằng sharp.
Bước đo file thật so kích thước giải mã được với manifest.
Bước đo file thật cũng tính SHA-256 trên từng file và so với manifest.
Lỗi giải mã được báo thành vấn đề của cổng kiểm chứ không ném ra ngoài.
Cổng kiểm chặn id trùng, đường dẫn không an toàn, vùng cắt ngoài ảnh mẫu, file thiếu, sai kích thước, sai hash và file không giải mã được.
Nhờ giải mã toàn bộ nên PNG giả có header hợp lệ và hash khớp vẫn bị chặn khi dữ liệu ảnh hỏng hoặc file bị cắt.

## Bộ fixture thật

Hàm `createVisualFixture(dir)` dựng một bộ dữ liệu hợp lệ vào thư mục đích một cách bất đồng bộ.
Bộ fixture tạo ảnh mẫu 16x12 tại `art/reference/main.png` bằng sharp từ raw pixels.
Bộ fixture cắt vùng `pipe-source` trong ảnh mẫu thành PNG 8x6 tại `public/generated/pipe-source.png` bằng sharp.
Bộ fixture ghi kế hoạch tại `design/visual-plan.json` và manifest tại `public/generated/manifest.json`.
Kích thước và hash trong manifest được đo từ chính các byte đã ghi.
`planDigest` trong manifest được tính từ kế hoạch của bộ fixture bằng `computeVisualPlanDigest`.
Test chạy bộ dựng này vào thư mục tạm rồi kiểm bằng `checkVisualContract`.
Bộ fixture dùng sharp có sẵn trong dependencies của gói pipeline.
Bộ fixture không tự viết bộ ghi hay bộ giải mã PNG.

## Cách ba worker sau dùng hợp đồng

Design-agent ghi kế hoạch hình ảnh với id ổn định, prompt của ảnh mẫu, vùng tham chiếu chuẩn hóa, vai trò, nơi xuất hiện và cờ bắt buộc của từng tài nguyên.
Design-agent chỉ viết file `design/visual-plan.json` trong hợp đồng này.
Design-agent không tự ghi hash hay kích thước đo của file chưa tồn tại.
Worker tạo ảnh đọc `prompt` và từng `referenceRegion`, tạo ảnh mẫu trong `art/`, rồi tạo PNG runtime trong `public/generated/`.
Worker tạo ảnh ghi manifest với `planDigest`, đường dẫn tương đối an toàn, kích thước đo từ file thật, SHA-256 và `source` buộc đúng kế hoạch cùng ảnh mẫu.
Runtime nạp PNG runtime bằng URL tương đối `generated/<id>.png` vì Vite phục vụ thư mục `public/` ở gốc bản build.
Implement-agent và critic đọc tài nguyên theo `id` trong manifest thay vì tự đoán tên file.
Pipeline gọi `checkVisualContract` trước khi build để chặn sớm file thiếu và manifest sai lệch.
Mọi thay đổi làm vỡ dữ liệu cũ phải tăng `schemaVersion` của file liên quan.

## Điều học từ GCA

Mọi đường dẫn dưới đây trỏ tới mã GCA tại commit `ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824`.

| Điều học                                                                                                          | Nguồn upstream                                                                                                                                                                                   | Cách áp dụng ở Fanplay                                                                  |
| ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------- |
| `detect_layout` đo hộp chuẩn hóa ổn định trước, `ground_crop` mới đổi hộp đó thành ảnh cắt xác định               | [concept-art-guide.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/skills/game-pipeline/references/design/concept-art-guide.md) Step 4 | Kế hoạch ghi `referenceRegion` chuẩn hóa một lần và manifest buộc lại đúng vùng đó      |
| Bằng chứng cắt buộc hash của ảnh nguồn và của kết quả đo, ảnh đổi thì phải đo lại                                 | [concept-art-guide.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/skills/game-pipeline/references/design/concept-art-guide.md) Step 4 | `source.sampleSha256` và `planDigest` buộc tài nguyên vào đúng ảnh mẫu và đúng kế hoạch |
| Vùng cắt trong ảnh mẫu không phải kích thước hay vị trí hiển thị                                                  | [design-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/design-agent.md) Phase 2                                          | Tài liệu hợp đồng ghi rõ vùng tham chiếu chỉ là nguồn gốc hình ảnh                      |
| Manifest là hợp đồng chung có một người ghi bộ giảm riêng, worker không tự ghi manifest                           | [assets-agent.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/.claude/agents/assets-agent.md) mục 1 và 2                                       | Kế hoạch do design-agent ghi và manifest do pipeline ghi                                |
| Cổng tài nguyên chặn khóa trùng, đường dẫn không an toàn, thiếu `.png` và kích thước khai báo sai so với PNG thật | [assets.mjs](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/src/gca_mcp/runners/verify/gates/assets.mjs)                                  | `checkVisualContract` chặn đúng nhóm lỗi đó trên file thật                              |
| Kiểm đường dẫn còn soi symlink từng thành phần và realpath trong thư mục game                                     | [support.mjs](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/src/gca_mcp/runners/verify/gates/support.mjs) hàm `inspectRuntimeAssetPath`  | Cổng kiểm từ chối symlink và đích ngoài thư mục game                                    |
| Manifest được niêm phong lại bằng hash, kích thước đo và nguồn gốc sau khi đọc lại mọi PNG                        | [gca-mcp/README.md](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/README.md) mục `finalize_asset_manifest`                               | Manifest của Fanplay ghi kích thước đo, SHA-256 và `source`                             |
| Kích thước PNG chỉ được tin sau khi toàn bộ file qua kiểm chữ ký, chunk, CRC, zlib và scanline                    | [gate-io.mjs](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/src/gca_mcp/runners/verify/shared/gate-io.mjs) hàm `pngSize`                 | Fanplay giải mã toàn bộ pixel bằng sharp và biến lỗi giải mã thành vấn đề của cổng kiểm |

## Điều không áp dụng và lý do

Hợp đồng không mang tám vai của GCA vì ticket yêu cầu một hợp đồng nhỏ và chưa có nhu cầu phân vai đó ở Fanplay.
Hợp đồng không hỗ trợ nhiều màn hay nhiều ảnh mẫu vì phiên bản này chỉ chốt một màn chơi chính.
Hợp đồng không mang các hồ sơ chất lượng và quy tắc định cỡ của GCA như `targetWidth`, `maxBox` hay `baseSize` vì game Playables tự co giãn theo khung hình và bài học đó chưa cần ở bước hợp đồng.
Hợp đồng không dùng khóa texture của Phaser vì runtime Playables của Fanplay không nạp tài nguyên theo cách của GCA.
Hợp đồng không có animation, spritesheet, video hay matting vì ticket giới hạn phạm vi ở PNG tĩnh.
Hợp đồng không dùng `detect_layout` bằng mô hình thị giác vì ticket này không có nhà cung cấp ảnh và worker tạo ảnh sẽ quyết định cách đo vùng khi thử thật.
Tài liệu này không quyết định Cloudflare hay dựng ảnh tại chỗ vì lựa chọn nhà cung cấp vẫn đang chờ thử thật theo kế hoạch áp dụng.

## Kiểm thử

Chạy `pnpm exec vitest run packages/pipeline/src/visual-contract.test.ts` để kiểm hợp đồng và bộ fixture.
Chạy `pnpm exec tsc --noEmit -p packages/pipeline/tsconfig.json` để kiểm kiểu cho gói pipeline.
Chạy `pnpm exec eslint packages/pipeline/src/visual-contract.ts packages/pipeline/src/visual-fixture.ts packages/pipeline/src/visual-contract.test.ts --max-warnings 0` để kiểm lint cho các file của ticket.
