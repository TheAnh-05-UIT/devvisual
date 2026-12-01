import type { DockerGuide } from "../learning/docker-guides";
import { advanceDockerGuide } from "./docker-guide-progress";
import type { DockerState } from "./docker-lifecycle/docker-state";
import { useGuidedAttempt } from "./guided-attempt";
import {
  GuidedWorkspace,
  type GuidedWorkspaceDetails,
} from "./GuidedWorkspace";
import { DockerWorkspaceSession } from "./LessonWorkspace";

export function GuidedDockerWorkspace({
  guide,
  relatedGuides,
  ...details
}: GuidedWorkspaceDetails & {
  guide: DockerGuide;
  relatedGuides: readonly DockerGuide[];
}) {
  const key = `docker:${guide.slug}:${guide.labId}`;
  const { runs, completed, onRunsChange } = useGuidedAttempt<DockerState>(
    key,
    (progress, command, result) =>
      advanceDockerGuide(guide, progress, command, result),
  );
  return (
    <GuidedWorkspace
      {...details}
      guide={guide}
      relatedGuides={relatedGuides}
      course="Docker"
      review={{
        path: "/courses/docker/lessons/docker-architecture",
        label: "Ôn lại kiến trúc Docker",
      }}
      completed={completed}
      session={(display) => (
        <DockerWorkspaceSession
          key={key}
          lessonId={guide.labId}
          runs={runs}
          onRunsChange={onRunsChange}
          {...display}
        />
      )}
    />
  );
}
