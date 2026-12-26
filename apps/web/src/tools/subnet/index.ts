import { createElement } from "react";
import { narrateRun } from "../../visualization/moment";
import type {
  Scene,
  SceneEdge,
  SceneFlow,
  SceneNode,
} from "../../visualization/scene";
import { StateTable } from "../../visualization/StateTable";
import {
  defineLab,
  defineTool,
  type Moment,
} from "../../visualization/tool-module";
import {
  applySubnetEvent,
  contains,
  formatIp,
  gatewayOf,
  HOSTS,
  initialSubnet,
  networkOf,
  RANGE,
  runSubnet,
  sizeOf,
  usable,
  type HostId,
  type Subnet,
  type SubnetState,
} from "./subnet-state";
import { subnetStory } from "./subnet-story";

const LABELS: Readonly<Record<string, string>> = {
  "subnet.created": "Tạo subnet",
  "subnet.deleted": "Xóa subnet",
  "subnet.conflicted": "Dải bị chồng",
  "subnet.host.configured": "Đổi địa chỉ máy",
  "subnet.ping.started": "Bắt đầu ping",
  "subnet.path.chosen": "Xét cùng mạng hay khác mạng",
  "subnet.arp.unanswered": "Hỏi ARP không ai đáp",
  "subnet.route.missing": "Không có đường đi",
  "subnet.packet.delivered": "Gói tới nơi",
  "subnet.reply.received": "Nhận trả lời",
};
const range = ({ network, prefix }: Subnet) => `${formatIp(network)}/${prefix}`;
const lastOf = ({ network, prefix }: Subnet) =>
  formatIp(network + sizeOf(prefix) - 1);

function stepOf({
  event,
  state,
}: Moment<SubnetState>): { text: string; flow?: SceneFlow } | null {
  if (!event) return null;
  const { from, to, direct, reply, where, gateway, routed } = event.payload;
  const { name, wanted, host } = event.payload;
  const sender = state.hosts[from as HostId];
  const flow = (
    path: string[],
    outcome: SceneFlow["outcome"],
    text: string,
  ) => ({
    text,
    flow: {
      path,
      label: reply ? "trả lời" : "ping",
      outcome,
      description: text,
    },
  });
  switch (event.type) {
    case "subnet.created": {
      const made = state.subnets.find((item) => item.name === name)!;
      return {
        text: `${name} nhận dải ${range(made)}, từ ${formatIp(made.network)} đến ${lastOf(made)}. Địa chỉ đầu là tên mạng, địa chỉ cuối để phát cho cả mạng, còn ${usable(made.prefix)} cho máy.`,
      };
    }
    case "subnet.deleted":
      return { text: `Dải của ${name} lại trống.` };
    case "subnet.conflicted":
      return {
        text: `${wanted} đụng vào dải của ${name}. Một địa chỉ thuộc hai subnet thì router không biết gửi đi đâu, nên yêu cầu bị từ chối.`,
      };
    case "subnet.host.configured": {
      const { address, prefix, segment } = state.hosts[host as HostId];
      const real = state.subnets.find((item) => item.name === segment)!;
      const believed = `${formatIp(networkOf(address, prefix))}/${prefix}`;
      return {
        text:
          believed === range(real)
            ? `${host} có mask khớp với subnet ${segment}.`
            : `${host} giờ tin rằng mạng của nó là ${believed}, trong khi dây mạng của nó cắm vào ${segment} ${range(real)}. Chưa có lỗi nào hiện ra.`,
      };
    }
    case "subnet.ping.started":
      return {
        text: `${from} muốn gửi tới ${to}. Trước hết nó phải tự hỏi: máy kia cùng mạng với mình không?`,
      };
    case "subnet.path.chosen":
      return {
        text: `${from} lấy /${sender.prefix} áp lên hai địa chỉ. ${direct ? "Phần mạng giống nhau, nên nó gửi thẳng." : "Phần mạng khác nhau, nên nó gửi cho router."}`,
      };
    case "subnet.arp.unanswered":
      return flow(
        [String(from), "router"],
        "blocked",
        `${from} hỏi ngay trong mạng của mình xem ai giữ ${formatIp(state.hosts[to as HostId].address)}. Máy đó ở subnet khác nên không nghe thấy. Router nghe được nhưng không trả lời thay.`,
      );
    case "subnet.route.missing":
      return where === "host"
        ? {
            text: `${from} cần gửi qua cổng ra ${gateway}, nhưng địa chỉ này nằm ngoài mạng mà ${from} tin là của mình.`,
          }
        : flow(
            [String(from), "router"],
            "blocked",
            `Router tra bảng nhưng không thấy subnet nào có máy giữ địa chỉ của ${to}.`,
          );
    case "subnet.packet.delivered":
      return flow(
        routed
          ? [String(from), "router", String(to)]
          : [String(from), String(to)],
        "delivered",
        routed
          ? `Router có một chân ở mỗi subnet nên chuyển được ${reply ? "câu trả lời" : "gói"} sang ${to}.`
          : `Hai máy cùng subnet nên ${reply ? "câu trả lời" : "gói"} đi thẳng, không qua router.`,
      );
    case "subnet.reply.received":
      return {
        text: `${from} nhận được trả lời. Cả chiều đi lẫn chiều về đều tính đúng mạng.`,
      };
    default:
      return null;
  }
}

