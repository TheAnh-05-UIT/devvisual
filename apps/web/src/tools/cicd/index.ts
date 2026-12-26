import { createElement } from "react";
import { narrateRun } from "../../visualization/moment";
import type { Scene, SceneNode, Tone } from "../../visualization/scene";
import { StateTable } from "../../visualization/StateTable";
import {
  defineLab,
  defineTool,
  type Moment,
} from "../../visualization/tool-module";
import {
  applyCicdEvent,
  initialCicd,
  JOBS,
  runCicd,
  type CicdState,
  type JobId,
  type JobStatus,
} from "./cicd-state";
import { cicdStory } from "./cicd-story";

const STATUS: Readonly<Record<JobStatus, readonly [string, Tone]>> = {
  idle: ["Chưa chạy", "neutral"],
  queued: ["Đang xếp hàng", "neutral"],
  running: ["Đang chạy", "active"],
  success: ["Đạt", "ok"],
  failure: ["Hỏng", "error"],
  skipped: ["Bị bỏ qua", "off"],
  waiting: ["Chờ duyệt", "warn"],
};
const PURPOSE: Readonly<Record<JobId, string>> = {
  lint: "Bắt lỗi cú pháp và quy ước. Rẻ và nhanh nên chạy đầu tiên.",
  test: "Chạy bộ kiểm thử. Độc lập với lint nên hai job chạy song song.",
  build: "Đóng gói một lần duy nhất. Staging và production dùng đúng gói này.",
  staging: "Triển khai lên môi trường giống thật để kiểm tra lần cuối.",
  production: "Người dùng thật nằm ở đây, nên cần một người bấm duyệt.",
};
const LANE: Readonly<Record<JobId, number>> = {
  lint: 1,
  test: 1,
  build: 2,
  staging: 3,
  production: 4,
};

const LABELS: Readonly<Record<string, string>> = {
  "cicd.commit.pushed": "Đẩy commit",
  "cicd.code.broken": "Thêm lỗi vào code",
  "cicd.code.fixed": "Sửa lỗi trong code",
  "cicd.run.retried": "Chạy lại job hỏng",
  "cicd.job.started": "Bắt đầu",
  "cicd.job.succeeded": "Đạt",
  "cicd.job.failed": "Hỏng",
  "cicd.job.skipped": "Bỏ qua",
  "cicd.job.waiting": "Chờ duyệt",
};

function textOf({ event, state }: Moment<CicdState>) {
  if (!event) return null;
  const { job, because, commit } = event.payload;
  switch (event.type) {
    case "cicd.commit.pushed":
      return `GitHub nhận commit c${commit} và tạo một lần chạy mới. Mọi job xếp hàng, chờ job mà nó phụ thuộc.`;
    case "cicd.code.broken":
      return `Bạn vừa viết một lỗi mà job ${job} sẽ bắt được. Lỗi mới chỉ nằm trên máy bạn.`;
    case "cicd.code.fixed":
      return "Lỗi đã được sửa trên máy bạn, chưa gửi lên.";
    case "cicd.run.retried":
      return `Chạy lại các job hỏng của lần chạy #${state.run} trên đúng commit c${state.commit}. Code không đổi, nên chỉ có ích khi lỗi do mạng hoặc máy chạy.`;
    case "cicd.job.started":
      return job === "lint" || job === "test"
        ? `${job} không phụ thuộc job nào nên chạy ngay, mỗi job trên một máy riêng.`
        : `Mọi job đứng trước đã đạt nên ${job} bắt đầu.`;
    case "cicd.job.succeeded":
      return (
        {
          build: `Gói của c${commit} đã sẵn sàng. Từ đây không build lại nữa.`,
          staging: `Staging đang chạy c${commit}. Production vẫn là c${state.production}.`,
          production: `Người dùng đã nhận c${commit}.`,
        }[String(job)] ?? `${job} đạt.`
      );
    case "cicd.job.failed":
      return `${job} hỏng ở c${commit}. Các job cần nó sẽ không chạy, nên production vẫn an toàn với c${state.production}.`;
    case "cicd.job.skipped":
      return `${job} bị bỏ qua vì ${because} không đạt.`;
    case "cicd.job.waiting":
      return "Mọi kiểm tra tự động đã đạt. Môi trường production yêu cầu một người duyệt.";
    default:
      return null;
  }
}

