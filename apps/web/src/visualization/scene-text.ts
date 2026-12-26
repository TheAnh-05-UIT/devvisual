import type { Scene } from "./scene";

/** Text equivalent of everything the diagram draws. */
export function describeScene(scene: Scene): readonly string[] {
  const title = new Map(scene.nodes.map(({ id, title }) => [id, title]));
  return [
    ...scene.nodes.map((node) =>
      [`${node.title}: ${node.status}`, ...(node.tags ?? [])].join(", "),
    ),
    ...(scene.groups ?? []).map(
      (group) =>
        `${group.title} gồm: ${group.nodes.map((id) => title.get(id) ?? id).join(", ") || "chưa có gì"}.`,
    ),
    ...scene.edges.map((edge) => edge.description),
    ...scene.flows.map(
      (flow) =>
        `${flow.description} Đường đi: ${flow.path
          .map((id) => title.get(id) ?? id)
          .join(" → ")}.`,
    ),
  ];
}
