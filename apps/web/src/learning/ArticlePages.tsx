import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useParams } from "react-router-dom";
import "../story/cards.css";
import { LearningShell } from "../ui/LearningShell";
import { ArticleGuess } from "./ArticleGuess";
import { articleGroups, articles, type ArticleEntry } from "./article-catalog";
import { parseArticle, type ArticleBlock, type Inline } from "./article-text";
import "./article.css";

const loadStory = () => import("./ArticleStory");
const ArticleStory = lazy(loadStory);
const LabCover = lazy(() => import("../story/LabCover"));
const texts = import.meta.glob<string>("./articles/*.md", {
  query: "?raw",
  import: "default",
});

function Frame({ title, children }: { title: string; children: ReactNode }) {
  useEffect(() => {
    const previous = document.title;
    document.title = `${title} | DevVisual`;
    return () => {
      document.title = previous;
    };
  }, [title]);
  return <LearningShell page="articles">{children}</LearningShell>;
}

function PageHeading({ children }: { children: ReactNode }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <h1 ref={heading} tabIndex={-1}>
      {children}
    </h1>
  );
}

function Text({ content }: { content: readonly Inline[] }) {
  return content.map((part, index) =>
    typeof part === "string" ? (
      part
    ) : "code" in part ? (
      <code key={index} translate="no">
        {part.code}
      </code>
    ) : part.href.startsWith("/") ? (
      <Link key={index} to={part.href}>
        {part.text}
      </Link>
    ) : (
      <a key={index} href={part.href}>
        {part.text}
      </a>
    ),
  );
}

function Block({ block }: { block: ArticleBlock }) {
  switch (block.kind) {
    case "heading":
      return <h2>{block.text}</h2>;
    case "paragraph":
      return (
        <p>
          <Text content={block.content} />
        </p>
      );
    case "guess":
      return <ArticleGuess guess={block} />;
    case "scene":
      return (
        <Suspense fallback={<p className="article-loading">Đang mở hình…</p>}>
          <ArticleStory scene={block} />
        </Suspense>
      );
    case "more":
      return (
        <details className="article-more">
          <summary>Đọc thêm: {block.title}</summary>
          {block.content.map(({ content }, index) => (
            <p key={index}>
              <Text content={content} />
            </p>
          ))}
        </details>
      );
  }
}

function Article({ entry }: { entry: ArticleEntry }) {
  const [blocks, setBlocks] = useState<readonly ArticleBlock[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    // The simulator is the larger download, so it starts next to the text.
    // A failure shows up when a diagram renders.
    loadStory().catch(() => undefined);
    texts[`./articles/${entry.slug}.md`]!()
      .then((source) => current && setBlocks(parseArticle(source)))
      .catch(() => current && setFailed(true));
    return () => {
      current = false;
    };
  }, [entry]);
  const next = articles[articles.indexOf(entry) + 1];

  return (
    <Frame title={entry.title}>
      <article className="article">
        <p className="article-top">
          <Link to="/articles">Các bài viết</Link>
          <span>{entry.tool}</span>
        </p>
        <PageHeading>{entry.title}</PageHeading>
        {!blocks && (
          <p role="status">
            {failed
              ? "Không tải được bài viết. Hãy kiểm tra mạng rồi tải lại trang."
              : "Đang mở bài viết…"}
          </p>
        )}
        {blocks?.map((block, index) => (
          <Block key={index} block={block} />
        ))}
        {blocks && (
          <nav className="article-next" aria-label="Làm gì tiếp">
            <Link
              className="learning-button"
              to={`/workspace/${entry.labs[0]}`}
            >
              Mở bài thực hành
            </Link>
            {next && (
              <Link to={`/articles/${next.slug}`}>
                Bài viết tiếp theo: {next.title}
              </Link>
            )}
          </nav>
        )}
      </article>
    </Frame>
  );
}

function ArticleList({ missing }: { missing: boolean }) {
  const title = missing ? "Không tìm thấy bài viết" : "Bài viết";
  return (
    <Frame title={title}>
      <header className="learning-intro catalog-intro">
        <PageHeading>{title}</PageHeading>
        <p>
          {missing
            ? "Link này không trỏ tới bài nào. Hãy chọn một bài bên dưới."
            : "Mỗi bài trả lời một câu hỏi trong vài phút, bằng hình chạy được."}
        </p>
        {!missing && (
          <p>
            Mới bắt đầu? Hãy đọc{" "}
            <Link to="/articles/network-request">chuyện mở một trang web</Link>,
            rồi tới <Link to="/articles/linux">chỗ đứng trên máy chủ</Link> và{" "}
            <Link to="/articles/docker">cái khuôn của Docker</Link>.
          </p>
        )}
      </header>
      {articleGroups.map((group) => (
        <section
          className="article-group"
          key={group.title}
          aria-label={group.title}
        >
          <h2>{group.title}</h2>
          <ul className="cards" role="list">
            {group.articles.map(({ slug, title, tool, labs }) => (
              <li key={slug}>
                <Suspense
                  fallback={<span className="pic-cover" data-empty="" />}
                >
                  <LabCover lab={labs[0]} />
                </Suspense>
                <Link to={`/articles/${slug}`}>{title}</Link>
                <p>{tool}</p>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Frame>
  );
}

export function ArticlePages() {
  const { slug } = useParams();
  const entry = articles.find((article) => article.slug === slug);
  return entry ? (
    <Article key={entry.slug} entry={entry} />
  ) : (
    <ArticleList key={slug ?? "list"} missing={Boolean(slug)} />
  );
}