function cicdScene(moment: Moment<CicdState>): Scene {
  const { state, event } = moment;
  const nodes: SceneNode[] = [
    {
      id: "commit",
      icon: "commit",
      title: `Commit c${state.commit}`,
      status: state.broken.length
        ? `Code lỗi: ${state.broken.join(", ")}`
        : "Code sạch",
      tone: state.broken.length ? "warn" : "neutral",
      lane: 0,
      explanation:
        "Mỗi lần đẩy code là một lần cả quy trình chạy lại từ đầu, giống hệt nhau.",
      actions: [
        { label: "Đẩy lên", command: "git push" },
        state.broken.includes("test")
          ? { label: "Sửa lỗi test", command: "bug fix test" }
          : { label: "Viết lỗi", command: "bug add test" },
      ],
    },
    ...JOBS.map(({ id, needs }): SceneNode => {
      const [status, tone] = STATUS[state.jobs[id]];
      return {
        id,
        icon:
          id === "build"
            ? "image"
            : id === "staging" || id === "production"
              ? "server"
              : "process",
        title: id,
        status,
        tone,
        lane: LANE[id],
        tags:
          id === "staging"
            ? [`đang chạy c${state.staging}`]
            : id === "production"
              ? [`đang chạy c${state.production}`]
              : id === "build" && state.artifact
                ? [`gói c${state.artifact}`]
                : undefined,
        explanation:
          state.jobs[id] === "failure"
            ? `${PURPOSE[id]} Đọc log trước khi chạy lại.`
            : PURPOSE[id],
        facts: [["needs", needs.join(", ") || "Không cần job nào"]],
        actions:
          id === "production" && state.jobs.production === "waiting"
            ? [{ label: "Duyệt", command: "approve production" }]
            : state.jobs[id] === "failure"
              ? [
                  { label: "Đọc log lỗi", command: "gh run view --log-failed" },
                  { label: "Chạy lại", command: "gh run rerun --failed" },
                ]
              : [],
      };
    }),
  ];
  const job = event?.payload.job;
  return {
    layout: "lanes",
    lanes: ["Bạn", "Kiểm tra", "Đóng gói", "Thử nghiệm", "Người dùng"],
    nodes,
    edges: [
      ...(["lint", "test"] as const).map((id) => ({
        id: `c-${id}`,
        from: "commit",
        to: id,
        arrow: true,
        description: `Commit kích hoạt ${id}.`,
      })),
      ...JOBS.flatMap(({ id, needs }) =>
        needs.map((need) => {
          const status = state.jobs[need];
          return {
            id: `${need}-${id}`,
            from: need,
            to: id,
            arrow: true,
            dashed: status !== "success",
            tone:
              status === "success"
                ? ("ok" as const)
                : status === "failure"
                  ? ("error" as const)
                  : undefined,
            description: `${id} chờ ${need} đạt.`,
          };
        }),
      ),
    ],
    flows:
      event?.type === "cicd.commit.pushed"
        ? [
            {
              path: ["commit", "lint"],
              label: `c${state.commit}`,
              outcome: "delivered",
              description: "Commit tới lint.",
            },
            {
              path: ["commit", "test"],
              label: `c${state.commit}`,
              outcome: "delivered",
              description: "Commit tới test.",
            },
          ]
        : [],
    focus: typeof job === "string" ? job : undefined,
    narration:
      textOf(moment) ??
      narrateRun(
        moment,
        "Chạy git push để xem job nào chạy song song và job nào phải chờ.",
      ),
  };
}

