# System overview

The repository is a pnpm workspace with a React and Vite web app, a TypeScript simulation core, and a separate FastAPI project managed by uv.

```text
Browser
  apps/web
    tools/<tool>     state, commands, scene and lessons of one tool
    visualization    scene contract, layouts, diagram, tool registry
    workspace        session, terminal, playback, lesson panel
    sharing          secret scan, share dialog, shared link page
    learning, ui     courses and page shell
        |
        +-- packages/simulation-core   parser, command runtime, events
        |
        +-- /api (sharing only) --> apps/api --> PostgreSQL
```

## How a command becomes a picture

1. The terminal, a node button or a configuration file produces a command line.
2. `simulation-core` parses it and calls the handler of the tool. The handler returns the next state and ordered events.
3. `lab-session.ts` turns each event into a frame by applying it to the previous state.
4. At the selected frame, the lab builds a `Scene` from state, previous state and event. `SceneDiagram` draws it, and `scene-text.ts` turns it into sentences.

[ADR 0006](../adr/0006-scene-frame-and-tool-modules.md) explains the scene contract. The [simulation engine](simulation-engine.md) page has the runtime API and limits.

## Dependency rules

- `packages/simulation-core` imports no React, browser, API or tool code.
- `visualization` and `workspace` never name a tool. A tool may import from `visualization` and `sharing`.
- Tool state, commands and parsers are plain TypeScript without React, so tests run without a browser.
- `apps/api` stores and returns text. It never parses, simulates or runs it. See [ADR 0007](../adr/0007-shared-scenarios.md).
- No package may introduce an import cycle.

The root package builds simulation-core before web, because the workspace link resolves to its `dist` files.

## Runtime

Docker Compose starts `db`, then `migrate` once, then `api`. `web` starts on its own, serves the static build and forwards `/api` to the API. Only `web` and `api` publish ports, on loopback. The database sits on an internal network.

In development, Vite forwards `/api` to `DEVVISUAL_API_ORIGIN`, by default `http://127.0.0.1:19000`. On a static host such as Vercel, the build variable `VITE_API_ORIGIN` points to the API and the API allows the web origin with CORS.

A production proxy, TLS, backups, monitoring and secret storage are not decided yet.