function subnetScene(moment: Moment<SubnetState>): Scene {
  const { state, event } = moment;
  const step = stepOf(moment);
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  const counts: Record<string, number> = {};
  for (const id of HOSTS) {
    const { address, prefix, segment } = state.hosts[id];
    const home = state.subnets.find(({ name }) => name === segment)!;
    const wrong =
      prefix !== home.prefix || networkOf(address, prefix) !== home.network;
    const row = counts[segment] ?? 0;
    counts[segment] = row + 1;
    nodes.push({
      id,
      icon: id === "db" ? "database" : "server",
      title: id,
      status: `${formatIp(address)}/${prefix}`,
      tone: wrong ? "warn" : event?.payload.from === id ? "active" : "neutral",
      tags: wrong ? ["sai mask"] : undefined,
      lane: segment === "app" ? 0 : 2,
      row,
      facts: [
        [
          "Tin mạng của mình là",
          `${formatIp(networkOf(address, prefix))}/${prefix}`,
        ],
        ["Cổng ra", formatIp(gatewayOf(home))],
      ],
      explanation:
        "Máy chỉ biết địa chỉ và mask được khai cho nó. Nó không tự kiểm tra được mask có đúng với mạng thật hay không.",
      actions: [
        ...HOSTS.filter((other) => other !== id).map((other) => ({
          label: `Ping ${other}`,
          command: `ping ${id} ${other}`,
        })),
        wrong
          ? {
              label: "Sửa lại mask",
              command: `host ${id} ${formatIp(contains(home.network, home.prefix, address) ? address : initialSubnet.hosts[id].address)}/${home.prefix}`,
            }
          : {
              label: "Khai nhầm /24",
              command: `host ${id} ${formatIp(address)}/24`,
            },
      ],
    });
    edges.push({
      id: `r-${id}`,
      from: segment === "app" ? id : "router",
      to: segment === "app" ? "router" : id,
      description: `${id} nối với router qua subnet ${segment}.`,
    });
  }
  edges.push({
    id: "local",
    from: "web",
    to: "cache",
    description: "web và cache cùng subnet nên nói chuyện thẳng với nhau.",
  });
  nodes.push({
    id: "router",
    icon: "network",
    title: "Router",
    status: `Nối ${state.subnets.length} subnet`,
    tone: "neutral",
    lane: 1,
    row: 0,
    facts: state.subnets.map(
      (item) => [item.name, formatIp(gatewayOf(item))] as const,
    ),
    explanation:
      "Router có một địa chỉ trong mỗi subnet và chuyển gói giữa chúng. Máy khác subnet muốn gặp nhau phải qua đây.",
  });
  const extra = state.subnets.filter(({ name }) => !counts[name]);
  extra.forEach((item, index) => {
    nodes.push({
      id: `subnet-${item.name}`,
      icon: "network",
      title: item.name,
      status: `${range(item)}, trống`,
      tone: event?.payload.name === item.name ? "active" : "off",
      lane: index % 2 === 0 ? 2 : 1,
      row: 1 + Math.floor(index / 2),
      explanation: `Dải từ ${formatIp(item.network)} đến ${lastOf(item)}, có ${usable(item.prefix)} chỗ cho máy.`,
      actions: [{ label: "Xóa subnet", command: `subnet delete ${item.name}` }],
    });
    edges.push({
      id: `s-${item.name}`,
      from: "router",
      to: `subnet-${item.name}`,
      dashed: true,
      description: `Router có một chân trong ${item.name}.`,
    });
  });
  return {
    layout: "lanes",
    cardWidth: 172,
    groups: state.subnets
      .filter(({ name }) => counts[name])
      .map((item) => ({
        id: item.name,
        title: `${item.name} ${range(item)}`,
        nodes: HOSTS.filter((id) => state.hosts[id].segment === item.name),
      })),
    nodes,
    edges,
    flows: step?.flow ? [step.flow] : [],
    narration:
      step?.text ??
      narrateRun(
        moment,
        "Chạy ping web cache rồi ping web db để so hai đường đi: cùng subnet và khác subnet.",
      ),
  };
}

