// Titles only. The text of each article sits in articles/<slug>.md.
export type ArticleEntry = Readonly<{
  slug: string;
  title: string;
  lead: string;
  /** Labs the reader can open afterwards, the main one first. */
  labs: readonly string[];
}>;

export const articleGroups = [
  {
    title: "Nền tảng",
    articles: [
      {
        slug: "linux",
        title: "Linux: từ một nhóm mất máy đến cái cây thư mục",
        lead: "Vì sao mọi máy chủ đều có dấu /, ba nhóm quyền và lệnh kill.",
        labs: [
          "linux-paths",
          "linux-files",
          "linux-permissions",
          "linux-processes",
        ],
      },
      {
        slug: "git",
        title: "Git: khi bản sao thư mục không còn đủ",
        lead: "Từ thư mục báo-cáo-cuối-2 đến công cụ quản lý mã nguồn Linux.",
        labs: ["git-staging", "git-branches"],
      },
    ],
  },
  {
    title: "Mạng máy tính",
    articles: [
      {
        slug: "network-request",
        title: "Điều gì xảy ra khi bạn mở một trang web",
        lead: "Ba câu hỏi nối tiếp nhau: ở đâu, có nghe không, và cho tôi trang này.",
        labs: ["network-request"],
      },
      {
        slug: "dns",
        title: "DNS: cuốn danh bạ không ai giữ nổi một mình",
        lead: "Một file chép tay cho cả Internet, và cái giá của bộ nhớ đệm.",
        labs: ["dns-resolution"],
      },
      {
        slug: "subnet",
        title: "Subnet: vì sao địa chỉ có dấu gạch chéo",
        lead: "Chia một mạng lớn ra, rồi chia luôn cả không gian địa chỉ.",
        labs: ["subnet-planning"],
      },
      {
        slug: "routing",
        title: "Định tuyến: gói tin hỏi đường từng chặng",
        lead: "ARP, bảng định tuyến và NAT qua một gói ping.",
        labs: ["network-routing"],
      },
      {
        slug: "tcp",
        title: "TCP: gửi chắc chắn qua một mạng hay làm mất đồ",
        lead: "Đánh số, xác nhận, gửi lại, và ngày Internet chậm đi một nghìn lần.",
        labs: ["tcp-retransmission"],
      },
      {
        slug: "https",
        title: "HTTPS và máy chủ đứng trước",
        lead: "Ba điều TLS hứa, tấm chứng chỉ 90 ngày và nginx ở cửa vào.",
        labs: ["https-load-balancer"],
      },
    ],
  },
  {
    title: "Đóng gói và triển khai",
    articles: [
      {
        slug: "docker",
        title: "Docker: chuyển cả môi trường, không chỉ mã nguồn",
        lead: "Vì sao chạy được ở máy tôi chưa bao giờ là đủ.",
        labs: ["docker-lifecycle", "docker-resources"],
      },
      {
        slug: "compose",
        title: "Docker Compose: năm lệnh dài thành một file",
        lead: "Cách mô tả cả một nhóm container, và chỗ nó không giúp được.",
        labs: ["docker-compose"],
      },
      {
        slug: "kubernetes",
        title: "Kubernetes: nói điều bạn muốn, để máy tự giữ",
        lead: "Khi một máy không còn đủ và không ai muốn thức canh.",
        labs: ["kubernetes-self-healing"],
      },
      {
        slug: "cicd",
        title: "CI/CD: gộp code mỗi ngày thay vì mỗi quý",
        lead: "Từ những tháng tích hợp đau đớn đến một lần git push.",
        labs: ["cicd-pipeline"],
      },
    ],
  },
  {
    title: "Vận hành",
    articles: [
      {
        slug: "postgresql",
        title: "PostgreSQL: giữ dữ liệu khi máy chính chết",
        lead: "Bản sao, bầu chọn, và lời hứa đằng sau chữ đã lưu.",
        labs: ["postgres-failover"],
      },
      {
        slug: "terraform",
        title: "Terraform: hạ tầng viết được thành file",
        lead: "Vì sao một bản kế hoạch đáng giá hơn trăm lần bấm chuột.",
        labs: ["terraform-plan"],
      },
      {
        slug: "prometheus",
        title: "Prometheus: đi hỏi từng máy xem có khỏe không",
        lead: "Hàng trăm dịch vụ, một chu kỳ đọc số đo, và người trực lúc 2 giờ sáng.",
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
