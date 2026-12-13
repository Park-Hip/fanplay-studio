import type { PlannerPlan } from "./planner-prompt.ts";

export function fakeBrief(): string {
  return [
    "## Người vận hành yêu cầu",
    "",
    "Xếp các tên lửa vào bãi phóng theo đúng thứ tự màu.",
    "",
    "## Mặc định Planner chọn",
    "",
    "| Quyết định | Chọn | Lý do |",
    "| --- | --- | --- |",
    "| Thao tác chính | Chạm để chọn tên lửa | Một thao tác chạm/click duy nhất |",
    "| Số màn | 3 màn rồi vô tận | Đủ thử độ khó tăng dần |",
    "",
    "## Luật chơi",
    "",
    "Mục tiêu: xếp hết tên lửa đúng màu. Thao tác chính: chạm để chọn và chạm để đặt. Thắng khi xếp xong mọi tên lửa của màn; thua khi sắp xếp sai ba lần; chơi lại bằng một nút chạm.",
    "",
    "## Màn chơi",
    "",
    "- Màn 1: hai tên lửa, làm quen thao tác.",
    "- Màn 2: ba tên lửa và một ô trống giả.",
    "- Màn 3: bốn tên lửa với một ô trống giả.",
    "",
    "Mỗi lời giải của màn được lưu trong `src/data/levels.ts` và kiểm tra bằng test chơi qua màn.",
    "",
    "## Tiêu chí nghiệm thu",
    "",
    "| ID | Hành động | Kết quả mong đợi | Kiểm bằng |",
    "| --- | --- | --- | --- |",
    "| AC1 | Chạm vào tên lửa | Tên lửa được chọn và nổi bật | test |",
    "| AC2 | Chạm vào bãi phóng trống | Tên lửa bay tới bãi đó | test |",
    "| AC3 | Hoàn thành màn 3 | Thấy nút chơi lại một chạm | ảnh |",
    "",
    "## Assets",
    "",
    "| File | Nguồn | Giấy phép |",
    "| --- | --- | --- |",
    "| (không có file ngoài) | Hình khối vẽ bằng code | Không áp dụng |",
    "",
    "## Đã cắt và ngoài phạm vi",
    "",
    "- Không chế độ nhiều người chơi.",
    "",
  ].join("\n");
}

export function fakePlan(overrides: Partial<PlannerPlan> = {}): PlannerPlan {
  return {
    inScope: true,
    outOfScopeReason: "",
    slug: "rocket-sort",
    titleEn: "Rocket Sort",
    titleVi: "Xếp tên lửa",
    brief: fakeBrief(),
    tasks: [
      {
        summary: "Dựng bản thô vòng xếp tên lửa",
        scope:
          "Dựng vòng lặp chính bằng hình khối trong `src/scenes/play-scene.ts` và dữ liệu màn trong `src/data/levels.ts`.",
        acceptance: ["AC1", "AC2"],
      },
      {
        summary: "Thêm màn 2 và 3 với độ khó tăng dần",
        scope:
          "Thêm màn 2 và màn 3 trong `src/data/levels.ts`, đường qua màn bằng test chơi qua màn trong `e2e/gameplay.spec.ts`.",
        acceptance: ["AC3"],
      },
      {
        summary: "Trình bày hình, âm thanh và điểm cao",
        scope:
          "Thêm hình vẽ bằng code, âm thanh qua kit và điểm cao trong `src/scenes/play-scene.ts`, chuỗi `src/i18n.ts`.",
        acceptance: ["AC1", "AC3"],
      },
    ],
    ...overrides,
  };
}
