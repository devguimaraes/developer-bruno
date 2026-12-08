import {
  type CSSProperties,
  type ReactNode,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { PostCover } from "@/components/blog/PostCover";
import { ReadingRail } from "@/components/blog/ReadingRail";
import { minutesLeft, useTextSize } from "@/components/blog/reading-rail";
import { ShareBar } from "@/components/blog/ShareBar";
import { Giro } from "@/components/brand/Giro";
import { ArrowLink } from "@/components/giro/Button";
import { CodeBlock } from "@/components/giro/CodeBlock";
import { CopyButton } from "@/components/giro/CopyButton";
import { PostToc } from "@/components/giro/PostToc";
import { siteConfig } from "@/config/site";
import { useLocale } from "@/hooks/useLocale";
import { toISODate } from "@/lib/blog";
import { parseReadingTime } from "@/lib/blog/content";
import { type ArticleHeading, headingsFromMarkdown } from "@/lib/blog/headings";
import { postToMarkdown, postUrls } from "@/lib/blog/share";
import { formatDate, type Locale, t } from "@/lib/i18n";
import type { BlogPost } from "@/types/blog";
import { activeSectionAt, articleProgress, readLineRatioOf, subscribeFrames } from "../nav/scroll";

interface BlogPostPageClientProps {
  post: BlogPost;
  /** Próximos posts, do mais novo ao mais antigo. A página mostra no máximo dois. */
  following?: readonly BlogPost[];
  children?: ReactNode;
}

interface CodeRecord {
  id: string;
  lang: string;
  text: string;
  /** Elemento <code> original. Os nós vão para o CodeBlock e voltam no cleanup. */
  source: HTMLElement;
  target: HTMLElement;
}

// No servidor, useLayoutEffect só avisa e não roda. No cliente ele mede e move o DOM antes da pintura.
const useIsomorphicLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

const FOLLOWING_LIMIT = 2;

type CssVars = CSSProperties & { [name: `--${string}`]: string };

function bareLabel(label: string): string {
  return label.replace(/^\/\/\s*/, "");
}

function publishedOn(value: string): { iso: string; date: Date } | null {
  const iso = toISODate(value);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const date = new Date(`${iso}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return null;
  return { iso, date };
}

function minutesLabel(locale: Locale, readTime: string): string {
  const minutes = parseReadingTime(readTime);
  if (minutes === undefined) return readTime;
  return t(locale, "posts.read_time", { n: minutes });
}

function rowReadTime(locale: Locale, readTime: string): string {
  const label = minutesLabel(locale, readTime);
  const note = t(locale, "posts.card_language_note");
  return note ? `${label} · ${note}` : label;
}

function detectLanguage(pre: HTMLElement): string {
  const code = pre.querySelector("code");
  const data = pre.getAttribute("data-language") || code?.getAttribute("data-language") || "";
  if (data && data.toLowerCase() !== "plaintext") return data.toLowerCase();
  const match = /(?:language-|lang-)([a-z0-9#+]+)/i.exec(
    `${pre.className} ${code?.className ?? ""}`
  );
  return match?.[1]?.toLowerCase() || "code";
}

function sameHeadings(left: readonly ArticleHeading[], right: readonly ArticleHeading[]): boolean {
  if (left.length !== right.length) return false;
  return left.every(
    (item, index) => item.id === right[index]?.id && item.title === right[index]?.title
  );
}

function headingsInArticle(
  article: HTMLElement,
  parsed: readonly ArticleHeading[]
): ArticleHeading[] {
  const domHeadings = [...article.querySelectorAll<HTMLElement>("h2")];
  return parsed.map((item, index) => {
    const heading = domHeadings[index];
    if (!heading) return { id: item.id, title: item.title, level: 2 };
    if (!heading.id) heading.id = item.id;
    const title = heading.textContent?.replace(/\s+/g, " ").trim() || item.title;
    return { id: heading.id, title, level: 2 };
  });
}

/** Blocos do markdown viram CodeBlock, com o pre original escondido para o texto copiado. */
function useCodeBlocks(
  articleRef: RefObject<HTMLElement | null>,
  children: ReactNode
): CodeRecord[] {
  const [records, setRecords] = useState<CodeRecord[]>([]);

  useIsomorphicLayoutEffect(() => {
    const root = articleRef.current?.querySelector<HTMLElement>("[data-markdown-content]");
    // children é o markdown desta render. A lista redecora o código quando ele troca.
    if (!root || children == null) return;

    const created: CodeRecord[] = [];
    const tableWraps: HTMLElement[] = [];

    for (const table of root.querySelectorAll("table")) {
      if (table.parentElement?.classList.contains("post-table")) continue;
      const wrap = document.createElement("div");
      wrap.className = "post-table";
      table.replaceWith(wrap);
      wrap.append(table);
      tableWraps.push(wrap);
    }

    const pres = [...root.querySelectorAll("pre")].filter(
      pre => !pre.closest(".g-code") && !pre.hasAttribute("data-giro-source")
    );

    pres.forEach((pre, index) => {
      const code = pre.querySelector("code");
      if (!code) return;
      const lang = detectLanguage(pre);
      const target = document.createElement("div");
      target.className = "post-code-mount";
      pre.before(target);
      pre.hidden = true;
      pre.setAttribute("data-giro-source", "");
      created.push({
        id: `${index}-${lang}`,
        lang,
        text: code.textContent ?? "",
        source: code,
        target,
      });
    });

    setRecords(created);

    return () => {
      for (const record of created) {
        const destination = record.target.querySelector("pre code");
        if (record.source.childNodes.length === 0 && destination) {
          record.source.append(...destination.childNodes);
        }
        const pre = record.target.nextElementSibling;
        if (pre instanceof HTMLElement && pre.hasAttribute("data-giro-source")) {
          pre.hidden = false;
          pre.removeAttribute("data-giro-source");
        }
        record.target.remove();
      }
      for (const wrap of tableWraps) {
        const table = wrap.querySelector("table");
        if (table) wrap.replaceWith(table);
        else wrap.remove();
      }
      setRecords([]);
    };
  }, [articleRef, children]);

  return records;
}

function useArticleReading(
  articleRef: RefObject<HTMLElement | null>,
  parsed: readonly ArticleHeading[]
) {
  const [items, setItems] = useState<ArticleHeading[]>(() => [...parsed]);
  const [progress, setProgress] = useState(0);
  const [activeId, setActiveId] = useState<string | null>(null);

  useIsomorphicLayoutEffect(() => {
    const measure = () => {
      const article = articleRef.current;
      if (!article) return;
      const resolved = headingsInArticle(article, parsed);
      setItems(previous => (sameHeadings(previous, resolved) ? previous : resolved));

      const viewport = window.innerHeight;
      const rect = article.getBoundingClientRect();
      const ratio = readLineRatioOf(article.getAttribute("data-read-line"));
      const nextProgress = Math.round(articleProgress(rect.top, rect.height, viewport, ratio));
      const line = ratio == null ? 0 : viewport * ratio;
      const sections = resolved.map(item => {
        const heading = article.querySelector<HTMLElement>(`#${CSS.escape(item.id)}`);
        return {
          id: item.id,
          top: heading?.getBoundingClientRect().top ?? Number.POSITIVE_INFINITY,
        };
      });
      const nextActive =
        resolved.length === 0
          ? null
          : nextProgress >= 100
            ? (resolved[resolved.length - 1]?.id ?? null)
            : activeSectionAt(sections, line);

      setProgress(previous => (previous === nextProgress ? previous : nextProgress));
      setActiveId(previous => (previous === nextActive ? previous : nextActive));
    };

    measure();
    return subscribeFrames(measure);
  }, [articleRef, parsed]);

  return { items, progress, activeId };
}

