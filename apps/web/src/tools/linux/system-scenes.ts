import { narrateRun, readOnlyCommand } from "../../visualization/moment";
import type { Scene, SceneFlow, SceneNode } from "../../visualization/scene";
import type { Moment } from "../../visualization/tool-module";
import {
  permissionRows,
  processStatus,
  type LinuxSystem,
} from "./linux-system/linux-system";

const USER = "learner";
const GROUP = "learners";
const CLASSES = {
  owner: { title: "Chủ sở hữu", shift: 6 },
  group: { title: "Nhóm", shift: 3 },
  other: { title: "Người khác", shift: 0 },
} as const;
type AccessClass = keyof typeof CLASSES;

/** Linux checks one class only: owner first, then group, then other. */
export function accessClass(owner: string, group: string): AccessClass {
  return owner === USER ? "owner" : group === GROUP ? "group" : "other";
}

const triple = (bits: number) =>
  `${bits & 4 ? "r" : "-"}${bits & 2 ? "w" : "-"}${bits & 1 ? "x" : "-"}`;

export function permissionScene(moment: Moment<LinuxSystem>): Scene {
  const { state, event, run } = moment;
  const files = permissionRows(state).map((row) => {
    const access = accessClass(row.owner, row.group);
    const mode = Number.parseInt(row.mode, 8);
    const bits = (mode >> CLASSES[access].shift) & 7;
    return { ...row, access, bits, all: [6, 3, 0].map((s) => (mode >> s) & 7) };
  });
  const nodes: SceneNode[] = [
    {
      id: "user",
      icon: "user",
      title: USER,
      status: `nhóm ${GROUP}`,
      tone: "active",
      lane: 0,
      explanation:
        "Mọi lệnh trong bài chạy với tư cách learner. Kernel so sánh danh tính này với chủ sở hữu và nhóm của tệp.",
    },
    ...(Object.keys(CLASSES) as AccessClass[]).map((id): SceneNode => {
      const count = files.filter(({ access }) => access === id).length;
      return {
        id: `class:${id}`,
        icon: "box",
        title: CLASSES[id].title,
        status: `${count} tệp xét ở đây`,
        tone: count ? "neutral" : "off",
        lane: 1,
        explanation:
          "Kernel chọn đúng một nhóm quyền: chủ sở hữu trước, rồi tới nhóm, cuối cùng là người khác. Đã chọn thì không xét nhóm còn lại, kể cả khi bị từ chối.",
      };
    }),
    ...files.map(
      ({ path, name, owner, group, mode, access, bits, all }): SceneNode => ({
        id: path,
        icon: "file",
        title: name,
        status: `${mode} · ${all.map(triple).join("")}`,
        tone: bits & 4 ? "ok" : "error",
        lane: 2,
        explanation: `learner được xét theo quyền ${CLASSES[access].title.toLowerCase()} là ${triple(bits)}, nên ${bits & 4 ? "đọc được" : "không đọc được"} tệp này.`,
        facts: [
          ["Chủ sở hữu", owner],
          ["Nhóm của tệp", group],
        ],
        actions: [
          { label: "Thử đọc", command: `cat ${name}` },
          ...(owner === USER
            ? [
                { label: "chmod 044", command: `chmod 044 ${name}` },
                { label: "chmod 600", command: `chmod 600 ${name}` },
              ]
            : []),
        ],
      }),
    ),
  ];
  const [command, operand] = readOnlyCommand(moment);
  const read =
    command === "cat"
      ? files.find(
          ({ name, path }) => operand === path || operand?.endsWith(name),
        )
      : undefined;
  const flows: SceneFlow[] = [];
  let narration: string | null = null;
  if (read && run) {
    const allowed = run.result.status === "succeeded";
    flows.push({
      path: ["user", `class:${read.access}`, read.path],
      label: "read",
      outcome: allowed ? "delivered" : "blocked",
      description: `Yêu cầu đọc ${read.name} ${allowed ? "được chấp nhận" : "bị từ chối"}.`,
    });
    narration = `learner thuộc nhóm quyền ${CLASSES[read.access].title.toLowerCase()} của ${read.name}. Quyền ở đó là ${triple(read.bits)}, nên kernel ${allowed ? "cho đọc" : "từ chối"}.`;
  }
  if (event?.type === "linux.mode.changed") {
    const row = files.find(({ path }) => path === event.payload.path);
    if (row)
      narration = `Quyền của ${row.name} đổi thành ${row.mode}. Với learner, phần có hiệu lực là ${triple(row.bits)}.`;
  }
  return {
    layout: "lanes",
    lanes: ["Người dùng", "Nhóm quyền được xét", "Tệp"],
    nodes,
    edges: [
      ...(Object.keys(CLASSES) as AccessClass[])
        .filter((id) => files.some(({ access }) => access === id))
        .map((id) => ({
          id: `is:${id}`,
          from: "user",
          to: `class:${id}`,
          description: `Với một số tệp, learner được xét là ${CLASSES[id].title.toLowerCase()}.`,
        })),
      ...files.map(({ path, name, access, bits }) => ({
        id: `can:${path}`,
        from: `class:${access}`,
        to: path,
        tone: bits & 4 ? ("ok" as const) : ("error" as const),
        dashed: !(bits & 4),
        description: `learner ${bits & 4 ? "đọc được" : "không đọc được"} ${name} theo quyền ${CLASSES[access].title.toLowerCase()} ${triple(bits)}.`,
      })),
    ],
    flows,
    narration:
      narration ??
      narrateRun(
        moment,
        "Đường liền là đọc được, đường đứt là bị từ chối. Bấm vào một tệp rồi chọn Thử đọc.",
      ),
  };
}

