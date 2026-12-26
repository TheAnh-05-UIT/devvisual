import { expect, it } from "vitest";
import {
  initialKubernetes,
  readyPods,
  runKubernetes,
  type KubernetesState,
} from "./kubernetes-state";

function play(...commands: string[]) {
  let state: KubernetesState = initialKubernetes;
  return commands.map((command, index) => {
    const result = runKubernetes(state, command, index);
    state = result.nextState;
    return result;
  });
}
const APPLY = "kubectl apply -f web.yaml";

it("creates, places and starts the declared number of pods", () => {
  const [result] = play(APPLY);
  expect(result!.events.slice(1, 4).map(({ type }) => type)).toEqual([
    "k8s.pod.created",
    "k8s.pod.scheduled",
    "k8s.pod.ready",
  ]);
  expect(readyPods(result!.nextState)).toHaveLength(3);
  expect(new Set(result!.nextState.pods.map(({ node }) => node)).size).toBe(3);
});

it("replaces a deleted pod under a new name", () => {
  const [applied] = play(APPLY);
  const name = applied!.nextState.pods[0]!.name;
  const [, deleted] = play(APPLY, `kubectl delete pod ${name}`);
  expect(deleted!.stdout).toBe(`pod "${name}" deleted`);
  expect(readyPods(deleted!.nextState)).toHaveLength(3);
  expect(deleted!.nextState.pods.map((pod) => pod.name)).not.toContain(name);
});

it("waits for the eviction before it replaces pods of a lost node", () => {
  const [, lost, , back] = play(
    APPLY,
    "node stop node-2",
    "kubectl get pods -o wide",
    "node start node-2",
  );
  const types = lost!.events.map(({ type }) => type);
  expect(types.indexOf("k8s.node.expired")).toBeLessThan(
    types.indexOf("k8s.pod.created"),
  );
  expect(readyPods(lost!.nextState)).toHaveLength(3);
  expect(back!.nextState.pods).toHaveLength(3);
});

it("keeps serving during a rollout with a broken image and rolls back", () => {
  const [, , broken, , status, undone] = play(
    APPLY,
    "kubectl scale deployment/web --replicas=5",
    "kubectl set image deployment/web web=shop:9.9",
    "curl http://web",
    "kubectl rollout status deployment/web",
    "kubectl rollout undo deployment/web",
  );
  const pods = broken!.nextState.pods;
  // Five replicas: 25% surge rounds up to 2, 25% unavailable down to 1.
  expect(readyPods(broken!.nextState)).toHaveLength(4);
  expect(pods.filter(({ image }) => image === "shop:9.9")).toHaveLength(3);
  expect(status!.stdout).toContain("3 out of 5 new replicas have been updated");
  expect(undone!.nextState.pods).toHaveLength(5);
  expect(readyPods(undone!.nextState)).toHaveLength(5);
});

it("explains a failing pod in its events", () => {
  const [, broken] = play(
    APPLY,
    "kubectl set image deployment/web web=shop:9.9",
  );
  const pod = broken!.nextState.pods.find(
    ({ phase }) => phase === "ImagePullBackOff",
  )!;
  const [, , described] = play(
    APPLY,
    "kubectl set image deployment/web web=shop:9.9",
    `kubectl describe pod ${pod.name}`,
  );
  expect(described!.stdout).toContain('Failed to pull image "shop:9.9"');
});

it("never drops below the allowed number of pods while it updates", () => {
  const [, updated] = play(
    APPLY,
    "kubectl set image deployment/web web=shop:2.0",
  );
  let ready = 3;
  let least = 3;
  for (const { type, payload } of updated!.events) {
    if (type === "k8s.pod.ready") ready += 1;
    if (type === "k8s.pod.deleted" && payload.reason === "rollout") ready -= 1;
    least = Math.min(least, ready);
  }
  expect(least).toBe(3);
  expect(
    updated!.nextState.pods.every(({ image }) => image === "shop:2.0"),
  ).toBe(true);
});
