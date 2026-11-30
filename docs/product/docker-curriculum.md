# Docker learning path blueprint

G016 reference for the V2 curriculum. Learner-facing prose and feedback ship in Vietnamese. Commands and official technology names keep their original spelling. The audience can read short commands and has no Docker installation requirement. Explain “process”, “file” and “port” in the relevant lessons, with optional Linux and networking practice links. The learner should be able to trace a container from an image, explain how a request reaches it, and recover data from a replaced container using an appropriate volume.

The real-system reference is Linux containers on Docker Engine 29, with default and user-defined bridge networking. Docker Desktop and non-Linux container modes need their own context. Existing exercises use a local deterministic model with `busybox:1.37.0` as a fixture. Instructor-reviewed conceptual examples explain build behavior and other features beyond the simulator. Learner commands stay in the browser simulation. [Existing Docker lab scope](../plans/active/docker-simulator.md), [Docker Engine](https://docs.docker.com/engine/), [What is a container?](https://docs.docker.com/learn/content/what-is-a-container/).

## Module 1 — From deployment problems to containers

### 1. Why Docker emerged

**Objective** — Explain why reproducing an environment can be difficult and identify two problems solved by a consistent image.

Begin with the same small web service starting on a developer laptop and failing on another machine with a different dependency version. Introduce package versions, runtime configuration and packaging. Place Docker's 2013 public introduction in the history of Linux process isolation. Explain how an image can move application files and dependencies between compatible environments. The image does not make the host kernel, architecture, secrets, persistent data or exposed network identical. End with a prediction exercise identifying which part of a deployment failure the image could resolve. [Docker's account of its introduction](https://www.docker.com/blog/docker-11-year-anniversary/), [Docker's container model](https://docs.docker.com/learn/content/what-is-a-container/).

### 2. Virtual machines, processes and isolation

**Objective** — Distinguish a VM's guest kernel from isolated processes sharing a kernel in a Linux-engine setup.

Compare two diagrams with labels for application process, filesystem view, kernel and host. Explain namespaces and resource limits at a beginner level. Teach the isolation tradeoff and the requirement to configure privileges, mounts and published ports deliberately. Explain that Linux containers on Docker Desktop can run inside a Linux VM on a non-Linux host. The conceptual check asks which layer a container still shares, then explains why fast startup is compatible with separate filesystem and process views. [Docker container concepts](https://docs.docker.com/learn/content/what-is-a-container/), [Docker Engine security](https://docs.docker.com/engine/security/).

## Module 2 — Docker architecture and image creation

### 3. Client, daemon and registry

**Objective** — Put client, daemon, registry and local image storage in the correct order for a pull and run.

Let the learner select a role in a keyboard-operable diagram. The CLI sends requests to a daemon, the daemon manages images and containers, and a registry stores and distributes images. Trace a missing local image and a second run using the locally available image. Label the real Engine API edge and distinguish it from the diagram's model. In DevVisual, “pull” adds a known fixture and emits an event. The browser makes no registry connection. Ask which component would supply an image in a real pull and which component creates the container. [Docker Engine](https://docs.docker.com/engine/), [Registry publishing](https://docs.docker.com/learn/content/share-your-image-on-docker-hub/).

### 4. Images, layers and Dockerfiles

**Objective** — Explain the relationship between a Dockerfile, build context, image layers and a writable container layer.

Walk through `FROM`, `COPY` and `CMD` using a tiny Dockerfile and an adjacent description of the build context. Teach that filesystem-changing instructions can contribute a layer, whereas startup metadata sets defaults for running from the resulting image. Use a diagram to explain inherited read-only image layers and the writable layer of an individual container. Use an inspectable worked example to show a change to a copied file invalidating a dependent build cache entry. Label Dockerfile parsing, builds and cache behavior as theory and keep all snippets out of the lab interpreter. Discuss version tags and immutable digest references without giving the model access to a registry. [Dockerfile reference](https://docs.docker.com/reference/dockerfile/), [Docker build cache](https://docs.docker.com/build/cache/), [Docker storage drivers](https://docs.docker.com/engine/storage/drivers/).

## Module 3 — Guided practice

### 5. Container lifecycle

**Objective** — Distinguish image acquisition, container creation, start, stop and removal using records from the existing lifecycle lab.

- Start with an empty modeled state. Use `docker pull busybox:1.37.0` and `docker image ls`. Inspect the image row before any container exists.
- Use `docker run -d --name demo busybox:1.37.0 sleep 600`. Step back once and compare `Đã tạo` with `Đang chạy`; return to the live view before checking progress. The fixture models the selected sequence and does not start a process or count elapsed `sleep` time.
- Stop `demo`. Compare `docker ps` and `docker ps -a`. Start it again and observe the same container ID. Stop and remove it. Completion requires observed create/start/stop/restart/remove behavior in task order and an image still in the local state. A wrong command or timeline jump alone yields no credit.

The working exercise is `/workspace/docker-lifecycle`. The published lesson should link the lifecycle lab after the preceding theory. [Lifecycle lesson and constraints](../plans/active/docker-simulator.md), [Docker container run](https://docs.docker.com/reference/cli/docker/container/run/).

### 6. Container networking and published ports

**Objective** — Explain why a name lookup between containers and a published host port answer different connectivity questions.

Start a fresh resources lab. Create `lab` and run `docker run -d --name web --network lab -p 127.0.0.1:8080:80 busybox:1.37.0 httpd -f -p 80`. Run `docker run -d --name client busybox:1.37.0 httpd -f -p 80` to create a client on the default bridge. Ask the learner to predict a name-based check, observe the modeled failure, join `client` to `lab` with `docker network connect lab client` and verify both modeled container and host paths. `probe container client web` and `probe host 8080` are DevVisual helpers and send no packets. Completion requires the same container probe to return `name_unreachable` and then succeed, a successful host probe, and state showing both members and the intended loopback mapping. Explain that a real service published on a host address depends on platform and networking configuration. [Resources lesson](../plans/active/container-networking-storage.md), [Docker networking](https://docs.docker.com/engine/network/), [Port publishing](https://docs.docker.com/engine/network/port-publishing/).

### 7. Volumes and persistence

**Objective** — Show which state persists when a container is replaced and which lease or mount relationship ends with it.

Use a fresh resources session. Create `notes` with `docker volume create notes`. Attach it using `docker run -d --name writer --mount type=volume,src=notes,dst=/data busybox:1.37.0 httpd -f -p 80`. Use `note write writer "Dữ liệu giữ lại"`, stop and remove `writer`, then mount the same volume using `docker run -d --name reader --mount type=volume,src=notes,dst=/data busybox:1.37.0 httpd -f -p 80`. Completion requires a successful `note read reader`, the expected stored note, an absent `writer` and a running `reader` mounted to `notes`. `note` is a DevVisual helper. The simulator requires explicit named-volume creation and models a single note. Real volume creation and file contents have broader behavior. Clarify bind mounts and container writable layers as separate storage choices. [Resources lesson](../plans/active/container-networking-storage.md), [Docker volumes](https://docs.docker.com/engine/storage/volumes/).

## Module 4 — Apply and troubleshoot

### 8. Diagnose a small service

**Objective** — Use observable evidence to explain a connectivity or persistence problem and recommend a first troubleshooting action.

Present two independent scenarios using existing fixtures. A container name is unreachable while the host route still works, and a note must survive container replacement. Ask for a prediction before opening the corresponding lab, then prompt the learner to compare both the terminal observation and state. Feedback distinguishes stopped from removed containers and explains why sharing a network or a named volume matters. The knowledge check requires an answer and an explanation before offering the retry. Finish with a summary and engineering uses such as repeatable CI jobs and packaging development services. Discuss operational costs, image updates, isolation limits, and backup or storage requirements. Point to Linux permissions and networking as next topics once structured paths exist. [Docker networking](https://docs.docker.com/engine/network/), [Docker volumes](https://docs.docker.com/engine/storage/volumes/), [Docker Engine security](https://docs.docker.com/engine/security/).

## Authoring and technical acceptance

- Define one observable outcome, prerequisites, a worked example, one short check with rationale, and a previous/next destination for each lesson. Use a Vietnamese term at first introduction with an English technical term where it helps the learner connect to tool output.
- Keep explanatory commands and diagrams distinct from commands supported in each specific fixture. Exercise a success case and a meaningful mismatch for each guided lab. For a challenge, record the exact start state, task conditions, supported recovery and the events, state or structured command outcomes used for completion.
- Review the source link, platform, Docker version context and the tested simulation limitation before publishing. Verify commands against the existing E2E fixtures and domain tests, with no new command handler required for the course. Complete the course from the catalog through the assessment on desktop and mobile with a keyboard pass. Keep release security and operational acceptance separate.
