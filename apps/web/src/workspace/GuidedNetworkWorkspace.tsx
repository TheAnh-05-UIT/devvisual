import type { NetworkGuide } from "../learning/network-guide";
import {
  GuidedWorkspace,
  type GuidedWorkspaceDetails,
} from "./GuidedWorkspace";
import { NetworkWorkspaceSession } from "./LessonWorkspace";
import { useGuidedAttempt } from "./guided-attempt";
import { canCompleteNetworkStep } from "./network-guide-progress";
import type { NetworkState } from "./network-request/network-request";

export function GuidedNetworkWorkspace({
  guide,
  relatedGuides,
  ...details
}: GuidedWorkspaceDetails & {
  guide: NetworkGuide;
  relatedGuides: readonly NetworkGuide[];
}) {
  const key = `networking:${guide.slug}:${guide.labId}`;
  const attempt = useGuidedAttempt<NetworkState>(
    key,
    (completed, _command, result) =>
      canCompleteNetworkStep(guide.steps[completed]?.check, result)
        ? completed + 1
        : completed,
  );
  return (
    <GuidedWorkspace
      {...details}
      course="networking"
      guide={guide}
      relatedGuides={relatedGuides}
      completed={attempt.completed}
      completion={guide.completion}
      session={(display) => (
        <NetworkWorkspaceSession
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
