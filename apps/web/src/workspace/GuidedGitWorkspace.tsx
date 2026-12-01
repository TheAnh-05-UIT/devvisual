import type { GitGuide } from "../learning/git-guide";
import {
  GuidedWorkspace,
  type GuidedWorkspaceDetails,
} from "./GuidedWorkspace";
import { GitWorkspaceSession } from "./LessonWorkspace";
import { canCompleteGitStep } from "./git-guide-progress";
import type { GitRepository } from "./git-repository/git-repository";
import { useGuidedAttempt } from "./guided-attempt";

export function GuidedGitWorkspace({
  guide,
  relatedGuides,
  ...details
}: GuidedWorkspaceDetails & {
  guide: GitGuide;
  relatedGuides: readonly GitGuide[];
}) {
  const key = `git:${guide.slug}:${guide.labId}`;
  const attempt = useGuidedAttempt<GitRepository>(
    key,
    (completed, command, result, before) =>
      canCompleteGitStep(guide.steps[completed]?.check, command, result, before)
        ? completed + 1
        : completed,
  );
  return (
    <GuidedWorkspace
      {...details}
      course="git"
      guide={guide}
      relatedGuides={relatedGuides}
      completed={attempt.completed}
      session={(display) => (
        <GitWorkspaceSession
          key={key}
          lessonId={guide.labId}
          runs={attempt.runs}
          onRunsChange={attempt.onRunsChange}
          {...display}
        />
      )}
    />
  );
}
