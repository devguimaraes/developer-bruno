import { useEffect, useMemo, useState } from "react";
import { PostCover } from "@/components/blog/PostCover";
import { Giro } from "@/components/brand/Giro";
import { Button } from "@/components/giro/Button";
import { Chip } from "@/components/giro/Chip";
import { siteConfig } from "@/config/site";
import { useLocale } from "@/hooks/useLocale";
import { toISODate } from "@/lib/blog";
import { parseReadingTime } from "@/lib/blog/content";
import type { Locale } from "@/lib/i18n";
import { formatDate, t } from "@/lib/i18n";
import type { BlogPost } from "@/types/blog";

const POSTS_PER_PAGE = 6;
const LATEST_COUNT = 3;

interface BlogPageProps {
  initialPosts?: BlogPost[];
}

/** Data ISO lida como UTC, para o dia não mudar com o fuso. */
function dateFromIso(iso: string): Date {
  return new Date(`${iso}T00:00:00Z`);
}

function categoriesFrom(posts: BlogPost[]): string[] {
  const seen = new Set<string>();
  for (const post of posts) {
    const category = post.tags[0];
    if (category) seen.add(category);
  }
  return [...seen];
}

function readingLabel(locale: Locale, post: BlogPost): string {
  const minutes = post.readingTime ?? parseReadingTime(post.readTime);
  const readTime =
    minutes === undefined ? post.readTime : t(locale, "posts.read_time", { n: minutes });
  // Os posts estão só em português: em inglês, cada linha avisa.
  const languageNote = t(locale, "posts.card_language_note");
  return languageNote ? `${readTime} · ${languageNote}` : readTime;
}

