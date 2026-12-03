# Mục 1: Thang tự động hoá cho Fanplay Studio

Ngày: 2026-12-02.
Ký hiệu: [KC] = đã kiểm chứng tận nguồn gốc; [CKC] = chưa kiểm chứng; [ĐX] = đề xuất của bài này, không có nguồn, cần hiệu chỉnh bằng số liệu thật.

## Ý chính từ nguồn

- Anthropic: chọn giải pháp đơn giản nhất; workflow (đường đi định sẵn) cho việc rõ ràng, agent tự quyết khi cần linh hoạt, luôn có checkpoint và điều kiện dừng [KC].
- Toyota: jidoka là máy tự dừng hoặc người kéo dây khi có bất thường; phải làm trơn tru bằng tay trước rồi mới thay bằng máy [KC].
- Google MLOps: level 0 thủ công; level 1 tự động pipeline kèm bước kiểm tra; level 2 tự động CI/CD cho chính pipeline [KC].
- Google SRE: tự động hoá tốt làm người mất tay nghề, đến khi nó hỏng thì không ai vận hành nổi [KC].
- Dan Slimmon: "do-nothing script" in từng bước cho người làm, rồi thay dần từng bước bằng code [KC].
- Feng và cộng sự: 5 vai người là operator, collaborator, consultant, approver, observer; approver chỉ xử lý blocker và ký việc hệ trọng [KC].
- Dan Shapiro: gần như mọi người dừng ở level 3 (người thành reviewer diff); level 5 là "dark factory" [KC].
- Anthropic đo Claude Code: người dùng lâu bật auto-approve nhiều hơn (khoảng 20% lên hơn 40% phiên) nhưng ngắt cũng nhiều hơn; nội bộ, can thiệp mỗi phiên giảm từ 5,4 xuống 3,3 khi tỉ lệ thành công tăng gấp đôi [KC].
- Anthropic về eval: bắt đầu với 20-50 task từ lỗi thật; eval đạt cao thì "tốt nghiệp" thành bộ regression [KC].
- Hamel Husain: ghi chú tự do ít nhất 30 trace (open coding), rồi gom thành taxonomy lỗi và đếm (axial coding) [KC].
- Lauren Tan: không thể chạy nhiều agent khi chưa tin đầu ra của một agent [CKC, chỉ qua bài tóm tắt và video đăng lại].

## (a) Thang L0-L4

Nguyên tắc chung [ĐX]: mỗi bậc thêm đúng một loại quyền cho agent; việc không đảo ngược được (luật cứng 5 trong AGENTS.md) luôn là cổng của người ở mọi bậc.

### L0: Người tự điều phối (tương ứng MLOps level 0, Feng operator/collaborator)

- Người: mở từng phiên Claude Code, giao từng bước, đọc mọi diff, tự chạy `pnpm factory verify`, ghi mọi lần can thiệp.
- Agent: làm một bước được giao trong một worktree, dừng khi xong hoặc khi BLOCKED.
- Lên L1 khi: xong 1 game tới PASS có nhật ký đầy đủ; có ít nhất 30 mục nhật ký đã gom nhóm; mỗi bước lặp lại đã viết thành skill dạng do-nothing (checklist người làm theo được) [ĐX].
- Lùi: đây là sàn; mỗi quý chạy lại 1 game ở L0 để giữ tay nghề và đo trôi (theo cảnh báo của SRE) [ĐX].

### L1: Skill có kịch bản, người chuyển bước

- Người: gọi lần lượt từng skill (new-game, build, verify, review), duyệt kết quả trước khi sang bước sau.
- Agent: chạy trọn một skill, tự verify, bàn giao đúng mẫu.
- Đây là "workflow" theo nghĩa Anthropic: đường đi do người định sẵn.
- Lên L2 khi [ĐX]: 3 game liên tiếp; can thiệp mỗi game giảm ít nhất 50% so với L0; 0 lỗi lọt (lỗi người thấy sau khi verify PASS) trong 2 game gần nhất; mọi loại can thiệp xuất hiện từ 2 lần đã có khoá (luật, skill hoặc eval); bộ eval skill có ít nhất 20 task từ lỗi thật và đang pass.
- Lùi về L0 cho bước nào có lỗi lọt mà chưa giải thích được nguyên nhân.

