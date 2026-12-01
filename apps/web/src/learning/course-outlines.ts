import { practiceTopics } from "./course-catalog";
import type {
  CourseLesson,
  CourseModule,
  PublishedLesson,
} from "./course-lessons";
import { dockerModules } from "./docker-course";

type CourseOutline = Readonly<{
  audience: string;
  prerequisites: string;
  objectives: readonly string[];
  modules: readonly CourseModule[];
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
