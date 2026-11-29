# G005 — Linux Filesystem Simulator

Status: Completed. G005 is integrated into green `main` at `e75ff37`.

## Objective

Deliver the first reviewed Vietnamese Linux lesson path. Learners run bounded filesystem commands, inspect the virtual tree and current directory, and replay structured changes in the existing workspace.

## Scope and non-goals

Support files, directories, paths, and the ten documented commands. Keep all command input, state, fixture text, and events in browser memory. Defer real execution, persistence, permissions, processes, links, mount points, stdin, shell expansion, and recursive copying or removal.

## Current repository context

The G003 runtime supplies bounded tokenization, explicit execution context, immutable outcomes, and ordered events. The G004 workspace supplies terminal, navigation, session history, playback, and keyboard affordances. The staged-review boundary for the separately reviewable G004 closeout and roadmap update is independent of this simulator.

## Relevant skills and architecture constraints

Use the DevVisual simulator, technical-content, architecture, security, visualization, and Git skills. Apply TDD and the existing React/UI guidance. The new `apps/web/src/workspace/linux-filesystem/` modules are pure TypeScript, import only the public simulation API and sibling domain code, and own all path and transition rules. React owns only interaction, lesson selection, and presentation. A new package would add workspace and container changes for one consumer, so keep this boundary in the current web workspace.

## Implementation milestones

1. Write failing tests for path traversal, copy/move/delete, invariants, limits, and replay through command execution.
2. Implement bounded path traversal and the ten command handlers. Reconstruct displayed snapshots from trusted filesystem event envelopes.
3. Reuse the command terminal, event timeline, lesson navigation, and playback cursor for Linux. Add a semantic tree view and reviewed Vietnamese exercises. Exercise real routes and command interactions in Chromium.
4. Resolve independent technical, architecture, and accessibility findings. Run pinned verification, record results, and prepare separate documentation and feature reviews.

## Progress checklist

- [x] Verify `main`, preserve G004 evidence, reconcile the roadmap, and open the G005 feature branch.
- [x] Review source semantics and define supported operations and intentional differences.
- [x] Observe failing domain and browser tests before implementation.
- [x] Verify domain and workspace behavior and address independent findings.
- [x] Verify the pinned toolchain and prepare the atomic commit review.
- [x] Integrate the separately reviewed documentation and feature commits and verify remote checks.

## Discoveries and blockers

The existing counter workspace projects events into a numeric state. G005 needs distinct domain projections and a shared terminal/timeline, with no change to the engine. The GNU website timed out during research, so the command references below use the GNU-authored coreutils 9.11 manuals distributed with coreutils and rendered by the Linux man-pages project.

The first test runs failed on the missing simulator and lesson routes. During independent review, targeted regressions showed that normalizing a final dot component let `rmdir projects/.` remove a directory, and that long supported paths widened the 320 px viewport. Review also identified a current-directory label that Chromium omitted from its accessibility tree. Require named removal and move sources, allow caption wrapping, and name the current-directory group from its visible label.

## Decision log

