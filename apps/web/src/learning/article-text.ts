// Articles use a small part of Markdown: ## headings, paragraphs, links and
// inline code, plus a fenced block that runs a lab inside the page. In that
// block "$" starts a command, and "!" a command that is meant to fail.
export type Inline =
  | string
  | Readonly<{ code: string }>
  | Readonly<{ text: string; href: string }>;

export type ArticleDemo = Readonly<{
  lab: string;
  caption: string;
  /** Commands that ran before the demo starts. */
  setup: readonly string[];
  commands: readonly string[];
  /** Commands the story expects to fail. */
  failing: readonly number[];
}>;

export type ArticleBlock =
  | Readonly<{ kind: "heading"; text: string }>
  | Readonly<{ kind: "paragraph"; content: readonly Inline[] }>
  | Readonly<{ kind: "demo"; demo: ArticleDemo }>;

const INLINE = /`([^`]+)`|\[([^\]]+)\]\(([^)\s]+)\)/gu;

export function parseInline(text: string): readonly Inline[] {
  const parts: Inline[] = [];
  let end = 0;
  for (const match of text.matchAll(INLINE)) {
    if (match.index > end) parts.push(text.slice(end, match.index));
    const [all, code, label, href] = match;
    parts.push(code ? { code } : { text: label!, href: href! });
    end = match.index + all.length;
  }
  if (end < text.length) parts.push(text.slice(end));
  return parts;
}

function parseDemo(lines: readonly string[]): ArticleDemo {
  const [, lab] = /^```demo (\S+)$/u.exec(lines[0]!) ?? [];
  if (!lab || lines.at(-1) !== "```")
    throw new Error(`Unreadable demo block: ${lines[0]}`);
  const body = lines.slice(1, -1);
  const pick = (mark: string) =>
    body
      .filter((line) => line.startsWith(mark))
      .map((line) => line.slice(mark.length).trim());
  const steps = body.filter((line) => /^[$!] /u.test(line));
  return {
    lab,
    caption: pick("# ").join(" "),
    setup: pick("setup: "),
    commands: steps.map((line) => line.slice(2).trim()),
    failing: steps.flatMap((line, index) =>
      line.startsWith("! ") ? index : [],
    ),
  };
}

export function parseArticle(source: string): readonly ArticleBlock[] {
  return source
    .replaceAll("\r\n", "\n")
    .trim()
    .split(/\n{2,}/u)
    .map((block) => {
      if (block.startsWith("```"))
        return { kind: "demo", demo: parseDemo(block.split("\n")) };
      if (block.startsWith("## "))
        return { kind: "heading", text: block.slice(3) };
      return {
        kind: "paragraph",
        content: parseInline(block.replaceAll("\n", " ")),
      };
    });
}

/** Words the reader sees, without the demos. */
export function countWords(blocks: readonly ArticleBlock[]) {
  return blocks
    .flatMap((block) =>
      block.kind === "heading"
        ? block.text
        : block.kind === "paragraph"
          ? block.content.map((part) =>
              typeof part === "string"
                ? part
                : "code" in part
                  ? part.code
                  : part.text,
            )
          : [],
    )
    .join(" ")
    .split(/\s+/u)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}
