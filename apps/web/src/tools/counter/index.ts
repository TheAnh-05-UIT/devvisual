import type { Scene } from "../../visualization/scene";
import { narrateRun } from "../../visualization/moment";
import {
  defineLab,
  defineTool,
  type LabLesson,
  type Moment,
} from "../../visualization/tool-module";
import { readCounterStep, runCounterCommand } from "./counter-demo";
import { CounterStateView } from "./CounterStateView";

function counterScene(moment: Moment<number>): Scene {
  const step = moment.event && readCounterStep(moment.event);
  return {
    layout: "lanes",
    lanes: ["Đầu vào", "Trạng thái"],
    nodes: [
      {
        id: "command",
        icon: "terminal",
        title: "Lệnh add",
        status: step ? `Đang cộng ${step.amount}` : "Chờ lệnh",
        tone: step ? "active" : "neutral",
        lane: 0,
        explanation:
          "Mỗi số trong lệnh add tạo một sự kiện riêng. Lệnh show chỉ đọc và không tạo sự kiện.",
      },
      {
        id: "counter",
        icon: "counter",
        title: `Bộ đếm = ${moment.state}`,
        status: step ? `Trước đó là ${moment.before}` : "Đang giữ giá trị",
        tone: step ? "ok" : "neutral",
        lane: 1,
        explanation:
          "Bộ đếm chỉ đổi khi nhận sự kiện. Phát lại các sự kiện theo đúng thứ tự luôn cho cùng một giá trị.",
        facts: [["Khoảng cho phép", "0 đến 99"]],
      },
    ],
    edges: [
      {
        id: "write",
        from: "command",
        to: "counter",
        arrow: true,
        description: "Lệnh add gửi sự kiện cộng tới bộ đếm.",
      },
    ],
    flows: step
      ? [
          {
            path: ["command", "counter"],
            label: `+${step.amount}`,
            outcome: "delivered",
            description: `Cộng ${step.amount} vào bộ đếm.`,
          },
        ]
      : [],
    narration: step
      ? `Sự kiện cộng ${step.amount} đưa bộ đếm từ ${moment.before} lên ${moment.state}.`
      : narrateRun(
          moment,
          "Chạy add 2 3 để thấy hai sự kiện lần lượt đi tới bộ đếm.",
        ),
  };
}

const base = {
  topic: "Làm quen · Lệnh, sự kiện và phát lại",
  execute(state: number, command: string, number: number) {
    const result = runCounterCommand(state, command, number);
    return { ...result, nextState: result.nextState.value };
  },
  project(state: number, event: Parameters<typeof readCounterStep>[0]) {
    const step = readCounterStep(event);
    return step
      ? { state: step.value, caption: `Cộng ${step.amount}` }
      : { state, caption: event.type };
  },
  summarize: (state: number) => `Giá trị ${state}`,
  scene: counterScene,
  StateView: CounterStateView,
};

const limits = [
  "Bộ đếm là ví dụ của DevVisual để làm quen với giao diện, không mô phỏng công cụ nào.",
];
const sources: LabLesson["sources"] = [
  {
    label: "Martin Fowler · Event Sourcing",
    href: "https://martinfowler.com/eaaDev/EventSourcing.html",
  },
];

export default defineTool({
  id: "counter",
  title: "Làm quen",
  order: 0,
  labs: [
    defineLab<number>({
      ...base,
      id: "command-state",
      title: "Lệnh và trạng thái",
      description: "Quan sát cách một lệnh làm thay đổi giá trị của bộ đếm.",
      initialState: 0,
      examples: ["add 2 3", "show"],
      lesson: {
        problem:
          "Bạn chạy một lệnh và chỉ thấy kết quả cuối. Khi kết quả sai, bạn không biết nó sai ở bước nào.",
        observe:
          "Mỗi con số trong lệnh add là một gói đi tới bộ đếm. Bộ đếm đổi giá trị sau từng gói.",
        steps: [
          "Chạy add 2 3 để cập nhật bộ đếm qua hai bước.",
          "Chọn một bước trong dòng sự kiện để xem giá trị tại thời điểm đó.",
          "Chạy show để đọc giá trị mới nhất.",
        ],
        explanation:
          "Lệnh add tạo sự kiện cho mỗi lần cộng. Lệnh show đọc trạng thái và không tạo sự kiện thay đổi.",
        limits,
        sources,
        quiz: {
          question: "Chạy add 4 rồi show. Dòng sự kiện có mấy lần cộng?",
          options: ["Một lần", "Hai lần", "Không lần nào"],
          correct: 0,
          explanation:
            "Chỉ add 4 tạo sự kiện cộng. show đọc giá trị rồi trả lại nguyên trạng thái.",
        },
      },
    }),
    defineLab<number>({
      ...base,
      id: "event-playback",
      title: "Sự kiện và phát lại",
      description:
        "Lùi về một bước trước để hiểu trạng thái hiện tại hình thành như thế nào.",
      initialState: 10,
      examples: ["add 1 2 3", "show"],
      lesson: {
        problem:
          "Hệ thống đang ở trạng thái lạ. Bạn cần biết nó đã đi qua những bước nào để tới đó.",
        observe:
          "Kéo thanh thời gian về đầu rồi phát lại. Bộ đếm đi lại đúng con đường cũ.",
        steps: [
          "Chạy add 1 2 3 để tạo ba sự kiện có thứ tự.",
          "Chọn Về đầu rồi chọn Phát, hoặc tiến từng bước.",
          "Quay lại một bước cũ, rồi chạy show để so sánh với giá trị đang xem.",
        ],
        explanation:
          "Phát lại chỉ thay đổi bước đang xem. Lệnh mới vẫn dùng giá trị mới nhất của phiên.",
        limits,
        sources,
        quiz: {
          question:
            "Bạn đang xem lại bước có giá trị 11, giá trị mới nhất là 16. Chạy add 1 cho kết quả nào?",
          options: ["12", "17", "11"],
          correct: 1,
          explanation:
            "Lệnh mới luôn chạy trên trạng thái mới nhất, không phải trên bước đang xem lại.",
        },
      },
    }),
  ],
});
