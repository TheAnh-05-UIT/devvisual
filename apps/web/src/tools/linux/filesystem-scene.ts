import { narrateRun } from "../../visualization/moment";
import type { Scene, SceneFlow, SceneNode } from "../../visualization/scene";
import type { Moment } from "../../visualization/tool-module";
import {
  baseName,
  childPaths,
  parentPath,
  type FilesystemEntries,
  type FilesystemState,
} from "./linux-filesystem/filesystem";

function ancestors(path: string) {
  const chain = [path];
  while (path !== "/") {
    path = parentPath(path);
    chain.push(path);
  }
  return chain;
}

/** Walks up to the common parent, then down, like cd resolves `..`. */
export function treeRoute(from: string, to: string) {
  const up = ancestors(from);
  const down = ancestors(to);
  const shared = up.find((path) => down.includes(path)) ?? "/";
  return [
    ...up.slice(0, up.indexOf(shared) + 1),
    ...down.slice(0, down.indexOf(shared)).reverse(),
  ];
}

export function filesystemScene(moment: Moment<FilesystemState>): Scene {
  const { state, before, event } = moment;
  const target =
    typeof event?.payload.path === "string" ? event.payload.path : null;
  const source =
    typeof event?.payload.from === "string" ? event.payload.from : null;
  // Entries that just disappeared stay visible for this one step.
  const all: FilesystemEntries = { ...before.entries, ...state.entries };
  const nodes: SceneNode[] = [];
  const visit = (path: string, lane: number) => {
    const entry = all[path];
    if (!entry) return;
    const gone = !state.entries[path];
    const here = state.cwd === path;
    const isDirectory = entry.kind === "directory";
    const count = isDirectory ? childPaths(state.entries, path).length : 0;
    nodes.push({
      id: path,
      icon: isDirectory ? "folder" : "file",
      title: baseName(path) || "/",
      status: gone
        ? "vừa rời khỏi đây"
        : here
          ? "bạn đang ở đây"
          : isDirectory
            ? "thư mục"
            : "tệp",
      tone: gone
        ? "off"
        : path === target && !here
          ? "ok"
          : here
            ? "active"
            : "neutral",
      lane,
      explanation: gone
        ? "Mục này còn ở bước trước và không còn trong cây ở bước đang xem."
        : isDirectory
          ? `Thư mục có ${count} mục. ${here ? "Đường dẫn tương đối được tính từ đây." : "Lệnh cd đưa bạn tới đây."}`
          : "Tệp thường. Dùng cat để đọc nội dung.",
      facts: [["Đường dẫn tuyệt đối", path]],
      actions: gone
        ? []
        : isDirectory
          ? here
            ? []
            : [{ label: "Đi tới đây", command: `cd ${path}` }]
          : [{ label: "Đọc tệp", command: `cat ${path}` }],
    });
    for (const child of childPaths(all, path)) visit(child, lane + 1);
  };
  visit("/", 0);

  const flows: SceneFlow[] = [];
  let narration: string | null = null;
  if (event && target) {
    if (event.type === "filesystem.cwd.changed") {
      flows.push({
        path: treeRoute(before.cwd, target),
        label: "cd",
        outcome: "delivered",
        description: `Vị trí hiện tại chuyển từ ${before.cwd} tới ${target}.`,
      });
      narration = `Bạn chuyển từ ${before.cwd} tới ${target}. Từ giờ đường dẫn tương đối bắt đầu ở đây.`;
    } else if (source) {
      const copied = event.type === "filesystem.file.copied";
      flows.push({
        path: treeRoute(source, target),
        label: copied ? "cp" : "mv",
        outcome: "delivered",
        description: `${copied ? "Sao chép" : "Di chuyển"} ${source} tới ${target}.`,
      });
      narration = copied
        ? `Nội dung của ${source} được chép thành tệp mới ${target}. Tệp gốc còn nguyên.`
        : `${source} chuyển thành ${target}. Tên cũ không còn trong cây.`;
    } else {
      narration =
        event.type === "filesystem.entry.removed"
          ? `${target} đã bị xóa khỏi cây. rm và rmdir không có thùng rác.`
          : event.type === "filesystem.entry.touched"
            ? `Thời gian sửa đổi của ${target} được cập nhật, nội dung giữ nguyên.`
            : `${target} được tạo bên trong ${parentPath(target)}.`;
    }
  }
  return {
    layout: "tree",
    nodes,
    edges: nodes
      .filter(({ id }) => id !== "/")
      .map(({ id }) => ({
        id: `in:${id}`,
        from: parentPath(id),
        to: id,
        tone: state.entries[id] ? "neutral" : "off",
        description: `${id} nằm trong ${parentPath(id)}.`,
      })),
    flows,
    narration:
      narration ??
      narrateRun(
        moment,
        `Bạn đang ở ${state.cwd}. Chạy cd projects để thấy vị trí di chuyển trên cây.`,
      ),
  };
}
