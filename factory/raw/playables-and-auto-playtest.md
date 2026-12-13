# Lượt D: game nào sống được trên YouTube Playables, và máy chấm "chơi được" ra sao

Ngày: 2026-12-13. Trạng thái: Lượt nghiên cứu cho lượt grill v0.4 ngày 2026-12-13.

Câu hỏi: Q-001 (factory tự chạy) Trên YouTube Playables, thể loại và cỡ game nào đang có mặt và được chơi nhiều, và các hệ thống tự động làm game hiện nay tự đánh giá một game là "chơi được" bằng cách nào trước khi đưa người xem?
Quyết định mở khóa: [ADR-010](../decisions/adr-010-mausbot-front-door.md).
Hạn giờ: 1,5 giờ.
Điều kiện dừng: Đủ bằng chứng để người vận hành chọn giữa các phương án của lượt grill v0.4 ngày 2026-12-13.

## Tóm tắt cho người không làm game (5-10 câu)

YouTube Playables là tập hợp các game web nhỏ chơi ngay trong YouTube, không cần cài thêm gì [nguồn](https://blog.youtube/news-and-events/youtube-playables/).
Cửa vào chính thức hiện vẫn là early access, nghĩa là nhà làm game phải được YouTube chấp nhận trước chứ không phải ai cũng nộp là được lên ngay [nguồn](https://developers.google.com/youtube/gaming/playables).
Game muốn sống được phải nhẹ và nhanh, trong đó phần tải đầu phải dưới 30 MiB và chơi được trong khoảng 5 giây [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
Thể loại có nhiều game nhất hiện nay là Brain & Puzzle (đố trí tuệ), nhưng số lần khởi chạy lại tập trung mạnh ở Simulation, Action, Racing và Arcade [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
Các game được chơi nhiều nhất phần lớn là hypercasual, tức game chơi một tay hiểu ngay trong vài giây, và chủ yếu do studio di động lớn làm như Supersonic, SayGames, CrazyLabs, Voodoo [nguồn](https://playablesradar.com/blog/youtube-playables-games-list).
Không có một thước máy duy nhất để chấm "game chơi được", các hệ thống hiện nay xếp nhiều lớp kiểm khác nhau chồng lên nhau [nguồn](https://arxiv.org/abs/2507.09490).
Lớp đáng tin nhất là cho chương trình tự chơi thật để xem game có qua màn, có lỗi và có tự đi tiếp được hay không [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf).
Lớp nhìn ảnh chụp màn hình rồi chấm là rẻ và tiện, nhưng bằng chứng hiện tại cho thấy nó vẫn hay sai và chưa đo được cảm giác vui của người thật [nguồn](https://arxiv.org/abs/2505.18134).
Vì vậy luồng hợp lý cho Fanplay là máy tự chơi và tự lọc trước, còn một lần người xem thử lạnh vẫn nên giữ trước khi đưa bản chơi thử [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).

## Từng sản phẩm hoặc nguồn

### Phần 1 - YouTube Playables, tài liệu chính thức của Google

- YouTube định nghĩa Playables là game và trải nghiệm tương tác phát hành trên YouTube, chơi được qua ứng dụng và trang web của YouTube [nguồn](https://developers.google.com/youtube/gaming/playables).
- Trang nhà phát triển ghi rõ quyền truy cập lập trình viên đang ở giai đoạn early access [nguồn](https://developers.google.com/youtube/gaming/playables).
- Nhà làm game quan tâm phải điền Playables interest form để YouTube xét xem có được vào chương trình hay không [nguồn](https://developers.google.com/youtube/gaming/playables).
- Google ghi Playables đang có mặt ở hơn 100 quốc gia và vùng lãnh thổ [nguồn](https://developers.google.com/youtube/gaming/playables).
- Trang hỗ trợ người chơi liệt kê Việt Nam trong danh sách nước có Playables [nguồn](https://support.google.com/youtube/answer/14328604?hl=en).
- Playables hỗ trợ các engine xuất bản web dùng WebGL hoặc Canvas như Unity, Godot, Phaser, PixiJS, Cocos, Construct [nguồn](https://developers.google.com/youtube/gaming/playables).
- Phần game tải lúc đầu (initial bundle) bắt buộc dưới 30 MiB [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Phần game tải lúc đầu nên dưới 15 MiB theo mức SHOULD trong tài liệu [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Toàn bộ gói game bắt buộc dưới 250 MiB theo mặc định [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Mỗi file riêng lẻ bắt buộc dưới 30 MiB và nên dưới 512 KiB [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Dữ liệu lưu tiến trình phải dưới 3 MiB và nên dưới 500 KiB [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Game nên tải xong và cho người chơi tương tác trong dưới 5 giây [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Game không được vượt quá đỉnh bộ nhớ JavaScript heap 512 MB [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Tổng số file trong gói game tối đa 8000 [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Tên file chỉ được dùng chữ, số và các ký tự đặc biệt là gạch dưới, gạch ngang, dấu chấm [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Game phải dẫn file bằng đường dẫn tương đối, không dùng đường dẫn tuyệt đối [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Game phải chơi được ở mọi tỉ lệ màn hình và tự chỉnh khi khung nhìn thay đổi, tài liệu nêu ví dụ từ 9:32 đến 32:9 [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Game không được khóa hướng máy hay tư thế máy [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Game phải giữ nguyên trạng thái khi cửa sổ đổi kích thước, không tự khởi động lại làm mất tiến trình [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Mọi tương tác bắt buộc hỗ trợ cả chạm và chuột [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Game nên hỗ trợ bàn phím cho thao tác hướng và nhập chữ [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Game phải báo rõ khi hết nội dung, ví dụ sau màn cuối hoặc khi hết tiến trình [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Game bị cấm hiện lời mời chia sẻ trong game [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Game bị cấm đặt link bấm được dẫn ra ngoài [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Game bị cấm có nút thoát hoặc nút quit trong game [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_design).
- Game phải nạp SDK của Playables trước mọi code game [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration).
- Game chỉ được gọi gameReady khi người chơi đã tương tác thật được, không gọi lúc còn màn hình tải [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration).
- Tiến trình phải lưu bằng saveData và loadData của SDK, không dùng cách lưu khác [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration).
- Game phải tạm dừng khi SDK gọi onPause và chỉ chạy lại khi SDK gọi onResume [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration).
- Game bị cấm dùng Page Visibility API để tự tạm dừng thay cho onPause và onResume của SDK [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_integration).
- Mọi Playable đều phải qua vòng xét duyệt trước khi công khai [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements).
- Vòng xét duyệt nhìn cả tuân thủ kỹ thuật, Trust & Safety, quyền riêng tư, hồ sơ kênh và thành tích Playables trước đây [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements).
- Để dùng cổng nhà phát triển, người nộp phải có quyền quản lý kênh đã được onboard vào Playables [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Quy trình nộp gồm 4 bước Details, Test, Age rating và Review & publish [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Bước Details cho tải lên gói ZIP và chọn entry point của gói [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Bước Details yêu cầu metadata gồm tên, mô tả, thể loại, nhà phát hành, nhà phát triển và ảnh bìa nhiều tỉ lệ [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Bước Test cho xem trước game trên desktop, mobile web, YouTube Android và YouTube iOS [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Game phải có xếp hạng tuổi IARC trước khi nộp xét duyệt [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Mỗi kênh tối đa được có 10 game đang chờ xét duyệt cùng lúc [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Trong lúc chờ xét duyệt, game bị khóa không sửa được, muốn sửa phải hủy xét duyệt rồi nộp lại [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Mỗi kênh tối đa 200 game theo FAQ chính thức [nguồn](https://developers.google.com/youtube/gaming/playables/support/faq).
- Mọi lần cập nhật kể cả chỉ sửa metadata hay ảnh bìa đều phải xét duyệt lại [nguồn](https://developers.google.com/youtube/gaming/playables/support/faq).
- Game dựng từ template mua sẵn phải sửa khác biệt rõ rệt, nếu giống bản gốc về cơ chế chơi, bố cục và tài sản lõi có thể bị từ chối [nguồn](https://developers.google.com/youtube/gaming/playables/support/faq).
- Game lên sóng theo kiểu thử nghiệm từng giai đoạn rồi mới mở rộng dần [nguồn](https://developers.google.com/youtube/gaming/playables/support/faq).
- Cổng nhà phát triển có tab Analytics để xem giữ chân người chơi và tỉ lệ crash [nguồn](https://developers.google.com/youtube/gaming/playables/support/faq).
- Quảng cáo trước khi chơi (pre-roll) bật sẵn và không tắt được trong cổng [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Quảng cáo chen giữa và quảng cáo thưởng chỉ chạy khi game dùng tính năng quảng cáo của SDK [nguồn](https://developers.google.com/youtube/gaming/playables/developer_portal).
- Blog YouTube ngày 28/05/2024 công bố hơn 75 game lúc mở rộng đầu tiên [nguồn](https://blog.youtube/news-and-events/youtube-playables).
- Blog này nêu ví dụ Angry Birds Showdown, Words of Wonders, Cut the Rope, Tomb of the Mask và Trivia Crack [nguồn](https://blog.youtube/news-and-events/youtube-playables).
- Trang hỗ trợ người chơi nói tiến trình game tự lưu và đồng bộ giữa các thiết bị đăng nhập cùng tài khoản [nguồn](https://support.google.com/youtube/answer/14328604?hl=en).

### Phần 1 - YouTube Playables, catalog và số liệu từ bên thứ ba

- Bài Mobile Gamer ngày 30/11/2023 mô tả đợt thử mềm có khoảng 30 game thiên về hypercasual và casual [nguồn](https://mobilegamer.biz/google-has-quietly-soft-launched-youtube-playables-with-games-from-rovio-voodoo-homa-azur-and-more).
- Đợt thử mềm đó có Rovio, Voodoo, ZeptoLab, Homa, Azur và FRVR tham gia [nguồn](https://mobilegamer.biz/google-has-quietly-soft-launched-youtube-playables-with-games-from-rovio-voodoo-homa-azur-and-more).
- Đợt thử mềm đó có Gamesnacks với 12 game và Famobi với 7 game theo đếm của bài báo [nguồn](https://mobilegamer.biz/google-has-quietly-soft-launched-youtube-playables-with-games-from-rovio-voodoo-homa-azur-and-more).
- Dubit đếm ngày 23/09/2026 có 1669 game đang sống và tổng cộng khoảng 4,8 tỉ lần khởi chạy theo bộ đếm YouTube hiển thị [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Dubit ghi game điển hình có khoảng 290000 lần khởi chạy, tức một nửa số game thấp hơn mức này [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Dubit ghi 10 game được chơi nhiều nhất chiếm 17,9% toàn bộ số lần khởi chạy [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Dubit ghi 57 game chiếm một nửa toàn bộ số lần khởi chạy [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Dubit giải thích đó là số lần khởi chạy tích lũy, một người có thể đóng góp nhiều lần chứ không phải số người chơi duy nhất [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Dubit nói YouTube làm tròn bộ đếm số lần khởi chạy nên mọi con số đều là xấp xỉ [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Dubit nói game bị gỡ khỏi catalog trước ngày đếm thì không nằm trong thống kê [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Playables Radar cập nhật ngày 29/11/2026 đếm 2520 game của 237 nhà phát hành với 6,02 tỉ lần khởi chạy [nguồn](https://playablesradar.com/stats).
- Playables Radar cùng trang đó nói 772 game được phát hành trong 30 ngày gần nhất [nguồn](https://playablesradar.com/stats).
- Playables Radar cùng trang đó nói 91% catalog dưới 1 năm tuổi [nguồn](https://playablesradar.com/stats).
- Playables Radar phân loại engine thấy Unity đông nhất với 1075 game, rồi Three.js 339 game, Phaser 163 game [nguồn](https://playablesradar.com/stats).
- Playables Radar ngày 18/11/2026 xếp Tall Man Run đứng đầu với 113 triệu lần khởi chạy, theo sau là Build a Queen 110 triệu và Snake Clash 108 triệu [nguồn](https://playablesradar.com/blog/youtube-playables-games-list).
- Playables Radar ghi 18 trong 25 game dẫn đầu thuộc Supersonic Studios, SayGames, CrazyLabs và Voodoo [nguồn](https://playablesradar.com/blog/youtube-playables-games-list).
- Playables Radar ghi phần lớn game dẫn đầu là bản của các hit di động từ studio lớn [nguồn](https://playablesradar.com/blog/youtube-playables-games-list).
- Trang nhà phát hành của Playables Radar cập nhật ngày 12/12/2026 liệt kê 373 nhà phát hành, vừa có studio lớn vừa có tên cá nhân [nguồn](https://playablesradar.com/publishers).
- Nhà phát hành dẫn đầu về số lần khởi chạy trên trang đó là Supersonic Studios với 14 game và khoảng 716 triệu lần khởi chạy [nguồn](https://playablesradar.com/publishers).
- Nhà phát hành có nhiều game nhất trên trang đó là Mediacube với 363 game [nguồn](https://playablesradar.com/publishers).
- Các con số tổng game giữa Dubit và Playables Radar không khớp nhau vì khác ngày đếm và khác phạm vi bao phủ [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Wiki của Playgama, một nhà phát hành nộp game lên Playables, nói thể loại hay gặp nhất là Action, Racing, Simulation và Arcade [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).
- Wiki của Playgama đặt luật vàng là lối chơi đơn giản, hiểu ngay và vào game ngay [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).
- Wiki của Playgama lấy ví dụ puzzle nổi tiếng nhưng đơn giản dạng ghép hình và kéo vẽ như Thief Puzzle, Emoji Puzzle và Draw Bridge [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).
- Wiki của Playgama khuyên tránh trivia, word, board, RPG, strategy và music trừ khi làm cho thật hypercasual [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).
- Wiki của Playgama nói họ quan sát chưa thấy game nào có vẻ ngoài AI rõ rệt thành công thật sự trên nền tảng [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).
- Wiki của Playgama đặt mốc thời lượng chơi trung bình nhắm tới quanh 10 phút mỗi phiên [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).
- Wiki của Playgama mô tả tiến trình tốt là cứ vài màn lại thêm cơ chế mới và độ khó tăng dần [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).
- Blog của YouTube ngày 28/10/2026 giới thiệu loạt Playables mới do Khan Academy, TED-Ed, Veritasium và các tổ chức giáo dục khác làm [nguồn](https://blog.youtube/news-and-events/puzzles-beats-trivia-new-youtube-playables).
- Pocket Gamer.biz ngày 22/12/2025 đưa tin Playables Builder là bản beta đóng kín cho creator ở Mỹ, Canada, Anh và Úc [nguồn](https://pocketgamer.biz/youtube-launches-ai-powered-playables-builder-to-let-creators-make-games).
- Bài đó nói công cụ dùng Gemini 3 và biến gợi ý ngắn bằng chữ, ảnh hoặc video thành game nhỏ chơi được trong vài phút [nguồn](https://pocketgamer.biz/youtube-launches-ai-powered-playables-builder-to-let-creators-make-games).
- Bài đó nói người dùng cần kênh YouTube đang hoạt động và phải được xét duyệt mới dùng được Playables Builder [nguồn](https://pocketgamer.biz/youtube-launches-ai-powered-playables-builder-to-let-creators-make-games).
- Blog YouTube ngày 01/12/2025 nói Google DeepMind đã dùng Gemini 3 tạo các demo game nhỏ trên Playables bằng vài gợi ý đơn giản [nguồn](https://blog.youtube/news-and-events/youtube-updates-november-2025).

### Phần 2 - Máy tự đánh giá game "chơi được"

- Bài Lap (Zhao và Tang, arXiv tháng 07/2025) dùng ChatGPT o1-mini tự chơi một game ghép cặp ba ô nguồn mở tên CasseBonbons [nguồn](https://arxiv.org/abs/2507.09490).
- Lap chụp màn hình rồi dùng OpenCV nhận diện biểu tượng để đổi bàn cờ thành ma trận số trước khi hỏi LLM [nguồn](https://arxiv.org/html/2507.09490v1).
- Lap đưa luật game và 15 ví dụ mẫu vào prompt để LLM chọn nước đi [nguồn](https://arxiv.org/html/2507.09490v1).
- Lap lặp vòng chụp trạng thái, hỏi LLM, rồi vuốt màn hình để thực thi nước đi cho tới khi hết giờ thử [nguồn](https://arxiv.org/html/2507.09490v1).
- Trong 150 lượt lặp, Lap đạt điểm cao nhất 27520, lên tới màn 8, độ phủ code 79% và gây ra 5 lần crash [nguồn](https://arxiv.org/html/2507.09490v1).
- Công cụ Monkey bấm ngẫu nhiên trong cùng thí nghiệm chỉ đạt độ phủ code khoảng 3-5%, điểm đứng yên ở 0 và không gây crash nào [nguồn](https://arxiv.org/html/2507.09490v1).
- Công cụ rule-based LIT trong cùng thí nghiệm đạt điểm 14560, tới màn 5, độ phủ code 75% và 1 lần crash [nguồn](https://arxiv.org/html/2507.09490v1).
- Nhóm tác giả Lap tự nêu 3 giới hạn là LLM có thể bịa nước đi sai, game đòi phản xạ thời gian thật thì LLM suy nghĩ chậm, và chưa chứng minh mở rộng sang thể loại khác [nguồn](https://arxiv.org/html/2507.09490v1).
- Nhóm tác giả Lap cũng kể GPT-4 nhìn ảnh chụp bàn cờ bị sai nhiều trong định vị biểu tượng và nước đi, nên họ phải chuyển ảnh chụp thành ma trận số [nguồn](https://arxiv.org/html/2507.09490v1).
- MarioGPT (NeurIPS 2023) định nghĩa màn "chơi được" là khi agent A* của Baumgarten thực sự qua được màn trong 5 lần chạy thử [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf).
- MarioGPT chạy kiểm trên 250 màn sinh tự động và thấy 88,4% qua được [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf).
- Baseline LSTM trong cùng bài chỉ khoảng 31% màn qua được theo cùng thước A* [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf).
- MarioGPT còn so đường đi của mô hình sinh với đường đi thật của A* và thấy màn chơi được lệch trung bình khoảng 1,15 ô [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf).
- Bài Roohi và cộng sự (ACM CHI PLAY 2021) dùng agent học tăng cường kết hợp tìm kiếm cây Monte Carlo để đoán độ khó và mức gắn bó của người thật [nguồn](https://arxiv.org/abs/2107.12061).
- Bài đó đo mức gắn bó bằng tỉ lệ qua màn và tỉ lệ bỏ game của người thật [nguồn](https://arxiv.org/abs/2107.12061).
- Bài đó nhận thấy các lượt chạy tốt nhất lặp lại của agent đôi khi khớp số liệu người thật mạnh hơn điểm trung bình của agent [nguồn](https://arxiv.org/abs/2107.12061).
- Bài đó kết luận độ khó do máy đoán vẫn cần đối chiếu với số liệu người thật [nguồn](https://arxiv.org/abs/2107.12061).
- Bài procedural personas (Holmgård và cộng sự, 2018) tạo nhiều persona chơi theo phong cách khác nhau bằng tìm kiếm Monte Carlo có hàm heuristic tiến hóa [nguồn](https://arxiv.org/abs/1802.06881).
- Bài đó nói persona là người chơi thử tổng hợp dùng khi chưa có phản hồi người thật hoặc cần hình dung nhanh cách chơi [nguồn](https://arxiv.org/abs/1802.06881).
- Cradle (2024) cho agent chỉ nhìn ảnh chụp màn hình và xuất lệnh bàn phím chuột thấp cấp để điều khiển phần mềm [nguồn](https://arxiv.org/abs/2403.03186).
- Cradle báo cáo hoàn thành nhiệm vụ thật dài 40 phút trong Red Dead Redemption 2 mà không dựa vào API sẵn có của game [nguồn](https://arxiv.org/abs/2403.03186).
- VideoGameBench (2025, sửa bản 2026) cho VLM nhìn ảnh thô và mô tả mục tiêu cùng điều khiển ở mức cao rồi chơi thật 10 game nổi tiếng thập niên 1990 [nguồn](https://arxiv.org/abs/2505.18134).
- VideoGameBench báo cáo mô hình tốt nhất chỉ hoàn thành 0,48% nội dung game đầy đủ và 1,6% ở bản game tạm dừng chờ agent [nguồn](https://arxiv.org/abs/2505.18134).
- VideoGameBench chỉ ra độ trễ suy luận là trở ngại lớn ở chế độ thời gian thật [nguồn](https://arxiv.org/abs/2505.18134).
- LMGame-Bench (ICLR 2026) đánh giá 13 mô hình trên 6 game platformer, puzzle và narrative bằng một giao diện thống nhất [nguồn](https://proceedings.iclr.cc/paper_files/paper/2026/hash/83a4ea71b13bc86308a2bd0b5e07fb61-Abstract-Conference.html).
- LMGame-Bench bật tắt riêng các mô-đun thị giác, bộ nhớ và suy luận để tìm điểm yếu của từng kỹ năng [nguồn](https://proceedings.iclr.cc/paper_files/paper/2026/hash/83a4ea71b13bc86308a2bd0b5e07fb61-Abstract-Conference.html).
- LMGame-Bench kết luận mô hình còn yếu ở trích xuất trạng thái hình ảnh, tự phản tỉnh và suy luận không gian thời gian dài [nguồn](https://proceedings.iclr.cc/paper_files/paper/2026/hash/83a4ea71b13bc86308a2bd0b5e07fb61-Abstract-Conference.html).
- Buddy (arXiv tháng 11/2026) là agent dùng mô hình ngôn ngữ có sẵn để tự khám phá và giải nhiệm vụ dài hạn trong một game nhập vai 3D chưa từng thấy [nguồn](https://arxiv.org/abs/2611.31570).
- Buddy không cần bài hướng dẫn viết sẵn và không cần huấn luyện thêm cho game mới [nguồn](https://arxiv.org/abs/2611.31570).
- Buddy biến các ván thành hành trình vụ làm lỗi (bug ticket) và chuyển ván thành công thành mạng tác vụ dạng kịch bản để hồi quy kiểm thử [nguồn](https://arxiv.org/abs/2611.31570).
- PlayGen (arXiv tháng 12/2024) sinh game bằng mô hình khuếch tán tạo khung hình liên tiếp thay vì viết code game [nguồn](https://arxiv.org/abs/2412.00887).
- PlayGen định nghĩa thước chấm gồm ba phần là tương tác thời gian thật, chất lượng hình ảnh đủ tốt và mô phỏng cơ chế chính xác [nguồn](https://arxiv.org/html/2412.00887v1).
- PlayGen thêm thước ActAcc bằng cách huấn luyện một mô hình nhận diện hành động giữa hai khung hình rồi so với hành động thật đã ra lệnh [nguồn](https://arxiv.org/html/2412.00887v1).
- PlayGen nói các công trình trước phần lớn dựa vào con người đánh giá nên họ làm khung chấm tự động bằng các thước trên [nguồn](https://arxiv.org/html/2412.00887v1).
- V-GameGym (arXiv tháng 09/2025) gồm 2219 mẫu game Pygame thuộc 100 cụm chủ đề được tuyển chọn từ kho code thật [nguồn](https://arxiv.org/abs/2509.20136).
- V-GameGym chạy code sinh ra trong sandbox để tạo ảnh tĩnh và video chơi thử rồi mới chấm [nguồn](https://arxiv.org/html/2509.20136v1).
- V-GameGym dùng một LLM chấm code và một VLM chấm ảnh cùng video theo công thức cộng điểm ba phần [nguồn](https://arxiv.org/html/2509.20136v1).
- V-GameGym báo cáo mô hình đứng đầu GPT-5 chỉ đạt 45,0 điểm và phần lớn game sinh ra rơi vào nhóm Fair hoặc Poor [nguồn](https://arxiv.org/html/2509.20136v1).
- V-GameGym dùng 8 học viên cao học kiểm tra thủ công dữ liệu gốc, chứ phần đã đọc không báo độ khớp giữa giám khảo LLM và người chuyên môn [nguồn](https://arxiv.org/html/2509.20136v1).
- modl.ai tự giới thiệu dịch vụ kiểm thử game bằng agent AI và chuyên viên phân tích mà không cần tích hợp SDK [nguồn](https://modl.ai/).
- modl.ai nói đội ngũ tải lên bản build rồi mô tả nhiệm vụ bằng ngôn ngữ thường như hoàn thành hướng dẫn hay đạt màn 5 [nguồn](https://modl.ai/).
- modl.ai nói agent của họ chơi từ bên ngoài bằng ảnh chụp màn hình và đầu vào giả lập như người chơi thật [nguồn](https://modl.ai/).
- modl.ai nói hệ thống tự lập báo cáo lỗi hình ảnh, thiếu tài sản, vấn đề hiệu năng và lỗi logic kèm mức nghiêm trọng [nguồn](https://modl.ai/).
- modl.ai nói lượt chạy kiểm thử có thể kích hoạt từ bảng điều khiển hoặc từ đường ống CI [nguồn](https://modl.ai/).

## Bảng so sánh

### Bảng A - Thể loại trên Playables theo Dubit ngày 23/09/2026

| Thể loại       | Số game     | Tỉ trọng số lần khởi chạy | Số lần khởi chạy điển hình mỗi game |
| -------------- | ----------- | ------------------------- | ----------------------------------- |
| Brain & Puzzle | 622 (37,3%) | 23,6%                     | khoảng 170000                       |
| Simulation     | 197 (11,8%) | 22,3%                     | khoảng 650000                       |
| Arcade         | 332 (19,9%) | 14,3%                     | khoảng 250000                       |
| Action         | 166 (9,9%)  | 17,1%                     | khoảng 420000                       |
| Racing         | 95 (5,7%)   | 13,3%                     | khoảng 1000000                      |
| Sports         | 65 (3,9%)   | 2,8%                      | khoảng 340000                       |
| Multiplayer    | 9 (0,5%)    | 1,9%                      | khoảng 2800000                      |
| Board & Card   | 83 (5,0%)   | 1,8%                      | khoảng 110000                       |
| Trivia & Word  | 41 (2,5%)   | 1,2%                      | khoảng 140000                       |
| RPG & Strategy | 48 (2,9%)   | 1,0%                      | khoảng 260000                       |
| Music          | 11 (0,7%)   | 0,7%                      | khoảng 380000                       |

Nguồn số liệu bảng A là Dubit ngày 23/09/2026 [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).

### Bảng B - Cách máy đánh giá "chơi được" ở phần 2

| Cách đánh giá                                              | Ai dùng                                                                                                                                             | Bắt được gì                                                                                                                                                                        | Bỏ sót gì                                                                                                                                                                       | Chi phí hay độ khó dựng                                        |
| ---------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------- |
| Bot bấm ngẫu nhiên (Monkey)                                | Lap dùng làm mốc so sánh năm 2025 [nguồn](https://arxiv.org/html/2507.09490v1)                                                                      | Crash khi chạm bừa, phủ ít code lạ                                                                                                                                                 | Không tự vào được luồng chơi có mục tiêu, điểm đứng yên ở 0 trong thí nghiệm [nguồn](https://arxiv.org/html/2507.09490v1)                                                       | Rẻ và dựng nhanh nhất                                          |
| Agent LLM có mục tiêu kèm trạng thái cấu trúc              | Lap năm 2025 [nguồn](https://arxiv.org/abs/2507.09490)                                                                                              | Qua màn, lên điểm, phủ code 79%, tìm thêm crash [nguồn](https://arxiv.org/html/2507.09490v1)                                                                                       | Bịa nước đi sai, chậm với game thời gian thật, mới chứng minh ở match-3 [nguồn](https://arxiv.org/html/2507.09490v1)                                                            | Trung bình, cần chuyển trạng thái game thành dạng máy đọc được |
| Agent chỉ nhìn ảnh chụp và điều khiển chuột phím           | Cradle năm 2024 [nguồn](https://arxiv.org/abs/2403.03186)                                                                                           | Chơi được game không có API, làm được nhiệm vụ dài [nguồn](https://arxiv.org/abs/2403.03186)                                                                                       | VLM đầu bảng vẫn chỉ xong 0,48% game đầy đủ trong VideoGameBench [nguồn](https://arxiv.org/abs/2505.18134)                                                                      | Đắt, gồm nhiều mô-đun và độ trễ suy luận lớn                   |
| Solver tìm đường qua màn (A*)                              | MarioGPT NeurIPS 2023 [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf)     | Kết luận cứng là màn giải được hay không, 88,4% qua được [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf) | Solver giỏi hơn người mới nên qua được không đồng nghĩa người thật thấy vừa tay hay vui                                                                                         | Trung bình, cần mô hình màn và luật vật lý rõ ràng             |
| Agent học tăng cường cộng tìm kiếm đoán độ khó             | Roohi và cộng sự 2021 [nguồn](https://arxiv.org/abs/2107.12061)                                                                                     | Đoán tỉ lệ qua màn và bỏ game của người thật [nguồn](https://arxiv.org/abs/2107.12061)                                                                                             | Cần số liệu người thật để hiệu chuẩn, huấn luyện riêng cho từng game tốn kém                                                                                                    | Đắt và chậm                                                    |
| Persona nhiều phong cách chơi                              | Procedural personas năm 2018 [nguồn](https://arxiv.org/abs/1802.06881)                                                                              | Nhiều kiểu người chơi giả lập cùng soi một màn [nguồn](https://arxiv.org/abs/1802.06881)                                                                                           | Persona vẫn là giả lập, không thay cảm giác và sự chán của người thật                                                                                                           | Trung bình, dùng lại được nhiều game                           |
| Agent LLM tự khám phá rồi ghi trace thành kịch bản hồi quy | Buddy arXiv 2026 [nguồn](https://arxiv.org/abs/2611.31570)                                                                                          | Giải nhiệm vụ dài không cần hướng dẫn, tự ghi bug ticket, trace thành test hồi quy [nguồn](https://arxiv.org/abs/2611.31570)                                                       | Mới là bản arXiv tháng 11/2026 và mới chứng minh ở một game 3D [nguồn](https://arxiv.org/abs/2611.31570)                                                                        | Đắt ở lượt chạy khám phá, rẻ lại ở các vòng hồi quy sau        |
| Chấm khung hình đã sinh bằng mô hình nhận diện hành động   | PlayGen năm 2024 [nguồn](https://arxiv.org/abs/2412.00887)                                                                                          | Đo FPS, chất lượng ảnh và hành động có khớp hiệu ứng trên hình [nguồn](https://arxiv.org/html/2412.00887v1)                                                                        | Chỉ hợp game sinh bằng khung hình, không bắt lỗi code HTML thật                                                                                                                 | Đắt, phải huấn luyện mô hình sinh và mô hình chấm              |
| Sandbox chạy code thật rồi LLM giám khảo chấm ảnh và video | V-GameGym năm 2025 [nguồn](https://arxiv.org/abs/2509.20136)                                                                                        | Chấm tự động cả code lẫn hình tĩnh lẫn chuyển động chơi [nguồn](https://arxiv.org/html/2509.20136v1)                                                                               | Giám khảo LLM chưa được báo độ khớp với người trong phần đã đọc [nguồn](https://arxiv.org/html/2509.20136v1)                                                                    | Rẻ hơn người chấm tay, cần dựng sandbox chạy an toàn           |
| Dịch vụ thương mại cho agent chơi bên ngoài                | modl.ai [nguồn](https://modl.ai/)                                                                                                                   | Nhận nhiệm vụ ngôn ngữ thường, trả báo cáo lỗi kèm video và log [nguồn](https://modl.ai/)                                                                                          | Đây là tuyên bố của nhà cung cấp, lượt này chưa thấy benchmark độc lập [nguồn](https://modl.ai/)                                                                                | Thuê ngoài theo dịch vụ, không tự dựng                         |
| Người duyệt chính thức của nền tảng                        | YouTube certification và Playables Builder beta đóng kín [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements) | Soi nội dung, hồ sơ kênh, chính sách và chất lượng tổng thể [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements)                             | Chậm và tốn người, phía Builder chưa công bố cách chấm tự động nội bộ [nguồn](https://pocketgamer.biz/youtube-launches-ai-powered-playables-builder-to-let-creators-make-games) | Không dựng được bằng code, phải qua cổng xét duyệt             |

## Bài học cho luồng của Fanplay (3-8 ý, mỗi ý nói rõ dựa trên nguồn nào)

- Thiết kế cỡ game theo ngân sách tải đầu, nhắm dưới 15 MiB và chơi được trong 5 giây rồi tải lười phần còn lại tới tối đa 250 MiB, vì đây là ngưỡng chính thức chứ không phải ý thích [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Ưu tiên thể loại Simulation, Action, Racing, Arcade dạng hypercasual một tay hiểu ngay, và puzzle dạng ghép hoặc kéo vẽ đơn giản, vì nhóm này vừa có số lần khởi chạy cao vừa hợp phiên xem xen kẽ video, còn Brain & Puzzle dù đông game nhất lại có số lần khởi chạy điển hình mỗi game thấp [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games) [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Đặt cổng "chơi được" thành nhiều lớp, gồm kiểm kỹ thuật cứng, agent qua được màn mẫu bằng đường chơi thật, rồi mới tới chấm hình ảnh, vì MarioGPT cho thấy qua màn và Lap cho thấy tiến màn là bằng chứng mạnh hơn ảnh đẹp [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf).
- Cho agent đọc trạng thái có cấu trúc do game tự phơi ra như màn hiện tại, điểm và vật phẩm, thay vì bắt agent chỉ nhìn ảnh chụp, vì Lap phải đổi màn hình thành ma trận số mới chơi tốt còn VLM nhìn ảnh thô vẫn thất bại nhiều [nguồn](https://arxiv.org/html/2507.09490v1).
- Chạy nhiều persona như cẩn thận, bộp chộp và người mới thu thập, vì một agent duy nhất dễ giấu mất chỗ kẹt của kiểu người chơi khác theo đúng tinh thần procedural personas và Roohi [nguồn](https://arxiv.org/abs/1802.06881).
- Biến ván thành công của agent thành kịch bản E2E hồi quy để mỗi vòng sửa sau không phá lại lỗi cũ, vì Buddy chứng minh hướng trace thành test hồi quy trên một game chưa từng thấy [nguồn](https://arxiv.org/abs/2611.31570).
- Chỉ dùng LLM giám khảo ảnh và video để sàng lọc thô và phải hiệu chuẩn bằng vài mẫu người đã chấm, vì V-GameGym có pipeline này nhưng không báo độ khớp với người trong phần đã đọc và mô hình đỉnh nhất mới đạt 45 điểm [nguồn](https://arxiv.org/html/2509.20136v1).
- Giữ một lần người vận hành chơi lạnh 1 đến 3 phút trước khi duyệt bản chơi thử, vì agent luôn được cho mục tiêu và luật còn người thật thì không, và Playgama quan sát game có vẻ AI rõ rệt chưa có thành công thật [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).

## Câu hỏi người vận hành cần tự quyết (mỗi câu kèm các lựa chọn và ví dụ sản phẩm nào chọn gì)

- Thể loại lõi đầu tiên cho v0.4 là gì, chọn một trong ba hướng: (a) hypercasual Simulation hoặc Racing một tay kiểu Supersonic và CrazyLabs đang dẫn đầu về số lần khởi chạy [nguồn](https://playablesradar.com/blog/youtube-playables-games-list), (b) puzzle ghép kéo vẽ đơn giản kiểu Thief Puzzle của Famobi [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games), (c) game sâu hơn lấy phiên dài tầm 10 phút như mốc Playgama đặt cho nhà phát hành của họ [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games).
- Độ dài phiên thiết kế nên là mấy phút mỗi lần chơi, chọn một trong ba: (a) vòng ngắn 30 đến 90 giây chơi lại ngay lấy điểm cao như các hit kể trên, (b) phiên có cấu trúc màn rõ ràng tổng quanh 10 phút, (c) cả hai là màn ngắn nối tiếp thành phiên dài và có điểm dừng tự nhiên để chèn quảng cáo đúng luật [nguồn](https://developers.google.com/youtube/gaming/playables/support/faq).
- Ngưỡng máy tự qua cửa là gì, chọn một trong ba: (a) agent phải qua màn 1 và tới được một mốc màn sâu hơn trong số bước cố định như cách MarioGPT dùng A* kết luận màn giải được [nguồn](https://proceedings.neurips.cc/paper_files/paper/2023/file/a9bbeb2858dfbdbd4c19814e5d80ec60-Paper-Conference.pdf), (b) agent phải đạt điểm và màn tối thiểu tính bằng lượt lặp như Lap đo score và level [nguồn](https://arxiv.org/html/2507.09490v1), (c) thêm điều kiện không crash và không kẹt ở cả 3 khung hình như cổng cứng của Playables [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Ngoài ván của máy, người vận hành chạm mấy lần, chọn một trong ba: (a) 0 lần, chỉ xem gói bằng chứng gồm video agent chơi và ảnh 3 khung hình, (b) 1 lần chơi lạnh ngắn rồi mới duyệt như cách Playgama vẫn phải soi chất lượng hình và độ hiểu ngay bằng mắt người [nguồn](https://wiki.playgama.com/platforms/youtube-playables-requirements-for-games), (c) cổng đóng kín kiểu Playables Builder phải nộp đơn xét duyệt mới được làm tiếp [nguồn](https://pocketgamer.biz/youtube-launches-ai-powered-playables-builder-to-let-creators-make-games).
- Trần dừng khi máy kẹt nên đặt ở đâu, chọn một trong ba: (a) số lượt agent thử tối đa trên mỗi idea rồi dừng và báo video kẹt nhất, (b) thời lượng phiên máy tối đa theo kiểu Lap lặp lại cho tới timeout đặt sẵn [nguồn](https://arxiv.org/html/2507.09490v1), (c) ngân sách số lần gọi LLM tối đa mỗi game, mức cụ thể người vận hành tự điền vì các nguồn đã đọc không cho con số chung.
- Chấm đẹp xấu bằng gì, chọn một trong ba: (a) LLM giám khảo theo rubric ảnh và video như V-GameGym nhưng chỉ để xếp hàng ưu tiên sửa [nguồn](https://arxiv.org/html/2509.20136v1), (b) dịch vụ ngoài như modl.ai trả báo cáo lỗi hình ảnh kèm mức nghiêm trọng để đỡ dựng [nguồn](https://modl.ai/), (c) người vận hành nhìn ảnh 3 khung hình là chính và máy chỉ lo lỗi crash và qua màn.

## Điều chưa tìm được

- Không tìm thấy số liệu chính thức của YouTube về người chơi hoạt động, độ dài phiên trung bình hay tỉ lệ giữ chân theo thể loại, chỉ có bộ đếm số lần khởi chạy tích lũy từ các tracker bên thứ ba [nguồn](https://dubit.io/library/how-many-plays-does-a-youtube-playables-game-get).
- Không tìm thấy phân phối dung lượng gói game thật của catalog đang sống, tài liệu chính thức chỉ cho giới hạn tối đa chứ không cho mức điển hình [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements_stability).
- Không tìm thấy cách Playables Builder tự đánh giá game trước khi cho đăng, vì các nguồn đã đọc chỉ mô tả tạo game từ gợi ý và điều kiện tham gia beta đóng kín [nguồn](https://pocketgamer.biz/youtube-launches-ai-powered-playables-builder-to-let-creators-make-games).
- Không tìm thấy hệ số khớp giữa giám khảo LLM và chuyên gia người trong V-GameGym ở phần toàn văn đã trích đọc [nguồn](https://arxiv.org/html/2509.20136v1).
- Không tìm thấy benchmark độc lập kiểm chứng tuyên bố của modl.ai trong phạm vi lượt này, chỉ đọc được trang giới thiệu của chính nhà cung cấp [nguồn](https://modl.ai/).
- Không tìm thấy thời gian xét duyệt điển hình hay tỉ lệ bị từ chối của Playables, phía chính thức chỉ nói sẽ gửi email khi xét duyệt xong và bảo liên hệ Partner Manager về quy trình phát hành [nguồn](https://developers.google.com/youtube/gaming/playables/certification/requirements).
- Các tracker bên thứ ba cho tổng số game khác nhau khá xa theo ngày và phạm vi đếm, nên chỉ nên tin xu hướng hướng đi lên và phân bố thể loại tương đối chứ không tin một con số tổng duy nhất [nguồn](https://playablesradar.com/stats).
