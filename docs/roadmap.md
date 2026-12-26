# Lộ trình

Quy trình thêm công cụ nằm trong skill [add-tool-visualization](../.agents/skills/add-tool-visualization/SKILL.md).

## Đã có

Mỗi chủ đề dưới đây có bài viết, bài thực hành và ít nhất một tình huống hỏng.

| Nhóm                   | Chủ đề                                                                                         |
| ---------------------- | ---------------------------------------------------------------------------------------------- |
| Nền tảng               | Linux, Git                                                                                     |
| Mạng máy tính          | Một yêu cầu web, DNS nhiều tầng, subnet, định tuyến và NAT, TCP mất gói, HTTPS và cân bằng tải |
| Đóng gói và triển khai | Docker, Docker Compose, Kubernetes, CI/CD                                                      |
| Vận hành               | PostgreSQL failover, Terraform, Prometheus                                                     |

## Làm tiếp, theo thứ tự ưu tiên

| Chủ đề                 | Câu hỏi chính                                           | Việc cần làm                                                    |
| ---------------------- | ------------------------------------------------------- | --------------------------------------------------------------- |
| Đọc file của người học | File thật của tôi sẽ chạy thế nào?                      | Đọc YAML của Kubernetes, GitHub Actions và một phần nhỏ của HCL |
| Kubernetes sẵn sàng    | Vì sao Pod đang chạy mà khách vẫn gặp lỗi?              | Thêm readiness probe, `CrashLoopBackOff` và Service sai nhãn    |
| Nhật ký và dấu vết     | Dịch vụ nào làm yêu cầu này chậm?                       | Sơ đồ theo thời gian cho một trace qua nhiều dịch vụ            |
| Bài học theo từng bước | Tôi đã hiểu đúng chưa?                                  | Bài có hướng dẫn và kiểm tra cho các chủ đề mới                 |
| Cloud Computing        | Máy ảo, lưu trữ và mạng trên cloud nối với nhau ra sao? | Chọn phạm vi không phụ thuộc một nhà cung cấp                   |

## Docker Compose, phần chưa làm

- `extends`, `include` và file override
- Nhiều container cho một service (`scale`, `deploy.replicas`)
- Dải cổng, `network_mode: host` và `service:`
- Sửa file từ các nút trên sơ đồ. Hiện các nút chỉ đổi mô phỏng
