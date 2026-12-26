import type { Story } from "../../visualization/story";
import { HttpsPicture } from "./https-picture";
import type { HttpsState } from "./https-state";

const OPEN = "curl https://shop.test/";

export const httpsStory: Story<HttpsState> = {
  question: "Gia hạn chứng chỉ rồi sao vẫn báo lỗi?",
  teaser: "Thẻ mới nằm trên đĩa, còn nginx vẫn chìa thẻ cũ trong tay.",
  hue: "mint",
  size: { wide: [1092, 332], tall: [390, 450] },
  Picture: HttpsPicture,
  cover: { scene: 2, frame: -1, crop: [333, 4, 520, 325] },
  real: { "cert expire": "" },
  scenes: [
    {
      name: "Bình thường",
      setup: [],
      say: "Khách mở trang qua nginx. Để ý tấm thẻ nginx đang cầm trên tay.",
      beats: [
        {
          button: "Mở trang",
          run: [OPEN],
          steps: [
            {
              to: "https.tls.certificate",
              say: "Việc đầu tiên nginx làm là chìa thẻ ra cho trình duyệt xem.",
              pace: 1200,
            },
            {
              to: "https.backend.answered",
              say: "Thẻ còn hạn, nên yêu cầu được đi tiếp vào trong.",
              pace: 1200,
            },
            { say: "Khách thấy trang. Tấm thẻ đó gọi là chứng chỉ." },
          ],
        },
      ],
      next: "Tiếp: tua tới ngày hết hạn",
    },
    {
      name: "Hết hạn",
      setup: [],
      say: "Thẻ nào cũng có ngày hết hạn.",
      beats: [
        {
          button: "Tua ba tháng",
          run: ["cert expire"],
          steps: [
            { say: "Cả hai tấm đều hết hạn: tấm trên đĩa và tấm trên tay." },
          ],
        },
        {
          button: "Mở trang",
          run: [OPEN],
          steps: [
            {
              to: "https.tls.certificate",
              say: "nginx vẫn chìa thẻ như mọi khi.",
              pace: 1200,
            },
            {
              say: "Trình duyệt xem rồi dừng lại. Chưa có yêu cầu nào được gửi đi.",
            },
          ],
        },
      ],
      next: "Tiếp: gia hạn",
    },
    {
      name: "Đã gia hạn",
      say: "Bạn xin thẻ mới.",
      beats: [
        {
          button: "Gia hạn chứng chỉ",
          run: ["certbot renew"],
          steps: [{ say: "Báo thành công. Thẻ mới đã nằm trên đĩa." }],
        },
        {
          ask: "Khách mở lại trang thì sao?",
          options: ["Vào được ngay", "Vẫn báo hết hạn", "Chậm hơn"],
          correct: 1,
          run: [OPEN],
          steps: [
            {
              to: "https.tls.certificate",
              say: "nginx chìa ra tấm nó đang cầm, không phải tấm trên đĩa.",
              pace: 1200,
            },
            {
              say: "Vẫn lỗi. nginx chỉ đọc đĩa lúc khởi động hoặc khi được bảo đọc lại.",
            },
          ],
        },
      ],
      next: "Tiếp: sửa thế nào?",
    },
    {
      name: "Cách sửa",
      say: "Thẻ mới có sẵn rồi, chỉ cần nginx cầm nó lên.",
      beats: [
        {
          button: "Bảo nginx đọc lại",
          run: ["nginx -s reload"],
          steps: [{ say: "nginx lấy thẻ mới từ đĩa. Trang không phải tắt." }],
        },
        {
          button: "Mở trang",
          run: [OPEN],
          steps: [
            {
              to: "https.tls.certificate",
              say: "Lần này thẻ còn hạn.",
              pace: 1200,
            },
            {
              say: "Vào được. Cái giá là phải tự động hóa cả hai việc: gia hạn và đọc lại.",
            },
          ],
        },
      ],
    },
  ],
};
