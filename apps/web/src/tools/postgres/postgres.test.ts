import { expect, it } from "vitest";
import {
  initialPostgres,
  primaryOf,
  runPostgres,
  type PostgresState,
} from "./postgres-state";

const INSERT = 'psql -c "INSERT INTO orders DEFAULT VALUES"';
const SYNC = "patronictl edit-config -s synchronous_mode=true --force";
function play(...commands: string[]) {
  let state: PostgresState = initialPostgres;
  return commands.map((command, index) => {
    const result = runPostgres(state, command, index);
    state = result.nextState;
    return result;
  });
}
const types = (result: ReturnType<typeof runPostgres>) =>
  result.events.map(({ type }) => type.replace("postgres.", ""));

it("confirms before it replicates, unless replication is synchronous", () => {
  const [async, , sync] = play(INSERT, SYNC, INSERT);
  expect(types(async!)).toEqual([
    "order.written",
    "order.confirmed",
    "order.replicated",
    "order.replicated",
  ]);
  expect(types(sync!).slice(0, 3)).toEqual([
    "order.written",
    "order.replicated",
    "order.confirmed",
  ]);
  expect(async!.stdout).toBe("INSERT 0 1");
});

it("loses a confirmed order when the primary dies before replication", () => {
  const [, , failed, back] = play(
    "lag on",
    INSERT,
    "poweroff db1",
    "poweron db1",
  );
  expect(failed!.nextState.lost).toEqual([3]);
  expect(primaryOf(failed!.nextState)?.name).toBe("db2");
  expect(types(back!)).toContain("instance.rewound");
  expect(back!.nextState.instances[0]).toMatchObject({
    role: "replica",
    rows: [1, 2],
  });
});

it("keeps every confirmed order in synchronous mode", () => {
  const results = play(SYNC, "lag on", INSERT, INSERT, "poweroff db1");
  const { lost, confirmed } = results.at(-1)!.nextState;
  expect(lost).toEqual([]);
  expect(confirmed).toEqual([1, 2, 3, 4]);
});

it("stops writes without a majority and elects again when one returns", () => {
  const [, alone, refused, back, saved] = play(
    "poweroff db2",
    "poweroff db3",
    INSERT,
    "poweron db3",
    INSERT,
  );
  expect(types(alone!)).toEqual([
    "instance.stopped",
    "quorum.lost",
    "primary.demoted",
  ]);
  expect(refused!.status).toBe("failed");
  expect(primaryOf(back!.nextState)?.name).toBe("db1");
  expect(saved!.status).toBe("succeeded");
});

it("prints the member table of patronictl", () => {
  const [, , , list] = play("lag on", INSERT, SYNC, "patronictl list");
  expect(list!.stdout).toContain("| Member | Role         | State     | Lag |");
  expect(list!.stdout).toContain("| db2    | Sync Standby | streaming | 0   |");
  expect(list!.stdout).toContain("| db3    | Replica      | streaming | 1   |");
});
