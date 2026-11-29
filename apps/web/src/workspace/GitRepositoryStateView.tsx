import {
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
  return (
    <>
      <table className="lab-system-table lab-git-table">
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
                <FileContents value={state.index[path]} />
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
