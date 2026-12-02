/** The empty brief a new game starts with. The Producer fills it in before building starts. */
export function blankBrief(title: string): string {
  return `# Brief: ${title}

> Producer điền file này trước khi Builder bắt đầu.
> Builder không tự bịa phần nào còn trống; hỏi lại Producer.
> Ví dụ đã điền: \`templates/game-phaser/BRIEF.md\`.

## Creator và kênh

| Mục | Nội dung |
|-|-|
| Kênh | TODO |
| Channel DNA | TODO: link tới Channel DNA Card |
| Khán giả | TODO: độ tuổi (13+), thiết bị chính |
| Ngôn ngữ | Tiếng Anh (bắt buộc), tiếng Việt |

## Ý tưởng

**Logline:** TODO

**Core loop 30 giây:** TODO

**Nối với kênh:** TODO: nhân vật, câu cửa miệng, video nào xuất hiện trong game; game dẫn về video nào.

## Tiêu chí nghiệm thu

Mỗi dòng phải thành một test trong \`e2e/gameplay.spec.ts\` hoặc một mục kiểm tra bằng mắt có ảnh chụp.

| # | Hành động | Kết quả mong đợi | Kiểm bằng |
|-|-|-|-|
| 1 | TODO | TODO | TODO |

## Assets

| File | Nguồn | Giấy phép |
|-|-|-|
| TODO | TODO | TODO |

## Ngoài phạm vi

- TODO
`;
}
