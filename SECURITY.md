# Security policy

## Reporting

Report potential vulnerabilities privately to the maintainers through the repository hosting provider's security advisory mechanism. Do not include credentials, user data, or exploit payloads in a public issue. No dedicated security response contact or SLA is configured yet.

## Current security boundary

Learner commands and configuration files are data. Registered handlers in the browser simulate them in memory. Nothing passes them to a shell, a container runtime, the file system or the network. The core limits input, events and output, and trusts handlers to bound their own work. See the [simulation engine architecture](docs/architecture/simulation-engine.md). Never expose the host Docker socket or put secrets in images or commits.

A file leaves the browser only when the learner confirms sharing. Before that, the page lists lines that look like passwords, tokens or keys. This check is a hint and misses secrets that look like ordinary text.

The API stores shared text without parsing or running it:

- A link holds a random 128-bit ID and is the only access control. Whoever has the link can read the file until it expires, after at most 30 days. There is no early deletion.
- Reads refuse expired rows. The rows are deleted the next time someone creates a link, so they can stay in the database longer when nobody shares anything, and in backups.
- Logs hold the method, route template, status and duration. They hold no content, share IDs or client addresses. Keep the uvicorn access log off.
- Rate limits use keyed hashes of client addresses. Counters are deleted after about two hours, also when someone creates a link.
- Another proxy in front of the API can log full paths with share IDs. Configure it not to.

Compose binds published ports to loopback, keeps the database on an internal network, and runs web and API as non-root users with read-only file systems and no capabilities. The database password in `.env.example` is for local use only.

## Dependency and release handling

Use reviewed lockfiles, least-privilege CI permissions and source-controlled workflow definitions. Review dependency and container changes before merging. Reconcile vulnerabilities against reachable code and supported versions. No automated update bot or secret scanner is configured by this foundation.

Report affected code, conditions, impact and supporting evidence to maintainers. Production credentials and private system details belong only in authorized private channels.
