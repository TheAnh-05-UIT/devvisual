import type { Story } from "../../visualization/story";
import { KubernetesPicture } from "./kubernetes-picture";
import type { KubernetesState } from "./kubernetes-state";

const APPLY = "kubectl apply -f web.yaml";
const ONE = "kubectl scale deployment/web --replicas=1";

export const kubernetesStory: Story<KubernetesState> = {
  question: "Máy chủ chết lúc 2 giờ sáng, ai dựng lại web?",
  teaser: "Tắt một máy và xem các bản còn lại đỡ thay.",
  hue: "aqua",
  size: { wide: [1092, 332], tall: [390, 446] },
  Picture: KubernetesPicture,
  cover: { scene: 2, frame: -1, crop: [480, -24, 612, 382] },
  real: {
    "node stop node-1": "poweroff -f",
    "node stop node-2": "poweroff -f",
    "node start node-2": "",
  },
  scenes: [
    {
      name: "Chỉ một bản",
      setup: [APPLY, ONE],
      shown: ONE,
      say: "Trang web chạy trong một thùng, đặt ở node-1. Thử vào xem.",
      beats: [
        {
          button: "Mở trang web",
          run: ["curl http://web"],
          steps: [
            {
              say: "Yêu cầu qua cửa vào, tới đúng thùng đang chạy. Kubernetes gọi thùng này là Pod.",
            },
          ],
        },
      ],
      next: "Tiếp: 2 giờ sáng",
    },
    {
      name: "Mất điện",
      setup: [APPLY, ONE],
      say: "2 giờ sáng, node-1 mất điện.",
      beats: [
        {
          ask: "Theo bạn, trang web sẽ ra sao?",
          options: [
            "Chết tới khi có người sửa",
            "Chết vài phút rồi sống lại",
            "Khách không hay biết",
          ],
          correct: 1,
          run: ["node stop node-1"],
          steps: [
            {
              to: "k8s.node.lost",
              say: "Bản duy nhất tắt theo máy. Khách không vào được nữa.",
            },
            {
              to: "k8s.pod.evicted",
              say: "Cụm chờ khoảng 5 phút, phòng khi máy chỉ đứt mạng một lúc.",
              pace: 1800,
            },
            {
              say: "Hết giờ, nó dựng một bản mới ở máy khác. Không ai phải dậy, nhưng khách đã mất vài phút.",
              pace: 1500,
            },
          ],
        },
      ],
      next: "Tiếp: sửa thế nào?",
    },
    {
      name: "Ba bản",
      setup: [APPLY],
      shown: "kubectl scale deployment/web --replicas=3",
      say: "Lần này khai báo 3 bản. Cụm tự rải ra ba máy.",
      beats: [
        {
          button: "Tắt node-2",
          run: ["node stop node-2"],
          steps: [
            {
              to: "k8s.node.lost",
              say: "Một bản tắt. Sau chừng 40 giây, cửa vào chỉ còn dẫn khách tới hai bản kia.",
            },
            {
              to: "k8s.pod.evicted",
              say: "Trong lúc chờ 5 phút, trang web vẫn mở được.",
              pace: 1800,
            },
            {
              say: "Bản thứ ba mọc lại ở máy khác. Cái giá là luôn phải nuôi thêm hai bản dự phòng.",
              pace: 1500,
            },
          ],
        },
      ],
      next: "Tiếp: máy hỏng quay lại",
    },
    {
      name: "Máy quay lại",
      say: "Sáng ra, bạn bật lại node-2.",
      beats: [
        {
          ask: "Bản web vừa dời đi có tự về lại đó không?",
          options: ["Có, về ngay", "Không, nó ở yên", "Có, sau 5 phút"],
          correct: 1,
          run: ["node start node-2"],
          steps: [
            {
              say: "Đủ 3 bản rồi nên không ai bị dời. node-2 đứng trống, chờ bản mới sau này.",
            },
          ],
        },
      ],
    },
  ],
};
