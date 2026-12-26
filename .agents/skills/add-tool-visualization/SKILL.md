---
name: add-tool-visualization
description: Add a new tool (Kubernetes, Terraform, a load balancer...) or a new lab to DevVisual, from state model to diagram, lesson, sources and tests. Use when creating or extending a folder in apps/web/src/tools.
---

# Add a tool visualization

A tool is one folder in `apps/web/src/tools/<tool>`. It registers itself. If you need to edit `visualization/` or `workspace/` to mention your tool, the design is wrong. Extend the scene contract instead, for every tool.

`tools/compose` is the most complete example. `tools/network` is the smallest one with a real protocol. Read one before you start.

## 1. Choose the behavior

Write down the one question the learner should be able to answer, for example "what happens to `api` when `db` dies?". Then read the official documentation for that behavior and keep the links. Write the list of things you will not model now, because it becomes `lesson.limits`.

## 2. State and events

Files: `<tool>-state.ts`, `<tool>-commands.ts`.

- State is a plain frozen object. Keep only facts. Compute consequences such as "`api` lost its database" with a function, like `impacts()` in Compose.
- `apply<Tool>Event(state, event)` is the only place that changes state. A command builds events and folds them through it, so replay and execution cannot differ.
- One event is one visible step. Emit them in the order the real tool works. Name them `<tool>.<thing>.<past-tense>`, lowercase, no underscores or hyphens.
- For a tool without a configuration file, `visualization/tool-kit.ts` has what you need: `recorder` folds events, `createRunner` maps command names, `columns` prints tables.
- Error codes start with `<tool>.`. The message begins with the exact text of the real tool, then explains it in Vietnamese and says what to do next.
- Copy output, defaults and rounding from the documentation, or from the real tool in a temporary container. Do not write them from memory.
- Actions that the real tool does not have (`probe`, `health fail`) are allowed. Name them in `lesson.limits`.
- The engine rejects more than 128 events per command. Set input limits so that the largest input stays below it, and test that.
- Learner names become object keys. Reject names such as `constructor`.

## 3. Reading a configuration file

Skip this step if the tool only takes commands. Compose keeps three layers: `compose-yaml.ts` (positions, aliases, variables), `parse-compose.ts` (rules) and `compose-model.ts` (types).

- Every diagnostic has a line, a message and, for errors, a fix.
- Three severities: `error` blocks the run, `warning` does not, `ignored` names valid syntax that the simulator leaves out. An unknown key is an error with a suggestion. Never drop a key silently.
- Do not put values of ignored keys in messages. They may hold secrets.
- Add a `Setup` component to the lab. It calls `load(state, commands)`.

## 4. Scene

File: `<tool>-scene.ts`, one pure function from a `Moment` to a `Scene`.

- Pick a layout: `lanes` (stages from left to right, or a graph with fixed rows), `tree` (containment), `bus` (things that plug into shared networks).
- `groups` puts a frame around nodes, such as the pods of a node. `cardWidth` makes room for long statuses. `keepRows` keeps rows aligned across lanes.
- Keep `lanes` in reading order from left to right, so that arrows match the narration.
- Draw an edge only if the state has that relation. Give every edge a `description`, because it is the text equivalent.
- A flow lists node ids. If two neighbors have no edge, the packet stops halfway, so blocked traffic needs no special drawing.
- Events drive flows. For a command that changed nothing, use `readOnlyCommand(moment)` to show what it tried.
- `narration` says what happened and why, in one or two sentences. `explanation` of a node must be true at the selected step, not in general.
- Offer `actions` on nodes for the commands worth trying there.
- If something disappears in a step, keep it for that step with tone `off`, as the filesystem and Docker scenes do.

## 5. State view and lesson

- The state view is a table with a caption. It repeats the facts as text.
- `lesson` follows the order problem, observe, try, explain, check. The problem is a situation the learner has met, not a definition.
- `limits` says where the simulation differs from the real tool. `sources` links to official documentation or an RFC.

Register everything in `index.ts` with `defineTool` and `defineLab`.

A lab needs at least one failure that people meet at work, and a way to find and fix it with commands.

## 6. Article

Write `apps/web/src/learning/articles/<slug>.md`, 900 to 1,400 words, and list it in `article-catalog.ts` and in a course outline. The order is: a concrete problem, what people tried, where the tool came from, how the idea works, what new problems it brings and when not to use it, what to break in the lab. Diagrams are `demo` blocks that run the lab (see [ADR 0008](../../../docs/adr/0008-articles-and-live-scenes.md)). Link every date, name and number to the page where you checked it. Leave it out if you cannot check it.

## 7. Tests

- State and commands: the order of events, the final state, replay equal to `nextState`, refused commands that leave the state alone, the largest input.
- Parser: a table of mistakes with the expected line, and a loop over truncated input that must not throw.
- `lab-session.test.tsx` already checks each registered lab: scene ids, edges, flows, quiz and sources for all `examples`. Make the examples cover the interesting cases.
- `example-stories.test.ts` presses the examples from left to right. They must break something, show the effect, repair it and end in a healthy state, in 20 commands or fewer. Add the results that matter.
- `lab-scenarios.spec.ts` runs the main story and the failure of each lab. Add yours.
- One Playwright test for the main story, and one at 320px with reduced motion that checks for horizontal overflow.

Run `pnpm check` and `pnpm test:e2e`.

## 8. Look at it

Take screenshots at 1250x590, 1440px and 390px in light and dark, in the middle of a run and after a failure. Check that labels are not hidden under cards, that the text fits, and that the diagram still explains the step without its sentence. Problems found this way in Compose: edge labels wider than the gap, and a packet covering the name of a network.