export default function BlogPage({ initialPosts = [] }: BlogPageProps) {
  const locale = useLocale();
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_PAGE);
  const [activeCategory, setActiveCategory] = useState<string | null>(null);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const categories = useMemo(() => categoriesFrom(initialPosts), [initialPosts]);

  const filteredPosts = useMemo(() => {
    if (activeCategory === null) return initialPosts;
    return initialPosts.filter(post => post.tags[0] === activeCategory);
  }, [initialPosts, activeCategory]);

  // A lista já chega do mais novo para o mais antigo: sem `featured`, o destaque é o primeiro.
  const showHighlight = activeCategory === null && initialPosts.length > 0;
  const feature = showHighlight
    ? (initialPosts.find(post => post.featured) ?? initialPosts[0])
    : undefined;
  const rest = feature ? initialPosts.filter(post => post !== feature) : filteredPosts;
  const latest = feature ? rest.slice(0, LATEST_COUNT) : [];
  const more = feature ? rest.slice(LATEST_COUNT) : rest;

  const visibleMore = more.slice(0, visibleCount);
  const remaining = more.length - visibleMore.length;
  const isEmpty = activeCategory !== null && filteredPosts.length === 0;

  // ISO ordena como texto.
  const newestIso =
    initialPosts
      .map(post => toISODate(post.date))
      .sort()
      .at(-1) ?? "";

  function selectCategory(category: string | null) {
    setActiveCategory(category);
    setVisibleCount(POSTS_PER_PAGE);
  }

  function dateOf(post: BlogPost): string {
    return formatDate(locale, dateFromIso(toISODate(post.date)));
  }

  return (
    <section className="blog-page g-papel">
      <div className="blog-page__inner">
        <header className="blog-page__head">
          <div className="blog-page__intro">
            <p className="g-eyebrow">{t(locale, "blog.label")}</p>
            <h1 className="blog-page__title">{t(locale, "blog.heading")}</h1>
            <p className="blog-page__description">{t(locale, "blog.description")}</p>
          </div>
          {newestIso && (
            <p className="blog-page__summary">
              {t(locale, "blog.summary_line", {
                n: initialPosts.length,
                date: formatDate(locale, dateFromIso(newestIso)),
              })}
            </p>
          )}
        </header>

        <fieldset className="blog-page__filters">
          <legend>{t(locale, "posts.filter.label")}</legend>
          <Chip
            selected={activeCategory === null}
            onClick={() => selectCategory(null)}
            data-giro-wink=""
          >
            {t(locale, "blog.all_categories")}
          </Chip>
          {categories.map(category => (
            <Chip
              key={category}
              selected={activeCategory === category}
              onClick={() => selectCategory(category)}
              data-giro-wink=""
            >
              {category}
            </Chip>
          ))}
        </fieldset>

        {isEmpty ? (
          <div className="g-empty" role="status">
            <Giro state="empty" size={72} />
            <p className="g-empty__title">{t(locale, "blog.empty")}</p>
            <Button variant="secondary" onClick={() => selectCategory(null)} data-giro-wink="">
              {t(locale, "blog.show_all")}
            </Button>
          </div>
        ) : (
          <>
            {feature && (
              <section className="blog-top" aria-label={t(locale, "blog.featured_region")}>
                <article className="blog-feature">
                  <div className="blog-feature__cover">
                    <PostCover
                      variant="feature"
                      priority
                      slug={feature.slug}
                      cover={feature.image}
                      word={feature}
                      badge={
                        <span className="b-cover__badge">{t(locale, "blog.featured_badge")}</span>
                      }
                    />
                  </div>
                  <div className="blog-feature__body">
                    <p className="blog-micro blog-micro--accent">
                      {feature.tags[0]}
                      <span className="blog-feature__flag">
                        {" · "}
                        {t(locale, "blog.featured_badge")}
                      </span>
                    </p>
                    <h2 className="blog-feature__title">
                      <a href={`/blog/${feature.slug}`} className="blog-link">
                        {feature.title}
                      </a>
                    </h2>
                    <p className="blog-feature__excerpt">{feature.excerpt}</p>
                    <p className="blog-feature__meta">
                      <img
                        className="blog-feature__avatar"
                        src={siteConfig.avatar}
                        alt=""
                        width={28}
                        height={28}
                      />
                      <span className="blog-feature__author">{feature.author}</span>
                      <span className="blog-feature__author" aria-hidden="true">
                        ·
                      </span>
                      <time dateTime={toISODate(feature.date)}>{dateOf(feature)}</time>
                      <span aria-hidden="true">·</span>
                      <span>{readingLabel(locale, feature)}</span>
                    </p>
                  </div>
                </article>

                {latest.length > 0 && (
                  <aside className="blog-latest" aria-labelledby="blog-latest-label">
                    <p id="blog-latest-label" className="blog-label">
                      {t(locale, "blog.latest_label")}
                    </p>
                    {latest.map(post => (
                      <article key={post.slug} className="blog-latest__item">
                        <div className="blog-latest__text">
                          <p className="blog-micro blog-micro--accent">
                            {post.tags[0]}
                            {" · "}
                            <time dateTime={toISODate(post.date)}>{dateOf(post)}</time>
                          </p>
                          <h3 className="blog-latest__title">
                            <a href={`/blog/${post.slug}`} className="blog-link">
                              {post.title}
                            </a>
                          </h3>
                        </div>
                        <div className="blog-latest__thumb">
                          <PostCover
                            variant="thumb"
                            slug={post.slug}
                            cover={post.image}
                            word={post}
                          />
                        </div>
                      </article>
                    ))}
                  </aside>
                )}
              </section>
            )}

            {visibleMore.length > 0 && (
              <section className="blog-more" aria-labelledby="blog-more-label">
                <p id="blog-more-label" className="blog-label">
                  {t(locale, "blog.more_label")}
                </p>
                {visibleMore.map(post => (
                  <article key={post.slug} className="blog-row">
                    <div className="blog-row__cover">
                      <PostCover variant="row" slug={post.slug} cover={post.image} word={post} />
                    </div>
                    <div className="blog-row__body">
                      <p className="blog-micro blog-micro--accent">
                        {post.tags[0]}
                        {" · "}
                        <time dateTime={toISODate(post.date)}>{dateOf(post)}</time>
                      </p>
                      <h3 className="blog-row__title">
                        <a href={`/blog/${post.slug}`} className="blog-link">
                          {post.title}
                        </a>
                      </h3>
                      <p className="blog-row__excerpt">{post.excerpt}</p>
                      <p className="blog-micro">{readingLabel(locale, post)}</p>
                    </div>
                  </article>
                ))}
              </section>
            )}

            {remaining > 0 && (
              <div className="blog-page__more">
                <Button
                  variant="secondary"
                  onClick={() => setVisibleCount(count => count + POSTS_PER_PAGE)}
                >
                  {`${t(locale, "blog.load_more")} (${remaining} ${t(locale, "blog.remaining")})`}
                </Button>
              </div>
            )}

            {remaining === 0 && filteredPosts.length > 0 && (
              <p className="blog-page__end">
                <Giro state="done" size={28} />
                {t(locale, "blog.seen_all", { n: filteredPosts.length })}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
