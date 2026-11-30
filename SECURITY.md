# Security policy

## Reporting

Report potential vulnerabilities privately to the maintainers through the repository hosting provider's security advisory mechanism. Do not include credentials, user data, or exploit payloads in a public issue. No dedicated security response contact or SLA is configured yet.

## Current security boundary

DevVisual provides a learning-path landing page, a browser learning workspace, a same-origin development proxy, and a minimal health endpoint. The Linux, Git, Docker, and networking lessons pass learner command text to registered in-memory simulation handlers. Their fixtures and state live in the browser. Learner input has no route to host files, processes, repositories, the Docker daemon, or the network.

Treat simulated commands as input data. Keep them out of host shells, `eval` and privileged execution environments. The core trusts registered handlers to avoid external side effects, preserve previous state, and bound their payload construction, object key counts, and synchronous computation. The serialized event byte quota limits validation and publication. Payload construction and property enumeration can allocate memory before the quota is enforced. See the [simulation engine architecture](docs/architecture/simulation-engine.md). Do not expose the host Docker socket, add secrets to images or commits, or configure production credentials in this foundation.

The API is bound to loopback in development and returns only service status. CORS is disabled because web requests use the same-origin Vite proxy. Container policies restrict runtime privileges, network paths, resources, and writable filesystems.

## Dependency and release handling

Use reviewed lockfiles, least-privilege CI permissions and source-controlled workflow definitions. Review dependency and container changes before merging. Reconcile vulnerabilities against reachable code and supported versions. No automated update bot or secret scanner is configured by this foundation.

Report affected code, conditions, impact and supporting evidence to maintainers. Production credentials and private system details belong only in authorized private channels.
