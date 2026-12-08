import {
  Check,
  ChevronDown,
  ExternalLink,
  FileText,
  Link,
  Sparkles,
  Terminal,
  X,
} from "lucide-react";
import type { CSSProperties, KeyboardEvent, ReactNode } from "react";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { Button } from "@/components/giro/Button";
import { COPIED_FEEDBACK_MS } from "@/components/giro/CopyButton";
import { useMenuDismiss } from "@/components/nav/useMenuDismiss";
import { useLocale } from "@/hooks/useLocale";
import { aiLinks, claudeCodeCommand, postUrls, shareLinks } from "@/lib/blog/share";
import { t } from "@/lib/i18n";
import {
  ClaudeIcon,
  LinkedInIcon,
  OpenAIIcon,
  RedditIcon,
  WhatsAppIcon,
  XIcon,
} from "./share-icons";

export interface ShareBarProps {
  /** Título do post, usado no texto dos links de compartilhar. */
  title: string;
  slug: string;
  /** O post inteiro em Markdown (postToMarkdown), para o "Copiar como Markdown". */
  markdown: string;
}

type CopyStatus = "idle" | "copied" | "error";

function useCopy(value: string): [CopyStatus, () => void] {
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), COPIED_FEEDBACK_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  const copy = useCallback(() => {
    // Sem a API (contexto inseguro, navegador antigo) a chamada lançaria TypeError fora do .then.
    if (!navigator.clipboard) {
      console.error("Failed to copy text: Clipboard API unavailable");
      setStatus("error");
      return;
    }
    // writeText roda na hora, dentro do gesto do clique: sem fetch nem await antes.
    navigator.clipboard.writeText(value).then(
      () => setStatus("copied"),
      (error: unknown) => {
        console.error("Failed to copy text:", error);
        setStatus("error");
      }
    );
  }, [value]);

  return [status, copy];
}

interface Destination {
  key: "whatsapp" | "x" | "linkedin" | "reddit";
  icon: ReactNode;
  /** Tamanho do logo no computador e no celular, em px. */
  size: [number, number];
}

const destinations: Destination[] = [
  { key: "whatsapp", icon: <WhatsAppIcon />, size: [18, 17] },
  { key: "x", icon: <XIcon />, size: [16, 15] },
  { key: "linkedin", icon: <LinkedInIcon />, size: [16, 15] },
  { key: "reddit", icon: <RedditIcon />, size: [18, 17] },
];

/** Itens de foco do menu. O botão de fechar só existe no celular: no computador fica com display none. */
function focusableItems(menu: HTMLElement | null): HTMLElement[] {
  if (!menu) return [];
  return Array.from(menu.querySelectorAll<HTMLElement>("a[href], button")).filter(
    item => getComputedStyle(item).display !== "none"
  );
}

function iconStyle([desktop, mobile]: [number, number]): CSSProperties {
  return { "--ic": `${desktop}px`, "--ic-m": `${mobile}px` } as CSSProperties;
}

