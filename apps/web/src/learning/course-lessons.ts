import type { DockerGuide } from "./docker-guides";
import type { GitGuide } from "./git-guide";
import type { LinuxGuide } from "./linux-guide";
import type { NetworkGuide } from "./network-guide";

export type CourseSource = Readonly<{
  label: string;
  href: `https://${string}`;
}>;

export type ConceptCheck = Readonly<{
  prompt: string;
  explanation: string;
}>;

export type TheoryLesson = Readonly<{
  kind: "theory";
  slug: string;
  title: string;
  objective: string;
  prerequisites: string;
  sections: readonly { title: string; text: string; code?: string }[];
  comparison?: readonly {
    title: string;
    layers: readonly { label: string; note: string }[];
  }[];
  flow?: Readonly<{
    title: string;
    steps: readonly { title: string; text: string }[];
  }>;
  check: ConceptCheck;
  sources: readonly CourseSource[];
}>;

export type GuideTask<Check extends string = string> = Readonly<{
  check: Check;
  title: string;
  command: string;
  instruction: string;
  hint: string;
}>;

export type GuideDefinition<
  Check extends string = string,
  LabId extends string = string,
> = Readonly<{
  slug: string;
  labId: LabId;
  title: string;
  objective: string;
  steps: readonly GuideTask<Check>[];
}>;
export type GuidedLesson = (
  | DockerGuide
  | LinuxGuide
  | GitGuide
  | NetworkGuide
) &
  Readonly<{
    kind: "guided";
    prerequisites: string;
    context: string;
    check: ConceptCheck;
    sources: readonly CourseSource[];
  }>;

type Options = Readonly<{ items: readonly string[]; correct: number }>;

export type AssessmentScenario = ConceptCheck &
  Readonly<{
    id: string;
    title: string;
    evidence: string;
    choices: Options;
    reasons: Options;
    retrySlug: string;
  }>;

export type AssessmentLesson = Readonly<{
  kind: "assessment";
  slug: string;
  title: string;
  objective: string;
  prerequisites: string;
  scenarios: readonly AssessmentScenario[];
  takeaway: string;
  sources: readonly CourseSource[];
}>;

export type PublishedLesson = TheoryLesson | GuidedLesson | AssessmentLesson;

export type CourseLesson =
  | PublishedLesson
  | Readonly<{ kind: "practice"; title: string; href: `/workspace/${string}` }>
  | Readonly<{ kind: "planned"; title: string }>;

export type CourseModule = Readonly<{
  title: string;
  lessons: readonly CourseLesson[];
}>;
