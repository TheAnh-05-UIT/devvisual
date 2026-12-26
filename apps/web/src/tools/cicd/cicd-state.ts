import type { DomainEvent } from "@devvisual/simulation-core";
import { createRunner, recorder } from "../../visualization/tool-kit";

export const JOBS = [
  { id: "lint", needs: [] },
  { id: "test", needs: [] },
  { id: "build", needs: ["lint", "test"] },
  { id: "staging", needs: ["build"] },
  { id: "production", needs: ["staging"] },
] as const satisfies readonly { id: string; needs: readonly string[] }[];
export type JobId = (typeof JOBS)[number]["id"];
export type JobStatus =
  | "idle"
  | "queued"
  | "running"
  | "success"
  | "failure"
  | "skipped"
  | "waiting";

export type CicdState = Readonly<{
  commit: number;
  /** Jobs that the current source code makes fail. */
  broken: readonly JobId[];
  /** Jobs that fail for the commit of the current run. */
  runBroken: readonly JobId[];
  run: number;
  jobs: Readonly<Record<JobId, JobStatus>>;
  staging: number;
  production: number;
  artifact: number | null;
}>;

const all = (status: JobStatus) =>
  Object.fromEntries(JOBS.map(({ id }) => [id, status])) as Record<
    JobId,
    JobStatus
  >;

export const initialCicd: CicdState = Object.freeze({
  commit: 1,
  broken: [],
  runBroken: [],
  run: 0,
  jobs: all("idle"),
  staging: 1,
  production: 1,
  artifact: null,
});

const isJob = (value: unknown): value is JobId =>
  JOBS.some(({ id }) => id === value);

const STATUS: Readonly<Record<string, JobStatus>> = {
  "cicd.job.started": "running",
  "cicd.job.succeeded": "success",
  "cicd.job.failed": "failure",
  "cicd.job.skipped": "skipped",
  "cicd.job.waiting": "waiting",
};

export function applyCicdEvent(
  state: CicdState,
  { type, payload }: DomainEvent,
): CicdState {
  const status = STATUS[type];
  if (status && isJob(payload.job)) {
    const next = { ...state, jobs: { ...state.jobs, [payload.job]: status } };
    if (type !== "cicd.job.succeeded") return next;
    if (payload.job === "build") return { ...next, artifact: state.commit };
    if (payload.job === "staging") return { ...next, staging: state.commit };
    if (payload.job === "production")
      return { ...next, production: state.commit };
    return next;
  }
  switch (type) {
    case "cicd.code.broken":
      return isJob(payload.job)
        ? { ...state, broken: [...state.broken, payload.job] }
        : state;
    case "cicd.code.fixed":
      return {
        ...state,
        broken: state.broken.filter((job) => job !== payload.job),
      };
    case "cicd.commit.pushed":
      return {
        ...state,
        commit: state.commit + 1,
        run: state.run + 1,
        runBroken: state.broken,
        jobs: all("queued"),
        artifact: null,
      };
    case "cicd.run.retried":
      return {
        ...state,
        jobs: Object.fromEntries(
          Object.entries(state.jobs).map(([job, was]) => [
            job,
            was === "failure" || was === "skipped" ? "queued" : was,
          ]),
        ) as CicdState["jobs"],
      };
    default:
      return state;
  }
}

/** What each job prints when it stops a commit. */
const FAILURE_LOG: Readonly<Record<JobId, readonly string[]>> = {
  lint: [
    "src/cart.ts",
    "  12:7  error  'total' is assigned a value but never used",
    "",
    "✖ 1 problem (1 error, 0 warnings)",
  ],
  test: [
    "FAIL  src/cart.test.ts > tính tổng giỏ hàng",
    "AssertionError: expected 90000 to be 100000",
    "",
    "Tests  1 failed | 41 passed (42)",
  ],
  build: ["src/cart.ts(3,8): error TS2307: Cannot find module './price'."],
  staging: ["curl: (22) The requested URL returned error: 500"],
  production: [],
};

type Log = ReturnType<typeof recorder<CicdState>>;

/** Runs every job whose needs are met, wave by wave. */
function advance(log: Log) {
  for (let wave = 0; wave < JOBS.length; wave += 1) {
    const { jobs } = log.state;
    const open = JOBS.filter(({ id }) => jobs[id] === "queued");
    const blocked = open.filter(({ needs }) =>
      needs.some((need) => ["failure", "skipped"].includes(jobs[need])),
    );
    const ready = open.filter(({ needs }) =>
      needs.every((need) => jobs[need] === "success"),
    );
    if (!blocked.length && !ready.length) return;
    for (const { id, needs } of blocked)
      log.emit("cicd.job.skipped", {
        job: id,
        because: needs.find((need) => jobs[need] !== "success") ?? "",
      });
    const running = ready.filter(({ id }) => {
      if (id !== "production") return true;
      log.emit("cicd.job.waiting", { job: id });
      return false;
    });
    for (const { id } of running) log.emit("cicd.job.started", { job: id });
    for (const { id } of running)
      log.emit(
        log.state.runBroken.includes(id)
          ? "cicd.job.failed"
          : "cicd.job.succeeded",
        { job: id, commit: log.state.commit },
      );
  }
}

