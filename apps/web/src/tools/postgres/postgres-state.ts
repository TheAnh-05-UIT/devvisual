import type { DomainEvent } from "@devvisual/simulation-core";
import { createRunner, recorder } from "../../visualization/tool-kit";

export type Instance = Readonly<{
  name: string;
  up: boolean;
  role: "primary" | "replica";
  /** Orders stored on this machine. */
  rows: readonly number[];
}>;

export type PostgresState = Readonly<{
  instances: readonly Instance[];
  synchronous: boolean;
  /** Slow network: replicas receive data only after the lag ends. */
  lag: boolean;
  /** Orders the client was told are saved. */
  confirmed: readonly number[];
  lost: readonly number[];
  nextOrder: number;
}>;

export const TTL = 30;

export const initialPostgres: PostgresState = Object.freeze({
  instances: [
    { name: "db1", up: true, role: "primary", rows: [1, 2] },
    { name: "db2", up: true, role: "replica", rows: [1, 2] },
    { name: "db3", up: true, role: "replica", rows: [1, 2] },
  ],
  synchronous: false,
  lag: false,
  confirmed: [1, 2],
  lost: [],
  nextOrder: 3,
} satisfies PostgresState);

export const primaryOf = (state: PostgresState) =>
  state.instances.find(({ role, up }) => role === "primary" && up);
const replicas = (state: PostgresState) =>
  state.instances.filter(({ role, up }) => role === "replica" && up);
/** The synchronous standby is the first healthy replica. */
export const standbyOf = (state: PostgresState) =>
  state.synchronous ? replicas(state)[0] : undefined;

const patch = (
  state: PostgresState,
  name: unknown,
  update: (item: Instance) => Partial<Instance>,
) => ({
  ...state,
  instances: state.instances.map((item) =>
    item.name === name ? { ...item, ...update(item) } : item,
  ),
});

export function applyPostgresEvent(
  state: PostgresState,
  { type, payload }: DomainEvent,
): PostgresState {
  const order = Number(payload.order);
  switch (type) {
    case "postgres.order.written":
      return {
        ...patch(state, payload.name, ({ rows }) => ({
          rows: [...rows, order],
        })),
        nextOrder: order + 1,
      };
    case "postgres.order.replicated":
      return patch(state, payload.name, ({ rows }) => ({
        rows: rows.includes(order) ? rows : [...rows, order],
      }));
    case "postgres.order.confirmed":
      return { ...state, confirmed: [...state.confirmed, order] };
    case "postgres.instance.stopped":
      return patch(state, payload.name, () => ({ up: false }));
    case "postgres.primary.demoted":
      return {
        ...state,
        instances: state.instances.map((item) => ({
          ...item,
          role: "replica",
        })),
      };
    case "postgres.instance.promoted": {
      const next = patch(state, payload.name, () => ({ role: "primary" }));
      const kept = next.instances.find(
        ({ name }) => name === payload.name,
      )!.rows;
      const lost = state.confirmed.filter((item) => !kept.includes(item));
      return {
        ...next,
        instances: next.instances.map((item) =>
          item.name === payload.name ? item : { ...item, role: "replica" },
        ),
        confirmed: state.confirmed.filter((item) => kept.includes(item)),
        lost: [...state.lost, ...lost],
      };
    }
    case "postgres.instance.started":
      return patch(state, payload.name, () => ({ up: true }));
    case "postgres.instance.rewound":
      return patch(state, payload.name, () => ({
        rows: primaryOf(state)?.rows ?? [],
      }));
    case "postgres.mode.changed":
      return { ...state, synchronous: payload.synchronous === true };
    case "postgres.lag.changed":
      return { ...state, lag: payload.on === true };
    default:
      return state;
  }
}

type Log = ReturnType<typeof recorder<PostgresState>>;

/** Replicas receive what they miss. A slow network only feeds the standby. */
function catchUp(log: Log) {
  const primary = primaryOf(log.state);
  if (!primary) return;
  const standby = standbyOf(log.state)?.name;
  for (const replica of replicas(log.state).filter(
    ({ name }) => !log.state.lag || name === standby,
  ))
    for (const order of primary.rows)
      if (!replica.rows.includes(order))
        log.emit("postgres.order.replicated", { name: replica.name, order });
}

