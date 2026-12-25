# Đánh giá hiện trạng trước khi dựng lại phần trực quan

Ngày 2026-12-25, trên `origin/main` tại `154ec68`. Nhánh `chore/g012-release-readiness` đang checkout là bản cũ hơn: nội dung của nó đã nằm trong `main`.

## Trạng thái ban đầu

| Kiểm tra        | Kết quả                                                                                                                                         |
| --------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- |
| `pnpm test:e2e` | Đạt 40/40                                                                                                                                       |
| `pnpm check`    | Hỏng ở hai chỗ trên Windows: Prettier báo 76 file vì checkout ra CRLF, và pytest chạy từ gốc repo quét nhầm worktree trong `playwright-report/` |
| Test từng gói   | Đạt: core 43, web 114, API 2                                                                                                                    |

Ở 1440px, màn hình thực hành dành phần lớn diện tích cho terminal, bảng và danh sách sự kiện. Không có hình nào. Ở 390px, danh sách 11 bài đẩy terminal xuống dưới màn hình đầu. Phòng thực hành chưa có chế độ tối.

## Quyết định

| Phần                                                           | Quyết định   | Lý do                                                                                                                                                           |
| -------------------------------------------------------------- | ------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `packages/simulation-core`                                     | Giữ          | Không phụ thuộc React, tất định, có giới hạn đầu vào và test tốt                                                                                                |
| Mô hình Linux, Git, Docker, mạng trong `apps/web`              | Giữ          | Trạng thái và sự kiện có cấu trúc, đủ để vẽ hình. Test bảo vệ hành vi                                                                                           |
| Khóa học, bài đọc, câu hỏi                                     | Giữ          | Nội dung có nguồn, 40 test E2E đang bảo vệ                                                                                                                      |
| Bảng trạng thái                                                | Giữ, đổi vai | Trở thành bản mô tả bằng chữ tương đương với hình                                                                                                               |
| `LessonWorkspace.tsx` (1.030 dòng)                             | Viết lại     | Mỗi công cụ có state, model và nhánh render riêng trong một file. Bốn file `Guided*Workspace` lặp lại cùng việc. Thay bằng module tự đăng ký và một khung chung |
| `PlaybackTimeline`                                             | Sửa          | Thêm kéo đến thời điểm bất kỳ và đổi tốc độ, đưa điều khiển sát hình                                                                                            |
| `workspace.css`                                                | Sửa          | Màu viết cứng, không có chế độ tối. Dùng chung token với phần khóa học                                                                                          |
| Hình vẽ                                                        | Viết mới     | Chưa tồn tại                                                                                                                                                    |
| `apps/api`                                                     | Mở rộng      | Chỉ có `GET /health`. Thêm link chia sẻ và PostgreSQL                                                                                                           |
| `docs/engineering/agent-bootstrap`, `git-governance-bootstrap` | Xóa          | Bản sao của skill và rule đã cài                                                                                                                                |
| Plan đã xong, `GOALS.md`, `PLANS.md`, biên bản phase 0A/G002   | Xóa          | Lịch sử Git đã giữ. Riêng `g012-security-remediation.md`, báo cáo CVE và runbook còn mục chưa đóng nên giữ                                                      |
| `.agents/skills`                                               | Còn 2        | Đa số là lời khuyên chung. Giữ quy trình Git và thêm `add-tool-visualization` viết từ việc làm thật                                                             |
