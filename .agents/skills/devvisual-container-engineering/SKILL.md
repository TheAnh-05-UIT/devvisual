---
name: devvisual-container-engineering
description: Design and review Dockerfiles and Compose topologies for DevVisual development and artifact delivery.
---

# DevVisual container engineering

1. Review Docker and Compose features against official documentation for the supported versions. Identify build contexts, lockfiles, target stages, runtime dependencies, ports, networks, and persistent volumes.
2. Pin deliberate build and runtime inputs. Use multi-stage builds where needed, exclude sensitive files from build contexts, run as a non-root identity, and keep build-time secrets out of images and log output.
3. Require explicit local and production profiles. Limit host port bindings, volumes, capabilities, and network reachability. Use readiness checks for dependencies and give clients retry, timeout, and shutdown behavior. Keep example credentials and debugger ports confined to their intended development scope.
4. Prefer quiet configuration validation and read-only artifact or manifest inspection. Verify tests against isolated project-owned resources with explicit authorization. Preserve persistent data, keep production credentials out of fixtures, and document health, observability, backup, and rollback behavior.
