import {
  defineLab,
  defineTool,
  type Lab,
} from "../../visualization/tool-module";
import { runComposeCommand } from "./compose-commands";
import { COMPOSE_SAMPLES } from "./compose-samples";
import { composeScene } from "./compose-scene";
import {
  applyComposeEvent,
  createComposeState,
  impacts,
  isUp,
  type ComposeState,
} from "./compose-state";
import { composeStory } from "./compose-story";
import { ComposeSetup } from "./ComposeSetup";
import { ComposeStateView } from "./ComposeStateView";
import { parseCompose } from "./parse-compose";

const EVENT_LABELS: Readonly<Partial<Record<string, string>>> = {
  "compose.network.created": "Tạo network",
  "compose.network.removed": "Gỡ network",
  "compose.network.attached": "Nối vào network",
  "compose.network.detached": "Rời network",
  "compose.volume.created": "Tạo volume",
  "compose.volume.removed": "Xóa volume",
  "compose.service.created": "Tạo container",
  "compose.service.started": "Khởi động",
  "compose.service.healthy": "Healthcheck đạt",
  "compose.service.unhealthy": "Healthcheck không đạt",
  "compose.service.completed": "Chạy xong",
  "compose.service.crashed": "Ứng dụng thoát vì lỗi",
  "compose.retry.changed": "Đổi cách ứng dụng thử lại",
  "compose.condition.changed": "Đổi điều kiện chờ",
  "compose.service.blocked": "Không khởi động được",
  "compose.service.stopped": "Dừng",
  "compose.service.removed": "Xóa container",
  "compose.healthcheck.broken": "Làm hỏng healthcheck",
  "compose.healthcheck.fixed": "Sửa healthcheck",
  "compose.port.changed": "Đổi cổng",
};

const project: Lab<ComposeState>["project"] = (state, event) => {
  const { service, network, volume } = event.payload;
  const subject = [service, network ?? volume].filter(Boolean).join(" · ");
  return {
    state: applyComposeEvent(state, event),
    caption: `${EVENT_LABELS[event.type] ?? event.type} · ${subject}`,
  };
};

const DOCS = "https://docs.docker.com";

export default defineTool({
  id: "compose",
  title: "Docker Compose",
  order: 3.5,
  labs: [
    defineLab<ComposeState>({
      id: "docker-compose",
      title: "Docker Compose",
      topic: "Docker Compose · Service, network và thứ tự khởi động",
      description:
        "Dán docker-compose.yml của bạn hoặc chọn một mẫu, rồi xem các service khởi động và phụ thuộc nhau ra sao.",
      story: composeStory,
      examples: [
        "docker compose up -d",
        "probe host 8080",
        "probe api db",
        "docker compose stop db",
        "docker compose ps -a",
        "probe api db",
        "docker compose start db",
        "probe api db",
        "docker compose down",
        "health fail db",
        "docker compose up -d",
        "health pass db",
        "docker compose up -d",
        "docker compose ps",
      ],
      initialState: createComposeState(
        parseCompose(COMPOSE_SAMPLES[0]!.source).project!,
      ),
      execute: (state, command, number) =>
        runComposeCommand(state, command, {
          executionId: `compose-${number}`,
          occurredAt: "2000-01-01T00:00:00.000Z",
        }),
      project,
      summarize: (state) => {
        const names = state.project.services.map(({ name }) => name);
        const up = names.filter((name) => isUp(state, name)).length;
        return `${up} trên ${names.length} service đang chạy, ${impacts(state).length} service bị ảnh hưởng`;
      },
      scene: composeScene,
      StateView: ComposeStateView,
      fromSource: (source) => {
        const { project } = parseCompose(source);
        return project && createComposeState(project);
      },
      Setup: ComposeSetup,
      lesson: {
        problem:
          "Bạn chạy docker compose up, mọi container đều Up mà API vẫn báo không kết nối được cơ sở dữ liệu.",
        observe:
          "Mũi tên đứt là depends_on, mỗi mảng màu là một network. Xem service nào phải chờ và nhãn trên mũi tên nói nó chờ điều gì.",
        steps: [
          "Bấm Chạy file này. db khởi động trước, api chỉ chạy sau khi healthcheck của db đạt, web chạy cuối.",
          "Chạy docker compose stop db. api vẫn chạy nhưng thiếu db, web bị ảnh hưởng gián tiếp.",
          "Chạy docker compose up -d để bật lại, rồi probe web db. web và db không có network chung nên không gọi được nhau.",
          "Chạy change port web 8080 9090. Compose tạo lại container, và cổng cũ không còn trả lời.",
          "Chạy docker compose down, health fail db rồi docker compose up -d. api không khởi động được vì db không khỏe.",
        ],
        explanation:
          "depends_on chỉ quyết định thứ tự khởi động. Viết dạng ngắn thì Compose chờ container chạy, chưa chắc ứng dụng bên trong đã sẵn sàng. Muốn chờ sẵn sàng, cần healthcheck cùng condition: service_healthy. Sau khi đã chạy, Compose không dừng các service khác khi một service chết, nên ứng dụng phải tự kết nối lại.",
        limits: [
          "Healthcheck mặc định là đạt. Bạn đổi kết quả bằng health fail và health pass, bài không chạy lệnh trong test.",
          "Service mà service khác chờ bằng service_completed_successfully được coi là tác vụ chạy một lần và luôn thoát với mã 0.",
          "Bài chỉ biết container có chạy và có chung network hay không. Bài không biết ứng dụng nghe ở cổng nào.",
          "Bình thường mọi ứng dụng được coi là tự thử lại. retry off SERVICE đổi ứng dụng thành loại thoát ngay khi service nó cần chưa đạt healthcheck.",
          "probe, health, retry và change là thao tác của bài học. change cho kết quả như khi bạn sửa file rồi chạy lại docker compose up -d, nhưng không sửa file trong khung soạn thảo.",
          "docker compose ps thật in thêm image, lệnh và thời gian. Tên container thật có thêm tên dự án ở đầu.",
          "Không đọc .env, include, extends và file override.",
        ],
        sources: [
          {
            label: "Docker · Thứ tự khởi động trong Compose",
            href: `${DOCS}/compose/how-tos/startup-order/`,
          },
          {
            label: "Docker · Mạng trong Compose",
            href: `${DOCS}/compose/how-tos/networking/`,
          },
          {
            label: "Compose file · Tham chiếu services",
            href: `${DOCS}/reference/compose-file/services/`,
          },
          {
            label: "Docker · docker compose down",
            href: `${DOCS}/reference/cli/docker/compose/down/`,
          },
        ],
        quiz: {
          question:
            "api có depends_on: [db] dạng ngắn, db có healthcheck. api khởi động khi nào?",
          options: [
            "Khi healthcheck của db đạt",
            "Ngay sau khi container db chạy",
            "Khi db đã nhận được kết nối",
          ],
          correct: 1,
          explanation:
            "Dạng ngắn tương đương service_started. Muốn chờ healthcheck, phải viết condition: service_healthy.",
        },
      },
    }),
  ],
});
