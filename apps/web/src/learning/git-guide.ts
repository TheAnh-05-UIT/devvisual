import type { GuideDefinition } from "./course-lessons";

type GitCheck =
  | "readme-edited"
  | "readme-staged"
  | "readme-edited-again"
  | "both-changes-reported"
  | "staged-snapshot-committed"
  | "topic-created"
  | "topic-selected"
  | "topic-committed"
  | "main-selected"
  | "main-committed"
  | "readme-conflict"
  | "readme-resolved"
  | "resolution-staged"
  | "merge-committed";

export type GitGuide = GuideDefinition<
  GitCheck,
  "git-staging" | "git-branches"
> &
  Readonly<{ domain: "git" }>;
