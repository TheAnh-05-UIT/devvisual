import { narrateRun } from "../../visualization/moment";
import type {
  Scene,
  SceneEdge,
  SceneFlow,
  SceneNode,
  Tone,
} from "../../visualization/scene";
import type { Moment } from "../../visualization/tool-module";
import {
  imageOf,
  isReady,
  readyPods,
  type KubernetesState,
  type Pod,
} from "./kubernetes-state";

const PHASE: Readonly<Record<Pod["phase"], readonly [string, Tone]>> = {
  Pending: ["Chờ xếp chỗ", "warn"],
  ContainerCreating: ["Đang tạo", "active"],
  Running: ["Đang chạy", "ok"],
  ImagePullBackOff: ["Lỗi tải image", "error"],
  Terminating: ["Chờ dọn", "off"],
};

function textOf({
  event,
  state,
  before,
}: Moment<KubernetesState>): string | null {
  if (!event) return null;
  const { name, node, image, replicas, reason, undo } = event.payload;
  switch (event.type) {
    case "k8s.deployment.applied":
      return `Bạn khai báo: luôn có ${replicas} bản chạy ${image}. Kubernetes ghi lại mong muốn này rồi tự lo phần còn lại.`;
    case "k8s.deployment.scaled":
      return `Mong muốn mới là ${replicas} bản. Hiện có ${readyPods(before).length} bản, phần chênh lệch sẽ được bù.`;
    case "k8s.deployment.updated":
      return undo
        ? `Quay lại ${image}. Về bản chất đây cũng là một lần triển khai, chỉ khác là dùng bản cũ.`
        : `Mong muốn mới là ${image}. Pod được thay dần để luôn còn bản phục vụ.`;
    case "k8s.pod.created":
      return `Thiếu một bản so với mong muốn, nên controller tạo Pod ${name}. Pod này chưa có chỗ chạy.`;
    case "k8s.pod.scheduled":
      return `Scheduler chọn ${node} vì đang ít Pod nhất. Kubelet trên node này bắt đầu tạo container.`;
    case "k8s.pod.ready":
      return `${name} sẵn sàng. Từ giờ Service mới gửi yêu cầu tới nó.`;
    case "k8s.pod.failed":
      return `${node ?? "Node"} không tải được ${image}. Pod này không bao giờ sẵn sàng, còn ${readyPods(state).length} Pod khác vẫn phục vụ.`;
    case "k8s.pod.deleted":
      return (
        {
          user: `Bạn xóa ${name}. Mong muốn không đổi, nên controller sẽ tạo Pod khác thay thế.`,
          rollout: `Bản mới đã đủ, nên ${name} chạy bản cũ được gỡ.`,
          scale: `Thừa một bản so với mong muốn, nên ${name} được gỡ.`,
          cleanup: `Node đã trở lại và dọn nốt ${name}.`,
        }[String(reason)] ?? null
      );
    case "k8s.node.lost":
      return `${node} mất liên lạc. Service ngừng gửi yêu cầu tới Pod ở đó, nhưng Kubernetes chưa tạo Pod thay thế vì node có thể chỉ đứt mạng tạm thời.`;
    case "k8s.node.expired":
      return `Mặc định Kubernetes chờ 5 phút. Hết thời gian, nó coi các Pod trên ${node} là đã mất.`;
    case "k8s.pod.evicted":
      return `${name} bị đánh dấu xóa. Nó còn trong danh sách vì node chưa thể xác nhận đã dừng.`;
    case "k8s.node.returned":
      return `${node} hoạt động lại. Pod đang chạy ở nơi khác không tự chuyển về.`;
    case "k8s.request.served":
      return `Service chọn ${name}. Người gọi chỉ cần biết tên web, không cần biết Pod nào trả lời.`;
    case "k8s.request.refused":
      return "Service vẫn còn nhưng phía sau không có Pod nào sẵn sàng.";
    default:
      return null;
  }
}

