import { inFile, type Story } from "../../visualization/story";
import { MonitoringPicture } from "./monitoring-picture";
import type { MonitoringState } from "./monitoring-state";

const RULE = "rule add InstanceDown";

export const monitoringStory: Story<MonitoringState> = {
  question: "Máy chết hẳn, sao cảnh báo lại tắt?",
  teaser: "Đường đo đứt đoạn, và chuông im đúng lúc tệ nhất.",
  hue: "peach",
  size: { wide: [1092, 332], tall: [390, 480] },
  Picture: MonitoringPicture,
  cover: { scene: 1, frame: -1, crop: [272, -20, 610, 381] },
  real: {
    "load 95": "",
    "exporter stop": "",
    "exporter start": "",
    "wait 15s": "",
    "wait 30s": "",
    "wait 1m": "",
    "wait 75s": "",
    "wait 105s": "",
    [RULE]: inFile("expr: up == 0, for: 1m"),
  },
  scenes: [
    {
      name: "Quá tải",
      setup: ["wait 1m"],
      say: "Cứ 15 giây, màn hình hỏi máy web một lần rồi vẽ một chấm.",
      beats: [
        {
          button: "Cho máy quá tải",
          run: ["load 95", "wait 30s"],
          steps: [
            {
              to: "monitoring.sample.scraped",
              say: "Chấm mới vọt qua mức 80%.",
            },
            { say: "Chuông chưa kêu. Nó đợi đủ 1 phút để khỏi báo nhầm." },
          ],
        },
        {
          button: "Đợi tiếp",
          run: ["wait 75s"],
          steps: [
            {
              to: "monitoring.alert.fired",
              say: "Quá tải suốt 1 phút, chuông kêu.",
            },
            {
              to: "monitoring.notice.sent",
              say: "Tin tới điện thoại của người trực.",
            },
          ],
        },
      ],
      next: "Tiếp: máy chết hẳn",
    },
    {
      name: "Máy chết",
      say: "Quá tải mãi, rồi máy web đứng hẳn.",
      beats: [
        {
          ask: "Lúc này chuông sẽ ra sao?",
          options: ["Kêu to hơn", "Vẫn kêu", "Im"],
          correct: 2,
          run: ["exporter stop", "wait 15s"],
          steps: [
            {
              to: "monitoring.sample.scraped",
              say: "Màn hình hỏi, nhưng không ai trả lời.",
            },
            {
              say: "Chuông im. Nó chỉ canh số vượt 80%, mà giờ không còn số nào.",
            },
          ],
        },
      ],
      next: "Tiếp: canh sự im lặng",
    },
    {
      name: "Cách sửa",
      say: "Cần thêm một chuông canh chính việc không ai trả lời.",
      beats: [
        {
          button: "Thêm chuông Mất tin",
          run: [RULE],
          steps: [{ say: "Chuông này kêu khi hỏi mà không được trả lời." }],
        },
        {
          button: "Đợi",
          run: ["wait 105s"],
          steps: [
            {
              to: "monitoring.alert.pending",
              say: "Nó cũng đếm đủ 1 phút.",
            },
            {
              to: "monitoring.alert.fired",
              say: "Lần này im lặng cũng làm chuông kêu.",
            },
            {
              to: "monitoring.notice.sent",
              say: "Người trực biết máy đã chết.",
            },
          ],
        },
      ],
      next: "Tiếp: cái giá",
    },
    {
      name: "Cái giá",
      setup: [RULE, "wait 1m"],
      say: "Máy chỉ khởi động lại trong 30 giây thì sao?",
      beats: [
        {
          button: "Tắt máy 30 giây",
          run: ["exporter stop", "wait 30s"],
          steps: [{ say: "Chuông bắt đầu đếm, chưa kêu." }],
        },
        {
          button: "Máy chạy lại",
          run: ["exporter start", "wait 15s"],
          steps: [
            {
              say: "Không ai bị đánh thức vô cớ. Đổi lại, máy chết thật thì 1 phút sau mới biết.",
            },
          ],
        },
      ],
    },
  ],
};
