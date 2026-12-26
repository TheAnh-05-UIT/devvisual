import { columns } from "../../visualization/tool-kit";
import type { CommandHandler } from "@devvisual/simulation-core";
import {
  activePortOwner,
  CONTAINER_NAME,
  failed,
  succeeded,
  type DockerRunSettings,
  type DockerState,
  type HostPort,
} from "./docker-state";

const NOTE_LIMIT = 120;

function hostPort(value: string | undefined): HostPort | null {
  if (value === "8080") return 8080;
  if (value === "8081") return 8081;
  return null;
}

export function parseResourceRun(args: readonly string[]) {
  const [detached, nameFlag, name, ...operands] = args;
  const [image, executable, foreground, listenFlag, listenPort] =
    operands.slice(-5);
  if (
    operands.length < 5 ||
    detached !== "-d" ||
    nameFlag !== "--name" ||
    !name ||
    !CONTAINER_NAME.test(name) ||
    !image ||
    executable !== "httpd" ||
    foreground !== "-f" ||
    listenFlag !== "-p" ||
    listenPort !== "80"
  )
    return null;

  let network: DockerRunSettings["network"] = "bridge";
  let port: HostPort | null = null;
  let mountsNotes = false;
  const options = operands.slice(0, -5);
  for (let i = 0; i < options.length; i += 2) {
    const flag = options[i];
    const value = options[i + 1];
    if (flag === "--network" && network === "bridge" && value === "lab") {
      network = "lab";
    } else if (flag === "-p" && port === null && value) {
      port = hostPort(/^127\.0\.0\.1:(808[01]):80$/u.exec(value)?.[1]);
      if (port === null) return null;
    } else if (
      flag === "--mount" &&
      !mountsNotes &&
      value === "type=volume,src=notes,dst=/data"
    ) {
      mountsNotes = true;
    } else {
      return null;
    }
  }
  const settings: DockerRunSettings = { network, hostPort: port, mountsNotes };
  return { name, image, settings };
}

export function networkCommand(state: DockerState, args: readonly string[]) {
  const [verb, network, name] = args;
  if (verb === "ls" && args.length === 1)
    return succeeded(
      state,
      `${columns([["NAME", "DRIVER", "SCOPE"], ["bridge", "bridge", "local"], ...(state.labNetwork ? [["lab", "bridge", "local"]] : [])])}\n`,
    );
  if (verb === "create" && network === "lab" && args.length === 2) {
    if (state.labNetwork)
      return failed(
        state,
        "network_exists",
        "Error response from daemon: network with name lab already exists. Mạng lab đã tồn tại.",
      );
    return succeeded(state, "lab\n", [
      { type: "docker.network.created", payload: { network } },
    ]);
  }
  if (verb !== "connect" || network !== "lab" || !name || args.length !== 3)
    return failed(
      state,
      "invalid_arguments",
      "Dùng docker network ls, create lab hoặc connect lab TÊN.",
    );
  if (!state.labNetwork)
    return failed(
      state,
      "missing_network",
      "Error response from daemon: network lab not found. Hãy tạo mạng lab trước.",
    );
  const container = state.containers.find((entry) => entry.name === name);
  if (!container)
    return failed(
      state,
      "unknown_container",
      `Error response from daemon: No such container: ${name}. Chưa có container mang tên này.`,
    );
  if (container.status !== "running" || !container.resources)
    return failed(
      state,
      "container_stopped",
      "Hãy khởi động container trước khi nối mạng lab.",
    );
  if (container.resources.networks.includes("lab"))
    return failed(state, "network_connected", "Container đã nối với mạng lab.");
  return succeeded(state, "", [
    {
      type: "docker.network.connected",
      payload: { id: container.id, name, network },
    },
  ]);
}

