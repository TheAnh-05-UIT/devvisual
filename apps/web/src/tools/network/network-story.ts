import type { Story } from "../../visualization/story";
import { NetworkPicture } from "./network-picture";
import type { NetworkState } from "./network-request";

const GOOD = "request http://learn.test/";
const NAME = "request http://missing.test/";
const PORT = "request http://learn.test:8080/";
const PAGE = "request http://learn.test/missing";

export const networkStory: Story<NetworkState> = {
  question: "“Web chết” là chết ở đâu?",
  teaser: "Muốn vào một trang phải qua ba cửa. Mỗi cửa đóng là một lỗi khác.",
  hue: "mint",
  size: { wide: [1092, 332], tall: [390, 450] },
  Picture: NetworkPicture,
  cover: { scene: 2, frame: -1, crop: [236, 4, 464, 290] },
  real: {
    [GOOD]: "curl http://learn.test/",
    [NAME]: "curl http://missing.test/",
    [PORT]: "curl http://learn.test:8080/",
    [PAGE]: "curl http://learn.test/missing",
  },
  scenes: [
    {
      name: "Vào được",
      setup: [],
      say: "Từ điện thoại tới trang web có ba cửa. Đi thử một lượt khi mọi thứ còn tốt.",
      beats: [
        {
          button: "Mở trang web",
          run: [GOOD],
          steps: [
            {
              to: "network.dns.resolved",
              say: "Cửa 1 đổi tên web thành địa chỉ máy.",
            },
            {
              to: "network.tcp.ack",
              say: "Cửa 2 nối tới máy đó. Máy chịu nghe thì cửa mở.",
            },
            { say: "Cửa 3 xin đúng trang cần xem. Có trang, khách vào được." },
          ],
        },
      ],
      next: "Tiếp: gõ sai tên",
    },
    {
      name: "Sai tên",
      setup: [],
      say: "Lần này khách gõ sai tên web.",
      beats: [
        {
          button: "Mở tên sai",
          run: [NAME],
          steps: [
            {
              say: "Dừng ngay cửa 1, vì không ai biết tên này. Máy chủ web chưa hề hay biết.",
            },
          ],
        },
      ],
      next: "Tiếp: đúng tên, sai cổng",
    },
    {
      name: "Không ai nghe",
      setup: [],
      say: "Tên đúng, máy đang bật, nhưng cổng 8080 không ai nghe.",
      beats: [
        {
          ask: "Theo bạn, khách dừng ở cửa nào?",
          options: ["Cửa 1", "Cửa 2", "Cửa 3"],
          correct: 1,
          run: [PORT],
          steps: [
            {
              to: "network.dns.resolved",
              say: "Cửa 1 mở, vì địa chỉ vẫn tra được.",
            },
            {
              say: "Cửa 2 đóng: “connection refused”. Xem lại chương trình web.",
            },
          ],
        },
      ],
      next: "Tiếp: qua hai cửa đầu",
    },
    {
      name: "Sai trang",
      setup: [],
      say: "Cuối cùng, khách xin một trang không tồn tại.",
      beats: [
        {
          button: "Mở trang không có",
          run: [PAGE],
          steps: [
            {
              to: "network.tcp.ack",
              say: "Hai cửa đầu mở. Mạng và máy đều tốt.",
            },
            {
              say: "Chính web trả lời 404. Nó còn sống, chỉ là không có trang đó.",
            },
          ],
        },
        {
          button: "Sửa lại đường dẫn",
          run: [GOOD],
          steps: [
            {
              to: "network.http.requested",
              say: "Mỗi lần thử lại phải đi đủ ba cửa.",
              pace: 1100,
            },
            {
              say: "Vào được. Nhìn cửa nào đóng là biết phải sửa tên, máy hay ứng dụng.",
            },
          ],
        },
      ],
    },
  ],
};
