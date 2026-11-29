import type { DockerState } from "./docker-lifecycle/docker-lifecycle";

const STATUS_LABELS = {
  created: "Đã tạo",
  running: "Đang chạy",
  exited: "Đã dừng",
};

export function DockerLifecycleStateView({ state }: { state: DockerState }) {
  return (
    <>
      <table className="lab-system-table">
        <caption>Image cục bộ</caption>
        <thead>
          <tr>
            <th scope="col">Image và thẻ</th>
          </tr>
        </thead>
        <tbody>
          {!state.images.length && (
            <tr>
              <td>Chưa có image</td>
            </tr>
          )}
          {state.images.map((image) => (
            <tr key={image}>
              <td>
                <code>{image}</code>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <table className="lab-system-table">
        <caption>Container mô phỏng</caption>
        <thead>
          <tr>
            <th scope="col">Container</th>
            <th scope="col">Image</th>
            <th scope="col">Trạng thái</th>
          </tr>
        </thead>
        <tbody>
          {!state.containers.length && (
            <tr>
              <td colSpan={3}>Chưa có container</td>
            </tr>
          )}
          {[...state.containers]
            .reverse()
            .map(({ id, name, image, status }) => (
              <tr key={id}>
                <th scope="row">
                  <code>{name}</code>
                  <small>{id}</small>
                </th>
                <td>
                  <code>{image}</code>
                </td>
                <td>{STATUS_LABELS[status]}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </>
  );
}
