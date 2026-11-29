# G010 — Container Networking and Storage

Status: Completed. G010 is integrated into green `main` at `d6da55d`.

## Objective

Explain why two containers on a user-defined bridge can find each other by name, how a loopback port publishing rule reaches a running service, and why a named volume survives a container replacement.

## Scope and non-goals

Add one Docker workspace lesson using the G009 image, lifecycle and event playback. Model the default bridge, one user-defined bridge called `lab`, two loopback TCP host ports, one BusyBox HTTP listener fixture, and one named volume called `notes`. Omit DNS packets, direct IP access, firewalls, network removal and detach, host networking, other bridge settings, bind mounts, permissions, image data copy, and external execution.

## Current repository context

G009 is integrated with both checks green. Its bounded Docker domain already models pull, create, start, stop and rm. Keep the G009 command scope and lesson history independent. Reuse the lifecycle transitions for containers created in G010.

## Relevant skills and architecture constraints

Use DevVisual container, simulator, technical content, security, visualization, and Git skills, plus React guidance and TDD. Keep the Docker state/event reducer independent of the UI and simulation-core unaware of Docker. Keep all operations in immutable in-memory snapshots. Learner input has no access to a daemon, socket, filesystem, process, or network.

## Implementation milestones

1. Add domain and Chromium scenarios before implementing resources or wiring the lesson.
2. Model bridge attachment and name-based reachability, active port mappings, and named volume data through deterministic events.
3. Add Vietnamese guidance and accessible state tables. Preserve G009 behavior and replay.
4. Resolve independent review findings, pass pinned verification, and prepare the exact integration batches.

## Progress checklist

- [x] Verify green main and create the G010 branch.
- [x] Define the bounded command subset against Docker sources.
- [x] Observe failing tests before implementation.
- [x] Pass domain and Chromium checks.
- [x] Complete independent review and pinned verification.
- [x] Integrate and verify PR and post-merge CI.

## Discoveries and blockers

Actual screen-reader speech verification remains outstanding. Record Chromium accessibility assertions separately.

## Decision log

- `docker network ls` lists the modeled bridges. `docker network create lab` creates a user-defined bridge. `docker network connect lab NAME` attaches a running fixture container without dropping its existing networks. Containers use `bridge` when no network is specified. `probe container SOURCE TARGET` is a lesson-only action that checks two running containers for name-based reachability to TCP port 80 on their shared user-defined bridge. It does not test IP connectivity on the default bridge. See [Docker bridge networks](https://docs.docker.com/engine/network/drivers/bridge/) and [network connect](https://docs.docker.com/reference/cli/docker/network/connect/).
- G010 runs accept `docker run -d --name NAME [--network lab] [-p 127.0.0.1:HOST:80] [--mount type=volume,src=notes,dst=/data] busybox:1.37.0 httpd -f -p 80`. Each supported option may appear once after the name. Only 8080 and 8081 are supported host ports. `probe host PORT` checks the modeled loopback publication of a running fixture. Configuration persists across stop, active reservations are released, and start rejects an occupied port. Run validates before emitting any effects. Real Docker can fail during start after creation. See [Docker port publishing](https://docs.docker.com/engine/network/port-publishing/), [Docker run](https://docs.docker.com/reference/cli/docker/container/run/) and [BusyBox httpd](https://busybox.net/downloads/BusyBox.html#httpd).
- `docker volume create notes`, `docker volume ls` and `docker volume rm notes` manage one named volume. The simulator requires creating the volume explicitly before a mount, while real Docker can create it from the run options. The lesson-only `note write NAME TEXT` and `note read NAME` act on the same virtual note at `/data/note.txt` through running containers that mount the volume. Text is bounded at 120 Unicode code points. Stop or rm retains volume data. Removal fails while a container still references the volume, including after stop. Reset discards the whole virtual session. See [Docker volumes](https://docs.docker.com/engine/storage/volumes/) and [volume rm](https://docs.docker.com/reference/cli/docker/volume/rm/).
- Retain the G009 limits on images, containers, names and lifetime creations. The two modeled bridges, two configured port numbers and one volume keep work and state bounded. Read-only and invalid actions preserve state. Changes emit ordered event facts.

## Validation commands

- `pnpm --filter @devvisual/web test src/workspace/docker-lifecycle`
- `pnpm exec playwright test tests/e2e/docker-resources.spec.ts tests/e2e/docker-simulator.spec.ts`
- `pnpm verify`

## Measurable acceptance criteria

- Test default bridge versus user-defined name resolution, attachment and restart, active port contention, stop releasing the binding, and restart rechecking it.
- Test mount denial for missing volumes, a writer and replacement reader, shared volume data, guarded removal, bounded data, and rejection of outside addresses, names and mount modes.
- Test deterministic replay of network, port and storage state, preserving earlier snapshots and G009 command scope.
- Chromium demonstrates both scenarios in the lesson, including keyboard playback and 320 px reduced motion. G009 remains green. Independent review and both remote workflows are required before and after integration.

## Final evidence and remaining risks

- The test-first unit run had nine expected failures before the resource commands existed. Both browser scenarios failed on the missing lesson link. Focused verification later passed the 28 Docker unit tests and three Docker Chromium cases. Type checking caught a widened network name in a frozen array. The reducer now preserves the literal network union.
- Independent review confirmed the Docker semantics, pure state and G009 lesson isolation. It identified a storage browser assertion that could pass without proving removal of the writer. The updated case asserts the unmounted volume and then an exact reader-only reference. Follow-up review confirmed closure.
- Pinned `pnpm verify` exited 0 on Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4. The worktree SHA-256 before this evidence update was `e6e149cc3c76656d9341bd9de4978042d391a9c80b554db0d99b9eeee7a1b704`. Formatting, lint, type, lockfile, whitespace, and production build checks passed, along with 43 simulation-core, 91 web (14 G010 domain), 2 API, 14 Chromium, and 3 verifier tests. The existing Starlette test-client warning remains.
- Chromium verified keyboard replay and reduced motion at 320 CSS pixels, and the resource tables were visually inspected at 320 and 1,440 pixels. Direct screen-reader speech remains unverified.
- Proposed batches are `docs(engineering): record g009 integration evidence` with `Goal: G009` (one file) and `feat(docker): teach networking and volume persistence` with `Goal: G010` (ten files). Both passed the local commit message check. Exact paths, messages and Git blob hashes are recorded in ignored `test-results/g010-prestage.json`.
- The exact approved paths and blob hashes passed staged checks and were committed using the configured hook as `beac3fe` and `08a504f`. [PR #9](https://github.com/TheAnh-05-UIT/devvisual/pull/9) passed [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46285152387) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46285152417). Rebase preserved the two commit trees and messages in `ab29bfe` and `d6da55d`. [Application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46285419383) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46285419398) passed on main at `d6da55d025096c7f6665d2b26f8ff25935a2c07c`.
