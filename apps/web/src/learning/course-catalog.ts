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
  kubernetes: "Kubernetes",
  cicd: "CI/CD",
  database: "cơ sở dữ liệu",
  iac: "Terraform",
  monitoring: "giám sát",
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
    outcome: "Từ DNS, subnet và định tuyến đến TCP, HTTPS và cân bằng tải.",
    labPath: "/workspace/network-request",
    labAction: "Thực hành mạng",
  },
  {
    slug: "kubernetes",
    title: "Kubernetes",
    outcome:
      "Khai báo số bản cần chạy, rồi xem cụm tự bù khi Pod và node chết.",
    labPath: "/workspace/kubernetes-self-healing",
    labAction: "Thực hành Kubernetes",
  },
  {
    slug: "cicd",
    title: "CI/CD",
    outcome: "Theo một commit qua kiểm thử, đóng gói, duyệt và phát hành.",
    labPath: "/workspace/cicd-pipeline",
    labAction: "Thực hành CI/CD",
  },
  {
    slug: "database",
    title: "Cơ sở dữ liệu",
    outcome: "Giữ dữ liệu và chuyển máy chính khi PostgreSQL gặp sự cố.",
    labPath: "/workspace/postgres-failover",
    labAction: "Thực hành PostgreSQL",
  },
  {
    slug: "iac",
    title: "Hạ tầng dưới dạng mã",
    outcome: "Đọc kế hoạch của Terraform trước khi nó đụng vào hạ tầng thật.",
    labPath: "/workspace/terraform-plan",
    labAction: "Thực hành Terraform",
  },
  {
    slug: "monitoring",
    title: "Giám sát",
    outcome: "Lần theo hai phút giữa lúc quá tải và lúc điện thoại rung.",
    labPath: "/workspace/prometheus-alerts",
    labAction: "Thực hành Prometheus",
  },
] as const satisfies readonly PracticeTopic[];

export const plannedTopics = [
  {
    title: "Nhật ký và dấu vết",
    outcome: "Ghép log và trace để tìm ra dịch vụ nào làm yêu cầu chậm.",
  },
  {
    title: "Cloud Computing",
    outcome: "Kết nối các khái niệm về tính toán, lưu trữ và mạng.",
  },
] as const;