export function volumeCommand(state: DockerState, args: readonly string[]) {
  const [verb, volume] = args;
  if (verb === "ls" && args.length === 1)
    return succeeded(
      state,
      `${columns([["DRIVER", "VOLUME NAME"], ...(state.notesVolume ? [["local", "notes"]] : [])])}\n`,
    );
  if (
    volume !== "notes" ||
    args.length !== 2 ||
    (verb !== "create" && verb !== "rm")
  )
    return failed(
      state,
      "invalid_arguments",
      "Dùng docker volume ls, create notes hoặc rm notes.",
    );
  if (verb === "create") {
    return succeeded(
      state,
      "notes\n",
      state.notesVolume
        ? []
        : [{ type: "docker.volume.created", payload: { volume } }],
    );
  }
  if (!state.notesVolume)
    return failed(
      state,
      "missing_volume",
      "Error response from daemon: get notes: no such volume. Chưa có volume notes.",
    );
  if (state.containers.some((entry) => entry.resources?.mountsNotes))
    return failed(
      state,
      "volume_in_use",
      "Error response from daemon: remove notes: volume is in use. Một container vẫn tham chiếu volume notes.",
    );
  return succeeded(state, "notes\n", [
    { type: "docker.volume.removed", payload: { volume } },
  ]);
}

export const probe: CommandHandler<DockerState> = ({
  state,
  args: [origin, first, second, ...other],
}) => {
  if (origin === "host" && second === undefined) {
    const port = hostPort(first);
    if (port === null)
      return failed(
        state,
        "invalid_arguments",
        "Dùng probe host 8080 hoặc probe host 8081.",
      );
    const target = activePortOwner(state, port);
    return target
      ? succeeded(state, `127.0.0.1:${port} → ${target.name}:80\n`)
      : failed(
          state,
          "port_unbound",
          "Cổng này chưa có ánh xạ đang hoạt động.",
        );
  }
  if (origin !== "container" || !first || !second || other.length)
    return failed(
      state,
      "invalid_arguments",
      "Dùng probe host CỔNG hoặc probe container NGUỒN ĐÍCH.",
    );
  const runningOnLab = (name: string) =>
    state.containers.some(
      (entry) =>
        entry.name === name &&
        entry.status === "running" &&
        entry.resources?.networks.includes("lab"),
    );
  if (!runningOnLab(first) || !runningOnLab(second))
    return failed(
      state,
      "name_unreachable",
      "Cả hai container phải đang chạy và cùng nối với mạng lab để tìm theo tên.",
    );
  return succeeded(state, `TCP 80 · ${second}\n`);
};

export const note: CommandHandler<DockerState> = ({
  state,
  args: [verb, name, text, ...other],
}) => {
  if (
    !name ||
    other.length ||
    !(
      (verb === "read" && text === undefined) ||
      (verb === "write" && text !== undefined)
    )
  )
    return failed(
      state,
      "invalid_arguments",
      'Dùng note read TÊN hoặc note write TÊN "Nội dung".',
    );
  const container = state.containers.find((entry) => entry.name === name);
  if (!container)
    return failed(
      state,
      "unknown_container",
      `Error response from daemon: No such container: ${name}. Chưa có container mang tên này.`,
    );
  if (container.status !== "running")
    return failed(
      state,
      "container_stopped",
      "Hãy khởi động container trước khi truy cập dữ liệu.",
    );
  const mounted = container.resources?.mountsNotes && state.notesVolume;
  if (text === undefined && !mounted && container.ownNote === undefined)
    return failed(
      state,
      "volume_unmounted",
      "Container chưa có ghi chú nào và chưa gắn volume notes.",
    );
  if (text === undefined)
    return succeeded(
      state,
      `${(mounted ? mounted.text : container.ownNote) ?? "Chưa có ghi chú."}\n`,
    );
  if ([...text].length > NOTE_LIMIT)
    return failed(state, "text_limit", `Ghi chú tối đa ${NOTE_LIMIT} ký tự.`);
  if (!mounted)
    return succeeded(
      state,
      "",
      container.ownNote === text
        ? []
        : [
            {
              type: "docker.container.written",
              payload: { id: container.id, name, text },
            },
          ],
    );
  return succeeded(
    state,
    "",
    mounted.text === text
      ? []
      : [
          {
            type: "docker.volume.written",
            payload: { volume: "notes", name, text },
          },
        ],
  );
};
