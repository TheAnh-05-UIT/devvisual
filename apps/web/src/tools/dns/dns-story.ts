import { inFile, type Story } from "../../visualization/story";
import { DnsPicture } from "./dns-picture";
import type { DnsState } from "./dns-state";

const OPEN = "dig www.example.com";
const MOVE = "zone set www 203.0.113.20";
const SHORT = "zone set www 203.0.113.10 60";
const MOVE_SHORT = "zone set www 203.0.113.20 60";

export const dnsStory: Story<DnsState> = {
  question: "Đổi địa chỉ rồi, sao khách vẫn vào máy cũ?",
  teaser: "Sổ gốc đã sửa, nhưng cuốn sổ khách đang tra thì chưa.",
  hue: "mint",
  size: { wide: [1092, 332], tall: [390, 452] },
  Picture: DnsPicture,
  cover: { scene: 1, frame: -1, crop: [320, 0, 490, 306] },
  real: {
    [MOVE]: inFile("www  300  IN  A  203.0.113.20"),
    [SHORT]: inFile("www  60  IN  A  203.0.113.10"),
    [MOVE_SHORT]: inFile("www  60  IN  A  203.0.113.20"),
    "wait 5m": "",
    "wait 60s": "",
  },
  scenes: [
    {
      name: "Lần đầu",
      setup: [],
      say: "Khách gõ tên web, nhưng máy cần một địa chỉ. Xem khách hỏi ai.",
      beats: [
        {
          button: "Khách mở trang",
          run: [OPEN],
          steps: [
            {
              to: "dns.query.sent",
              say: "Khách hỏi một máy tra hộ, tên là resolver. Sổ của nó đang trống.",
            },
            {
              to: "dns.server.answered",
              say: "Nó đi hỏi từng nơi, tới tận sổ gốc của tên miền.",
              pace: 1300,
            },
            {
              say: "Nó chép lại để dùng trong 5 phút. Khách vào đúng máy .10.",
            },
          ],
        },
      ],
      next: "Tiếp: chuyển sang máy mới",
    },
    {
      name: "Đổi địa chỉ",
      setup: [OPEN],
      say: "Bạn dựng máy mới .20, giờ chỉ còn sửa sổ gốc.",
      beats: [
        {
          button: "Sửa sổ gốc",
          run: [MOVE],
          steps: [
            { say: "Sổ gốc đã ghi .20. Không ai báo cho cuốn sổ chép cả." },
          ],
        },
        {
          ask: "Khách mở lại trang. Theo bạn, khách vào đâu?",
          options: ["Máy mới .20", "Máy cũ .10", "Không vào được"],
          correct: 1,
          run: [OPEN],
          steps: [
            {
              to: "dns.query.sent",
              say: "Bản chép còn hạn, nên resolver không hỏi lại sổ gốc.",
            },
            { say: "Khách vẫn vào máy cũ, dù bạn đã đổi xong." },
          ],
        },
      ],
      next: "Tiếp: bạn thử kiểm tra",
    },
    {
      name: "Hai người",
      say: "Bạn muốn kiểm tra, nên hỏi thẳng sổ gốc.",
      beats: [
        {
          button: "Hỏi sổ gốc",
          run: ["dig @ns1.example.com www.example.com"],
          steps: [
            {
              say: "Bạn vào máy mới và tưởng đã xong. Cùng lúc đó khách vẫn ở máy cũ.",
            },
          ],
        },
        {
          button: "Đợi hết 5 phút",
          run: ["wait 5m", OPEN],
          steps: [
            {
              to: "dns.clock.moved",
              say: "Hết giờ, dòng cũ bị xóa khỏi sổ chép.",
            },
            {
              say: "Lần này resolver hỏi lại, và khách sang máy mới. Hạn nhớ đó gọi là TTL.",
            },
          ],
        },
      ],
      next: "Tiếp: làm sao cho nhanh?",
    },
    {
      name: "Cách sửa",
      setup: [SHORT, OPEN],
      shown: inFile("www  60  IN  A  203.0.113.10"),
      say: "Làm lại từ đầu. Trước ngày chuyển, bạn hạ hạn nhớ còn 1 phút.",
      beats: [
        {
          button: "Đổi sang máy mới",
          run: [MOVE_SHORT, OPEN],
          steps: [
            { to: "dns.record.changed", say: "Sổ gốc ghi .20." },
            { say: "Khách vẫn vào máy cũ, nhưng chỉ còn tối đa 1 phút." },
          ],
        },
        {
          button: "Đợi 1 phút",
          run: ["wait 60s", OPEN],
          steps: [
            { to: "dns.clock.moved", say: "Bản chép hết hạn." },
            {
              say: "Khách sang máy mới. Cái giá là resolver phải hỏi sổ gốc thường xuyên hơn.",
            },
          ],
        },
      ],
    },
  ],
};
