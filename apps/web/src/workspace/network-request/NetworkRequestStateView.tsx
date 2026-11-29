import type { NetworkState } from "./network-request";
import { networkRows } from "./network-request-display";

export function NetworkRequestStateView({ state }: { state: NetworkState }) {
  return (
    <table className="lab-system-table lab-network-table">
      <caption>Các bước kết nối</caption>
      <tbody>
        {networkRows(state).map(({ layer, detail }) => (
          <tr key={layer}>
            <th scope="row">{layer}</th>
            <td>{detail}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}
