import type { DomainEvent } from "@devvisual/simulation-core";
import { columns, createRunner, recorder } from "../../visualization/tool-kit";

export type Pod = Readonly<{
  name: string;
  image: string;
  node: string | null;
  phase:
    | "Pending"
    | "ContainerCreating"
    | "Running"
    | "ImagePullBackOff"
    | "Terminating";
}>;

export type KubernetesState = Readonly<{
  applied: boolean;
  replicas: number;
  /** Images of every revision, newest last. */
  revisions: readonly string[];
  nodes: readonly Readonly<{ name: string; ready: boolean }>[];
  pods: readonly Pod[];
  created: number;
  requests: number;
}>;

export const NODE_CAPACITY = 4;
export const MAX_REPLICAS = 6;
const IMAGES = ["shop:1.0", "shop:2.0", "shop:3.0"];
const SUFFIXES =
  "k2v9x m7q4z b5n8t r3w6h d9f2l p4s7c x8j5g t6h3v c2m9k z7b4n h5t8q w3r6d".split(
    " ",
  );

export const initialKubernetes: KubernetesState = Object.freeze({
  applied: false,
  replicas: 3,
  revisions: [],
  nodes: ["node-1", "node-2", "node-3"].map((name) => ({ name, ready: true })),
  pods: [],
  created: 0,
  requests: 0,
});

const hashOf = (image: string) =>
  ({ "shop:1.0": "5c8d", "shop:2.0": "7f9b", "shop:3.0": "9d4a" })[image] ??
  "6e1f";
export const imageOf = (state: KubernetesState) =>
  state.revisions.at(-1) ?? "shop:1.0";
const nodeReady = (state: KubernetesState, name: string | null) =>
  state.nodes.some((node) => node.name === name && node.ready);
export const isReady = (state: KubernetesState, pod: Pod) =>
  pod.phase === "Running" && nodeReady(state, pod.node);
export const readyPods = (state: KubernetesState) =>
  state.pods.filter((pod) => isReady(state, pod));

const patchPod = (
  state: KubernetesState,
  name: unknown,
  patch: Partial<Pod>,
) => ({
  ...state,
  pods: state.pods.map((pod) =>
    pod.name === name ? { ...pod, ...patch } : pod,
  ),
});

export function applyKubernetesEvent(
  state: KubernetesState,
  { type, payload }: DomainEvent,
): KubernetesState {
  const text = (key: string) => String(payload[key]);
  switch (type) {
    case "k8s.deployment.applied":
      return { ...state, applied: true, revisions: [text("image")] };
    case "k8s.deployment.scaled":
      return { ...state, replicas: Number(payload.replicas) };
    case "k8s.deployment.updated":
      return {
        ...state,
        revisions: [
          ...state.revisions.filter((image) => image !== payload.image),
          text("image"),
        ].slice(-5),
      };
    case "k8s.pod.created":
      return {
        ...state,
        created: state.created + 1,
        pods: [
          ...state.pods,
          {
            name: text("name"),
            image: text("image"),
            node: null,
            phase: "Pending",
          },
        ],
      };
    case "k8s.pod.scheduled":
      return patchPod(state, payload.name, {
        node: text("node"),
        phase: "ContainerCreating",
      });
    case "k8s.pod.ready":
      return patchPod(state, payload.name, { phase: "Running" });
    case "k8s.pod.failed":
      return patchPod(state, payload.name, { phase: "ImagePullBackOff" });
    case "k8s.pod.evicted":
      return patchPod(state, payload.name, { phase: "Terminating" });
    case "k8s.pod.deleted":
      return {
        ...state,
        pods: state.pods.filter(({ name }) => name !== payload.name),
      };
    case "k8s.node.lost":
    case "k8s.node.returned":
      return {
        ...state,
        nodes: state.nodes.map((node) =>
          node.name === payload.node
            ? { ...node, ready: type === "k8s.node.returned" }
            : node,
        ),
      };
    case "k8s.request.served":
      return { ...state, requests: state.requests + 1 };
    default:
      return state;
  }
}

type Log = ReturnType<typeof recorder<KubernetesState>>;

function pickNode(state: KubernetesState) {
  return state.nodes
    .filter(({ ready }) => ready)
    .map(({ name }) => ({
      name,
      used: state.pods.filter((pod) => pod.node === name).length,
    }))
    .filter(({ used }) => used < NODE_CAPACITY)
    .sort((a, b) => a.used - b.used)[0]?.name;
}