/** Marks used by gh. */
const SYMBOL: Readonly<Record<JobStatus, string>> = {
  idle: "*",
  queued: "*",
  running: "*",
  waiting: "*",
  success: "✓",
  failure: "X",
  skipped: "-",
};

function conclusionOf({ jobs }: CicdState) {
  const values = Object.values(jobs);
  return values.includes("failure")
    ? SYMBOL.failure
    : values.every((status) => status === "success")
      ? SYMBOL.success
      : SYMBOL.running;
}

export const runCicd = createRunner<CicdState>("cicd", {
  git: ({ args, state }) => {
    const log = recorder(state, applyCicdEvent);
    if (args[0] !== "push")
      return log.fail(
        "cicd.invalid_arguments",
        "Bài này bắt đầu từ git push. Commit được tạo sẵn cho bạn.",
      );
    log.emit("cicd.commit.pushed", { commit: state.commit + 1 });
    advance(log);
    return log.done(
      `To github.com:shop/web.git\n   c${state.commit}..c${log.state.commit}  main -> main`,
    );
  },
  bug: ({ args, state }) => {
    const log = recorder(state, applyCicdEvent);
    const [action, job] = args;
    if (
      (action !== "add" && action !== "fix") ||
      !isJob(job) ||
      job === "production" ||
      args.length !== 2
    )
      return log.fail(
        "cicd.invalid_arguments",
        "Dùng bug add test hoặc bug fix test. Có thể thay test bằng lint, build, staging.",
      );
    if (state.broken.includes(job) === (action === "add"))
      return log.done("Code không đổi.");
    log.emit(action === "add" ? "cicd.code.broken" : "cicd.code.fixed", {
      job,
    });
    return log.done(
      `${action === "add" ? "Đã thêm lỗi vào code" : "Đã sửa lỗi và commit"} trên máy bạn. Chạy git push để gửi lên.`,
    );
  },
  gh: ({ args, state }) => {
    const log = recorder(state, applyCicdEvent);
    const line = args.join(" ");
    if (/^run (view|rerun)\b/.test(line) && !state.run)
      return log.fail(
        "cicd.no_run",
        "no runs found. Chưa có lần chạy nào, hãy git push trước.",
      );
    if (line === "run view")
      return log.done(
        [
          `${conclusionOf(state)} main CI · ${state.run}`,
          "Triggered via push",
          "",
          "JOBS",
          ...JOBS.map(({ id }) => `${SYMBOL[state.jobs[id]]} ${id}`),
        ].join("\n"),
      );
    if (line === "run view --log-failed") {
      const lines = JOBS.filter(({ id }) => state.jobs[id] === "failure")
        .flatMap(({ id }) =>
          FAILURE_LOG[id].map((text) => `${id}\t${text}`.trimEnd()),
        )
        .join("\n");
      return log.done(lines);
    }
    if (line === "run rerun --failed") {
      if (!JOBS.some(({ id }) => state.jobs[id] === "failure"))
        return log.fail(
          "cicd.nothing_failed",
          "Lần chạy này không có job nào hỏng để chạy lại.",
        );
      log.emit("cicd.run.retried", { run: state.run });
      advance(log);
      return log.done(`✓ Requested rerun (failed jobs) of run ${state.run}`);
    }
    if (line === "run approve")
      return log.fail(
        "cicd.unsupported_command",
        "gh không có lệnh duyệt. Trên GitHub bạn bấm Review deployments ở trang của lần chạy. Trong bài, dùng approve production.",
      );
    return log.fail(
      "cicd.invalid_arguments",
      "Bài hỗ trợ gh run view, gh run view --log-failed và gh run rerun --failed.",
    );
  },
  approve: ({ args, state }) => {
    const log = recorder(state, applyCicdEvent);
    if (args.join(" ") !== "production")
      return log.fail(
        "cicd.invalid_arguments",
        "Chỉ production cần duyệt: approve production.",
      );
    if (state.jobs.production !== "waiting")
      return log.fail(
        "cicd.nothing_waiting",
        "Không có job nào đang chờ duyệt.",
      );
    log.emit("cicd.job.started", { job: "production" });
    log.emit("cicd.job.succeeded", {
      job: "production",
      commit: state.commit,
    });
    return log.done(`c${state.commit} đã lên production.`);
  },
});
