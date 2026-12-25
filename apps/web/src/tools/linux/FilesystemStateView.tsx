import { FileText, Folder, FolderOpen } from "lucide-react";
import {
  baseName,
  childPaths,
  type FilesystemState,
} from "./linux-filesystem/filesystem";

function FilesystemBranch({
  path,
  state,
}: {
  path: string;
  state: FilesystemState;
}) {
  const isDirectory = state.entries[path]?.kind === "directory";
  const children = isDirectory ? childPaths(state.entries, path) : [];
  const active = state.cwd === path;
  const Icon = isDirectory ? (active ? FolderOpen : Folder) : FileText;
  return (
    <li>
      <span
        className="lab-tree-node"
        aria-current={active ? "location" : undefined}
      >
        <Icon size={15} aria-hidden="true" />
        <span className="lab-screen-reader">
          {isDirectory ? "Thư mục: " : "Tệp: "}
        </span>
        <code translate="no">{baseName(path) || "/"}</code>
        {active && <span className="lab-tree-current">Hiện tại</span>}
      </span>
      {children.length > 0 && (
        <ul>
          {children.map((child) => (
            <FilesystemBranch key={child} path={child} state={state} />
          ))}
        </ul>
      )}
    </li>
  );
}

export function FilesystemStateView({ state }: { state: FilesystemState }) {
  return (
    <div className="lab-filesystem">
      <div
        className="lab-filesystem-cwd"
        role="group"
        aria-labelledby="lab-cwd-label"
      >
        <span id="lab-cwd-label">Thư mục hiện tại</span>
        <code translate="no">{state.cwd}</code>
      </div>
      <div
        className="lab-tree"
        role="region"
        aria-label="Cây hệ thống tệp"
        tabIndex={0}
      >
        <ul>
          <FilesystemBranch path="/" state={state} />
        </ul>
      </div>
    </div>
  );
}
