import type { ArticleSlug } from "./article-catalog";
import { practiceTopics } from "./course-catalog";
import type {
  CourseLesson,
  CourseModule,
  PublishedLesson,
} from "./course-lessons";
import { dockerModules } from "./docker-course";
import { gitCourseModules } from "./git-course";
import { linuxModules } from "./linux-course";
import { networkingCourseModules } from "./networking-course";

type CourseOutline = Readonly<{
  audience: string;
  prerequisites: string;
  objectives: readonly string[];
  /** Stories to read around the lessons, or instead of them. */
  articles: readonly ArticleSlug[];
  modules: readonly CourseModule[];
  standalone?: readonly { title: string; href: `/workspace/${string}` }[];
}>;

type PracticeTopic = (typeof practiceTopics)[number];
export type Course = CourseOutline & { topic: PracticeTopic };

const outlines: Record<PracticeTopic["slug"], CourseOutline> = {
  docker: {
    audience:
      "Người mới muốn hiểu cách một ứng dụng được đóng gói và chạy bằng container.",
    prerequisites:
      "Nên biết ứng dụng có thể chạy như một tiến trình và có thể đọc một lệnh ngắn. Bạn chỉ cần trình duyệt.",
    objectives: [
      "Giải thích vì sao các nhóm dùng image để lặp lại môi trường chạy.",
      "Phân biệt máy ảo, image và container, rồi lần theo yêu cầu từ client đến daemon và registry.",
      "Theo dõi vòng đời container, phân biệt cổng công bố với tên nội bộ và đọc lại dữ liệu từ volume.",
    ],
    articles: ["docker", "compose"],
    modules: dockerModules,
    standalone: [
      { title: "Vòng đời container", href: "/workspace/docker-lifecycle" },
      {
        title: "Mạng và lưu trữ container",
        href: "/workspace/docker-resources",
      },
    ],
  },

  linux: {
    audience:
      "Người mới muốn đọc đường dẫn, quản lý tệp và hiểu quyền truy cập và tín hiệu Linux.",
    prerequisites:
      "Biết mở tệp hoặc thư mục và đọc lệnh ngắn. Các bài chạy trong trình duyệt.",
    objectives: [
      "Giải thích đường dẫn tuyệt đối và tương đối trong cây thư mục.",
      "Sao chép tệp và khôi phục sau lỗi xóa thư mục không rỗng.",
      "Chọn đúng nhóm quyền truy cập và phân biệt gửi tín hiệu với kết thúc tiến trình.",
    ],
    articles: ["linux"],
    modules: linuxModules,
    standalone: [
      { title: "Đường dẫn và vị trí", href: "/workspace/linux-paths" },
      { title: "Tệp và thư mục", href: "/workspace/linux-files" },
      { title: "Quyền tệp", href: "/workspace/linux-permissions" },
      { title: "Tiến trình", href: "/workspace/linux-processes" },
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
    articles: ["git"],
    modules: gitCourseModules,
    standalone: [
      { title: "Vùng staging và commit", href: "/workspace/git-staging" },
      { title: "Nhánh và hợp nhất", href: "/workspace/git-branches" },
    ],
  },
  networking: {
    audience: "Người mới muốn hiểu hành trình của một yêu cầu qua mạng.",
    prerequisites:
      "Biết trình duyệt gửi yêu cầu để lấy nội dung trang. Các khái niệm DNS, TCP và HTTP được giới thiệu trong lộ trình.",
    objectives: [
      "Theo dõi các bước từ tìm địa chỉ đến phản hồi HTTP.",
      "Phân biệt lỗi tra tên với phản hồi HTTP 404 và chọn cách kiểm tra lại.",
      "Tìm ra lỗi nằm ở bộ nhớ đệm DNS, mask, bảng định tuyến, tường lửa hay chứng chỉ.",
    ],
    articles: ["network-request", "dns", "subnet", "routing", "tcp", "https"],
    modules: networkingCourseModules,
    standalone: [
      {
        title: "Hành trình của một yêu cầu",
        href: "/workspace/network-request",
      },
      {
        title: "DNS nhiều tầng và bộ nhớ đệm",
        href: "/workspace/dns-resolution",
      },
      { title: "Chia mạng thành subnet", href: "/workspace/subnet-planning" },
      { title: "Gói tin tìm đường", href: "/workspace/network-routing" },
      {
        title: "TCP mất gói và gửi lại",
        href: "/workspace/tcp-retransmission",
      },
      {
        title: "HTTPS và cân bằng tải",
        href: "/workspace/https-load-balancer",
      },
    ],
  },
  kubernetes: {
    audience: "Người đã chạy được container và muốn biết ai giữ nó sống.",
    prerequisites:
      "Biết image và container là gì. Bạn không cần cài cụm Kubernetes.",
    objectives: [
      "Giải thích vì sao khai báo số bản thay vì ra lệnh chạy từng bản.",
      "Theo dõi cụm tạo Pod thay thế khi Pod bị xóa hoặc node mất.",
      "Nhận ra một lần triển khai hỏng, đọc nguyên nhân và quay lui.",
    ],
    articles: ["kubernetes"],
    modules: [],
    standalone: [
      {
        title: "Kubernetes tự phục hồi",
        href: "/workspace/kubernetes-self-healing",
      },
    ],
  },
  cicd: {
    audience: "Người đã dùng Git và muốn đưa code tới người dùng an toàn.",
    prerequisites: "Biết commit và push. Bạn không cần tài khoản GitHub.",
    objectives: [
      "Giải thích vì sao gộp code thường xuyên dễ hơn gộp một lần thật lớn.",
      "Đọc log của job hỏng và phân biệt lỗi code với lỗi máy chạy.",
      "Chỉ ra điểm dừng chờ người duyệt trước khi lên production.",
    ],
    articles: ["cicd"],
    modules: [],
    standalone: [
      { title: "Từ commit đến người dùng", href: "/workspace/cicd-pipeline" },
    ],
  },
  database: {
    audience: "Người viết ứng dụng và muốn biết dữ liệu sống sót ra sao.",
    prerequisites: "Biết một câu lệnh INSERT và SELECT đơn giản.",
    objectives: [
      "Phân biệt sao chép bất đồng bộ với đồng bộ và cái giá của mỗi cách.",
      "Theo dõi một lần chuyển máy chính và chỉ ra đơn hàng nào bị mất.",
      "Giải thích vì sao cần đa số máy mới được bầu máy chính.",
    ],
    articles: ["postgresql"],
    modules: [],
    standalone: [
      {
        title: "PostgreSQL khi primary chết",
        href: "/workspace/postgres-failover",
      },
    ],
  },
  iac: {
    audience: "Người từng dựng máy chủ bằng tay và muốn làm lại được y hệt.",
    prerequisites: "Biết máy chủ và mạng là gì. Bạn không cần tài khoản cloud.",
    objectives: [
      "Phân biệt cấu hình, state và hạ tầng thật.",
      "Đọc kế hoạch và nhận ra tài nguyên sắp bị xóa rồi tạo lại.",
      "Phát hiện thay đổi làm bằng tay sau lưng Terraform.",
    ],
    articles: ["terraform"],
    modules: [],
    standalone: [
      { title: "Terraform lập kế hoạch", href: "/workspace/terraform-plan" },
    ],
  },
  monitoring: {
    audience: "Người sắp phải trực hệ thống hoặc viết quy tắc cảnh báo.",
    prerequisites: "Biết CPU của máy chủ có thể quá tải.",
    objectives: [
      "Tính được độ trễ từ lúc có sự cố đến lúc có tin nhắn.",
      "Giải thích vì sao mất số liệu có thể làm cảnh báo tắt.",
      "Tắt tiếng một cảnh báo đúng cách khi bảo trì.",
    ],
    articles: ["prometheus"],
    modules: [],
    standalone: [
      {
        title: "Từ quá tải đến tin nhắn",
        href: "/workspace/prometheus-alerts",
      },
    ],
  },
};

export function findCourse(slug: string | undefined): Course | undefined {
  const topic = practiceTopics.find((entry) => entry.slug === slug);
  return topic ? { topic, ...outlines[topic.slug] } : undefined;
}

export function publishedLessons(course: Course): PublishedLesson[] {
  function hasRoute(lesson: CourseLesson): lesson is PublishedLesson {
    return "slug" in lesson;
  }
  return course.modules.flatMap(({ lessons }) => lessons.filter(hasRoute));
}

export function lessonPath(
  course: Course,
  lesson: Pick<PublishedLesson, "slug">,
) {
  return `/courses/${course.topic.slug}/lessons/${lesson.slug}`;
}
