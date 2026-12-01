import type { GuideDefinition } from "./course-lessons";

type NetworkCheck =
  | "response-received"
  | "name-not-found"
  | "resource-not-found";

export type NetworkGuide = GuideDefinition<NetworkCheck, "network-request"> &
  Readonly<{ domain: "networking"; completion: string }>;
