type PracticeTopic = Readonly<{
  slug: string;
  title: string;
  outcome: string;
  labPath: `/workspace/${string}`;
  labAction: string;
}>;

export const dockerTopic = {
  slug: "docker",
  title: "Docker & Container",
  outcome: "Từ image và cách ly đến vòng đời, mạng và lưu trữ container.",
  labPath: "/workspace/docker-lifecycle",
  labAction: "Thực hành Docker",
} as const satisfies PracticeTopic;

export const courseLabel = {
  docker: "Docker",
  linux: "Linux",
  git: "Git",
  networking: "mạng máy tính",
} as const;

export type CourseSlug = keyof typeof courseLabel;

export const practiceTopics = [
  dockerTopic,
  {
    slug: "linux",
    title: "Linux & Hệ điều hành",
    outcome: "Từ đường dẫn và tệp đến quyền truy cập và tín hiệu tiến trình.",
    labPath: "/workspace/linux-paths",
    labAction: "Thực hành Linux",
  },
  {
    slug: "git",
    title: "Git & Kiểm soát phiên bản",
    outcome: "Theo dõi nội dung được commit và xử lý xung đột giữa hai nhánh.",
    labPath: "/workspace/git-staging",
    labAction: "Thực hành Git",
  },
  {
    slug: "networking",
    title: "Mạng máy tính",
    outcome: "Lần theo yêu cầu từ truy vấn DNS đến phản hồi HTTP.",
    labPath: "/workspace/network-request",
    labAction: "Thực hành mạng",
  },
] as const satisfies readonly PracticeTopic[];

export const plannedTopics = [
  {
    title: "Kubernetes",
    outcome: "Tìm hiểu cách tổ chức và vận hành các nhóm container.",
  },
  {
    title: "CI/CD",
    outcome: "Theo dõi các bước kiểm thử, đóng gói và phát hành.",
  },
  {
    title: "Observability",
    outcome: "Dùng nhật ký, chỉ số và dấu vết để chẩn đoán sự cố.",
  },
  {
    title: "Hạ tầng dưới dạng mã",
    outcome: "Khai báo và xem xét thay đổi hạ tầng.",
  },
  {
    title: "HTTP & TLS",
    outcome: "Theo dõi kết nối, bắt tay TLS và vòng đời yêu cầu.",
  },
  {
    title: "Cloud Computing",
    outcome: "Kết nối các khái niệm về tính toán, lưu trữ và mạng.",
  },
] as const;
