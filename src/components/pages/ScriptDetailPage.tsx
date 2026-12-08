import { ArrowUpRight, Download } from "lucide-react";
import { type ReactNode, useLayoutEffect, useRef, useState } from "react";
import { FlickeringGrid } from "@/components/about/FlickeringGrid";
import { ArrowLink, ButtonLink } from "@/components/giro/Button";
import { CopyButton } from "@/components/giro/CopyButton";
import { SCRIPTS_PATH } from "@/components/nav/sections";
import { ScriptMeta, ScriptNoteBlock } from "@/components/scripts/ScriptMeta";
import { ScriptVariantSwitcher } from "@/components/scripts/ScriptVariantSwitcher";
import { useLocale } from "@/hooks/useLocale";
import { t } from "@/lib/i18n";
import { fetchScriptText } from "@/lib/scripts/fetch-script-text";
import type { ScriptDetail, ScriptDetailVariant } from "@/lib/scripts/schema";

export interface ScriptDetailPageProps {
  script: ScriptDetail;
  /**
   * Um `<pre data-script-variant=".ext">` por variante, realçado no servidor pelo Astro.
   * A página só alterna o `hidden` de cada um, sem receber o código nas props.
   */
  children?: ReactNode;
}

function findVariantIndexFromSearch(
  variants: readonly ScriptDetailVariant[],
  search: string
): number {
  const extParam = new URLSearchParams(search).get("ext")?.trim().toLowerCase();
  if (!extParam) return 0;
  const normalized = extParam.startsWith(".") ? extParam : `.${extParam}`;
  const found = variants.findIndex(variant => variant.extension.toLowerCase() === normalized);
  return Math.max(found, 0);
}

/** Página de detalhe (/scripts/[slug]): download, cópia, instruções de uso e código destacado. */
export default function ScriptDetailPage({ script, children }: ScriptDetailPageProps) {
  const locale = useLocale();
  // No build não há window: o HTML estático sai com a primeira variante.
  const [variantIndex, setVariantIndex] = useState(() =>
    typeof window === "undefined"
      ? 0
      : findVariantIndexFromSearch(script.variants, window.location.search)
  );
  const sourceRef = useRef<HTMLElement>(null);
  const variant = script.variants[variantIndex] ?? script.variants[0];
  const activeExtension = variant?.extension;

  useLayoutEffect(() => {
    const blocks = sourceRef.current?.querySelectorAll<HTMLElement>("[data-script-variant]") ?? [];
    for (const block of blocks) {
      block.hidden = block.dataset.scriptVariant !== activeExtension;
    }
  }, [activeExtension]);

  if (!variant) return null;

  const title = script.title[locale];
  const runtimeLabel = variant.runtimeLabel[locale];
  const copyVariant = () => fetchScriptText(variant.fileHref);

  function handleSelectVariant(index: number) {
    setVariantIndex(index);
    const chosen = script.variants[index];
    if (!chosen) return;
    const url = new URL(window.location.href);
    url.searchParams.set("ext", chosen.extension.replace(/^\./, ""));
    window.history.replaceState({}, "", url.toString());
  }

  return (
    <div className="scripts-page g-papel">
      <FlickeringGrid className="scripts-page__grid" />
      <div className="scripts-page__inner scripts-page__inner--detail">
        <ArrowLink back href={SCRIPTS_PATH} className="script-detail__back">
          {t(locale, "scripts.detail.back")}
        </ArrowLink>

        <header className="script-detail__head">
          <p className="g-eyebrow">{`${t(locale, "scripts.label")} · ${variant.extension}`}</p>
          <h1 className="script-detail__title">{title}</h1>
          <p className="script-detail__summary">{script.summary[locale]}</p>

          {script.note && (
            <ScriptNoteBlock note={script.note} locale={locale} className="script-detail__note" />
          )}

          <div className="script-detail__controls">
            <ScriptVariantSwitcher
              variants={script.variants}
              selectedIndex={variantIndex}
              onSelect={handleSelectVariant}
              groupLabel={t(locale, "scripts.variants_label", { title })}
            />

            <div className="script-detail__actions">
              <ButtonLink
                variant="secondary"
                size="sm"
                href={variant.fileHref}
                download={variant.file}
                lead={<Download className="g-icon" aria-hidden="true" />}
                aria-label={t(locale, "scripts.detail.download_accessible", { file: variant.file })}
              >
                {t(locale, "scripts.detail.download")}
              </ButtonLink>

              <CopyButton
                value={copyVariant}
                copyLabel={t(locale, "scripts.detail.copy_code")}
                copiedLabel={t(locale, "scripts.copied")}
                errorLabel={t(locale, "post.code.copy_error")}
                errorHint={t(locale, "post.code.copy_error_hint")}
                accessibleName={t(locale, "scripts.copy_accessible", { file: variant.file })}
              />

              {script.githubUrl && (
                <a
                  className="g-link script-detail__github"
                  href={script.githubUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {t(locale, "scripts.card.github")}
                  <ArrowUpRight className="g-icon" aria-hidden="true" />
                </a>
              )}
            </div>
          </div>

          <ScriptMeta
            requirements={variant.requirements}
            os={variant.os}
            sizeLabel={variant.sizeLabel}
            lineCount={variant.lineCount}
            locale={locale}
            className="script-detail__meta"
          />
        </header>

        <section className="script-usage" aria-labelledby="script-usage-heading">
          <h2 className="script-usage__title" id="script-usage-heading">
            {t(locale, "scripts.detail.how_to_use", { runtime: runtimeLabel })}
          </h2>
          <ol className="script-usage__steps">
            {variant.usageSteps.map((step, index) => (
              <li
                key={`${variant.extension}-${step.text.pt}-${step.code ?? ""}`}
                className="script-usage__step"
              >
                <span className="script-usage__index" aria-hidden="true">
                  {String(index + 1).padStart(2, "0")}
                </span>
                <div className="script-usage__content">
                  <p className="script-usage__text">
                    {step.text[locale]}
                    {step.linkHref && step.linkLabel && (
                      <>
                        {" "}
                        <a
                          className="g-text-link"
                          href={step.linkHref}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {step.linkLabel[locale]}
                        </a>
                      </>
                    )}
                  </p>
                  {step.code && <code className="script-usage__code">{step.code}</code>}
                </div>
              </li>
            ))}
          </ol>
        </section>

        <section className="script-source" aria-label={t(locale, "scripts.detail.source_label")}>
          <figure className="g-code script-code" ref={sourceRef}>
            <div className="g-code__head script-code__head">
              <span className="g-code__lang">{`// ${variant.file}`}</span>
              <CopyButton
                value={copyVariant}
                copyLabel={t(locale, "post.code.copy")}
                copiedLabel={t(locale, "post.code.copied")}
                errorLabel={t(locale, "post.code.copy_error")}
                errorHint={t(locale, "post.code.copy_error_hint")}
                accessibleName={t(locale, "scripts.copy_accessible", { file: variant.file })}
              />
            </div>
            {children}
          </figure>
        </section>
      </div>
    </div>
  );
}
