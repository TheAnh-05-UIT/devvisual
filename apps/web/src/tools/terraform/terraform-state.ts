import type { DomainEvent } from "@devvisual/simulation-core";
import { createRunner, recorder } from "../../visualization/tool-kit";

export const RESOURCES = [
  { id: "network", type: "aws_vpc", needs: null },
  { id: "subnet", type: "aws_subnet", needs: "network" },
  { id: "server", type: "aws_instance", needs: "subnet" },
] as const;
export type ResourceId = (typeof RESOURCES)[number]["id"];

export type Attributes = Readonly<Record<string, string>>;
type Real = Readonly<{ serial: number; attributes: Attributes }>;
type Bag<T> = Readonly<Partial<Record<ResourceId, T>>>;

export type TerraformState = Readonly<{
  /** What main.tf asks for. */
  config: Bag<Attributes>;
  /** What terraform.tfstate remembers. */
  state: Bag<Real>;
  /** What exists in the cloud. */
  cloud: Bag<Real>;
  serial: number;
  /** Set right after a plan, cleared by any change. */
  plan: readonly Change[] | null;
}>;

export type Change = Readonly<{
  id: ResourceId;
  action: "create" | "update" | "replace" | "delete";
  reason: string;
}>;

const CONFIG: Bag<Attributes> = {
  network: { cidr_block: "10.0.0.0/16" },
  subnet: { cidr_block: "10.0.1.0/24" },
  server: { instance_type: "t3.micro", ami: "ami-v1" },
};

export const initialTerraform: TerraformState = Object.freeze({
  config: CONFIG,
  state: {},
  cloud: {},
  serial: 0,
  plan: null,
});

/** Arguments that the cloud cannot change on an existing resource. */
const FORCES_NEW: Readonly<Record<string, readonly string[]>> = {
  network: ["cidr_block"],
  subnet: ["cidr_block"],
  server: ["ami"],
};

/** Compares the configuration with the refreshed real objects. */
export function planOf({
  config,
  state,
  cloud,
}: TerraformState): readonly Change[] {
  const changes: Change[] = [];
  for (const { id, needs } of RESOURCES) {
    const wanted = config[id];
    const real = state[id] && cloud[id];
    if (!wanted) {
      if (real)
        changes.push({
          id,
          action: "delete",
          reason: "không còn trong main.tf",
        });
      continue;
    }
    if (!real) {
      changes.push({
        id,
        action: "create",
        reason: state[id]
          ? "đã bị xóa bên ngoài Terraform"
          : "có trong main.tf nhưng chưa tồn tại",
      });
      continue;
    }
    const changed = Object.keys(wanted).filter(
      (key) => wanted[key] !== real.attributes[key],
    );
    const parent =
      needs &&
      changes.find(
        (change) => change.id === needs && change.action !== "update",
      );
    const forced = changed.find((key) => FORCES_NEW[id]?.includes(key));
    if (parent)
      changes.push({ id, action: "replace", reason: `${needs} được tạo mới` });
    else if (forced)
      changes.push({
        id,
        action: "replace",
        reason: `${forced} không đổi tại chỗ được`,
      });
    else if (changed[0])
      changes.push({
        id,
        action: "update",
        reason: `${changed[0]}: ${real.attributes[changed[0]]} → ${wanted[changed[0]]}`,
      });
  }
  return changes;
}

const without = <T>(bag: Bag<T>, id: ResourceId): Bag<T> =>
  Object.fromEntries(Object.entries(bag).filter(([key]) => key !== id));

