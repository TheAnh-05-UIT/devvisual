import type { RegisteredLab, ToolModule } from "./tool-module";

// Every folder under src/tools registers itself by exporting a tool module.
const modules = import.meta.glob<{ default: ToolModule }>(
  "../tools/*/index.ts",
  { eager: true },
);

export function collectLabs(
  tools: readonly ToolModule[],
): ReadonlyMap<string, RegisteredLab> {
  const labs = new Map<string, RegisteredLab>();
  for (const tool of [...tools].sort((a, b) => a.order - b.order)) {
    for (const lab of tool.labs) {
      if (labs.has(lab.id)) throw new Error(`Duplicate lab id: ${lab.id}`);
      labs.set(lab.id, lab);
    }
  }
  return labs;
}

const tools = Object.values(modules).map((module) => module.default);

export const registeredLabs = collectLabs(tools);

/** Labs under the heading of their tool. Tools with one title share it. */
export const labGroups: ReadonlyMap<string, readonly RegisteredLab[]> = [
  ...tools,
]
  .sort((a, b) => a.order - b.order)
  .reduce(
    (all, { title, labs }) =>
      all.set(title, [...(all.get(title) ?? []), ...labs]),
    new Map<string, readonly RegisteredLab[]>(),
  );
