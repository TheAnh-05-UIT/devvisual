// Titles only. The text of each article sits in articles/<slug>.md.
export type ArticleEntry = Readonly<{
  slug: string;
  /** A question that people meet at work. */
  title: string;
  tool: string;
  /** Labs the reader can open afterwards, the main one first. */
  labs: readonly [string, ...string[]];
}>;

export const articleGroups = [
  {
    title: "Nền tảng",
    articles: [
      {
        slug: "linux",
        title: "Vì sao máy chủ cứ hỏi bạn đang đứng ở đâu?",
        tool: "Linux",
        labs: [
          "linux-paths",
          "linux-files",
          "linux-permissions",
          "linux-processes",
        ],
      },
      {
        slug: "git",
        title: "Làm sao nhiều người sửa chung mà không giẫm lên nhau?",
        tool: "Git",
        labs: ["git-staging", "git-branches"],
      },
    ],
  },
  {
    title: "Mạng máy tính",
    articles: [
      {
        slug: "network-request",
        title: "Khi bạn mở một trang web, máy hỏi ai trước?",
        tool: "Một yêu cầu web",
        labs: ["network-request"],
      },
      {
        slug: "dns",
        title: "Vì sao đổi địa chỉ web xong vẫn phải chờ?",
        tool: "DNS",
        labs: ["dns-resolution"],
      },
      {
        slug: "subnet",
        title: "Số /24 sau địa chỉ dùng để làm gì?",
        tool: "Subnet",
        labs: ["subnet-planning"],
      },
      {
        slug: "routing",
        title: "Không ai biết cả con đường, sao gói tin vẫn tới?",
        tool: "Định tuyến",
        labs: ["network-routing"],
      },
      {
        slug: "tcp",
        title: "Mạng hay làm rơi gói, sao file vẫn nguyên vẹn?",
        tool: "TCP",
        labs: ["tcp-retransmission"],
      },
      {
        slug: "https",
        title: "Ổ khóa trên trình duyệt hứa điều gì?",
        tool: "HTTPS và nginx",
        labs: ["https-load-balancer"],
      },
    ],
  },
  {
    title: "Đóng gói và triển khai",
    articles: [
      {
        slug: "docker",
        title: "Vì sao chạy ở máy tôi mà hỏng ở máy chủ?",
        tool: "Docker",
        labs: ["docker-lifecycle", "docker-resources"],
      },
      {
        slug: "compose",
        title: "Làm sao bật cả ứng dụng bằng một lệnh?",
        tool: "Docker Compose",
        labs: ["docker-compose"],
      },
      {
        slug: "kubernetes",
        title: "Ai trông máy chủ khi cả nhóm đi ngủ?",
        tool: "Kubernetes",
        labs: ["kubernetes-self-healing"],
      },
      {
        slug: "cicd",
        title: "Vì sao gộp code mỗi ngày lại đỡ đau hơn?",
        tool: "CI/CD",
        labs: ["cicd-pipeline"],
      },
    ],
  },
  {
    title: "Vận hành",
    articles: [
      {
        slug: "postgresql",
        title: "Khi nào database được phép nói “đã lưu”?",
        tool: "PostgreSQL",
        labs: ["postgres-failover"],
      },
      {
        slug: "terraform",
        title: "Vì sao nên vẽ máy chủ ra trước khi dựng?",
        tool: "Terraform",
        labs: ["terraform-plan"],
      },
      {
        slug: "prometheus",
        title: "Làm sao biết web hỏng trước khi khách gọi?",
        tool: "Prometheus",
        labs: ["prometheus-alerts"],
      },
    ],
  },
] as const satisfies readonly {
  title: string;
  articles: readonly ArticleEntry[];
}[];

export const articles: readonly ArticleEntry[] = articleGroups.flatMap(
  ({ articles }) => articles as readonly ArticleEntry[],
);

export type ArticleSlug =
  (typeof articleGroups)[number]["articles"][number]["slug"];

export const articlePath = (slug: ArticleSlug) => `/articles/${slug}` as const;

export const articleForLab = (labId: string) =>
  articles.find(({ labs }) => labs.includes(labId));