export function applyTerraformEvent(
  current: TerraformState,
  { type, payload }: DomainEvent,
): TerraformState {
  const id = payload.id as ResourceId;
  switch (type) {
    case "terraform.config.changed": {
      const value = String(payload.value);
      const config = {
        ...current.config,
        [id]: { ...current.config[id], [String(payload.key)]: value },
      };
      // The subnet range is computed from the range of its network.
      if (id === "network" && config.subnet)
        config.subnet = { cidr_block: value.replace(".0.0/16", ".1.0/24") };
      return { ...current, plan: null, config };
    }
    case "terraform.config.removed":
      return { ...current, plan: null, config: without(current.config, id) };
    case "terraform.config.restored":
      return {
        ...current,
        plan: null,
        config: { ...current.config, [id]: CONFIG[id]! },
      };
    case "terraform.plan.created":
      return { ...current, plan: planOf(current) };
    case "terraform.resource.created":
    case "terraform.resource.updated": {
      const serial = type.endsWith("created")
        ? current.serial + 1
        : (current.cloud[id]?.serial ?? 0);
      const real = { serial, attributes: current.config[id]! };
      return {
        ...current,
        serial: Math.max(serial, current.serial),
        cloud: { ...current.cloud, [id]: real },
        state: { ...current.state, [id]: real },
      };
    }
    case "terraform.resource.destroyed":
      return {
        ...current,
        cloud: without(current.cloud, id),
        state: without(current.state, id),
      };
    case "terraform.state.forgotten":
      return { ...current, state: without(current.state, id) };
    case "terraform.apply.finished":
      return { ...current, plan: null };
    case "terraform.console.deleted":
      return { ...current, plan: null, cloud: without(current.cloud, id) };
    case "terraform.console.changed": {
      const real = current.cloud[id];
      return real
        ? {
            ...current,
            plan: null,
            cloud: {
              ...current.cloud,
              [id]: {
                ...real,
                attributes: {
                  ...real.attributes,
                  [String(payload.key)]: String(payload.value),
                },
              },
            },
          }
        : current;
    }
    default:
      return current;
  }
}

const typeOf = (id: ResourceId) =>
  RESOURCES.find((item) => item.id === id)!.type;
const PREFIX: Readonly<Record<ResourceId, string>> = {
  network: "vpc",
  subnet: "subnet",
  server: "i",
};
export const cloudId = (id: ResourceId, serial: number) =>
  `${PREFIX[id]}-${serial}`;
/** Argument that points to the resource this one needs. */
const PARENT_KEY: Readonly<Partial<Record<ResourceId, string>>> = {
  subnet: "vpc_id",
  server: "subnet_id",
};

const ACTIONS = {
  create: ["  + create", "will be created", "  +"],
  update: ["  ~ update in-place", "will be updated in-place", "  ~"],
  delete: ["  - destroy", "will be destroyed", "  -"],
  replace: [
    "-/+ destroy and then create replacement",
    "must be replaced",
    "-/+",
  ],
} as const;

const count = (changes: readonly Change[], ...actions: Change["action"][]) =>
  changes.filter(({ action }) => actions.includes(action)).length;

/** One resource block of a plan, in the layout of the Terraform CLI. */
function describeChange(state: TerraformState, { id, action }: Change) {
  const real = state.cloud[id];
  const wanted = state.config[id];
  const parent = RESOURCES.find((item) => item.id === id)!.needs;
  const parentKey = PARENT_KEY[id];
  const parentReal = parent && state.cloud[parent];
  const known = "(known after apply)";
  const own = real ? `"${cloudId(id, real.serial)}"` : known;
  const link = parentReal ? `"${cloudId(parent, parentReal.serial)}"` : known;
  const rows: [string, string, string][] = [];
  if (action === "create") {
    for (const [key, value] of Object.entries(wanted ?? {}))
      rows.push(["+", key, `"${value}"`]);
    rows.push(["+", "id", known]);
    if (parentKey) rows.push(["+", parentKey, link]);
  } else if (action === "delete") {
    for (const [key, value] of Object.entries(real?.attributes ?? {}))
      rows.push(["-", key, `"${value}" -> null`]);
    rows.push(["-", "id", `${own} -> null`]);
    if (parentKey) rows.push(["-", parentKey, `${link} -> null`]);
  } else {
    let changed = false;
    for (const [key, value] of Object.entries(wanted ?? {})) {
      const old = real?.attributes[key];
      if (old === value) rows.push([" ", key, `"${value}"`]);
      else {
        changed = true;
        const forces =
          action === "replace" && FORCES_NEW[id]?.includes(key)
            ? " # forces replacement"
            : "";
        rows.push(["~", key, `"${old}" -> "${value}"${forces}`]);
      }
    }
    rows.push(
      action === "replace"
        ? ["~", "id", `${own} -> ${known}`]
        : [" ", "id", own],
    );
    if (parentKey)
      rows.push(
        action === "replace" && !changed
          ? ["~", parentKey, `${link} -> ${known} # forces replacement`]
          : [" ", parentKey, link],
      );
  }
  const width = Math.max(...rows.map(([, key]) => key.length));
  const [, verb, mark] = ACTIONS[action];
  return [
    `  # ${typeOf(id)}.${id} ${verb}`,
    `${mark} resource "${typeOf(id)}" "${id}" {`,
    ...rows
      .sort(([, a], [, b]) => a.localeCompare(b))
      .map(
        ([sign, key, value]) => `      ${sign} ${key.padEnd(width)} = ${value}`,
      ),
    "    }",
  ].join("\n");
}

