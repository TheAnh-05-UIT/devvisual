import { createBrowserRouter } from "react-router-dom";
import { ApplicationShell } from "./ui/ApplicationShell";

export const router = createBrowserRouter([
  {
    path: "/",
    element: <ApplicationShell />,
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