/** Places a pod and starts it. False when no node has room. */
function startPod(log: Log, name: string, image: string) {
  const node = pickNode(log.state);
  if (!node) return false;
  log.emit("k8s.pod.scheduled", { name, node });
  if (!IMAGES.includes(image)) {
    // The pod keeps its place and retries, so the rollout goes on without it.
    log.emit("k8s.pod.failed", { name, image, node });
    return true;
  }
  log.emit("k8s.pod.ready", { name, node });
  return true;
}

function createPod(log: Log, image: string) {
  const serial = log.state.created;
  const round = Math.floor(serial / SUFFIXES.length);
  const suffix = SUFFIXES[serial % SUFFIXES.length]! + (round || "");
  const name = `web-${hashOf(image)}-${suffix}`;
  log.emit("k8s.pod.created", { name, image });
  return startPod(log, name, image);
}

/** What the controllers do until reality matches the Deployment. */
function reconcile(log: Log) {
  const { replicas } = log.state;
  const image = imageOf(log.state);
  const surge = Math.ceil(replicas * 0.25);
  const unavailable = Math.floor(replicas * 0.25);
  const live = () =>
    log.state.pods.filter(({ phase }) => phase !== "Terminating");
  for (const pod of live().filter(({ image: used }) => used === image))
    if (pod.phase === "Pending" && !startPod(log, pod.name, pod.image)) return;
  for (let guard = 0; guard < 30; guard += 1) {
    const current = live().filter((pod) => pod.image === image);
    const old = live().filter((pod) => pod.image !== image);
    const extra = current.length > replicas ? current.at(-1) : undefined;
    if (extra) {
      log.emit("k8s.pod.deleted", { name: extra.name, reason: "scale" });
      continue;
    }
    // Old pods that never became ready can go first.
    const broken = old.find((pod) => !isReady(log.state, pod));
    if (broken) {
      log.emit("k8s.pod.deleted", { name: broken.name, reason: "rollout" });
      continue;
    }
    if (
      current.length < replicas &&
      live().length < replicas + (old.length ? surge : 0)
    ) {
      if (!createPod(log, image)) return;
      continue;
    }
    if (old.length && readyPods(log.state).length > replicas - unavailable) {
      log.emit("k8s.pod.deleted", { name: old[0]!.name, reason: "rollout" });
      continue;
    }
    if (old.length && !replicas) {
      log.emit("k8s.pod.deleted", { name: old[0]!.name, reason: "scale" });
      continue;
    }
    return;
  }
}

function describePod(state: KubernetesState, pod: Pod) {
  const events: [string, string, string][] = [];
  if (!pod.node)
    events.push([
      "Warning",
      "FailedScheduling",
      `0/${state.nodes.length} nodes are available.`,
    ]);
  else {
    events.push([
      "Normal",
      "Scheduled",
      `Successfully assigned default/${pod.name} to ${pod.node}`,
    ]);
    if (pod.phase === "ImagePullBackOff")
      events.push(
        ["Normal", "Pulling", `Pulling image "${pod.image}"`],
        ["Warning", "Failed", `Failed to pull image "${pod.image}": not found`],
        ["Warning", "Failed", "Error: ErrImagePull"],
        ["Normal", "BackOff", `Back-off pulling image "${pod.image}"`],
        ["Warning", "Failed", "Error: ImagePullBackOff"],
      );
    else
      events.push(
        ["Normal", "Pulled", `Successfully pulled image "${pod.image}"`],
        ["Normal", "Created", "Created container: web"],
        ["Normal", "Started", "Started container web"],
      );
    if (!nodeReady(state, pod.node))
      events.push(["Warning", "NodeNotReady", "Node is not ready"]);
  }
  return [
    `Name:    ${pod.name}`,
    `Node:    ${pod.node ?? "<none>"}`,
    `Status:  ${pod.phase === "ImagePullBackOff" ? "Pending" : pod.phase}`,
    `Image:   ${pod.image}`,
    "Events:",
    columns([
      ["  Type", "Reason", "Message"],
      ...events.map(([a, b, c]) => [`  ${a}`, b, c]),
    ]),
  ].join("\n");
}

const NOT_APPLIED =
  'Error from server (NotFound): deployments.apps "web" not found. Hãy chạy kubectl apply -f web.yaml trước.';
const isWeb = (args: readonly string[]) =>
  args[0] === "deployment/web" || args[0] === "deploy/web";

