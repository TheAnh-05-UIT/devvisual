import { createElement } from "react";
import { narrateRun } from "../../visualization/moment";
import type {
  Scene,
  SceneEdge,
  SceneNode,
  Tone,
} from "../../visualization/scene";
import { StateTable } from "../../visualization/StateTable";
import {
  defineLab,
  defineTool,
  type Moment,
} from "../../visualization/tool-module";
import {
  applyTerraformEvent,
  cloudId,
  initialTerraform,
  planOf,
  RESOURCES,
  runTerraform,
  type Change,
  type ResourceId,
  type TerraformState,
} from "./terraform-state";
import { terraformStory } from "./terraform-story";

const NAMES: Readonly<Record<ResourceId, string>> = {
  network: "Mạng",
  subnet: "Subnet",
  server: "Máy chủ",
};
const PLAN: Readonly<Record<Change["action"], readonly [string, Tone]>> = {
  create: ["+ sẽ tạo", "ok"],
  update: ["~ sẽ sửa tại chỗ", "active"],
  replace: ["-/+ sẽ xóa rồi tạo lại", "error"],
  delete: ["- sẽ xóa", "error"],
};
const LABELS: Readonly<Record<string, string>> = {
  "terraform.config.changed": "Sửa main.tf",
  "terraform.config.removed": "Xóa khỏi main.tf",
  "terraform.config.restored": "Viết lại vào main.tf",
  "terraform.plan.created": "Lập kế hoạch",
  "terraform.resource.created": "Tạo",
  "terraform.resource.updated": "Sửa tại chỗ",
  "terraform.resource.destroyed": "Xóa",
  "terraform.state.forgotten": "Bỏ khỏi state",
  "terraform.apply.finished": "Áp dụng xong",
  "terraform.console.deleted": "Có người xóa bằng tay",
  "terraform.console.changed": "Có người sửa bằng tay",
};

function textOf({ event, state, before }: Moment<TerraformState>) {
  if (!event) return null;
  const { id, key, value, replace } = event.payload;
  const name = NAMES[id as ResourceId];
  switch (event.type) {
    case "terraform.config.changed":
      return `main.tf giờ muốn ${key} = ${value}. Cloud chưa đổi gì, vì đây mới chỉ là một file văn bản.`;
    case "terraform.config.removed":
      return "Xóa một khối trong main.tf nghĩa là không muốn tài nguyên đó nữa. Lần apply tới sẽ xóa nó thật.";
    case "terraform.config.restored":
      return "main.tf lại mô tả máy chủ.";
    case "terraform.plan.created": {
      const plan = state.plan ?? [];
      const risky = plan.find(({ action }) => action === "replace");
      return !plan.length
        ? "Cấu hình và thực tế khớp nhau nên không có gì để làm."
        : risky
          ? `Chú ý ký hiệu -/+: ${NAMES[risky.id]} sẽ bị xóa rồi tạo lại vì ${risky.reason}. Đây là lúc nên dừng lại đọc kỹ.`
          : `Terraform so main.tf với thực tế và tìm thấy ${plan.length} thay đổi. Chưa có gì bị đổi.`;
    }
    case "terraform.resource.created":
      return id === "network"
        ? "Mạng không phụ thuộc gì nên được tạo trước."
        : `${name} cần tài nguyên đứng trước nó, nên chỉ được tạo sau khi thứ đó đã có.`;
    case "terraform.resource.updated":
      return `${name} được sửa mà vẫn giữ nguyên danh tính.`;
    case "terraform.resource.destroyed":
      return replace
        ? `${name} cũ bị xóa trước. Từ giờ đến khi bản mới tạo xong, dịch vụ gián đoạn.`
        : `${name} bị xóa. Thứ phụ thuộc luôn bị xóa trước thứ nó dựa vào.`;
    case "terraform.state.forgotten":
      return `Terraform hỏi cloud và biết ${name} không còn, nên gạch nó khỏi state.`;
    case "terraform.apply.finished":
      return "Thực tế, file state và main.tf đã khớp nhau.";
    case "terraform.console.deleted":
      return "Ai đó xóa máy chủ trên trang quản trị. File state vẫn tưởng nó còn. Chênh lệch này gọi là drift.";
    case "terraform.console.changed":
      return `Ai đó đổi ${key} thành ${value} bằng tay. main.tf vẫn ghi ${before.config.server?.instance_type}.`;
    default:
      return null;
  }
}

