import {
  permissionRows,
  processStatus,
  type LinuxSystem,
} from "./linux-system/linux-system";

export function PermissionStateView({ state }: { state: LinuxSystem }) {
  return (
    <table className="lab-system-table">
      <caption>Quyền tệp mô phỏng</caption>
      <thead>
        <tr>
          <th scope="col">Tệp</th>
          <th scope="col">Chủ sở hữu / Nhóm</th>
          <th scope="col">Quyền</th>
        </tr>
      </thead>
      <tbody>
        {permissionRows(state).map(({ path, name, owner, group, mode }) => (
          <tr key={path}>
            <th scope="row">
              <code>{name}</code>
            </th>
            <td>
              {owner}
              <br />
              {group}
            </td>
            <td>
              <code>{mode}</code>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

const PROCESS_STATUS_LABELS = {
  R: "Đang chạy hoặc sẵn sàng",
  S: "Đang ngủ",
  T: "Đã dừng",
};

export function ProcessStateView({ state }: { state: LinuxSystem }) {
  return (
    <table className="lab-system-table lab-process-table">
      <caption>Tiến trình mô phỏng</caption>
      <thead>
        <tr>
          <th scope="col">PID</th>
          <th scope="col">Lệnh / Chủ sở hữu</th>
          <th scope="col">Trạng thái</th>
        </tr>
      </thead>
      <tbody>
        {state.processes.map((entry) => {
          const status = processStatus(entry);
          return (
            <tr key={entry.pid}>
              <th scope="row">
                <code>{entry.pid}</code>
              </th>
              <td>
                <code>{entry.command}</code>
                <br />
                {entry.owner}
              </td>
              <td>
                <code>{status}</code> · {PROCESS_STATUS_LABELS[status]}
                {entry.pendingTermination && <small>TERM đang chờ</small>}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}
