import { createElement } from "react";
import { StateTable } from "../../visualization/StateTable";
import { defineLab, defineTool } from "../../visualization/tool-module";
import { kubernetesScene } from "./kubernetes-scene";
import {
  applyKubernetesEvent,
  initialKubernetes,
  isReady,
  readyPods,
  runKubernetes,
  type KubernetesState,
} from "./kubernetes-state";
import { kubernetesStory } from "./kubernetes-story";

const LABELS: Readonly<Record<string, string>> = {
  "k8s.deployment.applied": "Khai báo Deployment",
  "k8s.deployment.scaled": "Đổi số bản",
  "k8s.deployment.updated": "Đổi image",
  "k8s.pod.created": "Tạo Pod",
  "k8s.pod.scheduled": "Xếp vào node",
  "k8s.pod.ready": "Pod sẵn sàng",
  "k8s.pod.failed": "Không tải được image",
  "k8s.pod.evicted": "Đánh dấu xóa",
  "k8s.pod.deleted": "Gỡ Pod",
  "k8s.node.lost": "Mất liên lạc với node",
  "k8s.node.expired": "Sau 5 phút",
  "k8s.node.returned": "Node trở lại",
  "k8s.request.served": "Phục vụ yêu cầu",
  "k8s.request.refused": "Không có Pod nhận",
};

export default defineTool({
  id: "kubernetes",
  title: "Kubernetes",
  order: 6,
  labs: [
    defineLab<KubernetesState>({
      id: "kubernetes-self-healing",
      title: "Kubernetes tự phục hồi",
      topic: "Kubernetes · Deployment, Pod, node và Service",
      description:
        "Khai báo số bản cần chạy, rồi xóa Pod, tắt node và đổi phiên bản.",
      examples: [
        "kubectl apply -f web.yaml",
        "kubectl get pods -o wide",
        "node stop node-2",
        "kubectl get pods -o wide",
        "curl http://web",
        "node start node-2",
        "kubectl scale deployment/web --replicas=5",
        "kubectl set image deployment/web web=shop:2.0",
        "kubectl rollout status deployment/web",
        "kubectl set image deployment/web web=shop:9.9",
        "kubectl rollout status deployment/web",
        "kubectl get pods",
        "curl http://web",
        "kubectl rollout undo deployment/web",
        "kubectl rollout status deployment/web",
        "kubectl get pods",
      ],
      initialState: initialKubernetes,
      execute: runKubernetes,
      project: (state, event) => ({
        state: applyKubernetesEvent(state, event),
        caption: `${LABELS[event.type] ?? event.type}${
          event.payload.node && !event.payload.name
            ? ` · ${String(event.payload.node)}`
            : event.payload.name
              ? ` · ${String(event.payload.name)}`
              : ""
        }`,
      }),
      summarize: (state) =>
        `${readyPods(state).length} trên ${state.applied ? state.replicas : 0} Pod sẵn sàng`,
      scene: kubernetesScene,
      story: kubernetesStory,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: `Pod trong cụm (${state.pods.length})`,
          head: ["Pod", "Trạng thái", "Node"],
          rows: state.pods.map((pod) => [
            pod.name,
            pod.phase === "Running" && !isReady(state, pod)
              ? "Unknown"
              : pod.phase,
            pod.node ?? "Chưa có",
          ]),
        }),
      lesson: {
        problem:
          "Hai giờ sáng, một máy chủ chết và kéo theo ứng dụng trên đó. Ai sẽ dậy để chuyển ứng dụng sang máy khác?",
        observe:
          "So sánh hai con số trên Deployment: muốn bao nhiêu và đang có bao nhiêu. Mọi hành động đều để hai số này bằng nhau.",
        steps: [
          "Chạy kubectl apply -f web.yaml. Theo một Pod từ lúc được tạo, xếp chỗ đến khi sẵn sàng.",
          "Bấm vào một Pod và chọn Xóa Pod này. Pod thay thế có tên khác và được tạo ngay.",
          "Chạy node stop node-2. Lần này Kubernetes chờ 5 phút rồi mới tạo Pod thay thế.",
          "Chạy kubectl set image deployment/web web=shop:9.9 rồi curl http://web. Image hỏng nhưng dịch vụ vẫn trả lời.",
          "Bấm vào Pod màu đỏ và chọn Xem vì sao hỏng. Phần Events của kubectl describe pod ghi rõ image nào không tải được.",
          "Chạy kubectl rollout undo deployment/web để quay lại bản tốt.",
        ],
        explanation:
          "Bạn không ra lệnh từng bước mà khai báo kết quả mong muốn. Vòng lặp so sánh và sửa chữa này chạy mãi, nên cùng một cơ chế xử lý được cả Pod chết, node chết lẫn nâng cấp.",
        limits: [
          "Lệnh node chỉ có trong bài, thay cho việc rút điện một máy. Khoảng chờ 5 phút được rút gọn thành một bước.",
          "Bảng kubectl get không có cột AGE. Kubernetes mất tối đa 50 giây mới đánh dấu một node im lặng là NotReady, bài coi như xảy ra ngay.",
          "Triển khai hỏng không tự quay lui. Sau 10 phút, Kubernetes chỉ ghi nhận là quá hạn và chờ bạn quyết định.",
          "Service chọn Pod lần lượt cho dễ theo dõi. Thực tế kube-proxy không bảo đảm thứ tự này.",
          "Mỗi node chứa tối đa 4 Pod. Scheduler thật xét CPU, bộ nhớ và nhiều điều kiện khác.",
          "Không có readiness probe, nên Pod sẵn sàng ngay khi container chạy.",
        ],
        sources: [
          {
            label: "Kubernetes · Deployment",
            href: "https://kubernetes.io/docs/concepts/workloads/controllers/deployment/",
          },
          {
            label: "Kubernetes · Node và thời gian chờ khi mất liên lạc",
            href: "https://kubernetes.io/docs/concepts/architecture/nodes/",
          },
          {
            label: "Kubernetes · Gỡ lỗi Pod",
            href: "https://kubernetes.io/docs/tasks/debug/debug-application/debug-pods/",
          },
          {
            label: "Kubernetes · Service",
            href: "https://kubernetes.io/docs/concepts/services-networking/service/",
          },
        ],
        quiz: {
          question:
            "Vì sao tắt node thì Pod thay thế xuất hiện chậm hơn nhiều so với xóa Pod?",
          options: [
            "Vì tải image trên node mới luôn mất 5 phút",
            "Vì Kubernetes chưa chắc node đã chết hay chỉ đứt mạng",
            "Vì phải có người xác nhận",
          ],
          correct: 1,
          explanation:
            "Xóa Pod là một ý định rõ ràng. Node im lặng thì không rõ, nên Kubernetes mặc định chờ 5 phút trước khi thay thế.",
        },
      },
    }),
  ],
});