export function kubernetesScene(moment: Moment<KubernetesState>): Scene {
  const { state, event, before } = moment;
  const ready = readyPods(state).length;
  const name = event?.payload.name;
  // A pod removed in this step stays visible for one frame.
  const removed =
    event?.type === "k8s.pod.deleted"
      ? before.pods.find((pod) => pod.name === name)
      : undefined;
  const pods = [...state.pods, ...(removed ? [removed] : [])];
  const pending = pods.filter(({ node }) => !node);
  const card = (pod: Pod, lane: number, row: number): SceneNode => {
    const lost = pod.phase === "Running" && !isReady(state, pod);
    const [status, tone] =
      pod === removed
        ? (["Đã xóa", "off"] as const)
        : lost
          ? (["Mất liên lạc", "error"] as const)
          : PHASE[pod.phase];
    return {
      id: pod.name,
      icon: "container",
      title: pod.name,
      status: `${status} · ${pod.image.split(":")[1]}`,
      tone,
      lane,
      row,
      explanation:
        pod.phase === "ImagePullBackOff"
          ? "Tên hoặc thẻ image sai. Kubelet thử lại với khoảng chờ tăng dần, và Pod không bao giờ sẵn sàng."
          : lost
            ? "Node im lặng nên không ai biết container còn chạy hay không."
            : "Pod là thứ dùng một lần. Khi hỏng, nó bị thay bằng Pod khác với tên và địa chỉ mới.",
      facts: [
        ["Image", pod.image],
        ["Node", pod.node ?? "Chưa có"],
      ],
      actions:
        pod === removed || lost
          ? []
          : [
              ...(pod.phase === "ImagePullBackOff"
                ? [
                    {
                      label: "Xem vì sao hỏng",
                      command: `kubectl describe pod ${pod.name}`,
                    },
                  ]
                : []),
              {
                label: "Xóa Pod này",
                command: `kubectl delete pod ${pod.name}`,
              },
            ],
    };
  };
  const nodes: SceneNode[] = [
    {
      id: "deployment",
      icon: "file",
      title: "Deployment web",
      status: state.applied
        ? `Muốn ${state.replicas}, có ${ready}`
        : "Chưa khai báo",
      tone: !state.applied
        ? "neutral"
        : ready >= state.replicas
          ? "ok"
          : "warn",
      lane: 0,
      row: 0,
      tags: state.applied ? [imageOf(state)] : undefined,
      explanation:
        "Deployment chỉ ghi điều bạn muốn. Các controller liên tục so sánh với thực tế và bù phần thiếu.",
      actions: state.applied
        ? [
            {
              label: "Tăng lên 5",
              command: "kubectl scale deployment/web --replicas=5",
            },
            {
              label: "Lên bản 2.0",
              command: "kubectl set image deployment/web web=shop:2.0",
            },
            {
              label: "Quay lại bản trước",
              command: "kubectl rollout undo deployment/web",
            },
          ]
        : [{ label: "Triển khai", command: "kubectl apply -f web.yaml" }],
    },
    {
      id: "service",
      icon: "network",
      title: "Service web",
      status: !state.applied ? "Chưa khai báo" : `${ready} Pod nhận yêu cầu`,
      tone: !state.applied ? "neutral" : ready ? "ok" : "error",
      lane: 0,
      row: 1,
      explanation:
        "Pod đổi địa chỉ liên tục. Service giữ một tên cố định và chỉ gửi tới Pod đang sẵn sàng.",
      actions: [{ label: "Gửi yêu cầu", command: "curl http://web" }],
    },
    ...pending.map((pod, index) => card(pod, 0, index + 2)),
    ...state.nodes.flatMap((node, index) => [
      {
        id: node.name,
        icon: "server" as const,
        title: node.name,
        status: node.ready ? "Ready" : "NotReady",
        tone: node.ready ? ("neutral" as const) : ("error" as const),
        lane: index + 1,
        row: 0,
        explanation: node.ready
          ? "Node là một máy. Kubelet trên đó tạo container và báo cáo tình trạng định kỳ."
          : "Node không gửi báo cáo nữa. Control plane không phân biệt được máy hỏng với đứt mạng.",
        actions: [
          node.ready
            ? { label: `Tắt ${node.name}`, command: `node stop ${node.name}` }
            : { label: `Bật ${node.name}`, command: `node start ${node.name}` },
        ],
      },
      ...pods
        .filter((pod) => pod.node === node.name)
        .map((pod, row) => card(pod, index + 1, row + 1)),
    ]),
  ];
  const edges: SceneEdge[] = [];
  const flows: SceneFlow[] = [];
  const target = pods.find((pod) => pod.name === name);
  if (target && event) {
    const served = event.type === "k8s.request.served";
    const from = served ? "service" : "deployment";
    edges.push({
      id: "active",
      from,
      to: target.name,
      tone: "active",
      description: served
        ? `Service chuyển yêu cầu tới ${target.name}.`
        : `Deployment quản lý ${target.name}.`,
    });
    if (served)
      flows.push({
        path: ["service", target.name],
        label: "GET /",
        outcome: "delivered",
        description: `Yêu cầu tới ${target.name}.`,
      });
  }
  return {
    layout: "lanes",
    groups: state.nodes.map((node) => ({
      id: `g-${node.name}`,
      title: "",
      tone: node.ready ? ("neutral" as const) : ("error" as const),
      nodes: [
        node.name,
        ...pods.filter((pod) => pod.node === node.name).map((pod) => pod.name),
      ],
    })),
    nodes,
    edges,
    flows,
    focus: target?.name,
    narration:
      textOf(moment) ??
      narrateRun(
        moment,
        "Chạy kubectl apply -f web.yaml để khai báo ba bản, rồi thử xóa một Pod hoặc tắt một node.",
      ),
  };
}
