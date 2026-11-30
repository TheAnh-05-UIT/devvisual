# DevVisual V2 learning experience

G013 proposal for a Vietnamese technical learning platform. The first audience is someone who can read a short command and is still building a mental model of systems. The shortest guided path is to understand one concept, predict an outcome, try the simulation, and explain what happened. Docker is the first complete course. Existing Linux, Git, Docker and networking labs remain available as practice throughout the transition.

## Baseline audit

The running baseline was the G012 web artifact for main `f7a6727`. Chromium `159.0.8154.6` exercised the Vietnamese landing page, the “Bắt đầu học Docker” link, a supported image pull and container creation, a rejected unsupported run variant, and keyboard playback. The captured desktop, tablet and mobile screenshots and DOM measurements are in `playwright-report/g013-baseline/` in the local workspace. Screenshots cover both routes at 1440, 768 and 390 CSS px. Measurements also cover 320px. The practice ran entirely in the browser with no observed third-party requests.

| Finding                                             | Observed evidence                                                                                                                                                                                                                                                                 | Design response                                                                                                                                                                                                                 |
| --------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| The first lesson lacks course context               | The Docker card routes directly to `/workspace/docker-lifecycle`. The first learning surface is the command terminal. The guide provides steps in a separate panel.                                                                                                               | Give the main journey a catalog, overview and theory lesson. Label the direct legacy route as an intentional practice shortcut.                                                                                                 |
| The landing page favors introduction over discovery | The headline is 60px at 1440px and the course area begins at y=600. At 390px the course area begins at y=829 in an 844px viewport. The desktop illustrated process and metadata occupy much of the opening view.                                                                  | Compress the heading and introduction. Bring the available entry points into the first viewport and move future topics to a quieter roadmap section.                                                                            |
| Mobile navigation displaces the lab                 | The full lesson list uses 471px at width 390 and 575px at width 320. At width 390 the heading starts at y=585, the terminal at y=692 and the guide at y=1714. At 320 the terminal starts below the first viewport.                                                                | Lead with title, objective and current task. Collapse the full outline on smaller screens. Keep the terminal and active task easy to return to.                                                                                 |
| Desktop has useful adjacency and long guidance      | At 1440px the terminal and state start together at y=283 and playback begins at y=695. The 245px guide is 1072px tall, so reading a late step takes the learner away from the input.                                                                                              | Keep the three active surfaces together, shorten the active step, and give long transcript and instruction content their own bounded scrolling at wide widths.                                                                  |
| Status and typography need functional emphasis      | The landing shows four practice topics and six planned topics in the same dense grid. The system font rendered Vietnamese accents on Windows at every tested width. Fine labels and tiny CTA copy are visually subordinate. The root stayed light under emulated dark preference. | Separate available practice from planned courses using plain text and meaningful links. Adopt shared semantic tokens and a usable reading scale. Verify both themes and system font fallbacks.                                  |
| Core accessibility behavior is worth retaining      | The document uses `lang=vi`. Skip navigation received Tab focus, the terminal input exposed its Vietnamese name, and timeline status changed on keyboard activation. The two tested routes had no horizontal document overflow at 320, 390, 768 or 1440 CSS px.                   | Preserve those interactions during migration, and test new routes for narrow reflow, visible focus, status announcements and reduced motion. This baseline covers browser semantics. G012 still has an open direct speech gate. |

