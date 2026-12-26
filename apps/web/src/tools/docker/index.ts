import type { DockerGuide } from "../../learning/docker-guides";
import {
  defineLab,
  defineTool,
  type Lab,
} from "../../visualization/tool-module";
import {
  applyDockerEvent,
  DOCKER_LESSON_IMAGE,
  initialDockerState,
  runDockerCommand,
  type DockerLesson,
  type DockerState,
} from "./docker-lifecycle";
import { advanceDockerGuide } from "./docker-guide-progress";
import { dockerLifecycleScene, dockerResourcesScene } from "./docker-scenes";
import { dockerLifecycleStory, dockerResourcesStory } from "./docker-stories";
import { DockerLifecycleStateView } from "./DockerLifecycleStateView";
import { DockerResourcesStateView } from "./DockerResourcesStateView";

const EVENT_LABELS: Readonly<Partial<Record<string, string>>> = {
  "docker.image.pulled": "Lấy image",
  "docker.image.removed": "Xóa image",
  "docker.container.created": "Tạo container",
  "docker.container.started": "Khởi động container",
  "docker.container.stopped": "Dừng container",
  "docker.container.removed": "Xóa container",
  "docker.network.created": "Tạo mạng",
  "docker.network.connected": "Nối vào mạng lab",
  "docker.volume.created": "Tạo volume",
  "docker.volume.removed": "Xóa volume",
  "docker.container.written": "Ghi vào container",
  "docker.volume.written": "Ghi dữ liệu volume",
};

const execute =
  (lesson: DockerLesson): Lab<DockerState>["execute"] =>
  (state, command, number) =>
    runDockerCommand(
      state,
      command,
      {
        executionId: `docker-${number}`,
        occurredAt: "2000-01-01T00:00:00.000Z",
      },
      lesson,
    );

const base = {
  topic: "Docker · Image và container",
  initialState: initialDockerState,
  project: (state, event) => {
    const { name, image, network, volume } = event.payload;
    return {
      state: applyDockerEvent(state, event),
      caption: `${EVENT_LABELS[event.type] ?? event.type} · ${String(name ?? image ?? network ?? volume)}`,
    };
  },
  advanceGuide: (guide, completed, command, result) =>
    advanceDockerGuide(guide as DockerGuide, completed, command, result),
} satisfies Partial<Lab<DockerState>>;

