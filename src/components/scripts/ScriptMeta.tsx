import { ArrowUpRight } from "lucide-react";
import { type Locale, t } from "@/lib/i18n";
import type { LocalizedText, ScriptNote, ScriptOs } from "@/lib/scripts/schema";
import { OsBadge } from "./OsIcons";

export interface ScriptMetaProps {
  requirements: readonly LocalizedText[];
  os: readonly ScriptOs[];
  sizeLabel: string;
  lineCount?: number;
  locale: Locale;
  className?: string;
}

/** Linha de metadados (Requisitos, OS, tamanho aproximado e linhas opcionais). */
export function ScriptMeta({
  requirements,
  os,
  sizeLabel,
  lineCount,
  locale,
  className,
}: ScriptMetaProps) {
  return (
    <div className={className}>
      {requirements.length > 0 && (
        <div className="script-meta__group">
          <span className="script-meta__label">{t(locale, "scripts.meta.requirements")}</span>
          {requirements.map(req => (
            <span key={req.pt} className="script-meta__pill script-meta__pill--req">
              {req[locale]}
            </span>
          ))}
        </div>
      )}

      <div className="script-meta__group">
        <span className="script-meta__label">{t(locale, "scripts.meta.os")}</span>
        <OsBadge osList={os} accessiblePrefix={t(locale, "scripts.meta.os_accessible")} />
      </div>

      <span className="script-meta__pill script-meta__pill--size">{sizeLabel}</span>

      {lineCount !== undefined && (
        <span className="script-meta__pill script-meta__pill--size">
          {t(locale, "scripts.detail.lines", { n: lineCount })}
        </span>
      )}
    </div>
  );
}

export interface ScriptNoteBlockProps {
  note: ScriptNote;
  locale: Locale;
  className?: string;
}

/** Nota complementar opcional com link interno ou externo. */
export function ScriptNoteBlock({ note, locale, className }: ScriptNoteBlockProps) {
  const isExternal = note.linkHref?.startsWith("http") ?? false;

  return (
    <p className={className}>
      {note.text[locale]}
      {note.linkLabel && note.linkHref && (
        <>
          {" "}
          <a
            className="g-text-link"
            href={note.linkHref}
            target={isExternal ? "_blank" : undefined}
            rel={isExternal ? "noopener noreferrer" : undefined}
          >
            {note.linkLabel[locale]}
            {isExternal && <ArrowUpRight className="script-inline-arrow" aria-hidden="true" />}
          </a>
        </>
      )}
    </p>
  );
}
