# Kế hoạch v0.4: lượt tự chạy trong một job

Ngày: 2026-12-14. Trạng thái: đã duyệt ngày 2026-12-14 theo spec #133 và [lộ trình](../../roadmap.md); xong ngày 2026-12-14, xem [tổng kết](review.md).

## Đọc nhanh

- v0.4 dựng khung lượt mà mọi phiên bản sau trong [lộ trình](../../roadmap.md) chỉ thêm vào: một ý tưởng chạy trọn trong một job GitHub Actions tới bản chơi thử.
- Kiến trúc theo pipeline của Tencent Game-Creation-Agents: code điều phối giữ trạng thái và gọi từng vai một lần, verify là bằng chứng duy nhất, Critic chấm và lỗi được gửi về đúng vai ([ADR-011](../../decisions/adr-011-one-job-pipeline.md)).
- Spec đầy đủ, user story và quyết định test nằm ở issue [#133](https://github.com/Park-Hip/fanplay-studio/issues/133).
- Người vận hành chỉ chạm hai lần: mở issue ý tưởng và chơi thử ([ADR-008](../../decisions/adr-008-two-touches-ai-reviewer.md)).
- Game vẫn vẽ bằng code, vì sinh hình thuộc v0.5; chất lượng game chưa phải tiêu chí, chỉ cần qua các cổng CI hiện có.
- Thuật ngữ theo [GLOSSARY](../../GLOSSARY.md).

## Xong khi

1. Một ý tưởng mới, mở sau khi lượt của #121 đã ra bản chơi thử, tự chạy từ issue `idea` tới link chơi thử mà không ai đụng tay.
   #121 là lượt chạy thử để gỡ lỗi nên không tính.
2. Mọi lượt kết thúc bằng đúng một comment kết lượt trên issue ý tưởng: link bản chơi thử, hoặc giai đoạn dừng, lý do, vai chịu trách nhiệm và link lần chạy.
3. Mỗi lỗi gặp trên đường được ghi vào `review.md`, gồm nguyên nhân và đã sửa hay để lại.

Hạn 2026-12-16 là hạn tối đa: việc chưa xong chuyển sang v0.5 và ghi trong `review.md`.

## Luồng

```
issue `idea` -> 1 job GitHub Actions
  Preflight thử thật từng token và dịch vụ lượt cần, không tạo gì; hỏng thì dừng trước mọi lần gọi agent
  Plan      Planner viết BRIEF và chọn slug; ý tưởng ngoài phạm vi thì dừng
  Scaffold  pnpm factory new <slug>; commit dựng khung là gốc của nhánh game/<slug>
  Build     Builder làm game theo BRIEF, tự chạy verify --fast
  Verify    pnpm factory verify <slug> đầy đủ; hỏng thì lỗi về Builder
  Critique  Critic chấm BRIEF, ảnh ba khung và kết quả verify; gắn mỗi lỗi cho Planner hoặc Builder
  Repair    gửi lỗi về đúng vai, tối đa 2 vòng, mỗi vòng quay lại Verify và Critique
  Deliver   verify lại trên commit cuối; PR issue/<n>-<slug> vào game/<slug> với auto-merge;
            đăng bản chơi thử lên GitHub Pages; comment kết lượt vào issue ý tưởng
PR -> CI check + policy -> Reviewer approve -> auto-merge -> Reviewer đóng issue ý tưởng
```

Trạng thái của lượt nằm trong job và trong kết quả lượt dạng JSON tải lên làm artifact; GitHub chỉ giữ issue, PR và comment kết lượt.
Nhánh `game/<slug>` được tạo ở commit dựng khung, nên PR của lượt chỉ chạm `games/<slug>/`.
Nhờ vậy PR không mang `pnpm-lock.yaml`, file mà CODEOWNERS giao cho người, và Reviewer bot đủ quyền approve.
GitHub chỉ hiểu `Closes #n` khi gộp vào nhánh mặc định, nên job `close-issue` trong workflow Reviewer đóng issue ý tưởng sau khi PR gộp.
Người vận hành merge PR phát hành vào `main` khi thấy game đáng giữ, và lần merge này không tính là một lần chạm.

## Khi hỏng

- Verify hỏng hoặc Critic yêu cầu sửa: lỗi về đúng vai, tối đa 2 vòng sửa.
- Hết 2 vòng mà vẫn hỏng: lượt dừng và comment kết lượt nêu các lỗi còn lại.
- Preflight thấy token hỏng hay thiếu quyền: lượt dừng trong vài giây, comment kết lượt nêu từng token hỏng.
- Agent hết giờ, phiếu Critic sai hợp đồng hoặc một bước hạ tầng lỗi: lượt dừng như lỗi hạ tầng, không tính là lỗi game.
- Trần mỗi lần gọi agent: 20 phút cho Planner, 60 phút cho Builder, 10 phút cho Critic; cả job tối đa 300 phút.

## Ai làm gì

| Vai            | Chạy khi                                             | Model                                        |
| -------------- | ---------------------------------------------------- | -------------------------------------------- |
| Planner        | Giai đoạn Plan, và Repair khi có lỗi gắn cho Planner | `claude-opus-5-5` qua Claude Code CLI        |
| Builder        | Giai đoạn Build và Repair                            | Command Code                                 |
| Critic         | Giai đoạn Critique, sau khi verify PASS              | `claude-sonnet-5-5` qua Claude Code CLI      |
| Reviewer       | CI xong trên PR của lượt                             | `claude-sonnet-5-5` qua `claude-code-action` |
| Code điều phối | Cả lượt                                              | Không dùng model                             |

Planner, Critic và Reviewer dùng token thuê bao Claude của người vận hành; Builder dùng `COMMAND_CODE_API_KEY`.
Reviewer đăng review bằng PAT classic của `parkhip-bot-junior` (`REVIEWER_GH_TOKEN`, scope `public_repo`): PAT fine-grained không ghi được vào repo mà chủ token chỉ là collaborator.
Cổng cứng giữ nguyên: CI `check`, `policy`, ruleset và CODEOWNERS theo [AGENTS.md](../../../AGENTS.md).

## Cách làm trong vòng

- Code điều phối mở rộng máy trạng thái `blueprint` hiện có và được kiểm bằng executor giả trước khi chạy thật.
- Workflow lượt có nút chạy tay (`workflow_dispatch`) chạy đúng nhánh được chọn, nên mỗi bản sửa factory được thử bằng một lượt thật trên nhánh PR trước khi merge.
- `templates/game-shell/`, `packages/` và luật của `verify` chỉ được sửa khi một lỗi của lượt bắt buộc phải sửa ở đó.
- Nghiên cứu GCA chạy song song như một spike có hạn giờ; kết quả dùng để chỉnh prompt của Planner và Critic.

## Phạm vi game

Planner giữ mọi ý tưởng trong khung này:

- Chỉ game theo lượt, một cơ chế, một thao tác chính bằng chạm và chuột, mỗi ván 30-120 giây.
- Tối thiểu 3 màn hoặc vô tận khó dần, có điểm cao và nút chơi lại một chạm.
- Ý tưởng lớn hơn thì Planner tự cắt và ghi phần đã cắt trong BRIEF.
- Ngoài các cổng hiện có, mỗi game có test tự động chơi qua màn 1 đến 3 bằng đường chơi thật.

## Tiến độ

| Việc                                                                           | Trạng thái           |
| ------------------------------------------------------------------------------ | -------------------- |
| Planner viết BRIEF, đã chạy thật với #121 ở luồng cũ                           | Xong                 |
| Test tự chơi qua màn 1 đến 3                                                   | Xong                 |
| Máy trạng thái lượt với executor giả (PR #134)                                 | Xong                 |
| Prompt Critic và hợp đồng phiếu chấm (PR #134)                                 | Xong                 |
| Workflow lượt một job; gỡ Planner, Blueprint, Chain (PR #134)                  | Xong                 |
| Đăng bản chơi thử lên GitHub Pages và comment kết lượt (PR #134)               | Xong                 |
| Bật GitHub Pages với nguồn là nhánh `gh-pages`                                 | Xong                 |
| #121 tới bản chơi thử: lượt thứ 3, PR #136 tự gộp sau khi sửa PAT của Reviewer | Xong                 |
| Sửa lỗi của ba lượt #121; tự đóng issue ý tưởng (PR #135)                      | Xong                 |
| Preflight; nhánh ngoài phạm vi chạy thật với issue thử #137 (PR #138)          | Xong                 |
| Một ý tưởng mới chạy hết mà không ai đụng tay: #139, PR #140                   | Xong                 |
| Cập nhật `factory.md`, `AGENTS.md`, `bots/`, `skills/` theo luồng mới          | Chuyển sang vòng sau |
| [`review.md`](review.md)                                                       | Xong                 |

## Vòng sau

Các phiên bản sau nằm trong [lộ trình](../../roadmap.md): v0.5 thêm giai đoạn Asset sinh hình, v0.6 thêm verify và chấm theo ảnh concept, v0.7 thêm vòng trả lại và cửa chat trên MausBot.

## Ngoài phạm vi

Sinh hình; Chief of Staff trên MausBot; trả lại bằng nhãn `revise`; MCP server, stack Python và verify bằng video; gộp Critic với Reviewer; chạy nhiều lượt song song; tự merge vào `main`; Developer Portal.

## Rủi ro chấp nhận

- BRIEF sai hướng chỉ lộ ra khi chơi thử ([ADR-008](../../decisions/adr-008-two-touches-ai-reviewer.md)).
- Critic và Reviewer có thể bỏ sót lỗi mà CI không bắt.
- Một lượt dài có thể chạm giới hạn của token thuê bao Claude.
- Nội dung issue và comment là dữ liệu không tin cậy; chỉ người có quyền ghi mới gắn được nhãn `idea`.
- Repo public nên bản chơi thử trên GitHub Pages ai cũng xem được; mã nguồn vốn đã public nên không lộ thêm.
