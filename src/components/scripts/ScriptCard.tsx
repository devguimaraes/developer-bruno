import { FileCode2 } from "lucide-react";
import { useState } from "react";
import { GitHubIcon } from "@/components/blog/share-icons";
import { CopyButton } from "@/components/giro/CopyButton";
import { SCRIPTS_PATH } from "@/components/nav/sections";
import { type Locale, t } from "@/lib/i18n";
import { fetchScriptText } from "@/lib/scripts/fetch-script-text";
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
              <GitHubIcon className="script-card__github-svg" width="16" height="16" />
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
            value={() => fetchScriptText(variant.fileHref)}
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
