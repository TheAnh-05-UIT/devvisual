import { practiceTopics } from "./course-catalog";
import type {
  CourseLesson,
  CourseModule,
  PublishedLesson,
} from "./course-lessons";
import { dockerModules } from "./docker-course";
import { linuxModules } from "./linux-course";

type CourseOutline = Readonly<{
  audience: string;
  prerequisites: string;
  objectives: readonly string[];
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
