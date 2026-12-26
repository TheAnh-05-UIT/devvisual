import type { Story } from "../../visualization/story";
import { SubnetPicture } from "./subnet-picture";
import { BASE, HOSTS, type SubnetState } from "./subnet-state";

const WRONG = "host web 10.0.0.10/24";
const RIGHT = "host web 10.0.0.10/26";

/** The drawing shows the 256 addresses of the company and nothing else. */
const subnetFits = (state: SubnetState) =>
  HOSTS.every((id) => {
    const offset = state.hosts[id].address - BASE;
    return offset >= 0 && offset < 256;
  });

export const subnetStory: Story<SubnetState> = {
  question: "Vì sao chỉ gọi được một nửa số máy?",
  teaser: "Gõ nhầm một con số, và máy tưởng cả công ty là hàng xóm.",
  hue: "mint",
  size: { wide: [1092, 332], tall: [390, 448] },
  Picture: SubnetPicture,
  fits: subnetFits,
  cover: { scene: 2, frame: -1, crop: [680, -6, 412, 258] },
  real: {
    [WRONG]: "ip addr add 10.0.0.10/24 dev eth0",
    [RIGHT]: "ip addr add 10.0.0.10/26 dev eth0",
    "ping web cache": "ping 10.0.0.20",
    "ping web db": "ping 10.0.0.70",
  },
  scenes: [
    {
      name: "Hàng xóm",
      setup: [],
      say: "Mỗi ô là 16 địa chỉ. Khung đậm là vùng mà web coi là hàng xóm.",
      beats: [
        {
          button: "web gọi cache",
          run: ["ping web cache"],
          steps: [
            {
              to: "subnet.packet.delivered",
              say: "cache nằm trong khung, nên web gọi thẳng.",
            },
            { say: "cache trả lời ngay, không cần nhờ ai." },
          ],
        },
        {
          button: "web gọi db",
          run: ["ping web db"],
          steps: [
            {
              to: "subnet.packet.delivered",
              say: "db nằm ngoài khung, nên web nhờ router chuyển giúp.",
              pace: 1400,
            },
            { say: "Router nối hai dây mạng, nên câu trả lời cũng về được." },
          ],
        },
      ],
      next: "Tiếp: gõ nhầm một số",
    },
    {
      name: "Khai nhầm",
      setup: [],
      say: "Có người cài lại web và gõ /24 thay vì /26.",
      beats: [
        {
          button: "Lưu cấu hình",
          run: [WRONG],
          steps: [
            { say: "Khung phình ra cả 256 địa chỉ. Chưa có gì báo lỗi." },
          ],
        },
        {
          button: "Gọi thử cache",
          run: ["ping web cache"],
          steps: [{ say: "Vẫn chạy. Kiểm tra tới đây thì ai cũng tưởng ổn." }],
        },
      ],
      next: "Tiếp: gọi sang db",
    },
    {
      name: "Gọi sang db",
      say: "db ở dây mạng khác, mà cũng lọt vào khung.",
      beats: [
        {
          ask: "Theo bạn, web gọi db thì sao?",
          options: [
            "Router vẫn chuyển giúp",
            "Không tới được db",
            "Chậm hơn một chút",
          ],
          correct: 1,
          run: ["ping web db"],
          steps: [
            {
              to: "subnet.path.chosen",
              say: "web tưởng db là hàng xóm, nên không nhờ router nữa.",
            },
            {
              say: "Nó hỏi trong dây mạng của mình. db không nghe thấy, nên không ai trả lời.",
            },
          ],
        },
      ],
      next: "Tiếp: sửa thế nào?",
    },
    {
      name: "Cách sửa",
      say: "Trả con số về /26, đúng cỡ của mạng app.",
      beats: [
        {
          button: "Sửa lại thành /26",
          run: [RIGHT],
          steps: [
            {
              say: "Khung co lại, db ra ngoài. Con số đặt cỡ khung đó gọi là mask.",
            },
          ],
        },
        {
          button: "Gọi lại db",
          run: ["ping web db"],
          steps: [
            {
              to: "subnet.packet.delivered",
              say: "web lại nhờ router.",
              pace: 1400,
            },
            {
              say: "Gọi được cả hai máy. Cái giá của chia mạng là thêm một chặng qua router.",
            },
          ],
        },
      ],
    },
  ],
};
