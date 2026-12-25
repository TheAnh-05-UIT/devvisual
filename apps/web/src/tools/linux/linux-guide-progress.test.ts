import { describe, expect, it } from "vitest";
import { linuxModules } from "../../learning/linux-course";
import { advanceLinuxGuide } from "./linux-guide-progress";
import {
  initialFilesystem,
  type FilesystemState,
} from "./linux-filesystem/filesystem";
import { runFilesystemCommand } from "./linux-filesystem/linux-commands";
import {
  initialLinuxSystem,
  runSystemCommand,
} from "./linux-system/linux-system";

const context = {
  executionId: "guided-check",
  occurredAt: "2000-01-01T00:00:00.000Z",
};

function guide(slug: string) {
  const lesson = linuxModules
    .flatMap(({ lessons }) => lessons)
    .find((entry) => entry.kind === "guided" && entry.slug === slug);
  if (
    !lesson ||
    lesson.kind !== "guided" ||
    !("domain" in lesson) ||
    lesson.domain !== "linux"
  )
    throw new Error("Missing Linux guide");
  return lesson;
}

function fs(commands: string[], before: FilesystemState = initialFilesystem) {
  return commands.reduce(
    (state, command) => runFilesystemCommand(state, command, context).nextState,
    before,
  );
}

describe("guided Linux evidence", () => {
  it("requires the expected directory for each relative path observation", () => {
    const other = fs(["mkdir other", "cd other"]);
    const parent = runFilesystemCommand(other, "cd ..", context);
    expect(
      advanceLinuxGuide(guide("find-your-path"), 3, "cd ..", parent, other),
    ).toBe(3);
    const projects = fs(["cd projects"]);
    const relative = runFilesystemCommand(
      initialFilesystem,
      "cd projects",
      context,
    );
    expect(
      advanceLinuxGuide(
        guide("find-your-path"),
        2,
        "cd projects",
        relative,
        initialFilesystem,
      ),
    ).toBe(2);
    const absolute = "cd /home/learner";
    const wrongForm = runFilesystemCommand(projects, absolute, context);
    expect(
      advanceLinuxGuide(
        guide("find-your-path"),
        3,
        absolute,
        wrongForm,
        projects,
      ),
    ).toBe(3);
    const home = runFilesystemCommand(projects, "cd ..", context);
    expect(
      advanceLinuxGuide(guide("find-your-path"), 3, "cd ..", home, projects),
    ).toBe(4);
  });

  it("requires the correct nonempty directory and preserved source file", () => {
    const before = fs(["mkdir -p work/day", "cp README.txt work/day/note.txt"]);
    const away = fs(
      ["cd /tmp", "mkdir -p work/day", "touch work/day/other"],
      before,
    );
    const wrong = runFilesystemCommand(away, "rmdir work/day", context);
    expect(wrong).toMatchObject({
      status: "failed",
      error: { code: "filesystem.not_empty" },
    });
    expect(
      advanceLinuxGuide(
        guide("copy-and-clean-up"),
        2,
        "rmdir work/day",
        wrong,
        away,
      ),
    ).toBe(2);
    const wrongTypes = fs(
      ["rm work/day/note.txt", "mkdir work/day/note.txt"],
      before,
    );
    const removedDirectory = runFilesystemCommand(
      wrongTypes,
      "rmdir work/day/note.txt",
      context,
    );
    expect(removedDirectory.status).toBe("succeeded");
    expect(
      advanceLinuxGuide(
        guide("copy-and-clean-up"),
        3,
        "rmdir work/day/note.txt",
        removedDirectory,
        wrongTypes,
      ),
    ).toBe(3);
    const movedDay = fs(["mv work/day /tmp/old-day", "touch work/day"], before);
    const removedFile = runFilesystemCommand(movedDay, "rm work/day", context);
    expect(removedFile.status).toBe("succeeded");
    expect(
      advanceLinuxGuide(
        guide("copy-and-clean-up"),
        4,
        "rm work/day",
        removedFile,
        movedDay,
      ),
    ).toBe(4);
    const lost = fs(
      ["rm README.txt", "rm work/day/note.txt", "touch README.txt"],
      before,
    );
    const removed = runFilesystemCommand(lost, "rmdir work/day", context);
    expect(removed.status).toBe("succeeded");
    expect(
      advanceLinuxGuide(
        guide("copy-and-clean-up"),
        4,
        "rmdir work/day",
        removed,
        lost,
      ),
    ).toBe(4);
  });

  it("accepts alternate commands that emit the same typed transition", () => {
    const stopped = runSystemCommand(
      initialLinuxSystem,
      "kill -STOP 101",
      context,
    ).nextState;
    const pending = runSystemCommand(stopped, "kill 101", context);
    expect(
      advanceLinuxGuide(
        guide("stop-and-resume-worker"),
        3,
        "kill 101",
        pending,
        stopped,
      ),
    ).toBe(4);
    const denied = runSystemCommand(
      initialLinuxSystem,
      "chmod 044 private.txt",
      context,
    ).nextState;
    const absolute = "chmod 600 /home/learner/private.txt";
    const restored = runSystemCommand(denied, absolute, context);
    expect(
      advanceLinuxGuide(
        guide("recover-file-access"),
        2,
        absolute,
        restored,
        denied,
      ),
    ).toBe(3);
  });
});
