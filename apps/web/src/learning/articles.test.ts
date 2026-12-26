import { describe, expect, it } from "vitest";
import { registeredLabs } from "../visualization/tool-registry";
import {
  createFrames,
  runCommand,
  startSession,
  type Session,
} from "../workspace/lab-session";
import { articleForLab, articles } from "./article-catalog";
import { countWords, parseArticle, parseInline } from "./article-text";
import { practiceTopics } from "./course-catalog";
import { findCourse } from "./course-outlines";

const sources = import.meta.glob<string>("./articles/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});
const read = (slug: string) => parseArticle(sources[`./articles/${slug}.md`]!);
const linksOf = (slug: string) =>
  read(slug).flatMap((block) =>
    block.kind === "paragraph"
      ? block.content.flatMap((part) =>
          typeof part !== "string" && "href" in part ? part.href : [],
        )
      : [],
  );

describe("article text", () => {
  it("reads links and code inside a paragraph", () => {
    expect(parseInline("Chạy `ls` rồi đọc [RFC](https://a.test/x).")).toEqual([
      "Chạy ",
      { code: "ls" },
      " rồi đọc ",
      { text: "RFC", href: "https://a.test/x" },
      ".",
    ]);
  });

  it("reads a demo with its setup", () => {
    expect(
      parseArticle("```demo some-lab\n# Chú thích\nsetup: a\n$ b c\n! d\n```"),
    ).toEqual([
      {
        kind: "demo",
        demo: {
          lab: "some-lab",
          caption: "Chú thích",
          setup: ["a"],
          commands: ["b c", "d"],
          failing: [1],
        },
      },
    ]);
  });

  it("rejects a demo that is never closed", () => {
    expect(() => parseArticle("```demo some-lab\n$ a")).toThrow(/Unreadable/u);
  });
});

it("lists every article file once", () => {
  expect(Object.keys(sources).sort()).toEqual(
    articles.map(({ slug }) => `./articles/${slug}.md`).sort(),
  );
});

it("gives every lab outside development an article", () => {
  const without = [...registeredLabs.keys()].filter(
    (id) =>
      !articleForLab(id) && !["command-state", "event-playback"].includes(id),
  );
  expect(without).toEqual([]);
});

describe.each(articles)("$slug", ({ slug, labs }) => {
  it("has 900 to 1,400 words, a live diagram and cited sources", () => {
    const blocks = read(slug);
    expect(countWords(blocks)).toBeGreaterThanOrEqual(900);
    expect(countWords(blocks)).toBeLessThanOrEqual(1400);
    expect(blocks.some(({ kind }) => kind === "demo")).toBe(true);
    expect(linksOf(slug).some((href) => href.startsWith("https://"))).toBe(
      true,
    );
  });

  it("links only to pages that exist, and to each of its labs", () => {
    const local = linksOf(slug).filter((href) => !href.startsWith("https://"));
    for (const href of local) {
      const [, page, id] = href.split("/");
      expect(
        page === "workspace"
          ? registeredLabs.has(id!)
          : page === "articles" && articles.some((entry) => entry.slug === id),
        href,
      ).toBe(true);
    }
    for (const lab of labs) expect(local).toContain(`/workspace/${lab}`);
  });

  it("runs demos that fail only where the story says so", () => {
    for (const block of read(slug)) {
      if (block.kind !== "demo") continue;
      const { demo } = block;
      const lab = registeredLabs.get(demo.lab)!;
      expect(labs).toContain(demo.lab);
      expect(demo.caption).not.toBe("");
      let session: Session = startSession(lab);
      const commands = [...demo.setup, ...demo.commands];
      const failed = commands.flatMap((command, index) => {
        const { last, ...next } = runCommand(lab, session, command);
        session = next;
        return last.result.status === "failed" ? index : [];
      });
      expect(failed, demo.caption).toEqual(
        demo.failing.map((index) => index + demo.setup.length),
      );
      expect(createFrames(lab, session).length).toBeLessThanOrEqual(80);
    }
  });
});

it("puts every article into a course", () => {
  const linked = practiceTopics.flatMap(
    ({ slug }) => findCourse(slug)!.articles,
  );
  expect([...linked].sort()).toEqual(articles.map(({ slug }) => slug).sort());
});