export function ShareBar({ title, slug, markdown }: ShareBarProps) {
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const toggleId = useId();
  const menuId = useId();
  const menuRef = useRef<HTMLDivElement>(null);

  const urls = postUrls(slug);
  const links = shareLinks({ title, url: urls.page });
  const ai = aiLinks(urls.markdown);
  const command = claudeCodeCommand(urls.markdown);

  const [linkStatus, copyLink] = useCopy(urls.page);
  const [markdownStatus, copyMarkdown] = useCopy(markdown);
  const [commandStatus, copyCommand] = useCopy(command);

  const close = useCallback(() => setOpen(false), []);
  useMenuDismiss(open, close, toggleId, menuId);

  useEffect(() => {
    if (!open) return;
    focusableItems(menuRef.current)[0]?.focus();
  }, [open]);

  function handleMenuKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "Tab") return;
    const focusable = focusableItems(menuRef.current);
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  const linkLabel =
    linkStatus === "copied"
      ? t(locale, "post.link.copied")
      : linkStatus === "error"
        ? t(locale, "post.link.copy_error")
        : t(locale, "post.link.copy");

  const markdownLabel =
    markdownStatus === "copied"
      ? t(locale, "share.markdown_copied")
      : markdownStatus === "error"
        ? t(locale, "share.copy_error")
        : t(locale, "share.copy_markdown");

  const commandLabel =
    commandStatus === "copied"
      ? t(locale, "share.command_copied")
      : commandStatus === "error"
        ? t(locale, "share.copy_error")
        : t(locale, "share.copy_command");

  return (
    <fieldset className="b-share" aria-label={t(locale, "share.label")}>
      <button
        type="button"
        className="b-share__btn b-share__btn--copy"
        data-status={linkStatus}
        aria-label={linkLabel}
        title={linkLabel}
        onClick={copyLink}
      >
        {linkStatus === "copied" ? (
          <Check className="g-icon" aria-hidden="true" />
        ) : (
          <Link className="g-icon" aria-hidden="true" />
        )}
      </button>
      {destinations.map(({ key, icon, size }) => (
        <a
          key={key}
          className="b-share__btn"
          href={links[key]}
          target="_blank"
          rel="noopener noreferrer"
          aria-label={t(locale, `share.${key}`)}
          title={t(locale, `share.${key}`)}
          style={iconStyle(size)}
        >
          {icon}
        </a>
      ))}
      <span className="b-share__sep" aria-hidden="true" />
      <Button
        id={toggleId}
        variant="secondary"
        size="sm"
        className="b-share__ai"
        aria-expanded={open}
        aria-controls={menuId}
        aria-haspopup="dialog"
        onClick={() => setOpen(value => !value)}
        lead={<Sparkles className="g-icon" aria-hidden="true" />}
      >
        {t(locale, "share.ai_button")}
        <ChevronDown className="g-icon b-share__chevron" aria-hidden="true" />
      </Button>
      <div className="b-share__status" role="status">
        {linkStatus === "error" ? t(locale, "post.link.copy_error") : null}
      </div>

      {open && (
        <>
          <div className="b-share__backdrop" aria-hidden="true" />
          <div
            id={menuId}
            ref={menuRef}
            className="b-share__menu"
            role="dialog"
            aria-label={t(locale, "share.ai_button")}
            onKeyDown={handleMenuKeyDown}
          >
            <div className="b-share__menu-head">
              <p className="b-share__menu-label">{t(locale, "share.ai_menu_label")}</p>
              <button
                type="button"
                className="b-share__close"
                aria-label={t(locale, "share.close")}
                onClick={() => {
                  close();
                  document.getElementById(toggleId)?.focus();
                }}
              >
                <X className="g-icon" aria-hidden="true" />
              </button>
            </div>
            <a className="b-share__item" href={ai.claude} target="_blank" rel="noopener noreferrer">
              <ClaudeIcon className="b-share__item-logo" />
              <span className="b-share__item-text">
                <span className="b-share__item-title">{t(locale, "share.ai_claude")}</span>
                <span className="b-share__item-hint">{t(locale, "share.ai_claude_hint")}</span>
              </span>
              <ExternalLink className="g-icon b-share__item-out" aria-hidden="true" />
            </a>
            <a
              className="b-share__item"
              href={ai.chatgpt}
              target="_blank"
              rel="noopener noreferrer"
            >
              <OpenAIIcon className="b-share__item-logo" />
              <span className="b-share__item-text">
                <span className="b-share__item-title">{t(locale, "share.ai_chatgpt")}</span>
                <span className="b-share__item-hint">{t(locale, "share.ai_chatgpt_hint")}</span>
              </span>
              <ExternalLink className="g-icon b-share__item-out" aria-hidden="true" />
            </a>
            <button
              type="button"
              className="b-share__item"
              data-status={markdownStatus}
              onClick={copyMarkdown}
            >
              <FileText className="g-icon b-share__item-logo" aria-hidden="true" />
              <span className="b-share__item-text" aria-live="polite">
                <span className="b-share__item-title">{markdownLabel}</span>
                <span className="b-share__item-hint">{t(locale, "share.copy_markdown_hint")}</span>
              </span>
            </button>
            <div className="b-share__cc">
              <div className="b-share__cc-head">
                <span className="b-share__cc-label">
                  <Terminal className="g-icon" aria-hidden="true" />
                  {t(locale, "share.claude_code")}
                </span>
                <button
                  type="button"
                  className="b-share__cc-copy"
                  data-status={commandStatus}
                  onClick={copyCommand}
                  aria-live="polite"
                >
                  {commandLabel}
                </button>
              </div>
              <code className="b-share__cc-code">{command}</code>
            </div>
          </div>
        </>
      )}
    </fieldset>
  );
}
