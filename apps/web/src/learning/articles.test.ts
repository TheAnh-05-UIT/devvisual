import { describe, expect, it } from "vitest";
import { registeredLabs } from "../visualization/tool-registry";
import { articleForLab, articles } from "./article-catalog";
import {
  countWords,
  parseArticle,
  parseInline,
  plainText,
} from "./article-text";
import { practiceTopics } from "./course-catalog";
import { findCourse } from "./course-outlines";

const sources = import.meta.glob<string>("./articles/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
});
const read = (slug: string) => parseArticle(sources[`./articles/${slug}.md`]!);
const paragraphsOf = (slug: string) =>
  read(slug).flatMap((block) =>
    block.kind === "paragraph"
      ? [block.content]
      : block.kind === "more"
        ? block.content.map(({ content }) => content)
        : [],
  );
const linksOf = (slug: string) =>
  paragraphsOf(slug).flatMap((content) =>
    content.flatMap((part) =>
      typeof part !== "string" && "href" in part ? part.href : [],
    ),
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

  it("reads scenes and guesses", () => {
    expect(
      parseArticle(
        "```scene some-lab 2 3\n# Chú thích\n```\n\n```guess\n? Hỏi\n- Sai\n+ Đúng\n= Vì vậy\n```",
      ),
    ).toEqual([
      { kind: "scene", lab: "some-lab", scenes: [1, 2], caption: "Chú thích" },
      {
        kind: "guess",
        question: "Hỏi",
        options: ["Sai", "Đúng"],
        correct: 1,
        answer: "Vì vậy",
      },
    ]);
  });

  it("folds what follows a heading for further reading", () => {
    const blocks = parseArticle("## Đọc thêm: gốc\n\nMột.\n\nHai.\n\n## Hết");
    expect(blocks).toMatchObject([
      { kind: "more", title: "gốc", content: [{}, {}] },
      { kind: "heading", text: "Hết" },
    ]);
    expect(countWords(blocks)).toBe(1);
  });

  it("rejects a block that is not closed or has no right option", () => {
    for (const source of [
      "```scene some-lab 1",
      "```scene some-lab\n```",
      "```guess\n? Hỏi\n- a\n- b\n```",
    ])
      expect(() => parseArticle(source)).toThrow(/Unreadable/u);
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
  it("has 450 to 650 words, short paragraphs and cited sources", () => {
    const words = countWords(read(slug));
    expect(words).toBeGreaterThanOrEqual(450);
    expect(words).toBeLessThanOrEqual(650);
    expect(linksOf(slug).some((href) => href.startsWith("https://"))).toBe(
      true,
    );
    for (const content of paragraphsOf(slug)) {
      const text = plainText(content);
      const sentences = text.match(/[.?!]["”)]?(?=\s|$)/gu) ?? [];
      expect(sentences.length, text).toBeLessThanOrEqual(3);
    }
  });

  it("shows a picture early and never leaves the reader with text for long", () => {
    const kinds = read(slug)
      .map(({ kind }) => kind)
      .filter((kind) => kind !== "heading" && kind !== "more");
    expect(kinds[1]).toBe("scene");
    const runs = kinds
      .map((kind) => (kind === "paragraph" ? "p" : "|"))
      .join("")
      .split("|");
    const end = runs.pop()!;
    expect(Math.max(...runs.map(({ length }) => length))).toBeLessThanOrEqual(
      2,
    );
    expect(end.length).toBeLessThanOrEqual(3);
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

  it("plays scenes that exist in its own labs", () => {
    for (const block of read(slug)) {
      if (block.kind !== "scene") continue;
      expect(labs).toContain(block.lab);
      expect(block.caption).not.toBe("");
      const { scenes } = registeredLabs.get(block.lab)!.story!;
      for (const index of block.scenes) expect(scenes[index]).toBeDefined();
    }
  });
});

it("puts every article into a course", () => {
  const linked = practiceTopics.flatMap(
    ({ slug }) => findCourse(slug)!.articles,
  );
  expect([...linked].sort()).toEqual(articles.map(({ slug }) => slug).sort());
});
