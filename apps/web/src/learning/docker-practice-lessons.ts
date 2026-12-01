import type { GuidedLesson } from "./course-lessons";
import { pullImage, type DockerGuideStep } from "./docker-guides";

export const PRACTICE_NOTE = "Dữ liệu giữ lại";

const step = (
  check: DockerGuideStep["check"],
  title: string,
  command: string,
  instruction: string,
  hint: string,
): DockerGuideStep => ({ check, title, command, instruction, hint });

const stopDemo = step(
  "demo-stopped",
  "Dừng container",
  "docker stop demo",
  "Dừng demo và tìm trạng thái Đã dừng trong bảng.",
  "Dừng tiến trình giữ lại đối tượng container và ID của nó.",
);

export const lifecycleLesson = {
  kind: "guided",
  slug: "container-lifecycle",
  prerequisites:
    "Biết vai trò của image, daemon và tiến trình container sau hai bài kiến trúc và Dockerfile.",
  labId: "docker-lifecycle",
  title: "Vòng đời container",
  objective:
    "Theo dõi image, tạo và khởi động container, rồi so sánh dừng, chạy lại và xóa.",
  context:
    "Bắt đầu với kho image trống. Dùng tên demo trong bài này để theo dõi cùng một container qua các bước. Mô hình dùng một image BusyBox cố định. Lệnh sleep chỉ mô tả tiến trình mẫu, không chạy hay đếm thời gian thật.",
  steps: [
    { ...pullImage, check: "image-before-container" },
    step(
      "images-before-container",
      "Kiểm tra kho cục bộ",
      "docker image ls",
      "Liệt kê image trước khi chạy container.",
      "Bảng image có BusyBox, bảng container vẫn trống.",
    ),
    step(
      "demo-started",
      "Tạo và khởi động",
      "docker run -d --name demo busybox:1.37.0 sleep 600",
      "Chạy demo và ghi nhớ ID. Lùi một sự kiện để so sánh Đã tạo với Đang chạy.",
      "Khi công việc tạo và khởi động thành công, dòng sự kiện ghi hai bước riêng.",
    ),
    stopDemo,
    step(
      "running-listed",
      "Xem các container đang chạy",
      "docker ps",
      "Kiểm tra vì sao demo đã dừng không có trong kết quả lệnh này.",
      "Lệnh mặc định chỉ liệt kê container đang chạy.",
    ),
    step(
      "all-listed",
      "Xem cả container đã dừng",
      "docker ps -a",
      "Dùng tùy chọn -a để tìm lại demo. So sánh ID với lúc tạo.",
      "Tùy chọn -a gồm cả container đã dừng.",
    ),
    step(
      "demo-restarted",
      "Chạy lại cùng container",
      "docker start demo",
      "Khởi động lại demo và đối chiếu ID cũ.",
      "Lệnh start dùng đối tượng hiện có và không tạo container mới.",
    ),
    stopDemo,
    step(
      "demo-removed",
      "Xóa container đã dừng",
      "docker rm demo",
      "Xóa demo. Kiểm tra demo đã biến mất và image BusyBox vẫn còn.",
      "Image và container có vòng đời riêng. Sau khi xóa demo, dùng docker image ls để xác nhận image vẫn trong kho.",
    ),
  ],
  check: {
    prompt: "Khi xóa demo đã dừng, vì sao image BusyBox vẫn nằm trong kho?",
    explanation:
      "Gỡ container loại bỏ đối tượng container và lớp ghi riêng. Image được quản lý riêng và có thể dùng để tạo container khác.",
  },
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
} satisfies GuidedLesson;

const webCommand =
  "docker run -d --name web --network lab -p 127.0.0.1:8080:80 busybox:1.37.0 httpd -f -p 80";
const clientCommand =
  "docker run -d --name client busybox:1.37.0 httpd -f -p 80";
const nameProbe = "probe container client web";

export const networkingLesson = {
  kind: "guided",
  slug: "container-networking",
  prerequisites:
    "Biết cách chạy container từ image và đọc trạng thái Đang chạy. Khái niệm cổng được giải thích trong bài.",
  labId: "docker-resources",
  title: "Mạng và cổng container",
  objective:
    "Phân biệt đường truy cập qua tên giữa các container với đường từ cổng của máy chạy Engine.",
  context:
    "Cổng là một số dùng để xác định dịch vụ trong kết nối mạng. Bài này mô phỏng bridge mặc định, mạng lab và ánh xạ loopback đến cổng 80. probe là lệnh riêng của DevVisual. Nó đọc trạng thái đã mô hình hóa và không gửi gói tin hay mở cổng thật. Trong Engine thật, địa chỉ gắn, tường lửa và cấu hình định tuyến của máy chạy Engine ảnh hưởng đến truy cập cổng công bố.",
  steps: [
    step(
      "network-created",
      "Tạo mạng lab",
      "docker network create lab",
      "Tạo một mạng bridge do người dùng đặt tên.",
      "Các thành viên của cùng mạng này có thể tìm nhau theo tên trong bài.",
    ),
    step(
      "web-published",
      "Chạy web trên lab",
      webCommand,
      "Kiểm tra web trên lab và cổng 8080 chỉ gắn với 127.0.0.1 của máy chạy Engine.",
      "Địa chỉ loopback, cổng máy chạy Engine và cổng container là ba phần của ánh xạ.",
    ),
    step(
      "client-started",
      "Chạy client trên bridge mặc định",
      clientCommand,
      "Chạy client chưa tham gia lab. Quan sát cột mạng của cả hai.",
      "Cổng được công bố không tự đưa client vào mạng của web.",
    ),
    step(
      "names-unreachable",
      "Thử kiểm tra theo tên trước khi kết nối",
      nameProbe,
      "Dự đoán kết quả rồi gửi lệnh mô phỏng. Bài này cần quan sát lỗi trước khi khắc phục.",
      "client và web cần đang chạy nhưng ở hai mạng khác nhau. Nếu đã nối client vào lab quá sớm, đặt lại phiên để làm lại phép so sánh.",
    ),
    step(
      "client-connected",
      "Nối client vào lab",
      "docker network connect lab client",
      "Kiểm tra client nay cũng thuộc lab.",
      "Lệnh connect thêm một mạng. Nó không xóa tư cách thành viên bridge hiện có.",
    ),
    step(
      "names-reachable",
      "Thử lại theo tên",
      nameProbe,
      "Lặp lại cùng phép kiểm tra sau khi hai container cùng thuộc lab.",
      "Kết quả thành công cho biết mô hình tìm được web theo tên trong lab.",
    ),
    step(
      "host-reachable",
      "Kiểm tra đường từ máy chạy Engine",
      "probe host 8080",
      "So sánh đường cổng 8080 với lần truy cập theo tên vừa rồi.",
      "Đường từ máy chạy Engine dùng địa chỉ loopback và cổng đã công bố.",
    ),
  ],
  check: {
    prompt:
      "Vì sao việc cổng 8080 hoạt động không chứng minh client tìm được web theo tên?",
    explanation:
      "Cổng công bố phục vụ đường từ máy chạy Engine. Truy cập nội bộ theo tên trong bài phụ thuộc việc hai container cùng ở lab.",
  },
  sources: [
    {
      label: "Docker · Mạng bridge",
      href: "https://docs.docker.com/engine/network/drivers/bridge/",
    },
    {
      label: "Docker · Công bố và ánh xạ cổng",
      href: "https://docs.docker.com/engine/network/port-publishing/",
    },
  ],
} satisfies GuidedLesson;

