import type { Story } from "../../visualization/story";
import { TcpPicture } from "./tcp-picture";
import type { TcpState } from "./tcp-state";

const CONNECT = "nc -v 192.0.2.10 80";
const CUT = "tc qdisc add dev eth0 root netem loss 100%";
const RESTORE = "tc qdisc del dev eth0 root";
const RECEIVED = "tcp.segment.received";

export const tcpStory: Story<TcpState> = {
  question: "Rớt mạng mà file vẫn đủ, nhờ đâu?",
  teaser: "Một gói rơi giữa đường, và ba lời nhắc kéo nó quay lại.",
  hue: "mint",
  size: { wide: [1092, 332], tall: [390, 438] },
  Picture: TcpPicture,
  cover: { scene: 1, frame: -1, crop: [576, 20, 504, 315] },
  real: {
    "send 2": "nc 192.0.2.10 80 < anh.jpg",
    "send 3": "nc 192.0.2.10 80 < anh.jpg",
    "send 5": "nc 192.0.2.10 80 < anh.jpg",
    "send 1": "nc 192.0.2.10 80 < anh.jpg",
    "wait 1s": "",
    "wait 2s": "",
    "wait 4s": "",
  },
  scenes: [
    {
      name: "Mạng tốt",
      setup: [CONNECT, "send 2"],
      shown: CONNECT,
      say: "File được cắt thành gói nhỏ, có đánh số. Hai gói đầu đã tới, gửi tiếp đi.",
      beats: [
        {
          button: "Gửi 3 gói nữa",
          run: ["send 3"],
          steps: [
            {
              to: "tcp.ack.received",
              say: "Gói 3 tới nơi. Máy nhận nhắn lại số nó đang chờ tiếp: 4.",
            },
            {
              to: "tcp.ack.received",
              say: "Gói 4 tới, lời nhắn thành “chờ 5”.",
            },
            {
              say: "Đủ cả năm. Gói nào đã được báo nhận thì máy gửi bỏ bản gốc đi.",
            },
          ],
        },
      ],
      next: "Tiếp: làm rơi một gói",
    },
    {
      name: "Rơi một gói",
      setup: [CONNECT, "drop 2"],
      say: "Lần này gói số 2 sẽ rơi giữa đường, và không ai báo cho hai máy.",
      beats: [
        {
          button: "Gửi 5 gói",
          run: ["send 5"],
          steps: [
            { to: RECEIVED, say: "Gói 1 tới bình thường." },
            { to: "tcp.segment.lost", say: "Gói 2 rơi mất." },
            {
              to: "tcp.ack.received",
              say: "Gói 3 vẫn tới. Khay hổng một ô, nên lời nhắn vẫn là “chờ 2”.",
            },
            { to: "tcp.ack.received", say: "Gói 4 tới. Lại “chờ 2”." },
            {
              to: "tcp.ack.received",
              say: "Gói 5 tới. Thêm một lần “chờ 2” nữa.",
            },
          ],
        },
      ],
      next: "Tiếp: máy gửi làm gì?",
    },
    {
      name: "Gửi lại",
      say: "Lời nhắn “chờ 2” đã lặp lại ba lần.",
      beats: [
        {
          ask: "Theo bạn, máy gửi sẽ làm gì?",
          options: [
            "Gửi lại cả 5 gói",
            "Chỉ gửi lại gói 2",
            "Báo lỗi, bỏ cả file",
          ],
          correct: 1,
          steps: [
            {
              to: RECEIVED,
              say: "Ba lần nhắc là đủ để đoán gói 2 đã mất. Bản giữ lại bay đi.",
              pace: 1700,
            },
            {
              say: "Chỉ gói 2 phải đi lại, và khay đầy ngay. Người ta gọi lời nhắn đó là ACK.",
            },
          ],
        },
      ],
      next: "Tiếp: rút hẳn dây mạng",
    },
    {
      name: "Đứt mạng",
      setup: [CONNECT, "send 5", CUT],
      shown: CUT,
      say: "Dây mạng bị rút. Không còn gói nào tới, nên cũng không có lời nhắn nào về.",
      beats: [
        {
          button: "Gửi gói số 6",
          run: ["send 1"],
          steps: [
            {
              to: "tcp.segment.lost",
              say: "Gói 6 mất. Máy gửi chỉ còn cách tự canh giờ.",
            },
          ],
        },
        {
          button: "Đợi xem",
          run: ["wait 1s", "wait 2s"],
          steps: [
            {
              to: "tcp.segment.lost",
              say: "Hết 1 giây, nó gửi lại và lại mất. Lần sau nó đợi 2 giây.",
            },
            {
              to: "tcp.segment.lost",
              say: "Vẫn mất. Giờ nó đợi 4 giây, để không dồn thêm vào mạng đang hỏng.",
            },
          ],
        },
        {
          button: "Cắm lại dây",
          run: [RESTORE, "wait 4s"],
          steps: [
            {
              to: "tcp.network.changed",
              say: "Dây đã cắm, nhưng máy gửi vẫn đợi cho hết giờ đã hẹn.",
            },
            {
              say: "File đủ, không hỏng gì. Cái giá là khoảng chờ dài hơn sau mỗi lần thất bại.",
            },
          ],
        },
      ],
    },
  ],
};
