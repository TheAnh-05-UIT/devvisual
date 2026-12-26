import { narrateRun } from "../../visualization/moment";
import type {
  Scene,
  SceneEdge,
  SceneFlow,
  SceneNode,
} from "../../visualization/scene";
import type { Moment } from "../../visualization/tool-module";
import {
  GIT_LESSON_PATHS,
  headCommit,
  type GitRepository,
} from "./git-repository";

/** Commits reachable through first parents of main keep the main row. */
export function mainLine(state: GitRepository) {
  const line = new Set<string>();
  let id: string | undefined = state.branches.main;
  while (id) {
    line.add(id);
    id = state.commits.find((commit) => commit.id === id)?.parents[0];
  }
  return line;
}

const commitNode = (id: string) => `commit:${id}`;

function show(value: string | undefined) {
  if (value === undefined) return "Chưa có";
  return value === "" ? "Trống" : value;
}

function narrate({ event, state, before }: Moment<GitRepository>) {
  if (!event) return null;
  const { id, path, branch } = event.payload;
  switch (event.type) {
    case "git.worktree.edited":
      return `Bạn sửa ${String(path)} trong thư mục làm việc. Index và mọi commit chưa đổi.`;
    case "git.index.updated":
      return `git add chép nội dung hiện tại của ${String(path)} vào index. Sửa tiếp sau lúc này sẽ không vào index.`;
    case "git.commit.created":
      return `Git chụp lại index thành ${String(id)}. ${state.currentBranch} chuyển sang trỏ tới commit mới, cha của nó là ${headCommit(before).id}.`;
    case "git.branch.created":
      return `Nhánh ${String(branch)} chỉ là một con trỏ mới tới ${String(id)}. Không có tệp nào được sao chép.`;
    case "git.branch.switched":
      return `HEAD chọn ${String(branch)}. Git nạp ảnh chụp của ${String(id)} vào index và thư mục làm việc.`;
    case "git.merge.fastforwarded":
      return `${state.currentBranch} chưa có commit riêng nên chỉ cần tiến tới ${String(id)}. Không có commit hợp nhất mới.`;
    case "git.merge.committed":
      return `Hai nhánh đã rẽ nên Git tạo ${String(id)} với hai cha, nối hai đường lại.`;
    case "git.merge.conflicted":
      return `Hai nhánh cùng sửa một tệp theo cách khác nhau. Git dừng lại, HEAD giữ nguyên và chờ bạn quyết định nội dung.`;
    default:
      return null;
  }
}

