import { createElement } from "react";
import { narrateRun } from "../../visualization/moment";
import type { Scene, SceneFlow, SceneNode } from "../../visualization/scene";
import { StateTable } from "../../visualization/StateTable";
import {
  defineLab,
  defineTool,
  type Moment,
} from "../../visualization/tool-module";
import {
  applyPostgresEvent,
  initialPostgres,
  primaryOf,
  runPostgres,
  standbyOf,
  TTL,
  type PostgresState,
} from "./postgres-state";
import { postgresStory } from "./postgres-story";

const LABELS: Readonly<Record<string, string>> = {
  "postgres.order.written": "Ghi vào primary",
  "postgres.order.replicated": "Sao chép sang replica",
  "postgres.order.confirmed": "Báo đã lưu",
  "postgres.instance.stopped": "Mất điện",
  "postgres.lease.expired": "Khóa leader hết hạn",
  "postgres.instance.promoted": "Lên làm primary",
  "postgres.instance.started": "Bật lại máy",
  "postgres.instance.rewound": "Tua lại dữ liệu lệch",
  "postgres.mode.changed": "Đổi chế độ sao chép",
  "postgres.lag.changed": "Đổi tốc độ mạng",
  "postgres.quorum.lost": "Mất đa số",
  "postgres.primary.demoted": "Primary tự hạ xuống",
};

function stepOf({
  event,
  state,
  before,
}: Moment<PostgresState>): { text: string; flow?: SceneFlow } | null {
  if (!event) return null;
  const { name, order, standby, synchronous, on, waited } = event.payload;
  const primary = primaryOf(state)?.name ?? "";
  const go = (path: string[], label: string, text: string) => ({
    text,
    flow: { path, label, outcome: "delivered" as const, description: text },
  });
  switch (event.type) {
    case "postgres.order.written":
      return go(
        ["app", String(name)],
        `đơn ${order}`,
        `${name} ghi đơn ${order} xuống đĩa của nó. Lúc này mới có một bản duy nhất.`,
      );
    case "postgres.order.replicated":
      return go(
        [primary, String(name)],
        `đơn ${order}`,
        waited
          ? `Chế độ đồng bộ: primary chờ ${name} nhận xong đơn ${order} rồi mới trả lời ứng dụng.`
          : `${name} nhận đơn ${order}. Ứng dụng không phải chờ bước này.`,
      );
    case "postgres.order.confirmed":
      return go(
        [primary, "app"],
        "đã lưu",
        standby
          ? `Đơn ${order} đã nằm trên hai máy, nên câu "đã lưu" vẫn đúng nếu một máy chết.`
          : `Ứng dụng được báo đơn ${order} đã lưu${state.lag ? ", nhưng chưa replica nào có nó." : " trước khi replica nhận được."}`,
      );
    case "postgres.instance.stopped":
      return {
        text:
          before.instances.find((item) => item.name === name)?.role ===
          "primary"
            ? `Primary ${name} mất điện. Trong lúc này mọi lệnh ghi đều lỗi.`
            : `Replica ${name} mất điện. Ứng dụng không bị ảnh hưởng.`,
      };
    case "postgres.lease.expired":
      return {
        text: `${name} không gia hạn được khóa leader. Sau tối đa ${TTL} giây khóa hết hạn, và các máy còn lại bắt đầu bầu.`,
      };
    case "postgres.instance.promoted": {
      const lost = state.lost.slice(before.lost.length);
      return {
        text: lost.length
          ? `${name} lên thay, nhưng nó chưa từng nhận đơn ${lost.join(", ")}. Khách đã được báo thành công, còn dữ liệu thì mất.`
          : `${name} có đủ mọi đơn đã báo thành công, nên lên thay mà không mất gì.`,
      };
    }
    case "postgres.instance.started":
      return {
        text: `${name} bật lại. Nó không được tự nhận là primary nữa, vì cụm đã có primary mới.`,
      };
    case "postgres.instance.rewound":
      return {
        text: `${name} còn giữ những đơn mà primary mới không có. Patroni dùng pg_rewind để bỏ phần lệch rồi chép lại.`,
      };
    case "postgres.mode.changed":
      return {
        text: synchronous
          ? "Từ giờ primary chỉ báo đã lưu khi một replica cũng đã có dữ liệu. Ghi chậm hơn, đổi lại an toàn hơn."
          : "Primary báo đã lưu ngay khi tự ghi xong. Nhanh, nhưng có một khoảng hở.",
      };
    case "postgres.lag.changed":
      return {
        text: on
          ? "Mạng tới replica chậm lại. Dữ liệu mới sẽ tới muộn."
          : "Mạng bình thường trở lại.",
      };
    case "postgres.primary.demoted":
      return {
        text: "Primary không gia hạn được khóa leader vì mất đa số, nên tự chuyển sang chỉ đọc. Bật lại một máy để cụm bầu lại.",
      };
    case "postgres.quorum.lost":
      return {
        text: "Một máy không thể tự biết hai máy kia chết hay chỉ đứt mạng. Ngừng ghi an toàn hơn là có hai primary.",
      };
    default:
      return null;
  }
}