export default defineTool({
  id: "cicd",
  title: "CI/CD",
  order: 2.5,
  labs: [
    defineLab<CicdState>({
      id: "cicd-pipeline",
      story: cicdStory,
      title: "Từ commit đến người dùng",
      topic: "CI/CD · Job song song, phụ thuộc và phê duyệt",
      description:
        "Đẩy một commit qua lint, test, build, staging và production, rồi thử đẩy code lỗi.",
      examples: [
        "git push",
        "approve production",
        "bug add test",
        "git push",
        "gh run view",
        "gh run view --log-failed",
        "gh run rerun --failed",
        "bug fix test",
        "git push",
        "approve production",
      ],
      initialState: initialCicd,
      execute: runCicd,
      project: (state, event) => ({
        state: applyCicdEvent(state, event),
        caption: event.payload.job
          ? `${String(event.payload.job)} · ${LABELS[event.type]}`
          : (LABELS[event.type] ?? event.type),
      }),
      summarize: (state) =>
        `Production chạy c${state.production}, commit mới nhất c${state.commit}`,
      scene: cicdScene,
      StateView: ({ state }) =>
        createElement(StateTable, {
          caption: state.run
            ? `Lần chạy #${state.run} · c${state.commit}`
            : "Chưa có lần chạy",
          head: ["Job", "Trạng thái", "Cần"],
          rows: JOBS.map(({ id, needs }) => [
            id,
            STATUS[state.jobs[id]][0],
            needs.join(", ") || "—",
          ]),
        }),
      lesson: {
        problem:
          "Trên máy bạn chạy tốt, nhưng vừa đưa lên thì trang chủ sập. Làm sao để code lỗi không tới được người dùng?",
        observe:
          "Nhìn nhãn dưới production. Nó chỉ đổi khi mọi job phía trước đều đạt và có người duyệt.",
        steps: [
          "Chạy git push. lint và test bắt đầu cùng lúc, còn build phải chờ cả hai.",
          "Chạy approve production để đưa bản này tới người dùng.",
          "Chạy bug add test rồi git push. Xem job nào bị bỏ qua và production đang chạy bản nào.",
          "Chạy gh run view --log-failed để đọc dòng lỗi, rồi gh run rerun --failed. Chạy lại không cứu được code sai.",
          "Chạy bug fix test, git push, rồi approve production.",
        ],
        explanation:
          "Pipeline là một chuỗi cửa kiểm soát. Job hỏng làm mọi job phụ thuộc bị bỏ qua, nên lỗi dừng lại ở cửa đầu tiên bắt được nó. Gói chỉ build một lần để thứ bạn kiểm tra đúng là thứ người dùng nhận.",
        limits: [
          "Lệnh bug và approve chỉ có trong bài. Trên GitHub, người duyệt bấm Review deployments ở trang của lần chạy.",
          "Thời gian chạy từng job và hàng đợi máy chạy không được mô phỏng.",
          "Bài dùng một workflow cố định, chưa đọc file YAML của bạn.",
        ],
        sources: [
          {
            label: "GitHub Actions · Dùng job và needs",
            href: "https://docs.github.com/en/actions/how-tos/write-workflows/choose-what-workflows-do/use-jobs",
          },
          {
            label: "GitHub · Duyệt một lần triển khai",
            href: "https://docs.github.com/en/actions/how-tos/deploy/configure-and-manage-deployments/review-deployments",
          },
          {
            label: "GitHub CLI · gh run view",
            href: "https://cli.github.com/manual/gh_run_view",
          },
          {
            label: "Martin Fowler · Continuous Integration",
            href: "https://martinfowler.com/articles/continuousIntegration.html",
          },
        ],
        quiz: {
          question: "test hỏng nhưng lint đạt. build sẽ thế nào?",
          options: [
            "Vẫn chạy vì lint đạt",
            "Bị bỏ qua",
            "Chạy lại test cho tới khi đạt",
          ],
          correct: 1,
          explanation:
            "build cần cả lint và test. Một job cần thiết hỏng thì job phụ thuộc bị bỏ qua.",
        },
      },
    }),
  ],
});
