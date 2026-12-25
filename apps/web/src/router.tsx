import { createBrowserRouter } from "react-router-dom";
import { ApplicationShell } from "./ui/ApplicationShell";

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
      <main className="not-found" id="main-content">
        <p className="eyebrow">404 · Không tìm thấy trang</p>
        <h1>Trang này chưa tồn tại.</h1>
        <a href="/">Về trang chủ</a>
      </main>
    ),
  },
]);
