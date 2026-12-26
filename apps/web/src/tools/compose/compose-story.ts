import { inFile, type Story } from "../../visualization/story";
import { ComposePicture } from "./compose-picture";
import type { ComposeState } from "./compose-state";

const UP = "docker compose up -d";
const LOOSE = "change wait api db started";
const FRAGILE = "retry off api";

export const composeStory: Story<ComposeState> = {
  question: "Vì sao API chết ngay lúc khởi động?",
  teaser: "db đã bật, nhưng chưa kịp trả lời. api thì không biết chờ.",
  hue: "aqua",
  size: { wide: [1092, 332], tall: [390, 450] },
  Picture: ComposePicture,
  // Practice takes any file, so it keeps the diagram that can draw them all.
  fits: () => false,
  cover: { scene: 0, frame: 2, crop: [36, -12, 556, 348] },
  real: {
    "health fail db": "",
    "health pass db": "",
  },
  scenes: [
    {
      name: "API chết",
      setup: [FRAGILE, LOOSE],
      shown: inFile("depends_on: [db]"),
      say: "Một ứng dụng có ba phần: db, api và web. Bật tất cả bằng một lệnh.",
      beats: [
        {
          button: "Bật tất cả",
          run: [UP],
          steps: [
            {
              to: "compose.service.started",
              say: "db bật trước. Đèn còn vàng, vì nó đang chuẩn bị dữ liệu.",
            },
          ],
        },
        {
          ask: "api bật ngay và gọi db. Chuyện gì xảy ra?",
          options: ["Tự chờ db", "Chết luôn", "db bật nhanh hơn"],
          correct: 1,
          steps: [
            {
              to: "compose.service.crashed",
              say: "db chưa trả lời được. api này không biết thử lại, nên thoát luôn.",
            },
            {
              say: "Một lúc sau db mới sẵn sàng, còn api thì đã chết từ trước.",
            },
          ],
        },
      ],
      next: "Tiếp: bảo api chờ",
    },
    {
      name: "Chờ đèn xanh",
      setup: [FRAGILE],
      shown: inFile("condition: service_healthy"),
      say: "Sửa một dòng trong file: api phải chờ tới khi đèn của db xanh.",
      beats: [
        {
          button: "Bật lại tất cả",
          run: [UP],
          steps: [
            {
              to: "compose.service.started",
              say: "db bật. Lần này api đứng yên chờ.",
            },
            {
              to: "compose.service.healthy",
              say: "Docker hỏi thăm, và db đã trả lời. Lần hỏi thăm đó gọi là healthcheck.",
            },
            { say: "Đèn xanh rồi api và web mới bật. Không ai chết." },
          ],
        },
      ],
      next: "Tiếp: nếu db hỏng thật?",
    },
    {
      name: "Cái giá",
      setup: [FRAGILE, "health fail db"],
      say: "Giờ thử một ngày xấu: db bật lên nhưng không bao giờ khỏe.",
      beats: [
        {
          button: "Bật tất cả",
          run: [UP],
          steps: [
            {
              to: "compose.service.unhealthy",
              say: "Đèn của db chuyển đỏ.",
            },
            {
              say: "api và web không được bật. Cái giá của việc chờ: db hỏng thì tất cả đứng lại.",
            },
          ],
        },
        {
          button: "Sửa db rồi bật lại",
          run: ["health pass db", UP],
          steps: [
            { to: "compose.service.healthy", say: "db khỏe trở lại." },
            {
              say: "Hai phần kia bật tiếp. Đổi lại, lỗi chỉ đúng vào db thay vì chết khó hiểu.",
            },
          ],
        },
      ],
    },
  ],
};
