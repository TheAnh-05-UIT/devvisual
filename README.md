# DevVisual

**Dùng ngay: [devvisual.vercel.app](https://devvisual.vercel.app/)**

DevVisual giúp người học xem các công cụ DevOps hoạt động bên trong ra sao. Mỗi bài bắt đầu từ một câu hỏi mà người đi làm từng gặp, như “Vì sao đơn đã lưu vẫn biến mất?”. Bạn bấm để xem chuyện gì xảy ra, đoán trước kết quả, rồi tự gõ lệnh để làm hỏng và sửa lại. Bạn cũng có thể dán file `docker-compose.yml` của mình.

Mọi lệnh đều là mô phỏng và chạy trong trình duyệt. Không cần đăng nhập.

![Bài PostgreSQL: máy chính mất điện khi đơn số 4 chưa chép xong, máy lên thay có ba đơn và một chỗ trống](docs/images/story.png)

## Chủ đề hiện có

Mỗi chủ đề có bài viết và bài thực hành với tình huống hỏng.

| Chủ đề        | Nội dung                                                                                       |
| ------------- | ---------------------------------------------------------------------------------------------- |
| Linux         | Đường dẫn, tệp, quyền truy cập, tiến trình và tín hiệu                                         |
| Git           | Staging, commit, nhánh và xung đột khi hợp nhất                                                |
| Mạng máy tính | Một yêu cầu web, DNS nhiều tầng, subnet, định tuyến và NAT, TCP mất gói, HTTPS và cân bằng tải |
| Docker        | Vòng đời container, mạng và volume, Docker Compose                                             |
| Kubernetes    | Tự phục hồi khi Pod và node chết, cập nhật và quay lại phiên bản cũ                            |
| CI/CD         | Từ commit qua kiểm thử, đóng gói, duyệt tới người dùng                                         |
| Cơ sở dữ liệu | Sao chép và chuyển máy chính của PostgreSQL                                                    |
| Terraform     | Đọc kế hoạch, sai lệch với hạ tầng thật, thay thế tài nguyên                                   |
| Giám sát      | Cảnh báo của Prometheus, từ lúc quá tải tới lúc có tin nhắn                                    |

Phần sẽ làm tiếp nằm trong [lộ trình](docs/roadmap.md).

## Kiến trúc

```text
Trình duyệt
  apps/web                    React, Vite
    tools/<công cụ>           trạng thái, lệnh, sơ đồ và bài học của từng công cụ
    visualization, workspace  khung sơ đồ, phiên lệnh, phát lại
    learning                  khóa học và bài viết
  packages/simulation-core    đọc lệnh, phát sự kiện theo thứ tự
        |
        | chỉ khi chia sẻ
        v
  apps/api (FastAPI) --> PostgreSQL
```

Một lệnh tạo ra trạng thái mới và một chuỗi sự kiện. Mỗi sự kiện là một bước, và sơ đồ luôn được vẽ từ trạng thái của bước đó. Lệnh của người học chỉ là dữ liệu, không bao giờ được chạy thật. Chi tiết ở trang [kiến trúc](docs/architecture/system-overview.md).

## Chạy thử nhanh

Cần Docker Desktop.

```bash
docker compose up --build
```

Mở `http://127.0.0.1:4173`. Lệnh này chạy web, API và PostgreSQL. API nghe ở `http://127.0.0.1:19000`. Đổi cổng và mật khẩu bằng các biến trong [.env.example](.env.example).

## Phát triển

Cần Node.js 22.23.5, pnpm 11.29.0 qua Corepack, Python 3.14 và uv 0.13.10.

```bash
corepack pnpm install --frozen-lockfile
uv sync --project apps/api --locked
pnpm dev
```

Web ở `http://127.0.0.1:5173` và chạy đầy đủ mà không cần API, trừ phần chia sẻ. Để thử chia sẻ mà không cần database, mở terminal thứ hai:

```bash
DEVVISUAL_DATABASE_URL=memory:// uv run --project apps/api uvicorn --factory devvisual_api.main:run_app --reload --port 19000
```

Trong PowerShell, đặt biến trước bằng `$env:DEVVISUAL_DATABASE_URL = 'memory://'`.

## Kiểm tra

```bash
pnpm check
pnpm exec playwright install chromium
pnpm test:e2e
```

`pnpm check` chạy format, lint, kiểm tra kiểu, unit test và build. `pnpm verify` chạy tất cả cùng một lượt và ghi lại bằng chứng, giống CI. `node scripts/capture-images.mjs` chụp lại ảnh trong README và ảnh khi chia sẻ link, từ web đang chạy ở cổng 4173. Test với PostgreSQL thật chỉ chạy khi có `DEVVISUAL_TEST_DATABASE_URL`, xem [apps/api](apps/api/README.md).

## Đưa web lên Vercel

[vercel.json](vercel.json) build bằng `pnpm build` và xuất ra `apps/web/dist`.

Trong **Settings → Environment Variables** của project, đặt `ENABLE_EXPERIMENTAL_COREPACK=1` cho cả Production và Preview. Nhờ đó Vercel dùng đúng bản pnpm ghi ở `packageManager` trong `package.json` ([tài liệu của Vercel](https://vercel.com/docs/builds/configure-a-build#corepack)). Biến này chỉ có tác dụng từ lần deploy sau.

Muốn có phần chia sẻ, đặt `VITE_API_ORIGIN` là địa chỉ API khi build, và thêm địa chỉ web vào `DEVVISUAL_ALLOWED_ORIGINS` của API.

## Đọc tiếp

- [Các quyết định thiết kế](docs/adr)
- [Thêm một công cụ mới](.agents/skills/add-tool-visualization/SKILL.md)
- [Đóng góp](CONTRIBUTING.md), [bảo mật](SECURITY.md), [quy trình phát hành](docs/engineering/release-runbook.md)
