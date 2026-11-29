import type { DockerState } from "./docker-lifecycle/docker-state";

export function DockerResourcesStateView({ state }: { state: DockerState }) {
  const mounts = state.containers
    .filter(({ resources }) => resources?.mountsNotes)
    .map(({ name }) => name);
  return (
    <>
      <p className="lab-docker-networks">
        Mạng mô phỏng <code>bridge</code>
        {state.labNetwork && (
          <>
            , <code>lab</code>
          </>
        )}
      </p>
      <table className="lab-system-table lab-docker-connections">
        <caption>Kết nối container</caption>
        <thead>
          <tr>
            <th scope="col">Container</th>
            <th scope="col">Mạng đã gắn</th>
            <th scope="col">Cổng loopback</th>
          </tr>
        </thead>
        <tbody>
          {!state.containers.length && (
            <tr>
              <td colSpan={3}>Chưa có container</td>
            </tr>
          )}
          {state.containers.map(({ id, name, status, resources }) => (
            <tr key={id}>
              <th scope="row">
                <code>{name}</code>
                <small>
                  {status === "running"
                    ? "Đang chạy"
                    : status === "created"
                      ? "Đã tạo"
                      : "Đã dừng"}
                </small>
              </th>
              <td>{resources?.networks.join(", ") ?? "—"}</td>
              <td>
                {resources?.hostPort ? (
                  <>
                    <code>127.0.0.1:{resources.hostPort} → 80</code>
                    <small>
                      {status === "running"
                        ? "Đang hoạt động"
                        : "Chưa hoạt động"}
                    </small>
                  </>
                ) : (
                  "—"
                )}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="lab-system-table">
        <caption>Volume mô phỏng</caption>
        <thead>
          <tr>
            <th scope="col">Volume</th>
            <th scope="col">Ghi chú</th>
            <th scope="col">Container tham chiếu</th>
          </tr>
        </thead>
        <tbody>
          {state.notesVolume ? (
            <tr>
              <th scope="row">
                <code>notes</code>
              </th>
              <td className="lab-docker-note">
                {state.notesVolume.text === ""
                  ? "Nội dung trống"
                  : (state.notesVolume.text ?? "Chưa có ghi chú")}
              </td>
              <td>{mounts.join(", ") || "Chưa gắn"}</td>
            </tr>
          ) : (
            <tr>
              <td colSpan={3}>Chưa có volume</td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  );
}
