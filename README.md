# DevVisual

DevVisual giúp người học xem các công cụ DevOps hoạt động bên trong ra sao. Bạn dán một file `docker-compose.yml` hoặc chạy một lệnh, rồi nhìn hệ thống phản ứng trên sơ đồ, từng bước một.

Có bài cho Linux, Git, Docker, Docker Compose và mạng máy tính. Mọi lệnh đều là mô phỏng và chạy trong trình duyệt. Không cần đăng nhập.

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

`pnpm check` chạy format, lint, kiểm tra kiểu, unit test và build. `pnpm verify` chạy tất cả cùng một lượt và ghi lại bằng chứng, giống CI. Test với PostgreSQL thật chỉ chạy khi có `DEVVISUAL_TEST_DATABASE_URL`, xem [apps/api](apps/api/README.md).

## Đưa web lên Vercel

[vercel.json](vercel.json) build bằng `pnpm build` và xuất ra `apps/web/dist`. Muốn có phần chia sẻ, đặt `VITE_API_ORIGIN` là địa chỉ API khi build, và thêm địa chỉ web vào `DEVVISUAL_ALLOWED_ORIGINS` của API.

## Đọc tiếp

- [Kiến trúc](docs/architecture/system-overview.md) và [các quyết định](docs/adr)
- [Thêm một công cụ mới](.agents/skills/add-tool-visualization/SKILL.md)
- [Công cụ sẽ làm tiếp](docs/roadmap.md)
- [Đóng góp](CONTRIBUTING.md), [bảo mật](SECURITY.md), [quy trình phát hành](docs/engineering/release-runbook.md)