function terraformScene(moment: Moment<TerraformState>): Scene {
  const { state, event } = moment;
  const nodes: SceneNode[] = [];
  const edges: SceneEdge[] = [];
  RESOURCES.forEach(({ id, type, needs }, row) => {
    const wanted = state.config[id];
    const known = state.state[id];
    const real = state.cloud[id];
    const planned = state.plan?.find((change) => change.id === id);
    const detail = (attributes?: Readonly<Record<string, string>>) =>
      attributes ? Object.values(attributes).join(" · ") : "";
    const touched = event?.payload.id === id;
    const drift =
      real &&
      wanted &&
      Object.keys(wanted).some((key) => wanted[key] !== real.attributes[key]);
    nodes.push(
      {
        id: `config-${id}`,
        icon: "file",
        title: NAMES[id],
        status: wanted ? detail(wanted) : "Không khai báo",
        tone: !wanted
          ? "off"
          : touched && event?.type.includes("config")
            ? "active"
            : "neutral",
        lane: 0,
        row,
        explanation: `Khối ${type}.${id} trong main.tf. Đây là điều bạn muốn, chưa phải thực tế.`,
        actions:
          id === "server"
            ? [
                {
                  label: "Đổi cỡ máy",
                  command: "edit server.instance_type=t3.small",
                },
                { label: "Đổi image", command: "edit server.ami=ami-v2" },
              ]
            : id === "network"
              ? [
                  {
                    label: "Đổi dải mạng",
                    command: "edit network.cidr_block=10.1.0.0/16",
                  },
                ]
              : [],
      },
      {
        id: `plan-${id}`,
        icon: "process",
        title: known ? `${id} #${known.serial}` : `${id}`,
        status: planned
          ? PLAN[planned.action][0]
          : known
            ? "Đã ghi nhận"
            : "Chưa có trong state",
        tone: planned ? PLAN[planned.action][1] : known ? "neutral" : "off",
        lane: 1,
        row,
        explanation: planned
          ? `Lý do: ${planned.reason}.`
          : "File state nối tên trong main.tf với tài nguyên thật trên cloud.",
      },
      {
        id: `cloud-${id}`,
        icon: id === "server" ? "server" : "network",
        title: real ? cloudId(id, real.serial) : "Chưa tồn tại",
        status: real
          ? detail(real.attributes)
          : known
            ? "Đã biến mất"
            : "Chưa tạo",
        tone: !real ? (known ? "error" : "off") : drift ? "warn" : "ok",
        lane: 2,
        row,
        explanation: real
          ? "Tài nguyên thật, có tính tiền. Số phía sau đổi khi tài nguyên bị tạo lại."
          : "Trên cloud chưa có gì ở vị trí này.",
        actions:
          id === "server" && real
            ? [
                { label: "Xóa bằng tay", command: "console delete server" },
                { label: "Đổi cỡ bằng tay", command: "console resize server" },
              ]
            : [],
      },
    );
    if (wanted)
      edges.push({
        id: `a-${id}`,
        from: `config-${id}`,
        to: `plan-${id}`,
        arrow: true,
        dashed: !known,
        description: `Terraform đọc ${NAMES[id]} từ main.tf.`,
      });
    if (known && real)
      edges.push({
        id: `b-${id}`,
        from: `plan-${id}`,
        to: `cloud-${id}`,
        arrow: true,
        tone: drift ? "warn" : "ok",
        description: `State trỏ tới ${NAMES[id]} thật.`,
      });
    if (needs && real && state.cloud[needs])
      edges.push({
        id: `n-${id}`,
        from: `cloud-${needs}`,
        to: `cloud-${id}`,
        dashed: true,
        description: `${NAMES[id]} nằm trong ${NAMES[needs]}.`,
      });
  });
  return {
    layout: "lanes",
    cardWidth: 180,
    lanes: ["main.tf · muốn", "state · ghi nhớ", "cloud · thực tế"],
    nodes,
    edges,
    flows: [],
    focus:
      event?.payload.id && !event.type.includes("config")
        ? `cloud-${String(event.payload.id)}`
        : undefined,
    narration:
      textOf(moment) ??
      narrateRun(
        moment,
        "Chạy terraform plan để xem trước, rồi terraform apply để tạo hạ tầng.",
      ),
  };
}