const PROCESS_STATUS = {
  R: "Đang chạy",
  S: "Đang ngủ",
  T: "Đã dừng",
} as const;

export function processScene(moment: Moment<LinuxSystem>): Scene {
  const { state, before, event, run } = moment;
  const pid = event?.payload.pid;
  const ghosts = before.processes.filter(
    (old) => !state.processes.some((entry) => entry.pid === old.pid),
  );
  const nodes: SceneNode[] = [
    {
      id: "shell",
      icon: "terminal",
      title: "Shell",
      status: `chạy bởi ${USER}`,
      tone: "active",
      lane: 0,
      explanation:
        "Lệnh kill không tự tắt tiến trình. Nó nhờ kernel chuyển một tín hiệu tới PID đã chọn.",
    },
    ...[...state.processes, ...ghosts].map((entry): SceneNode => {
      const gone = ghosts.includes(entry);
      const status = processStatus(entry);
      const mine = entry.owner === USER;
      return {
        id: `pid:${entry.pid}`,
        icon: "process",
        title: `${entry.pid} ${entry.command}`,
        status: gone ? "Đã kết thúc" : PROCESS_STATUS[status],
        tone: gone
          ? "off"
          : entry.pendingTermination
            ? "error"
            : status === "T"
              ? "warn"
              : status === "R"
                ? "ok"
                : "neutral",
        lane: 1,
        tags: [
          entry.owner,
          ...(entry.pendingTermination && !gone ? ["TERM đợi xử lý"] : []),
        ],
        explanation: gone
          ? "Tiến trình không còn trong bảng của kernel."
          : entry.pendingTermination
            ? "TERM đã tới nhưng tiến trình đang dừng nên chưa xử lý được. Gửi CONT để nó chạy tiếp và nhận TERM."
            : mine
              ? "Tiến trình của learner. Bạn có quyền gửi tín hiệu cho nó."
              : "Tiến trình của root. learner không có quyền gửi tín hiệu tới đây.",
        actions: gone
          ? []
          : ["STOP", "CONT", "TERM", "KILL"].map((signal) => ({
              label: `Gửi ${signal}`,
              command: `kill -${signal} ${entry.pid}`,
            })),
      };
    }),
  ];
  const SIGNALS: Readonly<Partial<Record<string, readonly [string, string]>>> =
    {
      "linux.process.stopped": [
        "STOP",
        "STOP khiến kernel ngừng cho tiến trình chạy. Tiến trình không thể từ chối tín hiệu này.",
      ],
      "linux.process.continued": [
        "CONT",
        "CONT cho tiến trình chạy tiếp từ chỗ đã dừng.",
      ],
      "linux.process.pending": [
        "TERM",
        "Tiến trình đang dừng nên TERM phải đợi. Nó chỉ được xử lý sau khi có CONT.",
      ],
      "linux.process.exited":
        event?.payload.signal === "KILL"
          ? [
              "KILL",
              "Kernel kết thúc tiến trình ngay, kể cả khi nó đang dừng. Tiến trình không bắt hay bỏ qua được KILL.",
            ]
          : [
              "TERM",
              "Tiến trình nhận TERM và kết thúc theo hành động mặc định.",
            ],
    };
  const signal = event && SIGNALS[event.type];
  const flows: SceneFlow[] = [];
  let narration: string | null = null;
  if (signal && typeof pid === "number") {
    flows.push({
      path: ["shell", `pid:${pid}`],
      label: signal[0],
      outcome: "delivered",
      description: `Tín hiệu ${signal[0]} tới PID ${pid}.`,
    });
    narration = signal[1];
  }
  const [command, ...args] = readOnlyCommand(moment);
  if (command === "kill" && run?.result.status === "failed") {
    const target = `pid:${args.at(-1)}`;
    if (nodes.some(({ id }) => id === target))
      flows.push({
        path: ["shell", target],
        label: args.length > 1 ? args[0]!.replace("-", "") : "TERM",
        outcome: "blocked",
        description: run.result.error.message,
      });
  }
  return {
    layout: "lanes",
    lanes: ["Nơi gửi", "Tiến trình"],
    nodes,
    edges: [...state.processes, ...ghosts].map((entry) => ({
      id: `signal:${entry.pid}`,
      from: "shell",
      to: `pid:${entry.pid}`,
      dashed: entry.owner !== USER,
      tone: entry.owner === USER ? "neutral" : "off",
      description:
        entry.owner === USER
          ? `Shell có quyền gửi tín hiệu tới PID ${entry.pid}.`
          : `Shell không có quyền gửi tín hiệu tới PID ${entry.pid}.`,
    })),
    flows,
    narration:
      narration ??
      narrateRun(
        moment,
        "Bấm vào PID 101 rồi gửi STOP để thấy tín hiệu đi tới tiến trình.",
      ),
  };
}
