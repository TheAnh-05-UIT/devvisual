import {
  lazy,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { Link, useParams } from "react-router-dom";
import { LearningShell } from "../ui/LearningShell";
import { articleGroups, articles, type ArticleEntry } from "./article-catalog";
import { parseArticle, type ArticleBlock, type Inline } from "./article-text";
import "./article.css";

const loadDemo = () => import("./ArticleDemo");
const ArticleDemo = lazy(loadDemo);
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

function Article({ entry }: { entry: ArticleEntry }) {
  const [blocks, setBlocks] = useState<readonly ArticleBlock[] | null>(null);
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    let current = true;
    // The simulator is the larger download, so it starts next to the text.
    // A failure shows up when a diagram renders.
    loadDemo().catch(() => undefined);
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
        <Link to="/articles">Các bài viết</Link>
        <PageHeading>{entry.title}</PageHeading>
        <p className="article-lead">{entry.lead}</p>
        {!blocks && (
          <p role="status">
            {failed
              ? "Không tải được bài viết. Hãy kiểm tra mạng rồi tải lại trang."
              : "Đang mở bài viết…"}
          </p>
        )}
        {blocks?.map((block, index) =>
          block.kind === "heading" ? (
            <h2 key={index}>{block.text}</h2>
          ) : block.kind === "paragraph" ? (
            <p key={index}>
              <Text content={block.content} />
            </p>
          ) : (
            <Suspense
              key={index}
              fallback={<p className="article-loading">Đang mở sơ đồ…</p>}
            >
              <ArticleDemo demo={block.demo} />
            </Suspense>
          ),
        )}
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
            : "Mỗi bài kể vì sao một công cụ ra đời, nó hoạt động thế nào và khi nào không nên dùng. Sơ đồ trong bài chạy được."}
        </p>
      </header>
      {articleGroups.map((group) => (
        <section
          className="article-group"
          key={group.title}
          aria-label={group.title}
        >
          <h2>{group.title}</h2>
          <ul role="list">
            {group.articles.map(({ slug, title, lead }) => (
              <li key={slug}>
                <Link to={`/articles/${slug}`}>{title}</Link>
                <p>{lead}</p>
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