Linux pathname traversal starts at `/` for absolute paths and the virtual working directory for relative paths. Resolve every component in sequence. Repeated separators collapse, `.` stays put, and `..` stops at root. A missing component before `..` is still missing and a file before `..` still fails. A final slash requires a directory. See [Linux pathname resolution](https://man7.org/linux/man-pages/man7/path_resolution.7.html).

A new target with a trailing slash is valid when renaming a directory. Moving a regular file to a missing target ending in a slash fails. The [GNU coreutils trailing-slash regression](https://lists.gnu.org/r/bug-coreutils/2006-09/msg00062.html) covers both cases.

| Command      | Supported behavior                                                                                                                                                  | Source                                                                                                                         |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `pwd`        | Print the absolute working directory.                                                                                                                               | [GNU pwd](https://man7.org/linux/man-pages/man1/pwd.1.html)                                                                    |
| `ls [-A]`    | List one directory or one file. With no operand, use the working directory. Default hides dot names. `-A` shows them without synthetic `.` and `..`.                | [GNU ls](https://man7.org/linux/man-pages/man1/ls.1.html)                                                                      |
| `cd path`    | Set the working directory to an existing directory. An explicit path is required.                                                                                   | [Linux chdir](https://man7.org/linux/man-pages/man2/chdir.2.html)                                                              |
| `mkdir [-p]` | Create one directory. `-p` creates missing parents in traversal order and accepts existing directories.                                                             | [GNU mkdir](https://man7.org/linux/man-pages/man1/mkdir.1.html)                                                                |
| `touch`      | Create one empty file or update an existing entry's modification time from the explicit simulated clock.                                                            | [GNU touch](https://man7.org/linux/man-pages/man1/touch.1.html)                                                                |
| `cat`        | Print one virtual regular file's exact text.                                                                                                                        | [GNU cat](https://man7.org/linux/man-pages/man1/cat.1.html)                                                                    |
| `cp`         | Copy one regular file, replacing an existing regular-file target. An existing destination directory receives the source basename.                                   | [GNU cp](https://man7.org/linux/man-pages/man1/cp.1.html)                                                                      |
| `mv`         | Move a regular file or directory subtree. An existing destination directory receives the basename. File-to-file replacement and live working-directory moves apply. | [GNU mv](https://man7.org/linux/man-pages/man1/mv.1.html), [Linux rename](https://man7.org/linux/man-pages/man2/rename.2.html) |
| `rm`         | Remove one regular file.                                                                                                                                            | [GNU rm](https://man7.org/linux/man-pages/man1/rm.1.html)                                                                      |
| `rmdir`      | Remove one empty directory.                                                                                                                                         | [GNU rmdir](https://man7.org/linux/man-pages/man1/rmdir.1.html)                                                                |

Options go before operands. Support the named short options only and the `--` delimiter. Directory replacement, permissive GNU option ordering, locale collation, timestamps other than the modeled modification timestamp, and GNU diagnostic text are outside the lesson. Output uses simple lines with deterministic ASCII name ordering. A literal standalone `-` is unsupported for `cat` and `touch`. Use `./-` for that filename. Reject final `.` and `..` operands for directory removal and as a move source. A valid directory destination such as `mv note.txt .` still uses its directory semantics. Protect root and the current directory from removal. See [Linux rmdir](https://man7.org/linux/man-pages/man2/rmdir.2.html).

Modeled failures leave the entire snapshot unchanged. GNU `mkdir -p` can leave created ancestors if a later operation fails. Treating the command as atomic keeps this exercise's error recovery predictable. See the [GNU ancestor-creation implementation](https://github.com/coreutils/gnulib/blob/master/lib/mkdir-p.c).

Limit the model to 96 entries including root, 12 levels, 256 characters per input or canonical path, 48 printable ASCII characters per name, and 64 raw path components. Commands accept at most two operands and create at most 12 directories in a single operation. Test the 2,048 UTF-8 byte ceiling on all seeded files. Learners can only create empty files or copy existing bounded content. Fixed fixture text, the bounded entry map, and the existing runtime output and event limits bound per-execution work.

## Validation commands

- `pnpm --filter @devvisual/web test` for path, command, and replay tests.
- `pnpm exec playwright test tests/e2e/linux-filesystem.spec.ts` against the web preview.
- `pnpm verify` on Node 22.23.5 and pnpm 10.12.4 for all required gates.

## Measurable acceptance criteria

- Resolve mixed paths through valid directories and reject missing prefixes, file traversal, and invalid or oversized paths.
- Verify expected output, next state, and event ordering for every command, including collisions and directory limits.
- Replay intermediate tree views to the same state as the runtime outcome, and keep new commands on the latest tree while viewing older steps.
- Exercise a reachable Vietnamese Linux lesson with file, directory, and error interactions in Chromium, including mobile, keyboard, and reduced motion.
- Pass independent technical and code review and all pinned gates.

## Final evidence and remaining risks

Pinned `pnpm verify` passed with Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4. The local report in `test-results/verification.json` records base `59681a5` and snapshot `c055673daae3a6e817049d67846fe34596ed4362b1767bf560b7d9b67b24bbe4` before these documentation-only evidence updates. All 43 simulation-core, 32 web (including 23 filesystem), two FastAPI, seven Chromium, and three verifier tests passed. Formatting, lint, typechecking, lockfile, whitespace, and the production build passed. The existing Starlette deprecation warning remains.

Independent technical and browser review confirmed the final-dot and trailing-slash cases, replay with an unchanged live state, and the browser accessibility fixes. Chromium renders were inspected at 1,440 and 320 px. Direct screen-reader speech verification remains outstanding. The model runs locally on virtual state with no host or network access from learner commands.

The three-file documentation commit (`0adc365`) preserved G004 completion evidence and reordered the roadmap. The 14-file simulator commit (`80a0991`) added the feature. Both staged inventories matched their reviewed blobs and both commits passed the configured hook. [PR #4](https://github.com/TheAnh-05-UIT/devvisual/pull/4) passed [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46209021274) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46209021297). The rebase preserved each commit tree and message, and both [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46209196903) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46209196906) passed on the resulting main revision `e75ff37825d6aeaf4c0541dd28cbf807458db2a1`.
