import { FileCode2 } from "lucide-react";
import { useState } from "react";
import { CopyButton } from "@/components/giro/CopyButton";
import { SCRIPTS_PATH } from "@/components/nav/sections";
import { type Locale, t } from "@/lib/i18n";
import type { ScriptListItem } from "@/lib/scripts/schema";
import { ScriptMeta, ScriptNoteBlock } from "./ScriptMeta";
import { ScriptVariantSwitcher } from "./ScriptVariantSwitcher";

export interface ScriptCardProps {
  script: ScriptListItem;
  locale: Locale;
}

function buildDetailHref(slug: string, extension: string, hasMultipleVariants: boolean): string {
  if (!hasMultipleVariants) return `${SCRIPTS_PATH}/${slug}`;
  const cleanExt = extension.replace(/^\./, "");
  return `${SCRIPTS_PATH}/${slug}?ext=${encodeURIComponent(cleanExt)}`;
}

/**
 * Card de script na listagem (/scripts).
 * Segue o padrão stretched-link sobre <article>: o link principal fica no título e cobre o card,
 * enquanto controles independentes (copiar, variantes, GitHub, nota) sobem acima dele.
 */
export function ScriptCard({ script, locale }: ScriptCardProps) {
  const [variantIndex, setVariantIndex] = useState(0);
  const variant = script.variants[variantIndex] ?? script.variants[0];
  if (!variant) return null;

  const hasMultipleVariants = script.variants.length > 1;
  const title = script.title[locale];
  const detailHref = buildDetailHref(script.slug, variant.extension, hasMultipleVariants);

  return (
    <article className="script-card">
      <header className="script-card__head">
        <div className="script-card__title-wrap">
          <FileCode2 className="g-icon script-card__icon" aria-hidden="true" />
          <h2 className="script-card__title">
            <a className="script-card__link" href={detailHref}>
              {title}
            </a>
          </h2>
          {script.githubUrl && (
            <a
              className="script-card__github"
              href={script.githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              title={t(locale, "scripts.card.github")}
            >
              <span className="g-sr">{t(locale, "scripts.card.github_label", { title })}</span>
              <svg
                className="script-card__github-svg"
                viewBox="0 0 16 16"
                width="16"
                height="16"
                fill="currentColor"
                aria-hidden="true"
              >
                <path d="M8 0C3.58 0 0 3.58 0 8c0 3.54 2.29 6.53 5.47 7.59.4.07.55-.17.55-.38 0-.19-.01-.82-.01-1.49-2.01.37-2.53-.49-2.69-.94-.09-.23-.48-.94-.82-1.13-.28-.15-.68-.52-.01-.53.63-.01 1.08.58 1.23.82.72 1.21 1.87.87 2.33.66.07-.52.28-.87.51-1.07-1.78-.2-3.64-.89-3.64-3.95 0-.87.31-1.59.82-2.15-.08-.2-.36-1.02.08-2.12 0 0 .67-.21 2.2.82.64-.18 1.32-.27 2-.27s1.36.09 2 .27c1.53-1.04 2.2-.82 2.2-.82.44 1.1.16 1.92.08 2.12.51.56.82 1.27.82 2.15 0 3.07-1.87 3.75-3.65 3.95.29.25.54.73.54 1.48 0 1.07-.01 1.93-.01 2.2 0 .21.15.46.55.38A8.01 8.01 0 0 0 16 8c0-4.42-3.58-8-8-8Z" />
              </svg>
            </a>
          )}
        </div>

        <ScriptVariantSwitcher
          variants={script.variants}
          selectedIndex={variantIndex}
          onSelect={setVariantIndex}
          groupLabel={t(locale, "scripts.variants_label", { title })}
        />
      </header>

      <div className="script-card__body">
        <div className="script-card__copy">
          <p className="script-card__summary">{script.summary[locale]}</p>
          {script.note && (
            <ScriptNoteBlock note={script.note} locale={locale} className="script-card__note" />
          )}
        </div>

        <div className="script-card__action">
          <CopyButton
            value={variant.code}
            copyLabel={t(locale, "scripts.copy")}
            copiedLabel={t(locale, "scripts.copied")}
            errorLabel={t(locale, "post.code.copy_error")}
            errorHint={t(locale, "post.code.copy_error_hint")}
            accessibleName={t(locale, "scripts.copy_accessible", { file: variant.file })}
          />
        </div>
      </div>

      <footer className="script-card__meta-wrap">
        <ScriptMeta
          requirements={variant.requirements}
          os={variant.os}
          sizeLabel={variant.sizeLabel}
          locale={locale}
          className="script-card__meta"
        />
      </footer>
    </article>
  );
}
