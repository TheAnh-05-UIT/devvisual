import type { GuideDefinition } from "./course-lessons";

type LinuxCheck =
  | "home-reported"
  | "file-is-not-directory"
  | "enter-projects"
  | "parent-returned"
  | "directory-created"
  | "file-copied"
  | "nonempty-directory-refused"
  | "copied-file-removed"
  | "empty-directory-removed"
  | "owner-read-cleared"
  | "owner-read-denied"
  | "owner-read-restored"
  | "owner-read-confirmed"
  | "processes-listed"
  | "privileged-signal-refused"
  | "worker-stopped"
  | "termination-pending"
  | "worker-continued-and-exited";

export type LinuxLabId =
  | "linux-paths"
  | "linux-files"
  | "linux-permissions"
  | "linux-processes";

export type LinuxGuide = GuideDefinition<LinuxCheck, LinuxLabId> &
  Readonly<{ domain: "linux" }>;
