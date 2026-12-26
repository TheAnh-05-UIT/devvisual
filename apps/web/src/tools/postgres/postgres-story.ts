import type { Story } from "../../visualization/story";
import { PostgresPicture } from "./postgres-picture";
import type { PostgresState } from "./postgres-state";

const ORDER = 'psql -c "INSERT INTO orders DEFAULT VALUES"';
const SYNC = "patronictl edit-config -s synchronous_mode=true --force";

export const postgresStory: Story<PostgresState> = {
  question: "Vì sao đơn “đã lưu” vẫn biến mất?",
  teaser: "Rút điện máy chính đúng lúc bản sao còn kẹt giữa đường.",
  hue: "sky",
  size: { wide: [1092, 332], tall: [390, 440] },
  Picture: PostgresPicture,
  cover: { scene: 2, frame: -1, crop: [590, 0, 490, 306] },
  real: {
    "lag on": "tc qdisc add dev eth0 root netem delay 3000ms",
    "lag off": "tc qdisc del dev eth0 root",
    "poweroff db1": "poweroff -f",
  },
  scenes: [
    {
      name: "Bình thường",
      setup: [],
      say: "Mỗi phiếu vàng là một đơn hàng. Bấm thử xem đơn mới đi đâu.",
      beats: [
        {
          button: "Đặt đơn số 3",
          run: [ORDER],
          steps: [
            { to: "postgres.order.written", say: "Đơn số 3 đi tới máy chính." },
            {
              to: "postgres.order.confirmed",
              say: "Máy chính giữ được đơn là báo “Đã lưu” ngay.",
            },
            { say: "Sau đó nó mới chép sang hai máy dự phòng.", pace: 1400 },
          ],
        },
      ],
      next: "Tiếp: làm nghẽn mạng",
    },
    {
      name: "Mạng nghẽn",
      setup: [ORDER, "lag on"],
      shown: "tc qdisc add dev eth0 root netem delay 3000ms",
      say: "Đường nối giữa các máy đang nghẽn. Đặt thêm một đơn nữa.",
      beats: [
        {
          button: "Đặt đơn số 4",
          run: [ORDER],
          steps: [
            {
              to: "postgres.order.written",
              say: "Hai bản chép rời máy chính, rồi kẹt giữa đường.",
              pace: 1500,
            },
            {
              say: "Khách đã thấy “Đã lưu”, dù mới có một máy giữ đơn 4.",
            },
          ],
        },
      ],
      next: "Tiếp: rút điện máy chính",
    },
    {
      name: "Mất điện",
      setup: [ORDER, "lag on", ORDER],
      say: "Đúng lúc này db1 mất điện.",
      beats: [
        {
          ask: "Theo bạn, đơn số 4 sẽ ra sao?",
          options: ["Vẫn còn ở db2", "Mất hẳn", "Khách được báo lỗi"],
          correct: 1,
          run: ["poweroff db1"],
          steps: [
            {
              to: "postgres.instance.stopped",
              say: "db1 tắt. Hai bản chép dở dang mất theo.",
            },
            {
              say: "db2 lên thay, nhưng chưa từng nhận đơn 4. Khách vẫn tưởng đã đặt xong.",
            },
          ],
        },
      ],
      next: "Tiếp: sửa thế nào?",
    },
    {
      name: "Cách sửa",
      setup: [ORDER, SYNC, "lag on"],
      shown: SYNC,
      say: "Bật chế độ đồng bộ: chỉ báo “Đã lưu” khi có thêm một máy giữ đơn.",
      beats: [
        {
          button: "Đặt lại đơn số 4",
          run: [ORDER],
          steps: [
            {
              to: "postgres.order.written",
              say: "Mạng vẫn nghẽn, nên lần này khách phải chờ.",
              pace: 1500,
            },
            {
              to: "postgres.order.replicated",
              say: "Bản chép cho db2 nhích từng chút một.",
              pace: 2600,
            },
            { say: "db2 đã giữ đơn 4. Bây giờ khách mới thấy “Đã lưu”." },
          ],
        },
        {
          button: "Rút điện db1 lần nữa",
          run: ["poweroff db1"],
          steps: [
            { to: "postgres.instance.stopped", say: "db1 tắt." },
            {
              say: "db2 lên thay và đơn 4 vẫn còn. Cái giá là mỗi lần lưu chậm hơn.",
            },
          ],
        },
      ],
    },
  ],
};
