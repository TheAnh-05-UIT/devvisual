import type { Story } from "../../visualization/story";
import { RoutingPicture } from "./routing-picture";
import { GATEWAY, PRINTER, SERVER, type RoutingState } from "./routing-state";

const OUT = `ping ${SERVER}`;
const REMOVE = "ip route del default";
const ADD = `ip route add default via ${GATEWAY}`;
const BLOCK = "iptables -P FORWARD DROP";

export const routingStory: Story<RoutingState> = {
  question: "Có wifi mà không ra được Internet?",
  teaser: "Wifi đầy vạch, nhưng tờ chỉ đường trong máy thiếu một dòng.",
  hue: "mint",
  size: { wide: [1092, 332], tall: [390, 456] },
  Picture: RoutingPicture,
  cover: { scene: 1, frame: 1, crop: [8, 20, 456, 285] },
  scenes: [
    {
      name: "Bình thường",
      setup: [],
      say: "Trong máy bạn có một tờ chỉ đường hai dòng. Gửi thử một gói ra ngoài.",
      beats: [
        {
          button: "Gọi máy chủ ở xa",
          run: [OUT],
          steps: [
            {
              to: "routing.packet.forwarded",
              say: "Máy chủ không ở trong nhà, nên gói được đưa cho router.",
            },
            {
              to: "routing.packet.arrived",
              say: "Router cũng xem tờ chỉ đường của nó, rồi đưa tiếp ra ngoài.",
              pace: 1300,
            },
            { say: "Câu trả lời quay về theo lối cũ.", pace: 1300 },
          ],
        },
      ],
      next: "Tiếp: xóa một dòng",
    },
    {
      name: "Mất dòng",
      setup: [REMOVE],
      shown: REMOVE,
      say: "Dòng “Nơi khác” biến mất. Wifi vẫn đầy vạch.",
      beats: [
        {
          ask: "Theo bạn, gói gọi ra ngoài đi được tới đâu?",
          options: [
            "Tới router rồi dừng",
            "Không rời khỏi máy bạn",
            "Lạc ngoài Internet",
          ],
          correct: 1,
          run: [OUT],
          steps: [
            {
              say: "Không dòng nào chỉ lối, nên gói nằm lại trong máy. Lỗi báo ra ngay.",
            },
          ],
        },
        {
          button: "Gọi thử máy in",
          run: [`ping ${PRINTER}`],
          steps: [
            {
              to: "routing.packet.delivered",
              say: "Máy in ở trong nhà, và dòng đầu vẫn còn.",
            },
            { say: "Gọi được. Vậy wifi không hỏng, chỉ thiếu lối ra ngoài." },
          ],
        },
      ],
      next: "Tiếp: sửa thế nào?",
    },
    {
      name: "Cách sửa",
      say: "Chỉ cần viết lại dòng đã mất.",
      beats: [
        {
          button: "Thêm lại dòng đó",
          run: [ADD],
          steps: [
            {
              say: "Dòng cho “mọi nơi khác” có tên là default route.",
            },
          ],
        },
        {
          button: "Gọi lại ra ngoài",
          run: [OUT],
          steps: [
            {
              to: "routing.packet.arrived",
              say: "Gói lại qua router ra ngoài.",
              pace: 1500,
            },
            {
              say: "Có trả lời. Cái giá là mọi thứ ra ngoài đều dựa vào một cửa.",
            },
          ],
        },
      ],
      next: "Tiếp: nếu cửa đó đóng?",
    },
    {
      name: "Bị chặn",
      setup: [BLOCK],
      shown: BLOCK,
      say: "Tờ chỉ đường vẫn đủ. Lần này router được lệnh chặn.",
      beats: [
        {
          button: "Gọi máy chủ ở xa",
          run: [OUT],
          steps: [
            {
              to: "routing.packet.forwarded",
              say: "Gói vẫn tới được router.",
            },
            {
              say: "Router bỏ gói mà không báo lại. Thiếu lối thì lỗi ngay, bị chặn thì chờ mãi.",
            },
          ],
        },
      ],
    },
  ],
};
