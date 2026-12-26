import { expect, it } from "vitest";
import { initialCicd, runCicd, type CicdState } from "./cicd-state";

function play(...commands: string[]) {
  let state: CicdState = initialCicd;
  return commands.map((command, index) => {
    const result = runCicd(state, command, index);
    state = result.nextState;
    return result;
  });
}

it("runs independent jobs together and stops before production", () => {
  const [pushed, approved] = play("git push", "approve production");
  expect(
    pushed!.events
      .slice(1, 5)
      .map(({ type, payload }) => `${String(payload.job)} ${type}`),
  ).toEqual([
    "lint cicd.job.started",
    "test cicd.job.started",
    "lint cicd.job.succeeded",
    "test cicd.job.succeeded",
  ]);
  expect(pushed!.nextState).toMatchObject({ staging: 2, production: 1 });
  expect(approved!.nextState.production).toBe(2);
});

it("keeps broken code away from users and shows why", () => {
  const [, pushed, view, log, retried] = play(
    "bug add test",
    "git push",
    "gh run view",
    "gh run view --log-failed",
    "gh run rerun --failed",
  );
  expect(pushed!.nextState.jobs).toEqual({
    lint: "success",
    test: "failure",
    build: "skipped",
    staging: "skipped",
    production: "skipped",
  });
  expect(pushed!.nextState.production).toBe(1);
  expect(view!.stdout).toContain("X test\n- build");
  expect(log!.stdout).toContain("AssertionError");
  expect(retried!.nextState.jobs.test).toBe("failure");
});

it("needs a push before a fix counts", () => {
  const results = play(
    "bug add test",
    "git push",
    "bug fix test",
    "gh run rerun --failed",
    "git push",
    "approve production",
  );
  expect(results[3]!.nextState.jobs.test).toBe("failure");
  expect(results[5]!.nextState.production).toBe(3);
});

it("points to the real way to approve", () => {
  const [, result] = play("git push", "gh run approve");
  expect(result?.status === "failed" && result.error.message).toContain(
    "Review deployments",
  );
});
