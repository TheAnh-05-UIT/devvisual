# G009 — Docker Simulator

Status: Completed. G009 is integrated into green `main` at `f04c22a`.

## Objective

Teach the difference between a downloaded image and the containers created from it. Show image availability and container lifecycle in a Vietnamese exercise, with deterministic playback of image acquisition, creation, start, stop, and removal.

## Scope and non-goals

Use one fixed Docker Official Image reference, `busybox:1.37.0`, and one command fixture, `sleep 600`. Support `docker pull IMAGE`, `docker image ls`, `docker run -d --name NAME IMAGE sleep 600`, `docker ps` and `docker ps -a`, `docker stop NAME`, `docker start NAME`, `docker rm NAME`, and `docker image rm IMAGE`. Accept the documented forms in that argument order. Defer real timers, direct image and filesystem operations, layers, builds, arbitrary commands and options, Compose, networking, and storage.

## Current repository context

G008 is integrated with application and governance checks green. The learning workspace already handles immutable state and event playback. Extend it with a separate pure Docker domain and a native table view, with an entry from the landing page.

## Relevant skills and architecture constraints

Use the DevVisual container, simulator, technical content, security, visualization, and Git skills, plus TDD and React guidance. All actions operate on readonly in-memory snapshots. There is no backend, network, Docker socket, daemon, process, or host filesystem access in the simulator.

## Implementation milestones

1. Add unit and Chromium tests for image access, lifecycle, limits, and replay before implementing the handlers or route.
2. Add deterministic image and container transitions and terminal output. Verify invalid operations leave state unchanged.
3. Add the Vietnamese lesson, accessible state tables, and event captions.
4. Close independent review findings, pass pinned verification, and prepare exact integration batches.

## Progress checklist

- [x] Verify green main and create the G009 branch.
- [x] Define the Docker Engine 29 command subset and fixed fixture.
- [x] Observe failing tests before implementation.
- [x] Pass unit and browser checks.
- [x] Complete independent review and pinned verification.
- [x] Integrate and verify PR and post-merge CI.

## Discoveries and blockers

Direct screen-reader speech verification remains outstanding. Use native tables and test keyboard playback and reduced motion in Chromium.

## Decision log

- A fresh lesson has no images and no containers. Pull adds the single pinned fixture to the virtual cache. Repeated pulls keep the same image. `docker image ls` lists that cache. No registry request or layer download occurs. See [Docker pull](https://docs.docker.com/reference/cli/docker/image/pull/), [image ls](https://docs.docker.com/reference/cli/docker/image/ls/), and the [official BusyBox image manifest](https://github.com/docker-library/official-images/blob/master/library/busybox).
- Detached run acquires a missing image, then emits separate container creation and start events. Those stages are visible in playback. The terminal prints a synthetic ID. The supported `sleep 600` fixture has no running clock in the lesson, so expiration and signal delivery are outside the model. See [Docker run](https://docs.docker.com/reference/cli/docker/container/run/) and [BusyBox sleep](https://busybox.net/downloads/BusyBox.html#sleep).
- `ps` lists only running instances. `ps -a` includes stopped instances. `stop` keeps the container entry, and `start` starts the same container with its configured command again. `rm` removes a stopped instance and keeps its image. Image removal without force is rejected while any instance references its sole tag. See [Docker ps](https://docs.docker.com/reference/cli/docker/container/ls/), [stop](https://docs.docker.com/reference/cli/docker/container/stop/), [start](https://docs.docker.com/reference/cli/docker/container/start/), [container rm](https://docs.docker.com/reference/cli/docker/container/rm/), and the Moby source for [containerd image deletion](https://github.com/moby/moby/blob/master/daemon/containerd/image_delete.go) and [classic image deletion](https://github.com/moby/moby/blob/master/daemon/images/image_delete.go).
- Session bounds are one image, four retained containers across all states, 99 creations, and lowercase names matching `[a-z][a-z0-9-]{0,23}`. Reset starts at the first synthetic ID. Terminal listings show only the fields needed for the lesson. The model exposes no way to run arbitrary workloads or pass additional Docker flags.

## Validation commands

- `pnpm --filter @devvisual/web test src/workspace/docker-lifecycle/docker-lifecycle.test.ts`
- `pnpm exec playwright test tests/e2e/docker-simulator.spec.ts tests/e2e/landing.spec.ts`
- `pnpm verify`

## Measurable acceptance criteria

- Unit tests verify fixed-image acquisition, cached and uncached `run` event order, running-only and all-container views, and same-identity restart.
- Unit tests verify guarded image and container removal, invalid inputs, duplicate names, capacity, ID limits, and preservation of previous snapshots. Replaying event sequences reconstructs the same bounded state.
- Chromium reaches the lesson through the landing page, takes a detached container through stop, start, and removal, and replays creation using the existing keyboard controls at 320 CSS pixels with reduced motion. Existing lesson flows stay green.
- Focused independent review and pinned verification pass. Verify both required CI runs before and after integration.

## Final evidence and remaining risks

- The unit test first failed on the missing Docker module and Chromium failed on the missing Docker link. The focused suite passed all 14 domain tests and three browser checks after implementation. Type checking caught widening of the fixed image tag, corrected by preserving the readonly literal tuple.
- Independent review confirmed the bounded lifecycle and host isolation against the Docker and Moby sources. It found that a negative stopped-container assertion could pass on empty output. Follow-up confirmed the exact header-only assertion and the added containerd source reference.
- Pinned `pnpm verify` exited 0 with Node 22.23.5, pnpm 10.12.4, uv 0.11.8, and Python 3.14.4. The worktree SHA-256 before this evidence update was `f44da4f18f08ffbf1038cbfb1d05684cd414c0fc79c4093ceb539581d2a872c8`. Formatting, linting, types, lockfile checks, whitespace and production builds passed. Tests passed (43 simulation-core, 77 web including 14 Docker, 2 API, 12 Chromium, and 3 verifier). The existing Starlette test-client deprecation warning remains.
- Chromium verified keyboard replay of the created state at 320 CSS pixels with reduced motion. Visual inspection covered two containers sharing one image at 320 and 1,440 pixels. Direct screen-reader speech remains unverified.
- Proposed batches are `docs(engineering): record g008 integration evidence` with `Goal: G008` (one file) and `feat(docker): teach the simulated container lifecycle` with `Goal: G009` (ten files). Both passed the local commit message check. Exact paths, messages and Git blob hashes are recorded in ignored `test-results/g009-prestage.json`.
- The approved paths and blob hashes were committed as `ee488d8` and `901cc0d` using the configured Git hook. [PR #8](https://github.com/TheAnh-05-UIT/devvisual/pull/8) passed [application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46246099904) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46246099866). Rebase preserved both commit trees and messages. [Application CI](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46246427120) and [commit governance](https://github.com/TheAnh-05-UIT/devvisual/actions/runs/46246427105) passed on main at `f04c22a9b1a98f31b741d36739cbee4485e39add`.
