import { expect, it } from "vitest";
import {
  initialTerraform,
  planOf,
  runTerraform,
  type TerraformState,
} from "./terraform-state";

const APPLY = "terraform apply -auto-approve";
function play(...commands: string[]) {
  let state: TerraformState = initialTerraform;
  return commands.map((command, index) => {
    const result = runTerraform(state, command, index);
    state = result.nextState;
    return result;
  });
}

it("creates in dependency order and then has nothing to do", () => {
  const [plan, apply, again] = play("terraform plan", APPLY, "terraform plan");
  expect(plan!.stdout).toContain("Plan: 3 to add, 0 to change, 0 to destroy.");
  expect(plan!.nextState.cloud).toEqual({});
  expect(
    apply!.events
      .filter(({ type }) => type.endsWith("created"))
      .slice(1)
      .map(({ payload }) => payload.id),
  ).toEqual(["network", "subnet", "server"]);
  expect(apply!.stdout).toContain(
    "Apply complete! Resources: 3 added, 0 changed, 0 destroyed.",
  );
  expect(again!.stdout).toContain("No changes.");
});

it("separates an update in place from a replacement", () => {
  const [, , update, , replace] = play(
    APPLY,
    "edit server.instance_type=t3.small",
    "terraform plan",
    "edit server.ami=ami-v2",
    "terraform plan",
  );
  expect(update!.stdout).toContain(
    '~ instance_type = "t3.micro" -> "t3.small"',
  );
  expect(update!.stdout).toContain("0 to add, 1 to change, 0 to destroy");
  expect(replace!.stdout).toContain("aws_instance.server must be replaced");
  expect(replace!.stdout).toContain('"ami-v2" # forces replacement');
});

it("replaces everything inside a network whose range changes", () => {
  const [, , plan, apply] = play(
    APPLY,
    "edit network.cidr_block=10.1.0.0/16",
    "terraform plan",
    APPLY,
  );
  expect(plan!.stdout).toContain("Plan: 3 to add, 0 to change, 3 to destroy.");
  expect(
    apply!.events
      .filter(({ type }) => type === "terraform.resource.destroyed")
      .map(({ payload }) => payload.id),
  ).toEqual(["server", "subnet", "network"]);
});

it("finds what somebody deleted or changed by hand", () => {
  const [, , deleted, repaired] = play(
    APPLY,
    "console delete server",
    "terraform plan",
    APPLY,
  );
  expect(deleted!.stdout).toContain("aws_instance.server will be created");
  expect(planOf(repaired!.nextState)).toEqual([]);

  const [, , resized] = play(APPLY, "console resize server", "terraform plan");
  expect(resized!.stdout).toContain('"t3.large" -> "t3.micro"');
});

it("forgets a hand-deleted server that destroy no longer finds", () => {
  const [, , destroyed, again] = play(
    APPLY,
    "console delete server",
    "terraform destroy -auto-approve",
    "terraform destroy -auto-approve",
  );
  expect(destroyed!.stdout).toContain("Resources: 2 destroyed.");
  expect(destroyed!.nextState.state).toEqual({});
  expect(again!.stdout).toContain("Resources: 0 destroyed.");
});