export default defineTool({
  id: "terraform",
  title: "Hạ tầng dưới dạng mã",
  order: 9,
  labs: [
    defineLab<TerraformState>({
      id: "terraform-plan",
      story: terraformStory,
      title: "Terraform lập kế hoạch",
      topic: "Terraform · Cấu hình, state và hạ tầng thật",
      description:
        "Sửa cấu hình, xem kế hoạch, áp dụng, rồi thử sửa tay sau lưng Terraform.",
      examples: [
        "terraform plan",
        "terraform apply -auto-approve",
        "edit server.instance_type=t3.small",
        "terraform plan",
        "terraform apply -auto-approve",
        "console delete server",
        "terraform plan",
        "terraform apply -auto-approve",
        "edit network.cidr_block=10.1.0.0/16",
        "terraform plan",
        "edit network.cidr_block=10.0.0.0/16",
        "terraform plan",
      ],
      initialState: initialTerraform,
      execute: runTerraform,
      project: (state, event) => ({
        state: applyTerraformEvent(state, event),
        caption: `${LABELS[event.type] ?? event.type}${event.payload.id ? ` · ${NAMES[event.payload.id as ResourceId]}` : ""}`,
      }),
      summarize: (state) =>
        `${Object.keys(state.cloud).length} tài nguyên đang chạy, ${planOf(state).length} thay đổi chưa áp dụng`,
      scene: terraformScene,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: "Ba nơi cùng mô tả hạ tầng",
          head: ["Tài nguyên", "main.tf", "Cloud"],
          rows: RESOURCES.map(({ id }) => [
            NAMES[id],
            Object.values(state.config[id] ?? {}).join(", ") || "Không có",
            Object.values(state.cloud[id]?.attributes ?? {}).join(", ") ||
              "Không có",
          ]),
        }),
      lesson: {
        problem:
          "Máy chủ thử nghiệm được dựng bằng tay từ năm ngoái. Giờ cần một bản y hệt, và không ai nhớ đã bấm những gì.",
        observe:
          "Có ba cột: điều bạn muốn, điều Terraform nhớ và điều đang có thật. Mỗi lệnh chỉ thay đổi một số cột.",
        steps: [
          "Chạy terraform plan rồi terraform apply. Xem thứ tự tạo: mạng, subnet, máy chủ.",
          "Chạy edit server.instance_type=t3.small rồi terraform plan. Ký hiệu ~ nghĩa là sửa tại chỗ.",
          "Chạy edit server.ami=ami-v2 rồi terraform plan. Lần này là -/+, máy chủ sẽ bị xóa rồi tạo lại.",
          "Chạy console delete server rồi terraform plan. Terraform phát hiện máy đã biến mất.",
          "Chạy edit network.cidr_block=10.1.0.0/16 rồi terraform plan. Đổi một dòng kéo theo cả ba tài nguyên. Muốn tránh, sửa main.tf về giá trị cũ trước khi apply.",
        ],
        explanation:
          "Terraform so ba nơi rồi tính ra thay đổi nhỏ nhất. Kế hoạch là lúc bạn còn dừng lại được, nên hãy tìm -/+ và dấu trừ trước khi áp dụng.",
        limits: [
          "Lệnh edit và console chỉ có trong bài, thay cho việc sửa file và bấm trên trang quản trị.",
          "Không có -auto-approve, terraform apply thật dừng lại chờ bạn gõ yes. Bài luôn coi như bạn đã đồng ý, và gọi API của cloud thành công ngay.",
          "Chỉ có ba tài nguyên với vài thuộc tính. Tài nguyên độc lập ngoài đời được tạo song song.",
          "Đổi instance_type của máy chủ thật giữ nguyên máy nhưng có thể phải khởi động lại.",
        ],
        sources: [
          {
            label: "Terraform · Terraform là gì",
            href: "https://developer.hashicorp.com/terraform/intro",
          },
          {
            label: "Terraform · Khi nào sửa, khi nào tạo lại",
            href: "https://developer.hashicorp.com/terraform/language/resources/behavior",
          },
          {
            label: "Terraform · Lệnh plan",
            href: "https://developer.hashicorp.com/terraform/cli/commands/plan",
          },
        ],
        quiz: {
          question:
            "Kế hoạch hiện -/+ cạnh database production. Bạn nên làm gì?",
          options: [
            "Apply luôn, vì Terraform sẽ giữ dữ liệu",
            "Dừng lại, vì tài nguyên sẽ bị xóa rồi tạo mới",
            "Xóa file state rồi chạy lại",
          ],
          correct: 1,
          explanation:
            "-/+ nghĩa là xóa rồi tạo lại. Với database, dữ liệu có thể mất nếu chưa có bản sao lưu.",
        },
      },
    }),
  ],
});
