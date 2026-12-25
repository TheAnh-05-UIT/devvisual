# Lộ trình các công cụ tiếp theo

Thứ tự ưu tiên từ trên xuống. Mỗi công cụ bắt đầu từ một câu hỏi mà người học trả lời được sau khi xem. Quy trình làm nằm trong skill [add-tool-visualization](../.agents/skills/add-tool-visualization/SKILL.md).

| Công cụ                  | Câu hỏi chính                                                            | Người học làm gì                                                          | Khung cần thêm                                      |
| ------------------------ | ------------------------------------------------------------------------ | ------------------------------------------------------------------------- | --------------------------------------------------- |
| Kubernetes               | Một node chết thì Pod nào được tạo lại, ở đâu và mất bao lâu?            | Dán Deployment và Service, tắt một node, đổi số replica, đổi image        | Khối lồng nhau: cluster, node, Pod                  |
| HTTP/TLS và cân bằng tải | Request đi tới backend nào, và chuyện gì xảy ra khi một backend hỏng?    | Đổi thuật toán, tắt backend, xem từng bước bắt tay TLS                    | Nhiều gói tin cùng lúc                              |
| CI/CD                    | Job nào chạy song song, job nào phải chờ, và một job hỏng chặn những gì? | Dán workflow GitHub Actions, làm hỏng một job                             | Không, dùng bố cục `lanes`                          |
| PostgreSQL failover      | Khi primary chết, dữ liệu nào có thể mất?                                | Ghi dữ liệu, chọn đồng bộ hoặc bất đồng bộ, ngắt primary, đưa replica lên | Độ trễ replication trên đường nối                   |
| Terraform                | `plan` sẽ tạo, sửa hay thay thế tài nguyên nào, và vì sao?               | Sửa cấu hình, so với state, chạy `apply`                                  | So sánh hai trạng thái trên cùng sơ đồ. Cần đọc HCL |
| Giám sát                 | Cảnh báo được bật khi nào, và vì sao có lúc bật trễ?                     | Chỉnh ngưỡng và thời gian `for`, tạo sự cố                                | Biểu đồ theo thời gian, đồng bộ với thanh phát lại  |

Việc nên làm trước Kubernetes: thêm bố cục khối lồng nhau vào `scene-layout.ts`, vì Terraform và giám sát cũng dùng được.

## Docker Compose, phần chưa làm

- `extends`, `include` và file override
- Nhiều container cho một service (`scale`, `deploy.replicas`)
- Dải cổng, `network_mode: host` và `service:`
- Sửa file từ các nút trên sơ đồ. Hiện các nút chỉ đổi mô phỏng