export function gitScene(moment: Moment<GitRepository>): Scene {
  const { state, before, event } = moment;
  const head = headCommit(state);
  const onMain = mainLine(state);
  const conflicts = state.merge?.conflicts ?? [];
  const dirty = GIT_LESSON_PATHS.filter(
    (path) => state.workingTree[path] !== state.index[path],
  );
  const staged = GIT_LESSON_PATHS.filter(
    (path) => state.index[path] !== head.files[path],
  );
  const nodes: SceneNode[] = state.commits.map(
    ({ id, message, parents, files }, index) => {
      const refs = (["main", "topic"] as const).filter(
        (branch) => state.branches[branch] === id,
      );
      return {
        id: commitNode(id),
        icon: "commit",
        title: id,
        status: message,
        wrapStatus: true,
        tone: id === head.id ? "ok" : "neutral",
        lane: index,
        row: onMain.has(id) ? 1 : 2,
        tags: refs.map((branch) =>
          branch === state.currentBranch ? `HEAD → ${branch}` : branch,
        ),
        explanation:
          parents.length === 2
            ? "Commit hợp nhất có hai cha. Lịch sử của cả hai nhánh đều tới được từ đây."
            : parents.length
              ? "Commit giữ một ảnh chụp đầy đủ của tệp và trỏ về cha của nó."
              : "Commit đầu tiên không có cha.",
        facts: [
          ["Cha", parents.join(", ") || "Không có"],
          ...GIT_LESSON_PATHS.filter((path) => files[path] !== undefined).map(
            (path) => [path, show(files[path])] as const,
          ),
        ],
      };
    },
  );
  nodes.push(
    {
      id: "worktree",
      icon: "folder",
      title: "Đang sửa",
      status: conflicts.length
        ? `${conflicts.length} tệp xung đột`
        : dirty.length
          ? `${dirty.length} tệp chưa add`
          : "Giống index",
      tone: conflicts.length ? "error" : dirty.length ? "warn" : "neutral",
      lane: 0,
      row: 0,
      explanation:
        "Thư mục làm việc là những tệp bạn đang mở. Git chưa ghi nhận gì cho đến khi bạn chạy git add.",
      facts: GIT_LESSON_PATHS.map(
        (path) => [path, show(state.workingTree[path])] as const,
      ),
    },
    {
      id: "index",
      icon: "box",
      title: "Index",
      status: conflicts.length
        ? "Chưa hợp nhất"
        : staged.length
          ? `${staged.length} tệp chờ commit`
          : "Giống HEAD",
      tone: conflicts.length ? "error" : staged.length ? "active" : "neutral",
      lane: 1,
      row: 0,
      explanation:
        "Index là bản nháp của commit kế tiếp. git commit chỉ lấy nội dung ở đây, không lấy từ thư mục làm việc.",
      facts: GIT_LESSON_PATHS.map(
        (path) => [path, show(state.index[path])] as const,
      ),
    },
    {
      id: "head",
      icon: "commit",
      title: "Commit",
      status: `HEAD → ${state.currentBranch} → ${head.id}`,
      tone: "ok",
      lane: 2,
      row: 0,
      explanation: `Bản đã lưu mà bạn đang đứng, tức ${head.id}. git commit tạo commit mới từ index rồi dời ${state.currentBranch} tới đó.`,
      facts: GIT_LESSON_PATHS.filter(
        (path) => head.files[path] !== undefined,
      ).map((path) => [path, show(head.files[path])] as const),
    },
  );
  const edges: SceneEdge[] = state.commits.flatMap(({ id, parents }) =>
    parents.map((parent) => ({
      id: `${id}-${parent}`,
      from: commitNode(id),
      to: commitNode(parent),
      arrow: true,
      description: `${id} có cha là ${parent}.`,
    })),
  );
  edges.push(
    {
      id: "add",
      from: "worktree",
      to: "index",
      label: "git add",
      arrow: true,
      dashed: !dirty.length,
      tone: dirty.length ? "warn" : "off",
      description: "git add đưa nội dung từ thư mục làm việc vào index.",
    },
    {
      id: "commit",
      from: "index",
      to: "head",
      label: "git commit",
      arrow: true,
      dashed: !staged.length,
      tone: staged.length ? "active" : "off",
      description: `git commit tạo commit mới nối vào ${head.id}, nơi HEAD đang đứng.`,
    },
  );

  const flows: SceneFlow[] = [];
  const travel = (path: string[], label: string, description: string) =>
    flows.push({ path, label, outcome: "delivered", description });
  if (event?.type === "git.index.updated")
    travel(
      ["worktree", "index"],
      String(event.payload.path),
      "Nội dung tệp đi từ thư mục làm việc vào index.",
    );
  if (
    event?.type === "git.commit.created" ||
    event?.type === "git.merge.committed"
  )
    travel(["index", "head"], head.id, `Index được chụp lại thành ${head.id}.`);
  if (event?.type === "git.branch.switched")
    travel(
      ["head", "index", "worktree"],
      state.currentBranch,
      `Ảnh chụp của ${head.id} được nạp vào index và thư mục làm việc.`,
    );
  if (event?.type === "git.merge.fastforwarded")
    travel(
      [commitNode(headCommit(before).id), commitNode(head.id)],
      state.currentBranch,
      `${state.currentBranch} tiến từ ${headCommit(before).id} tới ${head.id}.`,
    );
  if (event?.type === "git.merge.conflicted" && state.merge)
    flows.push({
      path: [commitNode(state.merge.target), commitNode(head.id)],
      label: "xung đột",
      outcome: "blocked",
      description: `Thay đổi từ ${state.merge.target} chưa gộp được vào ${head.id} vì xung đột.`,
    });

  return {
    layout: "lanes",
    keepRows: true,
    cardWidth: 186,
    groups: [
      {
        id: "places",
        title: "Ba nơi của một tệp",
        nodes: ["worktree", "index", "head"],
      },
      {
        id: "history",
        title: "Lịch sử, mỗi commit trỏ về cha",
        nodes: state.commits.map(({ id }) => commitNode(id)),
      },
    ],
    nodes,
    edges,
    flows,
    narration:
      narrate(moment) ??
      narrateRun(
        moment,
        "Hàng trên là đường đi của một tệp, hàng dưới là lịch sử commit. Sửa tệp rồi chạy git add và git commit để thấy nội dung đi từ trái sang phải.",
      ),
  };
}
