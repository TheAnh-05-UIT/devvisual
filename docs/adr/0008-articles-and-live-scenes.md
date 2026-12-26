# ADR 0008 — Articles run lab scenes

- Status: Accepted
- Date: 2026-12-26
- The `demo` block and the length of an article are replaced by [ADR 0009](0009-stories-and-pictures.md)

## Context

A lab shows how a tool reacts, but not why the tool exists. A beginner needs that story first. A drawing made only for the story would drift from the simulator, and the learner would meet two pictures of the same thing.

At the same time the labs of routing, Kubernetes and Terraform need cards that belong together inside a frame, and a diagram that fits a 1250 by 590 window.

## Decision

- An article is a Markdown file in `apps/web/src/learning/articles`. It uses headings, paragraphs, links and inline code. `article-text.ts` reads exactly that subset and never produces HTML, so no Markdown library and no sanitizer are needed.
- A `demo` block names a lab and the commands to run. The page replays them through the lab's own `execute`, `project` and `scene`. There are no static pictures of a system.
- In a demo, `$` starts a command and `!` a command that must fail. A unit test runs every demo and compares, so a change in a simulator cannot silently break a story.
- `article-catalog.ts` holds titles and lab ids. The workspace asks it for the article of the current lab, so the shared frame still names no tool.
- A course may consist of articles and labs only. The catalog then says so instead of claiming a full course.
- The scene contract gains `groups` (frames around nodes), `cardWidth` and `keepRows`. The frame zooms out to 93.5% at most, never above 100% by itself, and scrolls beyond that. Only the button "Vừa khung" goes further: it shrinks a scene until all of it shows, and a second press returns to readable text.

## Alternatives

- A Markdown library: more syntax than the articles use, and one more dependency in the bundle.
- Articles as React components: harder to review as text.
- Screenshots or SVG files: they need no simulator, but nobody would notice when they become wrong.

## Consequences

Renaming a lab id or changing a command means updating the articles that use it; the tests name them. Dates and people in an article must link to the page they were checked against.