/** The member with the most data takes over once a majority can vote. */
function elect(log: Log, preferred?: string) {
  const alive = log.state.instances.filter(({ up }) => up);
  const candidate =
    alive.find(({ name }) => name === preferred) ??
    [...alive].sort((a, b) => b.rows.length - a.rows.length)[0]!;
  const before = log.state.lost.length;
  log.emit("postgres.instance.promoted", { name: candidate.name });
  const lost = log.state.lost.slice(before);
  for (const item of log.state.instances)
    if (
      item.up &&
      item.name !== candidate.name &&
      item.rows.some((row) => !candidate.rows.includes(row))
    )
      log.emit("postgres.instance.rewound", { name: item.name });
  catchUp(log);
  return `${candidate.name} là primary mới.${lost.length ? ` Mất đơn hàng: ${lost.join(", ")}.` : " Không mất đơn hàng nào."}`;
}

const NO_PRIMARY =
  'psql: error: connection to server at "primary.shop.test", port 5432 failed. Chưa có primary nào nhận kết nối.';

/** The pretty table of patronictl. */
function memberTable(rows: readonly (readonly string[])[]) {
  const widths = rows[0]!.map((_, index) =>
    Math.max(...rows.map((row) => row[index]!.length)),
  );
  const rule = `+${widths.map((width) => "-".repeat(width + 2)).join("+")}+`;
  const line = (row: readonly string[]) =>
    `| ${row.map((cell, index) => cell.padEnd(widths[index]!)).join(" | ")} |`;
  return [
    `+ Cluster: shop ${rule.slice(16)}`,
    line(rows[0]!),
    rule,
    ...rows.slice(1).map(line),
    rule,
  ].join("\n");
}