export function describePlan(
  state: TerraformState,
  changes: readonly Change[],
) {
  if (!changes.length)
    return "No changes. Your infrastructure matches the configuration.";
  const used = (Object.keys(ACTIONS) as Change["action"][]).filter((action) =>
    changes.some((change) => change.action === action),
  );
  return [
    "Terraform used the selected providers to generate the following execution\nplan. Resource actions are indicated with the following symbols:",
    ...used.map((action) => ACTIONS[action][0]),
    "",
    "Terraform will perform the following actions:",
    "",
    changes.map((change) => describeChange(state, change)).join("\n\n"),
    "",
    `Plan: ${count(changes, "create", "replace")} to add, ${count(changes, "update")} to change, ${count(changes, "delete", "replace")} to destroy.`,
  ].join("\n");
}

const EDITABLE: Readonly<
  Record<string, readonly [ResourceId, string, readonly string[]]>
> = {
  "server.instance_type": [
    "server",
    "instance_type",
    ["t3.micro", "t3.small", "t3.medium"],
  ],
  "server.ami": ["server", "ami", ["ami-v1", "ami-v2"]],
  "network.cidr_block": [
    "network",
    "cidr_block",
    ["10.0.0.0/16", "10.1.0.0/16"],
  ],
};

export const runTerraform = createRunner<TerraformState>("terraform", {
  edit: ({ args, state }) => {
    const log = recorder(state, applyTerraformEvent);
    const [action, value] = args;
    if (action === "remove" && value === "server" && args.length === 2) {
      if (!state.config.server) return log.done("main.tf không có server.");
      log.emit("terraform.config.removed", { id: "server" });
      return log.done("Đã xóa khối aws_instance.server khỏi main.tf.");
    }
    if (action === "restore" && value === "server" && args.length === 2) {
      if (state.config.server) return log.done("main.tf vẫn có server.");
      log.emit("terraform.config.restored", { id: "server" });
      return log.done("Đã viết lại khối aws_instance.server.");
    }
    const [path = "", next = ""] = (action ?? "").split("=");
    const target = Object.hasOwn(EDITABLE, path) ? EDITABLE[path] : undefined;
    if (args.length !== 1 || !target || !target[2].includes(next))
      return log.fail(
        "terraform.invalid_arguments",
        "Thử edit server.instance_type=t3.small, edit server.ami=ami-v2, edit network.cidr_block=10.1.0.0/16 hoặc edit remove server.",
      );
    const [id, key] = target;
    if (!state.config[id])
      return log.fail(
        "terraform.not_configured",
        "main.tf không có tài nguyên này.",
      );
    if (state.config[id]![key] === next) return log.done("main.tf không đổi.");
    log.emit("terraform.config.changed", { id, key, value: next });
    return log.done(`main.tf: ${path} = "${next}"`);
  },
  terraform: ({ args, state }) => {
    const log = recorder(state, applyTerraformEvent);
    const [verb, ...options] = args;
    if (verb === "plan" && !options.length) {
      log.emit("terraform.plan.created");
      return log.done(describePlan(log.state, log.state.plan ?? []));
    }
    if (
      (verb === "apply" || verb === "destroy") &&
      options.every((option) => option === "-auto-approve")
    ) {
      const changes: readonly Change[] =
        verb === "destroy"
          ? RESOURCES.filter(
              ({ id }) => state.state[id] && state.cloud[id],
            ).map(({ id }) => ({
              id,
              action: "delete",
              reason: "terraform destroy",
            }))
          : planOf(state);
      // The refresh drops what somebody deleted outside of Terraform.
      const missing = RESOURCES.filter(
        ({ id }) => state.state[id] && !state.cloud[id],
      );
      if (!changes.length) {
        for (const { id } of missing)
          log.emit("terraform.state.forgotten", { id });
        return log.done(
          verb === "destroy"
            ? "No changes. No objects need to be destroyed.\n\nDestroy complete! Resources: 0 destroyed."
            : `${describePlan(state, changes)}\n\nApply complete! Resources: 0 added, 0 changed, 0 destroyed.`,
        );
      }
      const lines: string[] = [];
      const address = (id: ResourceId) => `${typeOf(id)}.${id}`;
      if (verb === "apply") log.emit("terraform.plan.created");
      for (const { id } of missing)
        log.emit("terraform.state.forgotten", { id });
      // Dependents go away first and come back last.
      for (const { id, action } of [...changes].reverse())
        if (action === "delete" || action === "replace") {
          lines.push(
            `${address(id)}: Destroying... [id=${cloudId(id, log.state.cloud[id]!.serial)}]`,
            `${address(id)}: Destruction complete`,
          );
          log.emit("terraform.resource.destroyed", {
            id,
            replace: action === "replace",
          });
        }
      for (const { id, action } of changes) {
        if (action === "delete") continue;
        const update = action === "update";
        log.emit(
          update ? "terraform.resource.updated" : "terraform.resource.created",
          { id },
        );
        const name = cloudId(id, log.state.cloud[id]!.serial);
        lines.push(
          update
            ? `${address(id)}: Modifying... [id=${name}]`
            : `${address(id)}: Creating...`,
          `${address(id)}: ${update ? "Modifications" : "Creation"} complete [id=${name}]`,
        );
      }
      log.emit("terraform.apply.finished");
      return log.done(
        verb === "destroy"
          ? [
              ...lines,
              "",
              `Destroy complete! Resources: ${changes.length} destroyed.`,
            ].join("\n")
          : [
              ...lines,
              "",
              `Apply complete! Resources: ${count(changes, "create", "replace")} added, ${count(changes, "update")} changed, ${count(changes, "delete", "replace")} destroyed.`,
            ].join("\n"),
      );
    }
    if (verb === "state" && args.length === 2 && args[1] === "list") {
      if (!state.serial)
        return log.fail(
          "terraform.no_state",
          "No state file was found! Chưa có lần apply nào nên chưa có file state.",
        );
      return log.done(
        RESOURCES.filter(({ id }) => state.state[id])
          .map(({ id, type }) => `${type}.${id}`)
          .join("\n"),
      );
    }
    return log.fail(
      "terraform.invalid_arguments",
      "Bài hỗ trợ terraform plan, terraform apply, terraform destroy (thêm được -auto-approve) và terraform state list.",
    );
  },
  console: ({ args, state }) => {
    const log = recorder(state, applyTerraformEvent);
    const line = args.join(" ");
    if (line !== "delete server" && line !== "resize server")
      return log.fail(
        "terraform.invalid_arguments",
        "Dùng console delete server hoặc console resize server để giả làm người bấm tay trên trang web.",
      );
    if (!state.cloud.server)
      return log.fail(
        "terraform.not_found",
        "Trên cloud chưa có server nào. Hãy chạy terraform apply.",
      );
    if (args[0] === "delete")
      log.emit("terraform.console.deleted", { id: "server" });
    else
      log.emit("terraform.console.changed", {
        id: "server",
        key: "instance_type",
        value: "t3.large",
      });
    return log.done("Đã đổi trực tiếp trên cloud. Terraform chưa biết.");
  },
});