The references inform structure and teaching sequence. Docker Learn separates mental models, guided practice and next steps. Microsoft Learn shows how an overview, modules, units and knowledge checks fit together. MDN Curriculum sets outcome-oriented expectations and a readable scope. DevVisual retains its own visual language, original Vietnamese copy and bounded simulator. [Docker Learn](https://docs.docker.com/learn/paths/get-started-with-docker-containers/), [Microsoft Learn content types](https://learn.microsoft.com/training/support/learn-content-types), [MDN Curriculum](https://developer.mozilla.org/en-US/curriculum/).

## Information architecture

```mermaid
flowchart TD
  home[Home] --> catalog[Course catalog]
  catalog --> overview[Course overview and module outline]
  overview --> theory[Theory and architecture]
  theory --> practice[Guided simulator lab]
  practice --> check[Knowledge check and troubleshooting]
  check --> next[Summary and next lesson]
  home --> labs[Practice shortcut]
  labs --> legacy[Existing standalone lab]
```

| Surface             | Proposed route                             | What the learner sees                                                                                                                                                                     |
| ------------------- | ------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Home                | `/`                                        | A short Vietnamese value proposition, a primary link to “Khám phá khóa học”, and a secondary “Phòng thực hành”. Feature the first learnable path. Keep future topics on the roadmap.      |
| Catalog             | `/courses`                                 | Course title, one concrete learning outcome, and honest availability. Sort learnable courses before previews and plans. Start with a simple list or responsive grid.                      |
| Course overview     | `/courses/:courseSlug`                     | Audience, prerequisites, outcomes, module sequence, available exercises and an explicit first learning action. Return from a lesson to the same course.                                   |
| Lesson              | `/courses/:courseSlug/lessons/:lessonSlug` | Visible sequence position, objective, prerequisites when relevant, content and semantic previous/next links. A lab lesson owns the guided layout and links to its conceptual explanation. |
| Standalone practice | `/workspace/:lessonId?`                    | The existing simulator, including optional counter onboarding. Existing deep links, history and session behavior remain part of the contract.                                             |

Use three explicit availability states. “Có khóa học” requires a complete reviewed reference path with working links and evidence. “Có bài mô phỏng” means a working standalone lab or a preview-backed overview exists. “Dự kiến” is roadmap content without a start action. Existing available labs keep their routes when the course feature is introduced. A missing course or lesson offers a return to the catalog and a missing guided lab surfaces a course-level recovery link. Loading uses a short status message and stable heading location. Prev/next follow the declared order. The course outline highlights the current lesson without forcing a scroll reset on every re-render.

## Visual system

Use warm neutral surfaces with forest-green brand accents, one focus color and functional text. Avoid decoration that pushes learning entry points out of view. Keep body text at 1rem with about 1.6 line height and a reading measure of about 65 characters. Use 0.875rem as the minimum for captions, commands and metadata people need to read. Use the existing system sans stack for Vietnamese and the existing monospace stack for commands. Headings should be compact. Target a home H1 of 1.875–2.75rem, course and lesson headings of 1.625–2.25rem, and informative section headings around 1.25–1.5rem. Do not rely on all caps or letterspacing for hierarchy. Verify full Vietnamese diacritics, wrapping and glyph selection in both themes across supported browsers.

| Semantic token | Light     | Dark      |
| -------------- | --------- | --------- |
| Canvas         | `#F6F8F5` | `#111A17` |
| Surface        | `#FFFFFF` | `#192620` |
| Text           | `#182A24` | `#ECF4EE` |
| Muted text     | `#4B5F56` | `#A9BDB1` |
| Accent         | `#165C48` | `#83DEC0` |
| On accent      | `#FFFFFF` | `#102B21` |
| Control border | `#7D8F85` | `#80948A` |
| Focus          | `#185DB1` | `#93C9FF` |
| Error text     | `#9A2C28` | `#FFACA5` |
| Success text   | `#176747` | `#93DFC0` |
| Warning text   | `#784C0C` | `#F3C46D` |

The proposed swatches give muted text at least 6.40:1 against canvas or surface, focus at least 6.07:1 against those backgrounds and on-accent buttons at least 7.90:1. Verify actual rendered combinations, including hover, focus, errors, inline code, selected items, and terminal backgrounds. Target WCAG 2.2 AA contrast and reflow criteria. Use a two-tone focus indicator where the ring can touch an accent background. Status always includes text and, where helpful, an icon. Use 4, 8, 12, 16, 24 and 32px as the spacing scale. Use one restrained panel radius and avoid heavy elevation. Primary touch controls target at least 44 CSS px. Honor reduced motion for layout transitions and diagrams. Playback remains user-controlled. Default theme follows the system and an optional explicit preference stays in the browser. Storage exceptions fall back to the system setting. [WCAG 2.2](https://www.w3.org/TR/WCAG22/).

## Guided workspace

- At wide widths, place the active step beside the command field and state panel with the playback entry point visible. At 1280×800, verify the active objective, input, state heading and playback control are reachable without first scrolling the document. Avoid a separate fixed inner scrollbar for every small panel. Give long lists clear names, focus targets and visible overflow. A small desktop viewport or zoom may use the same stacked layout as tablet.
- On tablets, put the current task above the terminal, show state and timeline in adjacent panels when they fit, and keep the full outline expandable. On mobile, lead with the heading and compact objective. Use a single column with a labelled outline and progressively disclosed instructions. Preserve DOM order, natural scrolling and discoverability without swipes or sticky controls covering focus.
- State the goal in observable terms, show a copyable command and what to inspect, offer hints one step at a time, and announce a learner-triggered result once. Support selecting command text if clipboard writing is unavailable. Copying alone never runs or completes an exercise. Show error recovery on the active step and preserve useful terminal output.
- Evaluate completion on each new command submission using domain state, ordered events or typed execution outcomes. Read-only probes and reads can meet a task without emitting events. Use structured outcome fields and state assertions for those tasks. Playback examines the recorded run and never grants completion itself. Each guided lesson starts its own attempt from the registered fixture, including when another lesson uses the same lab. Keep lab reset separate from course progress reset and explain what will clear. Preserve the current command, output, replay and focus behavior on legacy routes, including the return link to home practice.
- Render one plain interactive diagram for the first course. Use named controls and a text equivalent of nodes, directions and selected state. Diagram interaction teaches the causal connection and provides the same outcome with keyboard and reduced motion. More complex visualizations belong to G020.

## Curriculum and account boundaries

Every course uses an original Vietnamese introduction, motivation and history, prior problems, vocabulary, architecture and operational sequences before its first required lab. Later sections cover uses, limits, one challenge, feedback, a summary and next steps. Introduce acronyms at first use and mark each modeled shortcut where the learner sees it. [Docker reference curriculum](docker-curriculum.md).

Keep content typed, static and reviewable. Start with route-level loading and explicit composition of lesson sections. Reuse the existing runner, terminal, views and playback rather than building new execution paths. Version local progress in G021 with stable lesson identifiers and minimal completion records. Store no commands, transcripts, credentials, personal identifiers or server-side learner events. A local reset applies only to DevVisual progress, and unavailable storage leaves learning usable. [Curriculum and simulation boundary](../adr/0005-curriculum-and-lab-boundary.md).

This is a product-development specification. It carries no public rollout or security acceptance. [G012 release gate](../plans/active/g012-security-remediation.md).