function postgresScene(moment: Moment<PostgresState>): Scene {
  const { state } = moment;
  const step = stepOf(moment);
  const primary = primaryOf(state);
  const standby = standbyOf(state);
  const others = state.instances.filter((item) => item !== primary);
  const card = (
    item: PostgresState["instances"][number],
    lane: number,
    row: number,
  ): SceneNode => {
    const behind =
      primary && item.up
        ? primary.rows.filter((order) => !item.rows.includes(order)).length
        : 0;
    return {
      id: item.name,
      icon: "database",
      title: item.name,
      status: !item.up
        ? "Mất điện"
        : item === primary
          ? "Primary"
          : behind
            ? `Thiếu ${behind} đơn`
            : item === standby
              ? "Replica đồng bộ"
              : "Replica",
      tone: !item.up ? "off" : behind ? "warn" : "ok",
      lane,
      row,
      tags: [`đơn ${item.rows.slice(-4).join(" ")}`],
      explanation: !item.up
        ? "Máy đã tắt nhưng đĩa vẫn giữ dữ liệu cũ."
        : item === primary
          ? "Chỉ primary nhận ghi. Nó gửi nhật ký thay đổi (WAL) cho các replica."
          : "Replica phát lại nhật ký từ primary. Nó chỉ biết những gì đã nhận được.",
      facts: [["Đơn đang có", item.rows.join(", ")]],
      actions: [
        item.up
          ? { label: `Rút điện ${item.name}`, command: `poweroff ${item.name}` }
          : { label: `Bật lại ${item.name}`, command: `poweron ${item.name}` },
      ],
    };
  };
  return {
    layout: "lanes",
    cardWidth: 160,
    lanes: ["Ứng dụng", "Nhận ghi", "Bản sao"],
    nodes: [
      {
        id: "app",
        icon: "browser",
        title: "Cửa hàng",
        status: state.lost.length
          ? `Mất đơn ${state.lost.join(", ")}`
          : primary
            ? `${state.confirmed.length} đơn đã báo lưu`
            : "Không ghi được",
        tone: state.lost.length || !primary ? "error" : "ok",
        lane: 0,
        row: 0.5,
        explanation:
          "Ứng dụng tin rằng đơn được báo thành công sẽ còn mãi. Failover chỉ tốt khi giữ được lời hứa đó.",
        actions: [
          {
            label: "Đặt một đơn",
            command: 'psql -c "INSERT INTO orders DEFAULT VALUES"',
          },
          state.lag
            ? { label: "Mạng bình thường", command: "lag off" }
            : { label: "Làm mạng chậm", command: "lag on" },
        ],
      },
      ...(primary ? [card(primary, 1, 0.5)] : []),
      ...others.map((item, index) => card(item, 2, primary ? index : index)),
    ],
    edges: [
      ...(primary
        ? [
            {
              id: "write",
              from: "app",
              to: primary.name,
              arrow: true,
              description: `Ứng dụng ghi vào ${primary.name}.`,
            },
            ...others
              .filter(({ up }) => up)
              .map((item) => ({
                id: `r-${item.name}`,
                from: primary.name,
                to: item.name,
                arrow: true,
                label: state.lag ? "WAL chậm" : "WAL",
                dashed: item !== standby,
                tone: state.lag ? ("warn" as const) : ("ok" as const),
                description: `${primary.name} gửi WAL cho ${item.name}, ${item === standby ? "có chờ xác nhận" : "không chờ"}.`,
              })),
          ]
        : []),
    ],
    flows: step?.flow ? [step.flow] : [],
    narration:
      step?.text ??
      narrateRun(
        moment,
        "Đặt vài đơn hàng, làm mạng chậm rồi rút điện db1. Xem đơn nào còn, đơn nào mất.",
      ),
  };
}

