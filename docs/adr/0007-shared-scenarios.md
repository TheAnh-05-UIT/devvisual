# ADR 0007 — Store shared scenarios in PostgreSQL behind a small API

Status: accepted.

## Context

A learner wants to show someone what happens to their Compose file. The file may be long and may hold secrets. The rest of the site must stay static and work without a server.

## Decision

- The API stores text: the file, up to 20 commands and an expiry of 1, 7 or 30 days. It never parses or runs them. The browser of the visitor rebuilds the session from the same parser and simulator.
- A link holds 128 random bits. Whoever has the link can read the scenario, so the ID is treated as a secret: no list route, no ID in logs, and the same answer for missing and expired links.
- The browser searches the text for secrets before sending and shows the lines. The learner must confirm again after each change. The server does not repeat the search. It would be too late, and a false match would block a valid file.
- Limits live in PostgreSQL, so they hold across processes and restarts. Client addresses are stored as keyed hashes that change every window.
- Request bodies are cut off at 160 KiB while they arrive. Validation errors name the field and the rule, never the value.
- Migrations run in their own container before the API starts. The API does not change the schema.
- Sharing failures answer 503. The web app shows a message and keeps working.

## Dependencies

- `sqlalchemy`: parameterized queries and a connection pool, with an option that keeps values out of error messages.
- `psycopg[binary]`: PostgreSQL driver with wheels for all our platforms.
- `alembic`: ordered schema migrations with a lock.
- `yaml` (web): the only common parser that keeps the position of every node, which diagnostics need.

## Alternatives

- Put the file in the URL: no server needed, but links reach many kilobytes, chat apps cut them, and they never expire.
- Redis for limits: one more service for a few writes per minute.
- Encrypt in the browser and keep the key in the URL fragment: the server could not read files at all. This is a good next step if sharing becomes popular. It is left out now because a lost fragment makes a link useless and support harder.

## Consequences

Learner text is now stored, so SECURITY.md covers retention. There is no way to delete a link before it expires. Behind another proxy, `FORWARDED_ALLOW_IPS` must be set correctly for the limits to work.
