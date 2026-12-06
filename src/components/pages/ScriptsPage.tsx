import { FlickeringGrid } from "@/components/about/FlickeringGrid";
import { Giro } from "@/components/brand/Giro";
import { ArrowLink } from "@/components/giro/Button";
import { ScriptCard } from "@/components/scripts/ScriptCard";
import { useLocale } from "@/hooks/useLocale";
import { t } from "@/lib/i18n";
import type { ScriptListItem } from "@/lib/scripts/schema";

export interface ScriptsPageProps {
  scripts: ScriptListItem[];
}

/** Listagem de scripts (/scripts): coluna estreita em papel, seguindo o ritmo da página Sobre. */
export default function ScriptsPage({ scripts }: ScriptsPageProps) {
  const locale = useLocale();
  const countLabel =
    scripts.length === 1
      ? t(locale, "scripts.count_one")
      : t(locale, "scripts.count_many", { n: scripts.length });

  return (
    <div className="scripts-page g-papel">
      <FlickeringGrid className="scripts-page__grid" />
      <div className="scripts-page__inner">
        <header className="scripts-hero">
          <div className="scripts-hero__text">
            <p className="g-eyebrow">{t(locale, "scripts.label")}</p>
            <h1 className="scripts-hero__title">{t(locale, "scripts.title")}</h1>
            <p className="scripts-hero__lead">{t(locale, "scripts.lead")}</p>
          </div>
          {scripts.length > 0 && <p className="scripts-hero__count">{countLabel}</p>}
        </header>

        {scripts.length === 0 ? (
          <section className="scripts-empty" role="status" aria-live="polite">
            <Giro state="empty" size={72} />
            <h2 className="scripts-empty__title">{t(locale, "scripts.empty.title")}</h2>
            <p className="scripts-empty__body">{t(locale, "scripts.empty.body")}</p>
            <ArrowLink href="/blog">{t(locale, "scripts.empty.cta")}</ArrowLink>
          </section>
        ) : (
          <section className="scripts-list" aria-label={t(locale, "scripts.list_label")}>
            {scripts.map(script => (
              <ScriptCard key={script.slug} script={script} locale={locale} />
            ))}
          </section>
        )}
      </div>
    </div>
  );
}