### L2: Pipeline tự chuyển bước, người giữ cổng (MLOps level 1)

- Người: duyệt BRIEF ở đầu và duyệt bản PASS trước khi `package`; ngoài ra chỉ xử lý BLOCKED.
- Agent: Chief, Producer, Builder, Reviewer tự bàn giao cho nhau; Reviewer verify lại trên đúng SHA ở worktree khác.
- Lên L3 khi [ĐX]: 5 game liên tiếp 0 lỗi lọt; verdict của Reviewer khớp đánh giá của người ít nhất 90%; tỉ lệ PASS lần đầu và thời gian người mỗi game ổn định qua 3 game; mọi BLOCKED đều chính đáng (agent không dừng thừa, không cố vượt).
- Lùi về L1 khi: một lỗi lọt; agent cố sửa file contract, nới giới hạn hoặc thêm `eslint-disable`; eval skill tụt.

### L3: Người là approver (MLOps level 2, Feng approver)

- Người: chỉ xử lý blocker và ký duyệt phát hành; mọi thay đổi skill, charter, template đi qua cổng eval tự động trước khi dùng.
- Agent: nhận brief từ hàng đợi, làm tới gói ZIP đã PASS; tự đề xuất sửa skill khi gặp lỗi lặp lại, nhưng sửa chỉ vào khi eval pass.
- Lên L4 khi [ĐX]: 10 game liên tiếp với trung bình tối đa 1 can thiệp mỗi game, và can thiệp còn lại chỉ thuộc loại "phê duyệt bắt buộc"; bộ regression chạy định kỳ ổn định qua ít nhất một lần đổi model hoặc engine.
- Lùi về L2 khi: một lỗi lọt; đổi model/engine mà eval tụt; tỉ lệ BLOCKED tăng gấp đôi so với trung bình.

### L4: Factory tự chạy, người quan sát và giữ dây andon

- Người: xem bảng theo dõi, kiểm mẫu ngẫu nhiên (ví dụ 1 trên 5 game duyệt tay toàn bộ), ký phát hành, kéo dây dừng.
- Agent: chạy liên tục, tự dừng dây chuyền khi gặp bất thường (verify FAIL lặp, vượt số vòng tối đa, thử vi phạm luật).
- Khác Feng observer ở chỗ người vẫn giữ cổng phát hành, vì luật cứng 5 của repo.
- Lùi về L3 khi: kiểm mẫu phát hiện lỗi lọt; một sự cố nghiêm trọng (nội dung không hợp 13+, vi phạm chứng nhận Playables) thì dừng toàn bộ và về L1 cho tới khi có khoá.

Luật jidoka chung [ĐX]: lỗi lọt là "kéo dây"; không chạy game tiếp ở bậc cũ cho tới khi loại lỗi đó có khoá và có eval tái hiện nó.

## (b) Nhật ký can thiệp

### Mẫu một mục

```
ID: INT-<game>-<số>            Thời điểm: <giờ>      Bậc: L0
Game / commit: <slug> @ <sha>  Bước / skill: <vd. build>
Ai khởi xướng: người ngắt | agent hỏi | người phát hiện sau PASS
Agent đã làm: <1 dòng>
Người đã làm: <1 dòng>         Tốn: <phút>
Verify có bắt được không: có | không (lỗi lọt) | chưa chạy
Ghi chú tự do (open code): <viết ngay, chưa phân loại>
Loại (axial, điền sau): <mã bên dưới>   Lần thứ: <n>
Khoá: luật/lint | contract/verify | eval | skill | charter | giữ làm cổng | chưa
Link sửa: <PR hoặc commit>
```

### Phân loại khởi đầu

Bộ mã dựa trên lý do dừng/ngắt mà Anthropic đo được, cộng thêm loại riêng của factory [ĐX]; sau 30 mục đầu thì gom lại theo dữ liệu thật.