export const runKubernetes = createRunner<KubernetesState>("k8s", {
  kubectl: ({ args, state }) => {
    const log = recorder(state, applyKubernetesEvent);
    const [verb = "", ...rest] = args;
    if (verb === "apply") {
      if (rest.join(" ") !== "-f web.yaml")
        return log.fail(
          "k8s.invalid_arguments",
          "Bài có sẵn một file: kubectl apply -f web.yaml.",
        );
      if (state.applied)
        return log.done("deployment.apps/web unchanged\nservice/web unchanged");
      log.emit("k8s.deployment.applied", {
        image: "shop:1.0",
        replicas: state.replicas,
      });
      reconcile(log);
      return log.done("deployment.apps/web created\nservice/web created");
    }
    if (verb === "get") {
      const kind = rest[0] ?? "";
      if (/^(node|nodes|no)$/.test(kind))
        return log.done(
          columns([
            ["NAME", "STATUS", "ROLES"],
            ...state.nodes.map(({ name, ready }) => [
              name,
              ready ? "Ready" : "NotReady",
              "<none>",
            ]),
          ]),
        );
      const wide = rest.join(" ").endsWith(" -o wide");
      if (rest.length > (wide ? 3 : 1))
        return log.fail(
          "k8s.unsupported_option",
          `Bài chỉ nhận thêm -o wide. Phần "${rest.slice(1).join(" ")}" bị bỏ ngoài.`,
        );
      if (/^(pod|pods|po)$/.test(kind))
        return log.done(
          state.pods.length
            ? columns([
                [
                  "NAME",
                  "READY",
                  "STATUS",
                  "RESTARTS",
                  ...(wide ? ["NODE"] : []),
                ],
                // The table shows the last report of the kubelet, so a pod on
                // a lost node still reads Running.
                ...state.pods.map((pod) => [
                  pod.name,
                  pod.phase === "Running" || pod.phase === "Terminating"
                    ? "1/1"
                    : "0/1",
                  pod.phase,
                  "0",
                  ...(wide ? [pod.node ?? "<none>"] : []),
                ]),
              ])
            : "No resources found in default namespace.",
        );
      if (/^(deployment|deployments|deploy)$/.test(kind))
        return log.done(
          state.applied
            ? columns([
                [
                  "NAME",
                  "READY",
                  "UP-TO-DATE",
                  "AVAILABLE",
                  ...(wide ? ["CONTAINERS", "IMAGES"] : []),
                ],
                [
                  "web",
                  `${readyPods(state).length}/${state.replicas}`,
                  String(
                    state.pods.filter((pod) => pod.image === imageOf(state))
                      .length,
                  ),
                  String(readyPods(state).length),
                  ...(wide ? ["web", imageOf(state)] : []),
                ],
              ])
            : "No resources found in default namespace.",
        );
      return log.fail(
        "k8s.invalid_arguments",
        "Thử kubectl get pods, kubectl get nodes hoặc kubectl get deployment.",
      );
    }
    if (verb === "describe" && /^(pod|po)$/.test(rest[0] ?? "")) {
      const pod = state.pods.find(({ name }) => name === rest[1]);
      if (!pod || rest.length !== 2)
        return log.fail(
          "k8s.not_found",
          `Error from server (NotFound): pods "${rest[1] ?? ""}" not found`,
        );
      return log.done(describePod(state, pod));
    }
    if (!state.applied) return log.fail("k8s.not_found", NOT_APPLIED);
    if (verb === "delete" && /^(pod|po)$/.test(rest[0] ?? "")) {
      const pod = state.pods.find(({ name }) => name === rest[1]);
      if (!pod)
        return log.fail(
          "k8s.not_found",
          `Không có Pod này. Tên Pod đổi sau mỗi lần tạo lại, hãy xem kubectl get pods.`,
        );
      if (!nodeReady(state, pod.node) && pod.node)
        return log.fail(
          "k8s.node_unreachable",
          "Node đã mất liên lạc nên lệnh xóa sẽ treo. Hãy bật lại node trước.",
        );
      log.emit("k8s.pod.deleted", { name: pod.name, reason: "user" });
      reconcile(log);
      return log.done(`pod "${pod.name}" deleted`);
    }
    if (verb === "scale") {
      const replicas = Number(
        /^--replicas=(\d+)$/.exec(rest[1] ?? "")?.[1] ?? NaN,
      );
      if (!isWeb(rest) || !(replicas >= 0 && replicas <= MAX_REPLICAS))
        return log.fail(
          "k8s.invalid_arguments",
          `Dùng kubectl scale deployment/web --replicas=5, từ 0 đến ${MAX_REPLICAS}.`,
        );
      log.emit("k8s.deployment.scaled", { replicas });
      reconcile(log);
      return log.done("deployment.apps/web scaled");
    }
    if (verb === "set") {
      const image = /^web=(shop:[\w.-]{1,20})$/.exec(rest[2] ?? "")?.[1];
      if (rest[0] !== "image" || !isWeb(rest.slice(1)) || !image)
        return log.fail(
          "k8s.invalid_arguments",
          "Dùng kubectl set image deployment/web web=shop:2.0.",
        );
      // kubectl prints nothing when the object does not change.
      if (image === imageOf(state)) return log.done();
      log.emit("k8s.deployment.updated", { image });
      reconcile(log);
      return log.done("deployment.apps/web image updated");
    }
    if (verb === "rollout" && isWeb(rest.slice(1))) {
      if (rest[0] === "status") {
        const updated = state.pods.filter(
          (pod) => pod.image === imageOf(state) && pod.phase !== "Terminating",
        );
        const old = state.pods.filter(
          (pod) => pod.image !== imageOf(state) && pod.phase !== "Terminating",
        ).length;
        const available = updated.filter((pod) => isReady(state, pod)).length;
        const waiting =
          updated.length < state.replicas
            ? `${updated.length} out of ${state.replicas} new replicas have been updated...`
            : old
              ? `${old} old replicas are pending termination...`
              : available < state.replicas
                ? `${available} of ${state.replicas} updated replicas are available...`
                : null;
        return log.done(
          waiting
            ? `Waiting for deployment "web" rollout to finish: ${waiting}`
            : 'deployment "web" successfully rolled out',
        );
      }
      if (rest[0] === "undo") {
        const image = state.revisions.at(-2);
        if (!image)
          return log.fail(
            "k8s.no_revision",
            'error: no rollout history found for deployment "web". Chưa có bản nào trước đó để quay lại.',
          );
        log.emit("k8s.deployment.updated", { image, undo: true });
        reconcile(log);
        return log.done("deployment.apps/web rolled back");
      }
    }
    return log.fail(
      "k8s.invalid_arguments",
      "Bài hỗ trợ kubectl apply, get, describe pod, delete pod, scale, set image, rollout status và rollout undo.",
    );
  },
  node: ({ args, state }) => {
    const log = recorder(state, applyKubernetesEvent);
    const [action, name] = args;
    const node = state.nodes.find((item) => item.name === name);
    if (!node || (action !== "stop" && action !== "start") || args.length !== 2)
      return log.fail(
        "k8s.invalid_arguments",
        "Dùng node stop node-2 hoặc node start node-2.",
      );
    if (node.ready === (action === "start"))
      return log.done(`${name} không đổi.`);
    if (action === "start") {
      log.emit("k8s.node.returned", { node: node.name });
      for (const pod of state.pods)
        if (pod.node === name && pod.phase === "Terminating")
          log.emit("k8s.pod.deleted", { name: pod.name, reason: "cleanup" });
      if (state.applied) reconcile(log);
      return log.done(`${name} Ready`);
    }
    log.emit("k8s.node.lost", { node: node.name });
    const stranded = state.pods.filter(
      (pod) => pod.node === name && pod.phase !== "Terminating",
    );
    if (stranded.length) {
      log.emit("k8s.node.expired", { node: node.name });
      for (const pod of stranded)
        log.emit("k8s.pod.evicted", { name: pod.name });
      reconcile(log);
    }
    return log.done(`${name} NotReady`);
  },
  curl: ({ args, state }) => {
    const log = recorder(state, applyKubernetesEvent);
    if (args.length !== 1 || !/^http:\/\/web\/?$/.test(args[0]!))
      return log.fail(
        "k8s.invalid_arguments",
        "Trong cụm chỉ có một Service: curl http://web.",
      );
    if (!state.applied)
      return log.fail(
        "k8s.no_service",
        "curl: (6) Could not resolve host: web. Service chưa được tạo.",
      );
    const ready = readyPods(state);
    if (!ready.length) {
      log.emit("k8s.request.refused");
      return log.fail(
        "k8s.no_endpoints",
        "curl: (7) Failed to connect to web port 80. Service không có Pod nào sẵn sàng nên kết nối bị từ chối.",
      );
    }
    const pod = ready[state.requests % ready.length]!;
    log.emit("k8s.request.served", { name: pod.name });
    return log.done(`Xin chào từ ${pod.name} (${pod.image})`);
  },
});
