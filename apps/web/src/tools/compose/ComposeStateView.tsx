import { formatPort, startOrder } from "./compose-model";
import { statusText } from "./compose-scene";
import { probeService } from "./compose-commands";
import { impacts, type ComposeState } from "./compose-state";

export function ComposeStateView({ state }: { state: ComposeState }) {
  const { services } = state.project;
  const affected = new Map(impacts(state).map((item) => [item.service, item]));
  return (
    <>
      <table className="lab-system-table lab-compose-table">
        <caption>Service theo thứ tự khởi động</caption>
        <thead>
          <tr>
            <th scope="col">Service</th>
            <th scope="col">Trạng thái</th>
            <th scope="col">Cổng</th>
          </tr>
        </thead>
        <tbody>
          {startOrder(services).map((name) => {
            const service = services.find((item) => item.name === name)!;
            const impact = affected.get(name);
            return (
              <tr key={name}>
                <th scope="row">
                  <code>{name}</code>
                </th>
                <td>
                  {statusText(state.containers[name])}
                  {impact && <small>Thiếu {impact.cause}</small>}
                </td>
                <td>{service.ports.map(formatPort).join(", ") || "—"}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <table className="lab-system-table lab-compose-table">
        <caption>Ai gọi được ai</caption>
        <thead>
          <tr>
            <th scope="col">Từ</th>
            <th scope="col">Gọi được</th>
            <th scope="col">Không được</th>
          </tr>
        </thead>
        <tbody>
          {services.map((from) => {
            const others = services.filter((to) => to !== from);
            const works = (to: (typeof others)[number]) =>
              probeService(state, from, to).ok;
            const names = (list: typeof others) =>
              list.map(({ name }) => name).join(", ") || "—";
            return (
              <tr key={from.name}>
                <th scope="row">
                  <code>{from.name}</code>
                </th>
                <td>{names(others.filter(works))}</td>
                <td>{names(others.filter((to) => !works(to)))}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </>
  );
}
