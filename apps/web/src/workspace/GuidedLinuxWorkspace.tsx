import type { LinuxGuide } from "../learning/linux-guide";
import {
  GuidedWorkspace,
  type GuidedWorkspaceDetails,
} from "./GuidedWorkspace";
import { useGuidedAttempt } from "./guided-attempt";
import { advanceLinuxGuide } from "./linux-guide-progress";
import {
  FilesystemWorkspaceSession,
  LinuxSystemWorkspaceSession,
} from "./LessonWorkspace";
import type { FilesystemState } from "./linux-filesystem/filesystem";
import type { LinuxSystem } from "./linux-system/linux-system";

export function GuidedLinuxWorkspace({
  guide,
  relatedGuides,
  ...details
}: GuidedWorkspaceDetails & {
  guide: LinuxGuide;
  relatedGuides: readonly LinuxGuide[];
}) {
  const key = `linux:${guide.slug}:${guide.labId}`;
  const filesystem = useGuidedAttempt<FilesystemState>(
    key,
    (completed, command, result, before) =>
      advanceLinuxGuide(guide, completed, command, result, before),
  );
  const system = useGuidedAttempt<LinuxSystem>(
    key,
    (completed, command, result, before) =>
      advanceLinuxGuide(guide, completed, command, result, before),
  );
  const labId = guide.labId;
  const isFilesystem = labId === "linux-paths" || labId === "linux-files";
  return (
    <GuidedWorkspace
      {...details}
      course="Linux"
      guide={guide}
      relatedGuides={relatedGuides}
      completed={isFilesystem ? filesystem.completed : system.completed}
      session={(display) =>
        isFilesystem ? (
          <FilesystemWorkspaceSession
            key={key}
            lessonId={labId}
            runs={filesystem.runs}
            onRunsChange={filesystem.onRunsChange}
            {...display}
          />
        ) : (
          <LinuxSystemWorkspaceSession
            key={key}
            lessonId={labId}
            runs={system.runs}
            onRunsChange={system.onRunsChange}
            {...display}
          />
        )
      }
    />
  );
}
