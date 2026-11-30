# ADR 0005 — Keep curriculum separate from simulation sessions

Status — Accepted and integrated in G013. Decision owner — DevVisual maintainer.

## Context

The public landing page links directly to workspace lesson IDs. The workspace owns per-domain session state, dispatch, result presentation and replay, with a flat lesson list alongside the runner. V2 needs beginner-friendly courses and theory pages while preserving working deep links and simulation contracts. The product runs without an API connection for its lessons. New server-side tracking and real execution are outside the authorized scope.

## Decision

Add typed, static curriculum resources under `apps/web/src/learning/` when G014 begins. Catalog summaries identify a course, its audience, status, outcomes and ordered modules. A lesson has a stable ID and slug and uses a TypeScript discriminated union of theory, lab and knowledge-check content. Theory uses explicit paragraph, callout, code or diagram sections only as needed by the first course. A lab lesson references an existing registered workspace lesson ID. Task definitions may name predicates over state, ordered events or typed command outcomes, implemented by the relevant lab adapter. Evaluate predicates against fresh ordered submissions. Read-only commands can qualify through the submitted command, structured status or error code, and relevant state. Curriculum data carries descriptions and sources and never dispatches commands.

Expose course and lesson routes alongside `/workspace/:lessonId?`. When G015 needs guided workspace composition, adapt the existing session view to a resolved lab ID and explicit guidance content, then wrap it from the existing standalone and course routes. Keep terminal input, state views and playback with the existing simulator boundary. For guided practice, key each in-memory attempt by the stable course lesson and its referenced lab. Start from that fixture's initial state and reset only the current attempt. Lessons that reference the same lab keep independent histories. Standalone URLs retain their existing session identity and history, and their home return link keeps a valid practice destination. A configuration or invalid lab reference fails safely and gives the learner a return path.

```text
Catalog and course routes -> reviewed curriculum resources
Theory and knowledge checks -> curriculum sections and explicit feedback
Guided lesson and legacy route -> existing workspace adapter
Workspace adapter -> public simulation contracts and existing domain code
```

Load course bodies and the workspace by route. Keep the lightweight catalog independent of simulator code. Track only bounded task milestone flags within a guided attempt so progress within the attempt survives the existing replay history limit. Introduce local progress in G021 with stable authored IDs and an explicit schema version. Use only browser storage for compact completions and theme preferences. User-entered commands, simulator states, transcripts and identities stay out of persisted progress. Clear or recover invalid storage without affecting the ability to learn.

## Alternatives considered

- Keep the catalog and course narrative inside the current workspace file. This has few initial route changes, but the presentation would load practice code for readers and couple sequencing with simulator state.
- Adopt a CMS or server-managed course and progress API. This allows external editing and cross-device accounts, with additional serving, authentication and privacy obligations. The current scope needs reviewed version-controlled content and local-only progress.
- Build a separate guided runner. This allows a fully independent UI but risks divergent command, focus, history and replay behavior. The existing view boundaries already provide reusable terminal, playback and state surfaces.

## Consequences and verification

Implementation must validate stable identifiers, route and lab references, publication status, and navigation order. Fail when an available course links to missing content or an unregistered lab. Add tests for initial focus, previous/next links, historical deep links, empty states, storage exceptions and reset behavior. Verify with the existing simulator and browser tests plus scenario-first V2 assertions. G012 security and release gates remain independent of this ADR.
