import { practiceTopics } from "./course-catalog";

type CourseSource = Readonly<{ label: string; href: `https://${string}` }>;

export type TheoryLesson = Readonly<{
  kind: "theory";
  slug: string;
  title: string;
  objective: string;
  sections: readonly { title: string; text: string }[];
  sources: readonly CourseSource[];
}>;

export type CourseLesson =
  | TheoryLesson
  | Readonly<{ kind: "practice"; title: string; href: `/workspace/${string}` }>
  | Readonly<{ kind: "planned"; title: string }>;

type CourseOutline = Readonly<{
  audience: string;
  prerequisites: string;
  objectives: readonly string[];
  modules: readonly { title: string; lessons: readonly CourseLesson[] }[];
}>;

type PracticeTopic = (typeof practiceTopics)[number];
export type Course = CourseOutline & { topic: PracticeTopic };

const containerGuide = {
  label: "Docker Learn · Container là gì?",
  href: "https://docs.docker.com/learn/content/what-is-a-container/",
} as const;

const outlines: Record<PracticeTopic["slug"], CourseOutline> = {
  docker: {
    audience:
      "Người mới muốn hiểu cách một ứng dụng được đóng gói và chạy bằng container.",
    prerequisites:
      "Nên biết ứng dụng có thể chạy như một tiến trình và có thể đọc một lệnh ngắn. Bạn chỉ cần trình duyệt.",
    objectives: [
      "Giải thích vấn đề khác biệt môi trường khi đưa ứng dụng sang máy khác.",
      "Phân biệt image và container, rồi chỉ ra vai trò của client, daemon và registry.",
      "Quan sát việc tạo và chạy container trong bài mô phỏng.",
    ],
    modules: [
      {
        title: "Từ lỗi môi trường đến container",
        lessons: [
          {
            kind: "theory",
            slug: "why-docker",
            title: "Vì sao cần Docker?",
            objective:
              "Giải thích việc đóng gói ứng dụng giúp giảm lỗi do khác môi trường như thế nào.",
            sections: [
              {
                title: "Cùng mã nguồn, khác kết quả",
                text: "Một dịch vụ chạy trên máy bạn nhưng lỗi ở máy đồng đội vì thiếu thư viện. Mã nguồn giống nhau, song hệ điều hành, phiên bản thư viện và cách khởi động có thể khác. Bạn cần mô tả cả môi trường chạy, ngoài việc gửi mã nguồn.",
              },
              {
                title: "Ứng dụng được đóng gói ra sao?",
                text: "Image chứa tệp ứng dụng, các phụ thuộc và cấu hình khởi động. Với container Linux trên Docker Engine 29, các tiến trình trong container dùng chung nhân Linux với hệ điều hành chạy Engine. Trên macOS và Windows, Docker Desktop dùng môi trường máy ảo Linux để chạy container Linux. Image vẫn cần phù hợp với hệ điều hành và kiến trúc mà Engine dùng để chạy container.",
              },
              {
                title: "Thử tự giải thích",
                text: "Bạn và đồng đội dùng hai phiên bản khác nhau của một thư viện. Nếu cả hai chạy cùng image trên máy tương thích, phần nào được chuẩn hóa? Đó là bản thư viện được đóng gói trong image. Các thiết lập bên ngoài như mạng, cấu hình và dữ liệu vẫn có thể khác.",
              },
            ],
            sources: [containerGuide],
          },
          { kind: "planned", title: "Máy ảo, tiến trình và cách ly" },
        ],
      },
      {
        title: "Kiến trúc Docker và cách tạo image",
        lessons: [
          {
            kind: "theory",
            slug: "docker-architecture",
            title: "Docker hoạt động như thế nào?",
            objective:
              "Lần theo yêu cầu từ Docker CLI đến daemon và phân biệt image với container.",
            sections: [
              {
                title: "Client, daemon và registry",
                text: "Client là công cụ dòng lệnh Docker. Nó gửi yêu cầu qua API đến daemon, chương trình chạy nền quản lý image và container trên máy chạy Engine. Registry là dịch vụ lưu và phân phối image. Khi bạn yêu cầu tải image, daemon lấy các lớp còn thiếu từ registry rồi lưu image vào kho cục bộ. Việc có image trong kho chưa tạo ra tiến trình đang chạy.",
              },
              {
                title: "Từ image đến tiến trình",
                text: "Docker dùng các lớp chỉ đọc của image làm nền và thêm một lớp có thể ghi cho container. Khi khởi động, tiến trình chạy trong môi trường của container. Có thể tạo nhiều container từ cùng một image. Chúng có lớp ghi riêng và có thể chia sẻ dữ liệu nếu bạn chủ động gắn cùng một volume.",
              },
              {
                title: "Điều bạn sẽ thấy trong bài mô phỏng",
                text: "Hãy quan sát cả danh sách image và trạng thái container trước và sau khi chạy lệnh. Mô phỏng trong trình duyệt biểu diễn các thay đổi trạng thái bằng dữ liệu có sẵn. Nó không khởi động tiến trình hoặc kết nối đến registry hay Docker daemon.",
              },
            ],
            sources: [
              {
                label: "Tài liệu Docker Engine",
                href: "https://docs.docker.com/engine/",
              },
              containerGuide,
              {
                label: "Docker · Các lớp lưu trữ",
                href: "https://docs.docker.com/engine/storage/drivers/",
              },
            ],
          },
          { kind: "planned", title: "Image, lớp lưu trữ và Dockerfile" },
        ],
      },
      {
        title: "Thực hành với mô hình",
        lessons: [
          {
            kind: "practice",
            title: "Vòng đời container",
            href: "/workspace/docker-lifecycle",
          },
          {
            kind: "practice",
            title: "Mạng và lưu trữ container",
            href: "/workspace/docker-resources",
          },
        ],
      },
      {
        title: "Vận dụng và chẩn đoán",
        lessons: [{ kind: "planned", title: "Chẩn đoán một dịch vụ nhỏ" }],
      },
    ],
  },
  linux: {
    audience:
      "Người mới làm quen với tệp, quyền truy cập và tiến trình trên Linux.",
    prerequisites:
      "Biết thao tác cơ bản với tệp và thư mục. Bạn có thể đọc ví dụ lệnh ngay trong mô phỏng.",
    objectives: [
      "Đọc đường dẫn và quan sát thay đổi trong cây thư mục.",
      "Giải thích quyền truy cập tệp và theo dõi trạng thái tiến trình.",
    ],
    modules: [
      {
        title: "Nền tảng Linux",
        lessons: [{ kind: "planned", title: "Tệp, người dùng và tiến trình" }],
      },
      {
        title: "Thực hành với mô hình",
        lessons: [
          {
            kind: "practice",
            title: "Đường dẫn và vị trí",
            href: "/workspace/linux-paths",
          },
          {
            kind: "practice",
            title: "Tệp và thư mục",
            href: "/workspace/linux-files",
          },
          {
            kind: "practice",
            title: "Quyền tệp",
            href: "/workspace/linux-permissions",
          },
          {
            kind: "practice",
            title: "Tiến trình",
            href: "/workspace/linux-processes",
          },
        ],
      },
    ],
  },
  git: {
    audience: "Người mới muốn lưu lại và phối hợp các thay đổi trong dự án.",
    prerequisites:
      "Biết sửa một tệp văn bản. Bạn chưa cần kho Git hoặc tài khoản bên ngoài.",
    objectives: [
      "Phân biệt tệp đang sửa, vùng staging và commit.",
      "Quan sát nhánh, hợp nhất và tình huống xung đột.",
    ],
    modules: [
      {
        title: "Nền tảng quản lý phiên bản",
        lessons: [{ kind: "planned", title: "Vì sao cần lịch sử thay đổi?" }],
      },
      {
        title: "Thực hành với mô hình",
        lessons: [
          {
            kind: "practice",
            title: "Vùng staging và commit",
            href: "/workspace/git-staging",
          },
          {
            kind: "practice",
            title: "Nhánh và hợp nhất",
            href: "/workspace/git-branches",
          },
        ],
      },
    ],
  },
  networking: {
    audience: "Người mới muốn hiểu hành trình của một yêu cầu qua mạng.",
    prerequisites:
      "Biết trình duyệt gửi yêu cầu để lấy nội dung trang. Các khái niệm DNS, TCP và HTTP được giới thiệu trong lộ trình.",
    objectives: [
      "Theo dõi các bước từ tìm địa chỉ đến phản hồi HTTP.",
      "Phân biệt lỗi ở bước tìm tên, kết nối và phản hồi.",
    ],
    modules: [
      {
        title: "Nền tảng mạng",
        lessons: [{ kind: "planned", title: "Tên, địa chỉ và giao thức" }],
      },
      {
        title: "Thực hành với mô hình",
        lessons: [
          {
            kind: "practice",
            title: "Hành trình của một yêu cầu",
            href: "/workspace/network-request",
          },
        ],
      },
    ],
  },
};

export function findCourse(slug: string | undefined): Course | undefined {
  const topic = practiceTopics.find((entry) => entry.slug === slug);
  return topic ? { topic, ...outlines[topic.slug] } : undefined;
}

export function lessonPath(course: Course, lesson: TheoryLesson) {
  return `/courses/${course.topic.slug}/lessons/${lesson.slug}`;
}