export default defineTool({
  id: "subnet",
  title: "Mạng máy tính",
  order: 4.07,
  labs: [
    defineLab<SubnetState>({
      id: "subnet-planning",
      title: "Chia mạng thành subnet",
      topic: "Mạng máy tính · Dải địa chỉ, mask và cổng ra",
      description:
        "Chia một dải 256 địa chỉ, rồi khai nhầm mask để thấy lỗi chỉ hiện ra với một số máy.",
      story: subnetStory,
      examples: [
        "ping web cache",
        "ping web db",
        "ipcalc -nb 10.0.0.70/26",
        "subnet create dev 10.0.0.32/27",
        "subnet create dev 10.0.0.128/27",
        "host web 10.0.0.10/24",
        "ping web cache",
        "ping web db",
        "host web 10.0.0.10/26",
        "ping web db",
        "host db 10.0.0.70/24",
        "ping web db",
        "host db 10.0.0.70/26",
        "ping web db",
      ],
      initialState: initialSubnet,
      execute: runSubnet,
      project: (state, event) => ({
        state: applySubnetEvent(state, event),
        caption: LABELS[event.type] ?? event.type,
      }),
      summarize: (state) =>
        `${state.subnets.length} subnet: ${state.subnets.map((item) => `${item.name} ${range(item)}`).join(", ")}`,
      scene: subnetScene,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: `Các subnet trong ${RANGE}`,
          head: ["Subnet", "Dải", "Cho máy", "Broadcast"],
          rows: state.subnets.map((item) => [
            item.name,
            range(item),
            usable(item.prefix),
            lastOf(item),
          ]),
        }),
      lesson: {
        problem:
          "Máy web gọi được cache nhưng không gọi được database. Dây mạng tốt, database đang chạy, đồng nghiệp ngồi cạnh thì vẫn vào được.",
        observe:
          "Mỗi vùng là một subnet. Để ý lúc nào gói đi thẳng, lúc nào phải qua router, và ai là người quyết định điều đó.",
        steps: [
          "Chạy ping web cache rồi ping web db. Gói thứ nhất đi thẳng, gói thứ hai qua router.",
          "Chạy ipcalc -nb 10.0.0.70/26. Dải /26 có 64 địa chỉ, trừ địa chỉ mạng và broadcast còn 62.",
          "Chạy subnet create dev 10.0.0.128/27, rồi subnet create test 10.0.0.32/27. Lệnh thứ hai bị từ chối vì chồng lên app.",
          "Chạy host web 10.0.0.10/24 rồi ping web cache và ping web db. Một cái được, một cái không. Đây là dấu hiệu của sai mask.",
          "Sửa bằng host web 10.0.0.10/26. Sau đó chạy host db 10.0.0.70/24 rồi ping web db. Lần này gói tới nơi nhưng câu trả lời bị lạc.",
        ],
        explanation:
          "Số sau dấu / cho biết bao nhiêu bit đầu là tên mạng. Mỗi máy tự lấy số đó để quyết định gửi thẳng hay nhờ router, nên khai sai mask làm hỏng đúng những đích nằm ở phần bị hiểu nhầm. Kiểm tra bằng ip addr và ip route trên cả hai máy, không chỉ máy báo lỗi.",
        limits: [
          "Lệnh subnet và host chỉ có trong bài. Trên Linux bạn xem bằng ip addr và đổi trong cấu hình mạng.",
          "ping thật chạy từ máy bạn đang đứng. Bài thêm tên máy gửi để không phải đăng nhập từng máy.",
          "ipcalc thật in thêm lớp mạng và loại địa chỉ. Bài bỏ phần này.",
          "Bài trừ hai địa chỉ mỗi subnet. Các nhà cung cấp cloud có thể giữ lại nhiều hơn, ví dụ AWS giữ năm.",
          "Router trong bài không trả lời ARP thay máy khác. Vài router bật tính năng này (proxy ARP), khiến lỗi sai mask bị che đi.",
        ],
        sources: [
          {
            label: "RFC 4632 · CIDR và cách chia dải địa chỉ",
            href: "https://www.rfc-editor.org/rfc/rfc4632.html",
          },
          {
            label: "RFC 950 · Chia subnet",
            href: "https://www.rfc-editor.org/rfc/rfc950.html",
          },
          {
            label: "RFC 1122 §3.3.1 · Máy chọn gửi thẳng hay qua cổng ra",
            href: "https://www.rfc-editor.org/rfc/rfc1122.html#page-47",
          },
          {
            label: "AWS · Địa chỉ được giữ lại trong subnet",
            href: "https://docs.aws.amazon.com/vpc/latest/userguide/subnet-sizing.html",
          },
        ],
        quiz: {
          question:
            "Bạn cần một subnet cho 30 máy, sau này có thể thêm vài máy nữa. Chọn dải nào?",
          options: [
            "/27, vì có đúng 30 địa chỉ cho máy",
            "/26, vì có 62 địa chỉ và còn chỗ để thêm",
            "/28, vì tiết kiệm địa chỉ nhất",
          ],
          correct: 1,
          explanation:
            "/27 vừa khít 30 máy, mà router cũng cần một địa chỉ. Đổi kích thước subnet khi đã có máy bên trong rất phiền, nên chừa chỗ từ đầu.",
        },
      },
    }),
  ],
});