function PostCode({ record }: { record: CodeRecord }) {
  const locale = useLocale();
  const host = useRef<HTMLDivElement>(null);

  useIsomorphicLayoutEffect(() => {
    const destination = host.current?.querySelector("pre code");
    const source = record.source;
    if (!destination) return;
    const nodes = [...source.childNodes];
    destination.replaceChildren(...nodes);
    return () => {
      source.replaceChildren(...nodes);
    };
  }, [record]);

  return (
    <div ref={host}>
      <CodeBlock
        lang={record.lang}
        copyAction={
          <CopyButton
            value={record.text}
            copyLabel={t(locale, "post.code.copy")}
            copiedLabel={t(locale, "post.code.copied")}
            errorLabel={t(locale, "post.code.copy_error")}
            errorHint={t(locale, "post.code.copy_error_hint")}
            accessibleName={t(locale, "post.code.copy_label", { file: record.lang })}
          />
        }
      >
        {null}
      </CodeBlock>
    </div>
  );
}

const BlogPostPage = ({ post, following = [], children }: BlogPostPageClientProps) => {
  const locale = useLocale();
  const articleRef = useRef<HTMLElement>(null);
  const parsed = useMemo(() => headingsFromMarkdown(post.content), [post.content]);
  const { items, progress, activeId } = useArticleReading(articleRef, parsed);
  const codeBlocks = useCodeBlocks(articleRef, children);
  const textSize = useTextSize();
  const languageNote = t(locale, "post.language_note");
  const category = post.tags[0] ?? "post";
  const published = publishedOn(post.date);
  const readMinutes = parseReadingTime(post.readTime);
  const articleReadTime = minutesLabel(locale, post.readTime);
  const progressText =
    progress >= 100 ? t(locale, "post.progress_done") : t(locale, "post.progress", { n: progress });
  const remaining = readMinutes === undefined ? null : minutesLeft(readMinutes, progress) || null;
  const related = following.slice(0, FOLLOWING_LIMIT);
  const summary = post.summary ?? [];
  // Legenda e crédito dividem a pílula da capa.
  const caption = [post.image?.caption, post.image?.credit].filter(Boolean).join(" · ");
  const markdown = useMemo(
    () =>
      postToMarkdown({
        title: post.title,
        author: post.author,
        date: toISODate(post.date),
        url: postUrls(post.slug).page,
        body: post.content,
      }),
    [post.title, post.author, post.date, post.slug, post.content]
  );
  const articleStyle: CssVars | undefined =
    textSize.chosen === null ? undefined : { "--post-fs": `${textSize.chosen}px` };
  const tocTitle = bareLabel(t(locale, "post.toc_label"));

  return (
    <div className="post-page g-papel">
      <div className="post-topbar">
        <div className="post-topbar__row">
          <ArrowLink back href="/blog" className="post-back post-back--mobile">
            {t(locale, "post.back_mobile")}
          </ArrowLink>
          <span className="micro post-topbar__progress">
            <Giro state="loading" progress={progress} size={22} />
            {`${progress}%`}
          </span>
        </div>
        <div className="post-topbar__bar" aria-hidden="true">
          <span style={{ width: `${progress}%` }} />
        </div>
      </div>

      <header className="post-hero">
        <div className="post-hero__text">
          <div className="post-hero__top">
            <ArrowLink back href="/blog" className="post-back post-back--desktop">
              {t(locale, "post.back")}
            </ArrowLink>
            <p className="g-eyebrow post-kicker">{t(locale, "post.kicker", { category })}</p>
          </div>
          <div className="post-hero__head">
            <h1 className="post-title">{post.title}</h1>
            {languageNote ? <p className="rotulo post-language-note">{languageNote}</p> : null}
            {post.excerpt ? <p className="post-lead">{post.excerpt}</p> : null}
          </div>
          <div className="post-author">
            <img
              className="post-author__avatar"
              src={siteConfig.avatar}
              alt=""
              width={40}
              height={40}
            />
            <div className="post-author__text">
              <span className="post-author__name">{post.author}</span>
              <span className="micro post-author__meta">
                {published ? (
                  <time dateTime={published.iso}>{formatDate(locale, published.date)}</time>
                ) : null}
                {published ? " · " : null}
                {articleReadTime}
              </span>
            </div>
            <div className="post-author__share">
              <ShareBar title={post.title} slug={post.slug} markdown={markdown} />
            </div>
          </div>
        </div>
        <figure className="post-hero__cover">
          <PostCover variant="hero" priority slug={post.slug} cover={post.image} word={post} />
          {caption ? <figcaption className="post-hero__caption">{caption}</figcaption> : null}
        </figure>
      </header>

      <div className="post-body">
        <div className="post-layout">
          <ReadingRail
            progress={progress}
            progressText={progressText}
            remaining={remaining}
            size={textSize.size}
            onSmaller={() => textSize.change(-1)}
            onBigger={() => textSize.change(1)}
          />

          <div className="post-main">
            {items.length > 0 ? (
              <details className="post-toc-mobile">
                <summary className="post-toc-mobile__summary">
                  {t(locale, "post.toc_count", { n: items.length })}
                </summary>
                <PostToc title={tocTitle} items={items} activeId={activeId} />
              </details>
            ) : null}

            <article
              ref={articleRef}
              className="post-article"
              data-reading-root=""
              data-read-line="0.7"
              style={articleStyle}
            >
              {summary.length > 0 ? (
                <aside className="post-summary" aria-labelledby="post-summary-label">
                  <p id="post-summary-label" className="g-eyebrow post-summary__label">
                    {t(locale, "post.summary_label")}
                  </p>
                  <ul className="post-summary__list" lang="pt-BR">
                    {summary.map(item => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </aside>
              ) : null}
              <div data-markdown-content lang="pt-BR">
                {children}
              </div>
              <p className="g-eyebrow post-end">
                <Giro state="done" size={28} />
                <span>{t(locale, "post.end_mark")}</span>
              </p>
              {codeBlocks.map(record =>
                createPortal(<PostCode key={record.id} record={record} />, record.target)
              )}
            </article>
          </div>

          {items.length > 0 ? (
            <aside className="post-rail">
              <PostToc title={tocTitle} items={items} activeId={activeId} />
            </aside>
          ) : null}
        </div>

        {related.length > 0 ? (
          <section className="post-more" aria-labelledby="post-keep-reading">
            <p id="post-keep-reading" className="g-eyebrow post-more__label">
              {t(locale, "post.keep_reading")}
            </p>
            <div className="post-more__grid">
              {related.map(item => {
                const itemDate = publishedOn(item.date);
                const itemCategory = item.tags[0] ?? category;
                return (
                  <div key={item.slug} className="post-next">
                    <PostCover
                      variant="row"
                      slug={item.slug}
                      cover={item.image}
                      word={item}
                      className="post-next__cover"
                    />
                    <div className="post-next__text">
                      <span className="micro post-next__kicker">
                        {itemCategory.toLowerCase()}
                        {itemDate ? " · " : null}
                        {itemDate ? (
                          <time dateTime={itemDate.iso}>{formatDate(locale, itemDate.date)}</time>
                        ) : null}
                      </span>
                      <a className="post-next__title" href={`/blog/${item.slug}`}>
                        {item.title}
                      </a>
                      <span className="micro post-next__time">
                        {rowReadTime(locale, item.readTime)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        ) : null}
      </div>
    </div>
  );
};

export default BlogPostPage;
