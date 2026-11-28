# Security policy

## Reporting

Report potential vulnerabilities privately to the maintainers through the repository hosting provider's security advisory mechanism. Do not include credentials, user data, or exploit payloads in a public issue. No dedicated security response contact or SLA is configured yet.

## Current security boundary

DevVisual currently provides a static learning-path landing page, a same-origin development proxy, a minimal health endpoint and TypeScript simulation contracts. The platform currently has no user accounts, persistence, command execution, simulation engine, or external services.

Simulated commands are future input data. They must never reach a host shell, `eval`, or privileged execution environment. A real-execution sandbox is not included. Do not expose the host Docker socket, add secrets to images or commits, or configure production credentials in this foundation.

The API is bound to loopback in development and returns only service status. CORS is disabled because web requests use the same-origin Vite proxy. Container policies restrict runtime privileges, network paths, resources, and writable filesystems.

## Dependency and release handling

Use reviewed lockfiles, least-privilege CI permissions and source-controlled workflow definitions. Review dependency and container changes before merging. Reconcile vulnerabilities against reachable code and supported versions. No automated update bot or secret scanner is configured by this foundation.

Report affected code, conditions, impact and supporting evidence to maintainers. Production credentials and private system details belong only in authorized private channels.