const mounted = (name: "writer" | "reader") =>
  `docker run -d --name ${name} --mount type=volume,src=notes,dst=/data busybox:1.37.0 httpd -f -p 80`;

export const volumeLesson = {
  kind: "guided",
  slug: "volume-persistence",
  prerequisites:
    "Biết dừng và xóa container. Hiểu khái niệm tệp và đường dẫn như /data.",
  labId: "docker-resources",
  title: "Volume và dữ liệu",
  objective:
    "Đọc cùng dữ liệu từ một volume sau khi thay container ghi bằng container đọc.",
  context:
    "Volume là vùng lưu trữ được Docker quản lý, tách khỏi lớp ghi riêng của container. Bài mô phỏng yêu cầu tạo notes trước và lưu một ghi chú tối đa 120 ký tự theo điểm mã Unicode. note là lệnh riêng của DevVisual, làm việc với dữ liệu trong bộ nhớ trình duyệt. Engine thật có thể tạo named volume khi gắn tên chưa tồn tại. Bind mount gắn một đường dẫn cụ thể trên máy chạy Engine. Lớp ghi riêng của container bị mất khi xóa container.",
  steps: [
    step(
      "volume-created",
      "Tạo volume notes",
      "docker volume create notes",
      "Tìm notes trong bảng volume trước khi có dữ liệu hoặc container gắn vào.",
      "Volume tồn tại độc lập với một lần chạy container. Nếu đã ghi đè dữ liệu của phiên, hãy đặt lại để thử khôi phục từ đầu.",
    ),
    step(
      "writer-mounted",
      "Gắn volume vào writer",
      mounted("writer"),
      "Đọc tham số src và dst, rồi kiểm tra writer gắn notes tại /data.",
      "src chỉ tên volume, dst chỉ đường dẫn trong container.",
    ),
    step(
      "note-written",
      "Lưu ghi chú mẫu",
      `note write writer "${PRACTICE_NOTE}"`,
      "Nhập ghi chú mẫu qua writer và đọc kết quả trong bảng volume.",
      "Dữ liệu thuộc volume notes. Dùng đúng nội dung mẫu để nhận biết nó ở bước đọc lại.",
    ),
    step(
      "writer-stopped",
      "Dừng writer",
      "docker stop writer",
      "Dừng writer. Quan sát ghi chú chưa biến mất.",
      "Dừng một container không xóa nó hoặc volume.",
    ),
    step(
      "writer-removed",
      "Xóa writer",
      "docker rm writer",
      "Kiểm tra writer không còn và notes vẫn giữ ghi chú dù hiện chưa gắn.",
      "Đối tượng container và liên kết gắn kết thúc. Volume vẫn tồn tại.",
    ),
    step(
      "reader-mounted",
      "Gắn lại notes vào reader",
      mounted("reader"),
      "Khởi động reader và gắn cùng volume, vào cùng đường dẫn /data.",
      "Container mới có lớp ghi mới nhưng truy cập cùng vùng lưu trữ đã gắn.",
    ),
    step(
      "note-read",
      "Đọc lại qua reader",
      "note read reader",
      "So sánh văn bản đọc được với ghi chú trước khi xóa writer.",
      "Tên reader cho biết container đọc. Dữ liệu đến từ notes.",
    ),
  ],
  check: {
    prompt:
      "Điều gì thay đổi nếu chỉ chạy reader từ cùng image mà bỏ tham số gắn volume?",
    explanation:
      "Reader có cùng nền image và lớp ghi mới. Ghi chú mẫu chỉ có trong notes, nên cần gắn cùng volume để thấy lại nó.",
  },
  sources: [
    {
      label: "Docker · Volume",
      href: "https://docs.docker.com/engine/storage/volumes/",
    },
    {
      label: "Docker · Bind mount",
      href: "https://docs.docker.com/engine/storage/bind-mounts/",
    },
  ],
} satisfies GuidedLesson;
