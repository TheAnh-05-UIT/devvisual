import type { Story } from "../../visualization/story";
import { CicdPicture } from "./cicd-picture";
import type { CicdState } from "./cicd-state";

export const cicdStory: Story<CicdState> = {
  question: "Làm sao code lỗi không tới tay khách?",
  teaser: "Gói hàng đi qua các cửa. Một cửa đóng, khách vẫn dùng bản cũ.",
  hue: "peach",
  size: { wide: [1092, 344], tall: [390, 436] },
  Picture: CicdPicture,
  cover: { scene: 1, frame: -1, crop: [208, -14, 604, 378] },
  real: {
    "approve production": {
      source: "Trên GitHub",
      text: "Review deployments › Approve and deploy",
    },
    "bug add test": "",
    "bug fix test": "",
  },
  scenes: [
    {
      name: "Trót lọt",
      setup: [],
      say: "Khách đang dùng bản 1. Bạn vừa viết xong bản 2.",
      beats: [
        {
          button: "Đẩy bản 2 lên",
          run: ["git push"],
          steps: [
            {
              to: "cicd.job.started#2",
              say: "Hai cửa đầu kiểm tra cùng lúc: lint soát chữ, test chạy thử.",
              pace: 1300,
            },
            {
              to: "cicd.job.started",
              say: "Cả hai đạt, nên bản 2 được đóng gói.",
            },
            {
              to: "cicd.job.started",
              say: "Gói đó lên máy thử, giống hệt máy thật.",
            },
            { say: "Cửa cuối chờ một người gật đầu." },
          ],
        },
        {
          button: "Duyệt",
          run: ["approve production"],
          steps: [{ say: "Khách nhận bản 2." }],
        },
      ],
      next: "Tiếp: nếu code có lỗi?",
    },
    {
      name: "Code lỗi",
      say: "Bản 3 tính sai tiền giỏ hàng. Bạn chưa nhận ra.",
      beats: [
        {
          button: "Viết bản 3",
          run: ["bug add test"],
          steps: [{ say: "Lỗi mới chỉ nằm trên máy bạn." }],
        },
        {
          ask: "Đẩy lên thì khách thấy gì?",
          options: ["Giỏ hàng sai", "Vẫn bản 2", "Trang trắng"],
          correct: 1,
          run: ["git push"],
          steps: [
            {
              to: "cicd.job.failed",
              say: "Cửa test đóng lại, giữ bản 3 bên ngoài.",
            },
            { say: "Các cửa sau không mở. Khách vẫn dùng bản 2." },
          ],
        },
      ],
      next: "Tiếp: thử lại xem",
    },
    {
      name: "Chạy lại",
      say: "Nhiều người bấm chạy lại cho chắc.",
      beats: [
        {
          ask: "Code giữ nguyên, chạy lại có qua không?",
          options: ["Có", "Không"],
          correct: 1,
          run: ["gh run rerun --failed"],
          steps: [
            {
              say: "Vẫn hỏng. Chạy lại chỉ giúp khi lỗi do mạng hay do máy kiểm tra.",
            },
          ],
        },
      ],
      next: "Tiếp: sửa thật",
    },
    {
      name: "Cách sửa",
      say: "Đọc dòng lỗi, sửa code, rồi đẩy bản 4.",
      beats: [
        {
          button: "Sửa rồi đẩy lên",
          run: ["bug fix test", "git push"],
          steps: [
            {
              to: "cicd.job.succeeded#2",
              say: "Hai cửa đầu đều mở.",
              pace: 1300,
            },
            { say: "Bản 4 tới cửa cuối." },
          ],
        },
        {
          button: "Duyệt",
          run: ["approve production"],
          steps: [
            {
              say: "Khách nhận bản 4. Cái giá: lần nào cũng phải đợi qua đủ các cửa.",
            },
          ],
        },
      ],
    },
  ],
};
