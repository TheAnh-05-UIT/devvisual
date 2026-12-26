// Articles use a small part of Markdown: ## headings, paragraphs, links and
// inline code, plus two fenced blocks. "scene" plays scenes of a lab inside the
// page, numbered from 1. "guess" asks before it tells: "?" is the question,
// "-" and "+" are wrong and right options, "=" is the answer.
// A heading that starts with "Đọc thêm: " folds away everything under it.
export type Inline =
  | string
  | Readonly<{ code: string }>
  | Readonly<{ text: string; href: string }>;

export type ArticleScene = Readonly<{
  kind: "scene";
  lab: string;
  /** Indexes in the story of the lab. */
  scenes: readonly number[];
  caption: string;
}>;

export type ArticleGuess = Readonly<{
  kind: "guess";
  question: string;
  options: readonly string[];
  correct: number;
  answer: string;
}>;

type Paragraph = Readonly<{ kind: "paragraph"; content: readonly Inline[] }>;

export type ArticleBlock =
  | Readonly<{ kind: "heading"; text: string }>
  | Paragraph
  | ArticleScene
  | ArticleGuess
  | Readonly<{ kind: "more"; title: string; content: readonly Paragraph[] }>;

const MORE = "Đọc thêm: ";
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

function parseFence(block: string): ArticleScene | ArticleGuess {
  const lines = block.split("\n");
  const unreadable = () => new Error(`Unreadable block: ${lines[0]}`);
  if (lines.at(-1) !== "```") throw unreadable();
  const body = lines.slice(1, -1);
  const pick = (mark: string) =>
    body
      .filter((line) => line.startsWith(`${mark} `))
      .map((line) => line.slice(2).trim());
  const scene = /^```scene (\S+)((?: [1-9])+)$/u.exec(lines[0]!);
  if (scene)
    return {
      kind: "scene",
      lab: scene[1]!,
      scenes: scene[2]!
        .trim()
        .split(" ")
        .map((number) => Number(number) - 1),
      caption: pick("#").join(" "),
    };
  const options = body.filter((line) => /^[-+] /u.test(line));
  const correct = options.findIndex((line) => line.startsWith("+"));
  if (lines[0] !== "```guess" || options.length < 2 || correct < 0)
    throw unreadable();
  return {
    kind: "guess",
    question: pick("?").join(" "),
    options: options.map((line) => line.slice(2).trim()),
    correct,
    answer: pick("=").join(" "),
  };
}

export function parseArticle(source: string): readonly ArticleBlock[] {
  const blocks: ArticleBlock[] = [];
  let more: Paragraph[] | undefined;
  for (const block of source
    .replaceAll("\r\n", "\n")
    .trim()
    .split(/\n{2,}/u)) {
    if (block.startsWith("## ")) {
      const text = block.slice(3);
      more = text.startsWith(MORE) ? [] : undefined;
      blocks.push(
        more
          ? { kind: "more", title: text.slice(MORE.length), content: more }
          : { kind: "heading", text },
      );
    } else if (block.startsWith("```")) blocks.push(parseFence(block));
    else
      (more ?? blocks).push({
        kind: "paragraph",
        content: parseInline(block.replaceAll("\n", " ")),
      });
  }
  return blocks;
}

export const plainText = (content: readonly Inline[]) =>
  content
    .map((part) =>
      typeof part === "string" ? part : "code" in part ? part.code : part.text,
    )
    .join("");

/** Words the reader sees, without the scenes and the folded parts. */
export function countWords(blocks: readonly ArticleBlock[]) {
  return blocks
    .flatMap((block) =>
      block.kind === "heading"
        ? block.text
        : block.kind === "paragraph"
          ? plainText(block.content)
          : block.kind === "guess"
            ? [block.question, ...block.options, block.answer]
            : [],
    )
    .join(" ")
    .split(/\s+/u)
    .filter((word) => /[\p{L}\p{N}]/u.test(word)).length;
}
