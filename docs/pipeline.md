# Pipeline ý tưởng tới bản chơi thử

Một lượt biến một ý tưởng thành game YouTube Playables chơi thử được.
Kiến trúc học từ [Tencent Game-Creation-Agents](https://github.com/Tencent/Game-Creation-Agents) (GCA, Apache-2.0), đã đọc tại commit `ac0f18b`.
Fanplay chép cách GCA chia vai, giữ một nguồn sự thật cho thiết kế, đặt cổng kiểm trong code và gắn bằng chứng với bản build.
Fanplay không chép code của GCA, vì GCA nhắm tới game Phaser tải qua CDN, cần API tạo ảnh và VLM riêng, còn Playables cấm gọi mạng và đòi SDK, song ngữ, ba khung hình.

Code và test trong [`packages/pipeline/src/`](../packages/pipeline/src/) là nguồn mô tả hành vi và hợp đồng hiện hành.
Tài liệu này phục vụ vận hành; tiến độ, quyết định đang triển khai và bằng chứng nghiệm thu nằm tại [PR #150](https://github.com/Park-Hip/fanplay-studio/pull/150) và các issue liên quan.

## Một lượt chạy thế nào

```mermaid
flowchart TD
    I[Ý tưởng: issue gắn nhãn idea hoặc file] --> S[Startup: chọn slug, chép template, ghi PROMPT.md]
    S --> D[design-agent: GAME_DESIGN.md + design/spec.json]
    D --> DG{Gate thiết kế và kế hoạch hình ảnh}
    DG -->|lỗi, còn lượt thử| D
    DG -->|đạt| A[Pipeline tạo ảnh mẫu]
    A --> CR[design-agent: chỉnh vùng cắt theo ảnh thật]
    CR --> AP[Pipeline kiểm kế hoạch, tạo PNG và manifest]
    AP --> M[implement-agent: src/ + e2e/]
    M --> V[Verify: lint, typecheck, build, readiness, E2E 3 khung, monkey]
    V --> VG{Verify đạt?}
    VG -->|lỗi hạ tầng| B[BLOCKED]
    VG -->|đạt| C[critic-agent: thiết kế, ảnh mẫu và ảnh runtime]
    VG -->|lỗi game| R
    C --> CG{Gate critic}
    CG -->|sẵn sàng| P[PASS: PR + bản chơi thử + comment]
    CG -->|lỗi chặn| R[Sửa theo chủ: lỗi thiết kế cho design, còn lại cho implement]
    R -->|tối đa 2 vòng| V
    R -->|hết vòng| F[FAIL: PR nháp + lỗi còn mở]
```

Người vận hành chạm hai lần: đưa ý tưởng (qua MausBot hoặc mở issue) và chơi thử rồi merge PR.

## Đối chiếu với GCA

| GCA                                              | Fanplay                                                                     | Vì sao                                                                                |
| ------------------------------------------------ | --------------------------------------------------------------------------- | ------------------------------------------------------------------------------------- |
| Skill `game-pipeline`: Claude điều phối bằng lời | Máy trạng thái trong `packages/pipeline/src/pipeline.ts`                    | Chạy headless trên Actions; code không bỏ bước. GCA cũng phải thêm hook để giữ thứ tự |
| 8 subagent trong `.claude/agents/`               | 3 agent: design, implement (OpenCode), critic (Claude Code)                 | Công cụ ảnh, scaffold và verify do pipeline đảm nhiệm, không thêm vai LLM             |
| `GAME_DESIGN.md` một người ghi                   | `GAME_DESIGN.md` + `design/spec.json`, chỉ design-agent ghi                 | Spec máy đọc để gate kiểm và để test chơi lời giải mà game không tự khai              |
| Level DSL `levels/*.json` của level-design-agent | `levels[]` trong `spec.json`, có `solution` cho từng màn                    | Một người ghi cho luật và màn; lời giải là bằng chứng màn thắng được                  |
| MCP server Python (tool + gate)                  | Module TypeScript gọi trực tiếp                                             | Một runtime (Node 24) cho cả game lẫn công cụ; không có server để giữ sống            |
| Hook `guard-agent-boundary`                      | `ownership.ts`: chụp trước, hoàn tác chỗ ghi sai phạm vi                    | Kiểm cái agent đã làm, bất kể dùng công cụ gì                                         |
| `run_verify_dag` + play-agent bằng VLM           | `verify.ts`: Playwright 3 khung, contract, playthrough, monkey              | Thao tác thật qua giao diện; không cần VLM để biết test qua hay trượt                 |
| Critic Doubao chấm ảnh và video                  | critic-agent (Sonnet 5.5) chấm ảnh, bị chặn đọc mã nguồn                    | Muse Ember miễn phí chấm sai ảnh ở lượt thử; critic cần mắt tốt hơn                   |
| Gate metadata `axis` / `agent`                   | `Issue.owner`: `design`, `implement`, `infra`                               | Giao sửa đúng người; lỗi hạ tầng dừng lượt thay vì phí một vòng sửa                   |
| `build_digest`, verify epoch, runtime identity   | `buildDigest` + `runId`; critic phải chép digest, chỉ trích ảnh của lượt đó | Bằng chứng cũ hay bịa không được tính                                                 |
| `gca.config.yaml`                                | `fanplay.config.json`                                                       | Ngưỡng nằm một chỗ, không nhúng trong prompt                                          |
| `max_iterations: 2`                              | `pipeline.maxRepairRounds: 2`                                               | Giống                                                                                 |
| `.playtest/` state, audit, evidence              | `.playtest/` state, audit, verify, critic, returns, logs                    | Giống; không commit, tải lên artifact của Actions                                     |

Ba điểm Fanplay chặt hơn GCA, rút từ [nghiên cứu nguồn GCA](https://github.com/Tencent/Game-Creation-Agents/blob/ac0f18b9e3a362f4171e2b7d48c3337a0bdcf824/gca-mcp/src/gca_mcp/runners/verify/play-agent.mjs):

- Tiêu chí không có bằng chứng tính là `chưa kiểm` và chặn lượt; GCA loại mục `UNVERIFIED` khỏi mẫu số accuracy.
- Đường thắng của từng màn đi bằng chạm thật từ đầu màn; GCA cho phép setup đặt trạng thái trước khi chơi.
- Tiêu chí `visual` chỉ đạt khi critic trích một ảnh có trong lượt verify.

## Thành phần

| File trong `packages/pipeline/src/` | Việc                                                                         |
| ----------------------------------- | ---------------------------------------------------------------------------- |
| `cli.ts`                            | `pnpm fanplay run / verify / new / comment / preflight`                      |
| `pipeline.ts`                       | Máy trạng thái của một lượt và vòng sửa theo chủ                             |
| `scaffold.ts`                       | Slug, chép template, `PROMPT.md`, `pnpm install`                             |
| `agents.ts`, `runtimes.ts`          | Gọi agent qua OpenCode hoặc Claude Code với môi trường sạch, đọc JSON trả về |
| `ownership.ts`                      | Ai được ghi gì, danh sách file khóa, hoàn tác chỗ ghi sai                    |
| `spec.ts`                           | Gate thiết kế: chín mục GDD, schema `spec.json`                              |
| `verify.ts`, `e2e-report.ts`        | Các bước kiểm, độ phủ tiêu chí, giữ ảnh bằng chứng có hash                   |
| `critic.ts`                         | Gate critic: đúng build, trích ảnh hợp lệ, điểm tối thiểu                    |
| `locked.ts`                         | So file khóa với template (cũng chạy trong CI)                               |
| `state.ts`                          | `.playtest/state.json` và `audit.jsonl`                                      |
| `deliver.ts`, `report.ts`           | Nhánh, PR vào `main`, bản chơi thử trên GitHub Pages, comment                |
| `preflight.ts`                      | Chứng minh credential trước khi tốn thời gian agent                          |

Mỗi agent chọn runtime và model trong `fanplay.config.json`; tài liệu agent đọc ở `.opencode/references/`.
design-agent và implement-agent chạy bằng OpenCode (`opencode run --standalone --agent <tên>`) với Muse Ember 1.1 miễn phí qua OpenRouter; file ở `.opencode/agents/` khai báo `steps` (số bước tối đa) và `permissions`: mặc định chặn mọi thứ, rồi chỉ mở đúng thư mục được ghi và lệnh `pnpm` cho implement-agent.
critic-agent chạy bằng Claude Code (`claude -p --agent critic-agent`) với Sonnet 5.5 trên thuê bao Claude, chỉ nạp cấu hình của repo; file ở `.claude/agents/`, quyền đường dẫn ở `CLAUDE_PERMISSIONS` trong `runtimes.ts` chặn đọc `src/` và `e2e/`, chỉ cho ghi vào `.playtest/returns/`.
Quyền chặn ngay lúc agent chạy; `ownership.ts` vẫn kiểm lại sau khi agent dừng.

## Một game sau một lượt

```
games/<slug>/
├── PROMPT.md               ý tưởng gốc, nguyên văn (pipeline)
├── GAME_DESIGN.md          GDD chín mục (design-agent)
├── design/spec.json        tiêu đề, màn và lời giải, tiêu chí nghiệm thu (design-agent)
├── src/, e2e/gameplay.spec.ts   game và test từng tiêu chí (implement-agent)
├── e2e/contract.spec.ts, e2e/playthrough.spec.ts, ...  file khóa, giống template
└── .playtest/              không commit
    ├── state.json, audit.jsonl
    ├── verify/report.json, verify/<run>/evidence/*.png, verify/<run>/playwright.json
    ├── critic/report.json
    └── returns/, logs/     JSON trả về và transcript của từng lần gọi agent
```

## Trên GitHub

- Workflow [`Idea`](../.github/workflows/idea.yml) chạy khi issue được gắn nhãn `idea`, hoặc chạy tay với số issue.
  Secrets cần: `OPENROUTER_API_KEY`, `CLAUDE_CODE_OAUTH_TOKEN`, GitHub App (`vars.APP_CLIENT_ID`, `secrets.APP_PRIVATE_KEY`).
- PASS: nhánh `idea/<n>-<slug>`, PR vào `main`, bản chơi thử ở `gh-pages/<slug>/`, comment trên issue.
  FAIL: PR nháp và danh sách lỗi còn mở. BLOCKED: comment lý do; không có PR nếu chưa có game.
- Workflow [`CI`](../.github/workflows/ci.yml) chạy lại mọi kiểm tra trên đúng commit của PR; đó là cổng merge.
- MausBot chỉ là cửa trước: mở issue có nhãn `idea` và chuyển comment cuối lượt về chat.

## Chưa có

Việc còn thiếu và thứ tự làm nằm ở [roadmap](roadmap.md).

- Game thời gian thực: playthrough chỉ chơi được lời giải là chuỗi chạm hữu hạn.
