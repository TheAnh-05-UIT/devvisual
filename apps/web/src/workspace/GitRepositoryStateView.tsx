import {
  GIT_LESSON_BRANCHES,
  GIT_LESSON_PATHS,
  headCommit,
  type GitRepository,
} from "./git-repository/git-repository";

function FileContents({ value }: { value: string | undefined }) {
  if (value === undefined) return <small>Chưa có</small>;
  if (value === "") return <small>Trống</small>;
  return <span className="lab-git-file-content">{value}</span>;
}

export function GitRepositoryStateView({ state }: { state: GitRepository }) {
  const head = headCommit(state);
  const hasConflicts = Boolean(state.merge?.conflicts.length);
  return (
    <>
      <table
        className={`lab-system-table lab-git-table${hasConflicts ? " lab-git-conflict" : ""}`}
      >
        <caption>Ba bản của tệp</caption>
        <thead>
          <tr>
            <th scope="col">Tệp</th>
            <th scope="col">Đang sửa</th>
            <th scope="col">Index</th>
            <th scope="col">HEAD</th>
          </tr>
        </thead>
        <tbody>
          {GIT_LESSON_PATHS.map((path) => (
            <tr key={path}>
              <th scope="row">
                <code>{path}</code>
              </th>
              <td>
                <FileContents value={state.workingTree[path]} />
              </td>
              <td>
                {state.merge?.conflicts.some((entry) => entry.path === path) ? (
                  <strong>Chưa hợp nhất</strong>
                ) : (
                  <FileContents value={state.index[path]} />
                )}
              </td>
              <td>
                <FileContents value={head.files[path]} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="lab-git-head">
        HEAD <code>{head.id}</code> · {head.message}
      </p>
    </>
  );
}

export function GitBranchStateView({ state }: { state: GitRepository }) {
  return (
    <>
      <table className="lab-system-table">
        <caption>Nhánh và HEAD</caption>
        <thead>
          <tr>
            <th scope="col">Nhánh</th>
            <th scope="col">Trỏ đến</th>
            <th scope="col">HEAD</th>
          </tr>
        </thead>
        <tbody>
          {GIT_LESSON_BRANCHES.filter((branch) => state.branches[branch]).map(
            (branch) => (
              <tr key={branch}>
                <th scope="row">
                  <code>{branch}</code>
                </th>
                <td>
                  <code>{state.branches[branch]}</code>
                </td>
                <td>{branch === state.currentBranch ? "Đang chọn" : "—"}</td>
              </tr>
            ),
          )}
        </tbody>
      </table>
      {state.merge && (
        <p className="lab-git-head">
          Đang hợp nhất với <code>{state.merge.target}</code>
          {state.merge.conflicts.length > 0 &&
            ` · ${state.merge.conflicts.length} tệp xung đột`}
        </p>
      )}
      <GitRepositoryStateView state={state} />
      <table className="lab-system-table">
        <caption>Cha của commit</caption>
        <thead>
          <tr>
            <th scope="col">Commit</th>
            <th scope="col">Thông điệp</th>
            <th scope="col">Cha</th>
          </tr>
        </thead>
        <tbody>
          {[...state.commits].reverse().map(({ id, message, parents }) => (
            <tr key={id}>
              <th scope="row">
                <code>{id}</code>
              </th>
              <td>{message}</td>
              <td>
                {parents.length ? <code>{parents.join(", ")}</code> : "Gốc"}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  );
}
