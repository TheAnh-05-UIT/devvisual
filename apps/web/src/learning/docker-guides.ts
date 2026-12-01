export type DockerGuideStep = Readonly<{
  check:
    | "image-available"
    | "image-before-container"
    | "images-before-container"
    | "container-started"
    | "images-listed"
    | "demo-started"
    | "demo-stopped"
    | "running-listed"
    | "all-listed"
    | "demo-restarted"
    | "demo-removed"
    | "network-created"
    | "web-published"
    | "client-started"
    | "names-unreachable"
    | "client-connected"
    | "names-reachable"
    | "host-reachable"
    | "volume-created"
    | "writer-mounted"
    | "note-written"
    | "writer-stopped"
    | "writer-removed"
    | "reader-mounted"
    | "note-read";
  title: string;
  instruction: string;
  command: string;
  hint: string;
}>;

export type DockerGuide = Readonly<{
  slug: string;
  labId: "docker-lifecycle" | "docker-resources";
  title: string;
  objective: string;
  steps: readonly DockerGuideStep[];
}>;

export const pullImage: DockerGuideStep = {
  check: "image-available",
  title: "Lấy image mẫu",
  instruction:
    "Đưa image BusyBox vào kho cục bộ. Kiểm tra bảng Image cục bộ sau khi gửi lệnh.",
  command: "docker pull busybox:1.37.0",
  hint: "Kho image ban đầu trống. Lệnh pull đưa image vào kho mà chưa tạo container.",
};

export const dockerGuides = [
  {
    slug: "first-container",
    labId: "docker-lifecycle",
    title: "Chạy container đầu tiên",
    objective:
      "Quan sát image xuất hiện trong kho, rồi tạo và khởi động một container từ image đó.",
    steps: [
      pullImage,
      {
        check: "container-started",
        title: "Tạo và chạy container",
        instruction:
          "Gửi lệnh mẫu. Trong bảng Container mô phỏng, tìm container theo tên bạn đã chọn và kiểm tra trạng thái Đang chạy.",
        command: "docker run -d --name demo busybox:1.37.0 sleep 600",
        hint: "Tùy chọn -d chạy container ở chế độ nền. Khi image còn thiếu, run có thể lấy image rồi mới tạo container. Lùi một bước để phân biệt lúc tạo và lúc khởi động.",
      },
    ],
  },
  {
    slug: "inspect-images",
    labId: "docker-lifecycle",
    title: "Kiểm tra kho image",
    objective:
      "Phân biệt việc thêm một image vào kho với việc chỉ đọc danh sách image.",
    steps: [
      pullImage,
      {
        check: "images-listed",
        title: "Đọc danh sách image",
        instruction:
          "Liệt kê image, rồi so sánh kết quả lệnh với bảng Image cục bộ.",
        command: "docker image ls",
        hint: "Lệnh liệt kê chỉ đọc kho hiện tại. Kết quả xuất hiện mà không có sự kiện thay đổi trạng thái.",
      },
    ],
  },
] as const satisfies readonly DockerGuide[];

export function dockerGuidePath(guide: DockerGuide) {
  return `/courses/docker/lessons/${guide.slug}`;
}