export default defineTool({
  id: "postgres",
  title: "Cơ sở dữ liệu",
  order: 8,
  labs: [
    defineLab<PostgresState>({
      id: "postgres-failover",
      title: "PostgreSQL khi primary chết",
      topic: "Cơ sở dữ liệu · Sao chép, failover và mất dữ liệu",
      description: "Ghi đơn hàng, làm mạng chậm, rồi rút điện máy chính.",
      examples: [
        "patronictl list",
        "lag on",
        'psql -c "INSERT INTO orders DEFAULT VALUES"',
        "poweroff db1",
        'psql -c "SELECT id FROM orders"',
        "poweron db1",
        "lag off",
        "patronictl edit-config -s synchronous_mode=true --force",
        "lag on",
        'psql -c "INSERT INTO orders DEFAULT VALUES"',
        "patronictl list",
        "poweroff db2",
        'psql -c "SELECT id FROM orders"',
      ],
      initialState: initialPostgres,
      execute: runPostgres,
      project: (state, event) => ({
        state: applyPostgresEvent(state, event),
        caption: `${LABELS[event.type] ?? event.type}${event.payload.name ? ` · ${String(event.payload.name)}` : ""}`,
      }),
      summarize: (state) =>
        `Primary ${primaryOf(state)?.name ?? "không có"}, mất ${state.lost.length} đơn`,
      scene: postgresScene,
      story: postgresStory,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: `Sao chép ${state.synchronous ? "đồng bộ" : "bất đồng bộ"}`,
          head: ["Máy", "Vai trò", "Đơn đang có"],
          rows: state.instances.map((item) => [
            item.name,
            item.up ? (item.role === "primary" ? "Primary" : "Replica") : "Tắt",
            item.rows.join(", "),
          ]),
        }),
      lesson: {
        problem:
          "Khách nhận thông báo đặt hàng thành công. Một giây sau máy chủ database cháy nguồn. Đơn hàng đó còn không?",
        observe:
          "Để ý thứ tự hai bước: báo đã lưu và sao chép sang replica. Khoảng giữa hai bước này là lúc dữ liệu có thể mất.",
        steps: [
          "Đặt một đơn bằng lệnh INSERT mẫu. Bước báo đã lưu đến trước bước sao chép.",
          "Chạy lag on, đặt thêm một đơn, rồi poweroff db1. Đơn vừa báo thành công đã biến mất.",
          "Chạy poweron db1. Máy cũ phải bỏ phần dữ liệu lệch để làm replica.",
          "Đặt lại phiên, chạy patronictl edit-config -s synchronous_mode=true --force rồi làm lại y hệt. Lần này không mất đơn nào.",
          "Rút điện hai máy. Máy còn lại vẫn sống nhưng từ chối ghi, vì nó không chắc hai máy kia đã chết hay chỉ đứt mạng.",
        ],
        explanation:
          "Có replica không có nghĩa là không mất dữ liệu. Với sao chép bất đồng bộ, đơn cuối cùng có thể chỉ nằm trên máy vừa chết. Đồng bộ lấp khoảng hở đó bằng cách bắt mỗi lần ghi phải chờ thêm một máy.",
        limits: [
          "Lệnh lag, poweroff và poweron chỉ có trong bài, thay cho sự cố thật.",
          "Bộ bầu chọn etcd chạy chung trên ba máy database và được ẩn đi, nên mất hai máy là mất đa số. Nhiều cụm thật đặt etcd ở máy riêng.",
          "Cột Lag của patronictl thật tính bằng MB, bài đếm số đơn còn thiếu. Bài coi như use_pg_rewind đã bật, còn mặc định của Patroni là tắt.",
          "Bài giả định ứng dụng luôn tìm được primary mới. Ngoài đời cần một lớp chuyển kết nối như HAProxy.",
          "Ở chế độ đồng bộ, độ trễ ghi tăng lên khi mạng chậm. Bài không đo thời gian chờ này.",
          "Replica không thay được backup: xóa nhầm bảng thì replica cũng xóa theo.",
        ],
        sources: [
          {
            label: "Patroni · Các chế độ sao chép",
            href: "https://patroni.github.io/latest/replication_modes.html",
          },
          {
            label: "PostgreSQL · Sao chép đồng bộ",
            href: "https://www.postgresql.org/docs/current/warm-standby.html#SYNCHRONOUS-REPLICATION",
          },
          {
            label: "PostgreSQL · pg_rewind",
            href: "https://www.postgresql.org/docs/current/app-pgrewind.html",
          },
        ],
        quiz: {
          question:
            "Cụm có hai replica, sao chép bất đồng bộ. Primary chết đột ngột. Điều gì có thể xảy ra?",
          options: [
            "Không bao giờ mất dữ liệu vì đã có hai bản sao",
            "Mất vài giao dịch cuối dù ứng dụng đã được báo thành công",
            "Mất toàn bộ dữ liệu",
          ],
          correct: 1,
          explanation:
            "Primary báo thành công trước khi replica nhận được. Những giao dịch rơi vào khoảng hở đó sẽ mất.",
        },
      },
    }),
  ],
});
