# ADR 0009 — Labs open on a story drawn from the simulator

- Status: Accepted
- Date: 2026-12-26
- Extends [ADR 0006](0006-scene-frame-and-tool-modules.md) and [ADR 0008](0008-articles-and-live-scenes.md)

## Context

Every lab showed the same white cards with arrows, more than ten example commands and no hint of where to begin. Readers had to read the cards to learn what had happened. A hand-made prototype about PostgreSQL was much clearer: orders are yellow slips that travel, a dead machine goes dark, and one button leads on. The prototype holds its data in the page, so it would be wrong as soon as the simulator changes.

## Decision

- A lab may have a `story`: a question, three to five scenes and a `Picture`. A scene is a list of commands. `playStory` runs them through the lab's own `execute` and `project` and stops at the events that the steps name. A step that names a missing event is an error, which the unit tests catch.
- A `Picture` is a pure React component that draws one `Moment` as SVG, in a wide and a tall shape. It reads simulator state only. `picture-kit.tsx` holds the shared shapes. `Mover` animates a thing from its last place to the new one along a route. The first drawing is still: things travel only after the reader has pressed something.
- The story is the default. `?mode=practice` opens the terminal, playback, state and lesson. Both modes use the same picture.
- `scene` stays. It supplies the text equivalent, the explanations and the commands of each part. In practice a `Spot` turns a part of the picture into a button with the name and status of its scene node.
- `fits` tells the frame when a state is too large for the picture, for example a file tree with many entries. The frame then draws the scene with cards.
- Compose practice always uses the cards. A learner can paste a file with up to 16 services, and the cards lay out any such graph. Its story uses the picture with three fixed services.
- Where a story needed behaviour that a simulator lacked, the simulator gained it, with tests and sources: a refused TCP port (`network-request`), a note in the writable layer of a container (`docker-resources`), a service that exits when its dependency is not ready (`docker-compose`) and the KILL signal (`linux-processes`).
- Articles reuse the stories. A `scene` block names a lab and the numbers of its scenes, a `guess` block asks before it tells, and a heading "Đọc thêm: " folds away details. This replaces the `demo` block of ADR 0008. An article has 450 to 650 words, and unit tests check its length, the length of its paragraphs and the distance between two pictures.
- `story.cover` names the telling moment of a lab and a part of the wide picture. The home page and the lists of labs, articles and courses draw it from the simulator, next to the question of the lab. The name of the tool comes second.
- The two warm-up labs have no story. The list of labs links to them from its short introduction instead of showing them as questions.
- Each family of topics has one ground colour. Yellow is data and red is failure, everywhere.

## Alternatives

- One generic renderer with better cards: this is what readers found dry. A lock, a drawer and a stamped card need their own shapes.
- An animation library: `Element.animate` moves things along a route already.
- Scripted scenes, as in the prototype: they drift from the simulator without anyone noticing.

## Consequences

A lab now needs a picture next to its scene, so a new tool costs more work. `stories.test.tsx` draws every step in both shapes, checks the size of the text and the outcome of each story, and fails for a story without a check. Changing the order of the scenes of a lab means updating the articles that number them.
