// A scene is the drawable description of one simulator state at one step.
// Tools build scenes from state. The renderer never reads tool state itself.
export type Tone = "neutral" | "active" | "ok" | "warn" | "error" | "off";

export type SceneIcon =
  | "browser"
  | "box"
  | "commit"
  | "container"
  | "counter"
  | "database"
  | "file"
  | "folder"
  | "image"
  | "network"
  | "process"
  | "registry"
  | "server"
  | "terminal"
  | "user"
  | "volume";

export type SceneAction = Readonly<{ label: string; command: string }>;

export type SceneNode = Readonly<{
  id: string;
  icon: SceneIcon;
  title: string;
  status: string;
  /** On a phone the status breaks into lines instead of being cut. */
  wrapStatus?: boolean;
  tone: Tone;
  explanation: string;
  /** Column in a wide diagram, row in a narrow one. */
  lane?: number;
  /** Fixed slot inside a lane. Without it, nodes in a lane are stacked. */
  row?: number;
  /** A bus is drawn as a bar that other nodes plug into. */
  shape?: "card" | "bus";
  tags?: readonly string[];
  facts?: readonly (readonly [label: string, value: string])[];
  actions?: readonly SceneAction[];
}>;

export type SceneEdge = Readonly<{
  id: string;
  from: string;
  to: string;
  /** Sentence used by the text equivalent of the diagram. */
  description: string;
  label?: string;
  tone?: Tone;
  dashed?: boolean;
  arrow?: boolean;
}>;

export type SceneFlow = Readonly<{
  /** Node ids in travel order. Consecutive nodes without an edge stop midway. */
  path: readonly string[];
  label: string;
  outcome: "delivered" | "blocked";
  description: string;
}>;

/** A tinted area around nodes that live in the same place. */
export type SceneGroup = Readonly<{
  id: string;
  title: string;
  tone?: Tone;
  nodes: readonly string[];
}>;

export type Scene = Readonly<{
  layout: "lanes" | "tree" | "bus";
  lanes?: readonly string[];
  groups?: readonly SceneGroup[];
  /** Smallest card, for scenes whose statuses are longer than the names. */
  cardWidth?: number;
  /** On a narrow screen, keep each row together instead of each lane. */
  keepRows?: boolean;
  nodes: readonly SceneNode[];
  edges: readonly SceneEdge[];
  flows: readonly SceneFlow[];
  /** Node this step is about. The diagram scrolls to it when needed. */
  focus?: string;
  /** What happened at this step and why. */
  narration: string;
}>;
