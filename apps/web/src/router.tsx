import { createBrowserRouter } from "react-router-dom";
import { ApplicationShell } from "./ui/ApplicationShell";
import { LearningShell } from "./ui/LearningShell";

const loadCoursePages = async () => ({
  Component: (await import("./learning/CoursePages")).CoursePages,
});
const courseLoading = (
  <main id="main-content" className="not-found">
    <p role="status">Đang mở lộ trình…</p>
  </main>
);

export const router = createBrowserRouter([
  {
    path: "/",
    element: <ApplicationShell />,
  },
  {
    path: "/articles/:slug?",
    hydrateFallbackElement: (
      <main id="main-content" className="not-found">
        <p role="status">Đang mở bài viết…</p>
      </main>
    ),
    lazy: async () => ({
      Component: (await import("./learning/ArticlePages")).ArticlePages,
    }),
  },
  {
    path: "/courses",
    hydrateFallbackElement: (
      <main id="main-content" className="not-found">
        <p role="status">Đang mở danh mục khóa học…</p>
      </main>
    ),
    lazy: async () => ({
      Component: (await import("./learning/CourseCatalogPage"))
        .CourseCatalogPage,
    }),
  },
  {
    path: "/courses/:courseSlug",
    hydrateFallbackElement: courseLoading,
    lazy: loadCoursePages,
  },
  {
    path: "/courses/:courseSlug/lessons/:lessonSlug",
    hydrateFallbackElement: courseLoading,
    lazy: loadCoursePages,
  },
  {
    path: "/courses/:courseSlug/*",
    hydrateFallbackElement: courseLoading,
    lazy: loadCoursePages,
  },
  {
    path: "/workspace/:lessonId?",
    hydrateFallbackElement: (
      <main id="main-content" className="not-found">
        <p role="status">Đang mở phòng thực hành…</p>
      </main>
    ),
    lazy: async () => ({
      Component: (await import("./workspace/LessonWorkspace")).LessonWorkspace,
    }),
  },
  {
    path: "/shared/:shareId",
    hydrateFallbackElement: (
      <main id="main-content" className="not-found">
        <p role="status">Đang mở kịch bản được chia sẻ…</p>
      </main>
    ),
    lazy: async () => ({
      Component: (await import("./sharing/SharedWorkspace")).SharedWorkspace,
    }),
  },
  {
    path: "*",
    element: (
      <LearningShell page="home">
        <div className="not-found">
          <h1>Không tìm thấy trang</h1>
          <p>Địa chỉ này không trỏ tới trang nào. Hãy chọn lại từ đây.</p>
          <a className="learning-link" href="/workspace">
            Phòng thực hành
          </a>
          <a className="learning-link" href="/courses">
            Khóa học
          </a>
          <a className="learning-link" href="/">
            Về trang chủ
          </a>
        </div>
      </LearningShell>
    ),
  },
]);