export const runPostgres = createRunner<PostgresState>("postgres", {
  psql: ({ args, state }) => {
    const log = recorder(state, applyPostgresEvent);
    const sql = (args[0] === "-c" ? (args[1] ?? "") : "")
      .trim()
      .replace(/;$/, "")
      .toUpperCase();
    const primary = primaryOf(state);
    if (/^SELECT .*FROM ORDERS$/.test(sql)) {
      if (!primary) return log.fail("postgres.no_primary", NO_PRIMARY);
      const width = Math.max(
        2,
        ...primary.rows.map((row) => String(row).length),
      );
      return log.done(
        [
          " id ",
          "-".repeat(width + 2),
          ...primary.rows.map((row) => ` ${String(row).padStart(width)}`),
          `(${primary.rows.length} rows)`,
        ].join("\n"),
      );
    }
    if (!/^INSERT INTO ORDERS DEFAULT VALUES$/.test(sql))
      return log.fail(
        "postgres.invalid_arguments",
        'Bài hỗ trợ psql -c "INSERT INTO orders DEFAULT VALUES" và psql -c "SELECT id FROM orders".',
      );
    if (!primary) return log.fail("postgres.no_primary", NO_PRIMARY);
    if (primary.rows.length >= 14)
      return log.fail(
        "postgres.table_full",
        "Bài giới hạn 14 đơn hàng để sơ đồ dễ đọc. Hãy đặt lại phiên.",
      );
    const order = state.nextOrder;
    log.emit("postgres.order.written", { name: primary.name, order });
    const standby = standbyOf(log.state);
    if (standby)
      log.emit("postgres.order.replicated", {
        name: standby.name,
        order,
        waited: true,
      });
    log.emit("postgres.order.confirmed", {
      order,
      standby: standby?.name ?? "",
    });
    if (!state.lag) catchUp(log);
    return log.done("INSERT 0 1");
  },
  patronictl: ({ args, state }) => {
    const log = recorder(state, applyPostgresEvent);
    if (args[0] === "list")
      return log.done(
        memberTable([
          ["Member", "Role", "State", "Lag"],
          ...state.instances.map((item) => [
            item.name,
            item.role === "primary"
              ? "Leader"
              : item.name === standbyOf(state)?.name
                ? "Sync Standby"
                : "Replica",
            item.up
              ? item.role === "primary"
                ? "running"
                : "streaming"
              : "stopped",
            item.role === "primary" || !item.up
              ? ""
              : String(
                  (primaryOf(state)?.rows ?? []).filter(
                    (row) => !item.rows.includes(row),
                  ).length,
                ),
          ]),
        ]),
      );
    const mode = /^synchronous_mode=(true|false|on|off)$/.exec(
      args[2] ?? "",
    )?.[1];
    const forced = args[3] === "--force" && args.length === 4;
    if (
      args[0] !== "edit-config" ||
      (args[1] !== "-s" && args[1] !== "--set") ||
      !mode ||
      (args.length !== 3 && !forced)
    )
      return log.fail(
        "postgres.invalid_arguments",
        "Dùng patronictl list hoặc patronictl edit-config -s synchronous_mode=true --force.",
      );
    const synchronous = mode === "true" || mode === "on";
    if (synchronous === state.synchronous) return log.done("Not changed");
    log.emit("postgres.mode.changed", { synchronous });
    if (synchronous) catchUp(log);
    return log.done("Configuration changed");
  },
  lag: ({ args, state }) => {
    const log = recorder(state, applyPostgresEvent);
    if (args.length !== 1 || (args[0] !== "on" && args[0] !== "off"))
      return log.fail(
        "postgres.invalid_arguments",
        "Dùng lag on hoặc lag off.",
      );
    const on = args[0] === "on";
    if (on === state.lag) return log.done("Mạng không đổi.");
    log.emit("postgres.lag.changed", { on });
    if (!on) catchUp(log);
    return log.done(
      on
        ? "Replica nhận dữ liệu chậm."
        : "Mạng bình thường, replica đã đuổi kịp.",
    );
  },
  poweroff: ({ args, state }) => {
    const log = recorder(state, applyPostgresEvent);
    const target = state.instances.find(({ name }) => name === args[0]);
    if (!target || args.length !== 1)
      return log.fail(
        "postgres.invalid_arguments",
        "Dùng poweroff db1, db2 hoặc db3.",
      );
    if (!target.up) return log.done(`${target.name} vốn đã tắt.`);
    log.emit("postgres.instance.stopped", { name: target.name });
    const alive = log.state.instances.filter(({ up }) => up);
    if (alive.length < 2) {
      log.emit("postgres.quorum.lost");
      if (primaryOf(log.state)) log.emit("postgres.primary.demoted");
      return log.done(
        `${target.name} đã tắt. Không đủ đa số để giữ hay bầu primary, nên cụm ngừng nhận ghi.`,
      );
    }
    if (target.role === "replica")
      return log.done(`${target.name} đã tắt. Primary vẫn phục vụ.`);
    // In synchronous mode only the standby that confirmed may take over.
    const standby = standbyOf(state)?.name;
    log.emit("postgres.lease.expired", { name: target.name });
    return log.done(elect(log, standby));
  },
  poweron: ({ args, state }) => {
    const log = recorder(state, applyPostgresEvent);
    const target = state.instances.find(({ name }) => name === args[0]);
    if (!target || args.length !== 1)
      return log.fail(
        "postgres.invalid_arguments",
        "Dùng poweron db1, db2 hoặc db3.",
      );
    if (target.up) return log.done(`${target.name} đang chạy.`);
    log.emit("postgres.instance.started", { name: target.name });
    const primary = primaryOf(log.state);
    if (primary && primary.name !== target.name) {
      if (target.rows.some((row) => !primary.rows.includes(row)))
        log.emit("postgres.instance.rewound", { name: target.name });
      catchUp(log);
      return log.done(`${target.name} trở lại làm replica.`);
    }
    if (!primary && log.state.instances.filter(({ up }) => up).length >= 2)
      return log.done(elect(log));
    return log.done(`${target.name} đã chạy, nhưng chưa đủ đa số.`);
  },
});