export default defineTool({
  id: "docker",
  title: "Docker",
  order: 3,
  labs: [
    defineLab<DockerState>({
      ...base,
      id: "docker-lifecycle",
      title: "Từ image đến container",
      description:
        "Quan sát image cục bộ và các trạng thái của container trong phiên mô phỏng.",
      story: dockerLifecycleStory,
      examples: [
        `docker pull ${DOCKER_LESSON_IMAGE}`,
        `docker run -d --name demo ${DOCKER_LESSON_IMAGE} sleep 600`,
        "docker ps",
        "docker stop demo",
        "docker ps -a",
        `docker run -d --name demo ${DOCKER_LESSON_IMAGE} sleep 600`,
        "docker rm demo",
        `docker run -d --name demo ${DOCKER_LESSON_IMAGE} sleep 600`,
        "docker ps",
      ],
      execute: execute("lifecycle"),
      summarize: ({ images, containers }) =>
        `${images.length} image, ${containers.length} container`,
      scene: dockerLifecycleScene,
      StateView: DockerLifecycleStateView,
      lesson: {
        problem:
          "docker ps không thấy container đâu, nhưng khi chạy lại thì Docker báo tên đã được dùng.",
        observe:
          "Image đi từ registry về máy, rồi thành container. Container đã dừng mờ đi nhưng vẫn nằm trên sơ đồ.",
        steps: [
          `Chạy docker pull ${DOCKER_LESSON_IMAGE} rồi docker image ls. Image có trong kho cục bộ mô phỏng. Chưa có container nào.`,
          `Chạy docker run -d --name demo ${DOCKER_LESSON_IMAGE} sleep 600. Lùi một bước để xem trạng thái Đã tạo trước khi container chạy. Nếu chưa có image, run thực hiện bước lấy image trước.`,
          "Chạy docker stop demo rồi so sánh docker ps và docker ps -a. Dùng docker start demo và quan sát mã container vẫn giữ nguyên.",
          `Dừng và xóa demo bằng docker stop demo rồi docker rm demo. Image vẫn còn. Sau khi xóa mọi container dùng image, thử docker image rm ${DOCKER_LESSON_IMAGE}.`,
        ],
        explanation:
          "Một image có thể làm mẫu cho nhiều container. Dừng giữ lại container để bạn khởi động lại, nên tên của nó vẫn bị chiếm. docker ps chỉ liệt kê container đang chạy, thêm -a để thấy tất cả.",
        limits: [
          "Bài mô phỏng một image, không tải dữ liệu và không tính thời gian chạy sleep.",
          "docker ps thật có thêm lệnh và thời gian tạo.",
          "docker stop thật gửi TERM, chờ tối đa 10 giây rồi gửi KILL. sleep chạy làm tiến trình số 1 nên không phản ứng với TERM, vì vậy trạng thái cuối là Exited (137). Bài bỏ qua mười giây chờ.",
        ],
        sources: [
          {
            label: "Docker · Chạy một container",
            href: "https://docs.docker.com/reference/cli/docker/container/run/",
          },
          {
            label: "Docker · Liệt kê container",
            href: "https://docs.docker.com/reference/cli/docker/container/ls/",
          },
        ],
        quiz: {
          question:
            "Bạn dừng demo rồi chạy lại docker run --name demo. Vì sao lỗi?",
          options: [
            "Container demo cũ vẫn còn và giữ tên",
            "Image đã bị xóa",
            "Docker cần khởi động lại",
          ],
          correct: 0,
          explanation:
            "docker stop không xóa container. Dùng docker start để chạy lại hoặc docker rm để giải phóng tên.",
        },
      },
    }),
    defineLab<DockerState>({
      ...base,
      id: "docker-resources",
      title: "Mạng, cổng và volume",
      description:
        "Thử kết nối hai container, quan sát ánh xạ cổng và đọc dữ liệu sau khi thay container.",
      story: dockerResourcesStory,
      examples: [
        "docker network create lab",
        `docker run -d --name web --network lab -p 127.0.0.1:8080:80 ${DOCKER_LESSON_IMAGE} httpd -f -p 80`,
        `docker run -d --name client ${DOCKER_LESSON_IMAGE} httpd -f -p 80`,
        "probe container client web",
        "docker network connect lab client",
        "probe container client web",
        "docker stop web",
        "probe host 8080",
        "docker start web",
        "probe host 8080",
        "docker stop client",
        "docker rm client",
        "docker volume create notes",
        `docker run -d --name writer --mount type=volume,src=notes,dst=/data ${DOCKER_LESSON_IMAGE} httpd -f -p 80`,
        'note write writer "Chào Docker"',
        "docker stop writer",
        "docker rm writer",
        `docker run -d --name reader --mount type=volume,src=notes,dst=/data ${DOCKER_LESSON_IMAGE} httpd -f -p 80`,
        "note read reader",
      ],
      execute: execute("resources"),
      summarize: ({ containers, labNetwork, notesVolume }) =>
        `${containers.length} container. Mạng lab ${labNetwork ? "đã tạo" : "chưa tạo"}. Volume notes ${notesVolume ? "đã tạo" : "chưa tạo"}`,
      scene: dockerResourcesScene,
      StateView: DockerResourcesStateView,
      lesson: {
        problem:
          "Trình duyệt mở được web qua localhost:8080, nhưng container khác gọi web theo tên thì không được.",
        observe:
          "Mỗi mảng màu là một mạng. Hai container chỉ gọi nhau được khi cùng nối vào mạng lab. Đường từ Máy của bạn là một lối riêng.",
        steps: [
          `Tạo mạng lab và chạy lệnh mẫu tạo web. Tạo client trên bridge mặc định bằng docker run -d --name client ${DOCKER_LESSON_IMAGE} httpd -f -p 80.`,
          "Thử probe container client web trước và sau docker network connect lab client. Khi cả hai container cùng ở mạng lab, client tìm được web theo tên.",
          "Thử probe host 8080, rồi docker stop web và thử lại. Cấu hình cổng vẫn còn trong bảng, nhưng ánh xạ chỉ hoạt động khi container đang chạy. Xóa web và dừng rồi xóa client để dọn chỗ cho phần volume.",
          `Tạo notes bằng docker volume create notes. Chạy docker run -d --name writer --mount type=volume,src=notes,dst=/data ${DOCKER_LESSON_IMAGE} httpd -f -p 80.`,
          'Dùng note write writer "Chào Docker". Chạy docker stop writer và docker rm writer. Chạy lại lệnh tạo container với tên reader, vẫn gắn notes, rồi dùng note read reader.',
        ],
        explanation:
          "Cổng công bố và tra tên trên mạng lab là hai đường riêng. Dữ liệu notes thuộc volume và giữ lại trong phiên dù container bị xóa.",
        limits: [
          "probe và note là thao tác của bài học, thay cho curl và việc ghi tệp.",
          "Khi cổng đã bị chiếm, Docker thật để lại một container ở trạng thái Created. Bài không tạo container đó.",
          "note ghi vào volume nếu container có gắn, nếu không thì ghi vào lớp ghi của chính container.",
          "Có một mạng tự tạo tên lab và một volume tên notes.",
        ],
        sources: [
          {
            label: "Docker · Mạng bridge",
            href: "https://docs.docker.com/engine/network/drivers/bridge/",
          },
          {
            label: "Docker · Công bố và ánh xạ cổng",
            href: "https://docs.docker.com/engine/network/port-publishing/",
          },
          {
            label: "Docker · Volume",
            href: "https://docs.docker.com/engine/storage/volumes/",
          },
        ],
        quiz: {
          question:
            "web và client cùng ở mạng lab. web không có -p. client gọi web:80 được không?",
          options: [
            "Không, phải công bố cổng trước",
            "Có, trong cùng mạng không cần -p",
            "Chỉ được từ máy của bạn",
          ],
          correct: 1,
          explanation:
            "-p chỉ mở đường từ máy của bạn vào container. Container cùng mạng gọi thẳng cổng của nhau.",
        },
      },
    }),
  ],
});