| Mã    | Loại                               | Khoá ưu tiên                                                      |
| ----- | ---------------------------------- | ----------------------------------------------------------------- |
| LOT   | Sai mà verify không bắt (lỗi lọt)  | Thêm kiểm tra vào readiness/e2e/lint, kèm eval tái hiện           |
| LUAT  | Vi phạm hoặc cố lách luật cứng     | Chặn cứng trong lint/CI/hook                                      |
| NGU   | Thiếu ngữ cảnh, brief mơ hồ        | Sửa mẫu BRIEF, skill của Producer                                 |
| SAI   | Sai kỹ thuật, verify đã bắt        | Thường chỉ ghi nhận; lặp thì thêm gợi ý vào skill                 |
| HUONG | Chọn hướng, thẩm mỹ, cảm giác game | Quyết định của người; ghi vào guide; về sau eval chấm theo rubric |
| KET   | Lặp, kẹt, chậm                     | Điều kiện dừng, tách bước trong skill                             |
| MOI   | Thiếu quyền, công cụ, môi trường   | Skill cài đặt, tooling                                            |
| DUYET | Phê duyệt việc không đảo ngược     | Giữ nguyên làm cổng, không tự động hoá                            |
| TAY   | Người tự làm vì nhanh hơn          | Ứng viên skill mới                                                |

### Cách biến nhật ký thành skill, luật, eval

1. Ghi tự do trước, phân loại sau; đọc ít nhất 30 mục rồi mới chốt taxonomy (theo Hamel).
2. Đếm theo loại, xếp Pareto; xử lý loại tốn nhiều phút người nhất trước.
3. Chọn khoá theo thứ tự mạnh tới yếu: chặn cứng bằng công cụ (poka-yoke), rồi eval, rồi bước trong skill, cuối cùng mới là câu chữ trong charter (khớp ý "luật nằm trong công cụ" đã có trong repo).
4. Mỗi lỗi LOT hoặc LUAT, dù chỉ một lần, thành một task eval: đầu vào là brief và commit trước lỗi, chấm bằng verify hoặc kiểm tra xác định; loại khác thành eval khi lặp từ 2 lần [ĐX].
5. Mỗi quy trình lặp lại viết trước dạng do-nothing (người làm theo từng bước), sau đó thay từng bước bằng agent khi bước đó không còn can thiệp.
6. Eval năng lực pass ổn định thì chuyển vào bộ regression chạy mỗi lần sửa skill hoặc đổi model.

## (c) Nguồn

- Anthropic, Building effective agents: https://www.anthropic.com/research/building-effective-agents [KC]
- Anthropic, Measuring AI agent autonomy in practice (2026-02): https://www.anthropic.com/research/measuring-agent-autonomy [KC]
- Anthropic, Demystifying evals for AI agents (2026-01): https://www.anthropic.com/engineering/demystifying-evals-for-ai-agents [KC]
- Google Cloud, MLOps: Continuous delivery and automation pipelines in ML: https://cloud.google.com/architecture/mlops-continuous-delivery-and-automation-pipelines-in-machine-learning [KC]
- Google SRE Book, The Evolution of Automation at Google: https://sre.google/sre-book/automation-at-google/ [KC]
- Toyota, Toyota Production System: https://global.toyota/en/company/vision-and-philosophy/production-system/ [KC]
- Feng, McDonald, Zhang, Levels of Autonomy for AI Agents: https://arxiv.org/abs/2506.12469 [KC]
- Dan Shapiro, The Five Levels: https://www.danshapiro.com/blog/2026/01/the-five-levels-from-spicy-autocomplete-to-the-software-factory/ [KC]
- Dan Slimmon, Do-nothing scripting: https://blog.danslimmon.com/2019/07/15/do-nothing-scripting-the-key-to-gradual-automation/ [KC]
- Hamel Husain, Error analysis FAQ: https://hamel.dev/blog/posts/evals-faq/why-is-error-analysis-so-important-in-llm-evals-and-how-is-it-performed.html [KC]
- Lauren Tan, ghi chú workshop (bài thứ cấp): https://yepsoso.com/blog/lauren-tan-grokbot-agent-trust [CKC]
