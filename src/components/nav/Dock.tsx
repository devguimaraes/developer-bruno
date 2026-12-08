import {
  type ForwardRefExoticComponent,
  type HTMLAttributes,
  type KeyboardEvent,
  type MouseEvent,
  type Ref,
  type RefAttributes,
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import { Check, Copy } from "lucide-react";
import { Giro } from "@/components/brand/Giro";
import type { GiroState } from "@/components/brand/giro-states";
import { LanguageSwitch } from "@/components/giro/LanguageSwitch";
import { useNavigating } from "@/components/loader/navigation-state";
import { FolderCodeIcon } from "@/components/ui/folder-code";
import { HomeIcon } from "@/components/ui/home";
import { MailIcon } from "@/components/ui/mail";
import { NewspaperIcon } from "@/components/ui/newspaper";
import { TerminalIcon } from "@/components/ui/terminal";
import { UserIcon } from "@/components/ui/user";
import { contactData } from "@/config/site";
import { useGiroOnStage } from "@/hooks/useGiroOnStage";
import { useLocale } from "@/hooks/useLocale";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { t } from "@/lib/i18n";
import { getPageGiro, subscribePageGiro } from "@/lib/page-giro";
import {
  DOCK_ITEMS,
  type DockItem,
  type DockTone,
  dockIndexFor,
  dockToneFor,
  shouldHideDockForReading,
} from "./dock-map";
import type { DirectedMoment } from "./giro-director";
import { useDirectedMoment } from "./giro-director";
import { subscribeFrames } from "./scroll";
import { SCRIPTS_PATH, SECTION_IDS, islandLabel, routeSectionId } from "./sections";
import { resolveNavGiro, useGiroEggs } from "./useGiroEggs";
import { useMenuDismiss } from "./useMenuDismiss";
import { type PeekPose, peekKey, peekStyle, usePeek } from "./usePeek";
import { LOOK_PX, useScrollState } from "./useScrollState";

const COVER_MS = 420;
const COVER_FADE_MS = 240;
const COVER_FADE_DELAY_MS = 320;
// Logo depois de montar o estado ainda vai da home para a página real: o aviso do capítulo espera.
const SETTLE_MS = 1200;
const COPY_FEEDBACK_MS = 1800;
const DOCK_TOGGLE_ID = "dock-menu-toggle";
const DOCK_MENU_ID = "dock-menu";
// O Giro fica no meio e divide o trilho: dois ícones de cada lado.
const GIRO_AFTER = DOCK_ITEMS.length / 2;

const CONTACT_HREF = "/#contato";

interface AnimatedIconHandle {
  startAnimation: () => void;
  stopAnimation: () => void;
}

type DockIconComponent = ForwardRefExoticComponent<
  HTMLAttributes<HTMLDivElement> & { size?: number } & RefAttributes<AnimatedIconHandle>
>;

const DOCK_ICONS: Readonly<Record<DockItem["id"], DockIconComponent>> = {
  home: HomeIcon,
  about: UserIcon,
  projects: FolderCodeIcon,
  blog: NewspaperIcon,
};

function DockNavItem({
  item,
  active,
  reducedMotion,
  label,
  onItemClick,
}: {
  item: DockItem;
  active: boolean;
  reducedMotion: boolean;
  label: string;
  onItemClick?: (event: MouseEvent<HTMLAnchorElement>, item: DockItem) => void;
}) {
  const iconRef = useRef<AnimatedIconHandle>(null);
  const wasActive = useRef(active);

  useEffect(() => {
    if (reducedMotion) {
      iconRef.current?.stopAnimation();
      wasActive.current = active;
      return;
    }
    if (active && !wasActive.current) {
      iconRef.current?.startAnimation();
    } else if (!active && wasActive.current) {
      iconRef.current?.stopAnimation();
    }
    wasActive.current = active;
  }, [active, reducedMotion]);

  const Icon = DOCK_ICONS[item.id];
  const triggerAnimation = () => {
    if (!reducedMotion) iconRef.current?.startAnimation();
  };
  const resetIfInactive = () => {
    if (!active) iconRef.current?.stopAnimation();
  };

  return (
    <a
      className={["g-dock__item", active && "is-on"].filter(Boolean).join(" ")}
      href={item.href}
      aria-label={label}
      aria-current={active ? "page" : undefined}
      onMouseEnter={triggerAnimation}
      onMouseLeave={resetIfInactive}
      onFocus={triggerAnimation}
      onBlur={resetIfInactive}
      onClick={
        onItemClick
          ? event => {
              triggerAnimation();
              onItemClick(event, item);
            }
          : triggerAnimation
      }
    >
      <span className="g-dock__plate">
        <Icon ref={iconRef} className="g-dock__ico" size={23} />
        <span className="g-dock__label" aria-hidden="true">
          {label}
        </span>
      </span>
    </a>
  );
}

function DockSheet({
  progress,
  activeSheetId,
  reducedMotion,
  onNavigate,
  onContactClick,
}: {
  progress: number;
  activeSheetId: "scripts" | "contato" | null;
  reducedMotion: boolean;
  onNavigate?: () => void;
  onContactClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}) {
  const locale = useLocale();
  const panelRef = useRef<HTMLDivElement>(null);
  const scriptsIconRef = useRef<AnimatedIconHandle>(null);
  const mailIconRef = useRef<AnimatedIconHandle>(null);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "error">("idle");
  const copyTimerRef = useRef<number | undefined>(undefined);
  const mountedRef = useRef(true);

  useEffect(() => {
    mountedRef.current = true;
    panelRef.current?.querySelector("a")?.focus();
    if (!reducedMotion) {
      scriptsIconRef.current?.startAnimation();
      mailIconRef.current?.startAnimation();
    }
    return () => {
      mountedRef.current = false;
      window.clearTimeout(copyTimerRef.current);
    };
  }, [reducedMotion]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(contactData.email);
      if (!mountedRef.current) return;
      setCopyState("copied");
    } catch (error: unknown) {
      console.error("Failed to copy email:", error);
      if (!mountedRef.current) return;
      setCopyState("error");
    }
    window.clearTimeout(copyTimerRef.current);
    copyTimerRef.current = window.setTimeout(() => setCopyState("idle"), COPY_FEEDBACK_MS);
  };

  const copyLabel =
    copyState === "copied"
      ? t(locale, "contact.direct.copied")
      : copyState === "error"
        ? t(locale, "contact.direct.copy_failed")
        : t(locale, "contact.direct.copy");

  // Fechar pelo scrim desmonta o sheet com o foco dentro: devolve ao Giro que abriu o menu.
  const onScrimClick = () => {
    onNavigate?.();
    document.getElementById(DOCK_TOGGLE_ID)?.focus();
  };

  // Modal: o Tab circula dentro do sheet em vez de ir para a página atrás do scrim.
  const onSheetKeyDown = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key !== "Tab") return;
    const items = panelRef.current?.querySelectorAll<HTMLElement>("a[href], button");
    if (!items || items.length === 0) return;
    const first = items[0];
    const last = items[items.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  };

  return (
    <>
      <div className="g-dock-scrim" aria-hidden="true" onClick={onScrimClick} />
      <div
        ref={panelRef}
        id={DOCK_MENU_ID}
        className="g-dock-sheet"
        role="dialog"
        aria-modal="true"
        aria-label={t(locale, "global.main_nav_label")}
        onKeyDown={onSheetKeyDown}
      >
        <div className="g-dock-sheet__head">
          <span>{t(locale, "dock.more_label")}</span>
          <span className="g-dock-sheet__progress">{progress}%</span>
        </div>
        <div className="g-dock-sheet__list">
          <a
            className="g-dock-sheet__item"
            href={SCRIPTS_PATH}
            aria-current={activeSheetId === "scripts" ? "page" : undefined}
            onClick={onNavigate}
          >
            <span className="g-dock-sheet__item-main">
              <TerminalIcon ref={scriptsIconRef} className="g-dock-sheet__ico" size={18} />
              <span>{t(locale, "menu.scripts")}</span>
            </span>
            <span className="g-dock-sheet__meta">/scripts</span>
          </a>
          <a
            className="g-dock-sheet__item"
            href={CONTACT_HREF}
            aria-current={activeSheetId === "contato" ? "true" : undefined}
            onClick={event => {
              onContactClick?.(event);
              onNavigate?.();
            }}
          >
            <span className="g-dock-sheet__item-main">
              <MailIcon ref={mailIconRef} className="g-dock-sheet__ico" size={18} />
              <span>{t(locale, "menu.contact")}</span>
            </span>
            <span className="g-dock-sheet__meta">/#contato</span>
          </a>
          <button
            type="button"
            className="g-dock-sheet__item"
            data-copied={copyState === "copied" ? "true" : undefined}
            onClick={handleCopyEmail}
          >
            <span className="g-dock-sheet__item-main">
              {copyState === "copied" ? (
                <Check className="g-icon g-dock-sheet__ico" aria-hidden="true" />
              ) : (
                <Copy className="g-icon g-dock-sheet__ico" aria-hidden="true" />
              )}
              <span>{copyLabel}</span>
            </span>
            <span className="g-dock-sheet__meta">{contactData.email}</span>
          </button>
        </div>
        <div className="g-dock-sheet__divider" aria-hidden="true" />
        <div className="g-dock-sheet__row">
          <span>{t(locale, "language.group_label")}</span>
          <LanguageSwitch groupLabel={t(locale, "language.group_label")} />
        </div>
      </div>
    </>
  );
}

export interface DockTag {
  text: string;
  /** Muda a cada aviso, para a animação recomeçar mesmo com o mesmo texto. */
  key: number;
}

export interface DockViewProps {
  /** Destino aceso (índice em DOCK_ITEMS), ou null quando a rota não tem ícone próprio. */
  activeIndex: number | null;
  tone: DockTone;
  /** 0 a 100, lido da página inteira ou do artigo. */
  progress: number;
  /** Nome do capítulo que aparece acima do arco por um instante. */
  tag?: DockTag | null;
  /** O HomeGiro está em cena: o trilho mostra só o arco, sem rosto. */
  onStage?: boolean;
  /** Troca de página em curso: o Giro gira em carregando. */
  navigating?: boolean;
  /** Aba do navegador escondida: o Giro dorme. */
  asleep?: boolean;
  /** Atalho escondido: festa que roda uma vez. */
  celebrating?: boolean;
  /** Momento escolhido pelo diretor (giro-director): tonto, piscadela ou oi. */
  moment?: DirectedMoment;
  /** Giro pedido pela página do case, quando houver. */
  pageGiro?: GiroState | null;
  /** Espiando: o passo da leitura em curso. */
  peek?: PeekPose | null;
  /** Menu mobile aberto pelo Giro central. */
  menuOpen?: boolean;
  /** Destino ativo dentro do menu mobile (Scripts ou Contato). */
  activeSheetId?: "scripts" | "contato" | null;
  /** Recolhido durante rolagem de leitura num post do blog. */
  hidden?: boolean;
  reducedMotion?: boolean;
  coverRef?: Ref<HTMLSpanElement>;
  onItemClick?: (event: MouseEvent<HTMLAnchorElement>, item: DockItem) => void;
  onToggleMenu?: () => void;
  onCloseMenu?: () => void;
  onContactClick?: (event: MouseEvent<HTMLAnchorElement>) => void;
}

/** Trilho de ícones sem estado próprio. Só aparece no celular (some a partir de 768 px, no CSS). */
export function DockView({
  activeIndex,
  tone,
  progress,
  tag = null,
  onStage = false,
  navigating = false,
  asleep = false,
  celebrating = false,
  moment,
  pageGiro = null,
  peek = null,
  menuOpen = false,
  activeSheetId = null,
  hidden = false,
  reducedMotion = false,
  coverRef,
  onItemClick,
  onToggleMenu,
  onCloseMenu,
  onContactClick,
}: DockViewProps) {
  const locale = useLocale();
  const giro = resolveNavGiro({ navigating, celebrating, asleep, progress, pageGiro });
  const activeItem = activeIndex === null ? null : DOCK_ITEMS[activeIndex];
  const renderLink = (item: DockItem) => (
    <DockNavItem
      key={item.id}
      item={item}
      active={item === activeItem}
      reducedMotion={reducedMotion}
      label={t(locale, item.labelKey)}
      onItemClick={onItemClick}
    />
  );

  // Menu aberto: o Giro olha para cima, em direção ao sheet.
  const look = onStage
    ? undefined
    : menuOpen
      ? { x: 0, y: -LOOK_PX }
      : (peek?.look ?? { x: 0, y: 0 });

  return (
    <>
      <span className="g-dock__cover" ref={coverRef} aria-hidden="true" />
      {menuOpen && (
        <DockSheet
          progress={progress}
          activeSheetId={activeSheetId}
          reducedMotion={reducedMotion}
          onNavigate={onCloseMenu}
          onContactClick={onContactClick}
        />
      )}
      <nav
        className="g-dock"
        aria-label={t(locale, "tabs.label")}
        data-tone={tone}
        data-stage={onStage ? "true" : "false"}
        data-open={menuOpen ? "true" : undefined}
        data-hidden={hidden && !menuOpen ? "true" : undefined}
        // Escondido só por opacidade, o trilho seguiria no Tab e no leitor de tela.
        inert={hidden && !menuOpen}
      >
        {tag && !menuOpen && !hidden && (
          <span key={tag.key} className="g-dock__tag" aria-hidden="true">
            {tag.text}
          </span>
        )}
        <button
          type="button"
          id={DOCK_TOGGLE_ID}
          className="g-dock__ring"
          aria-expanded={menuOpen}
          aria-controls={DOCK_MENU_ID}
          aria-label={menuOpen ? t(locale, "menu.close") : t(locale, "menu.open")}
          onClick={onToggleMenu}
        >
          <span className="g-dock__giro" style={onStage || menuOpen ? undefined : peekStyle(peek)}>
            <Giro
              size={52}
              progress={progress}
              look={look}
              state={giro.state}
              hop={giro.hop && !onStage}
              // Só em repouso e com o rosto à vista: no pronto, na festa, no sono ou carregando,
              // o corpo já tem animação.
              moment={giro.state === "idle" && !onStage && !menuOpen ? moment : undefined}
              className={giro.party ? "is-party" : undefined}
            />
          </span>
          <span className="g-dock__hub-pill" aria-hidden="true">
            {menuOpen ? t(locale, "dock.close_badge") : t(locale, "dock.menu_badge")}
          </span>
        </button>
        {DOCK_ITEMS.slice(0, GIRO_AFTER).map(renderLink)}
        {/* O lugar do Giro: reserva o vão recortado entre os dois pares de abas. */}
        <span className="g-dock__hub" aria-hidden="true" />
        {DOCK_ITEMS.slice(GIRO_AFTER).map(renderLink)}
      </nav>
    </>
  );
}

/** Rola até o capítulo de uma vez: o disco de cor cobre o salto. */
function jumpToSection(sectionId: string): void {
  const target = document.getElementById(sectionId);
  const top =
    sectionId === "hero" || !target ? 0 : target.getBoundingClientRect().top + window.scrollY;
  window.scrollTo({ top, behavior: "instant" });
}

/** A cor do destino abre como disco a partir do ícone, cobre o salto e some. */
function playCover(
  cover: HTMLElement,
  origin: Element,
  color: DockItem["cover"],
  then: () => void
): void {
  for (const animation of cover.getAnimations()) animation.cancel();
  const box = origin.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  const radius =
    Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y)) + 30;
  cover.style.background = color === "azul" ? "var(--azul-sinal)" : "var(--papel)";
  cover.style.visibility = "visible";
  const open = cover.animate(
    [
      { clipPath: `circle(0px at ${x}px ${y}px)` },
      { clipPath: `circle(${radius}px at ${x}px ${y}px)` },
    ],
    { duration: COVER_MS, easing: "cubic-bezier(0.55, 0.085, 0.68, 0.53)", fill: "forwards" }
  );
  open.onfinish = () => {
    then();
    const fade = cover.animate([{ opacity: 1 }, { opacity: 0 }], {
      duration: COVER_FADE_MS,
      delay: COVER_FADE_DELAY_MS,
      fill: "forwards",
    });
    fade.onfinish = () => {
      for (const animation of cover.getAnimations()) animation.cancel();
      cover.style.visibility = "hidden";
    };
  };
}

/** Esconde o trilho ao rolar para baixo em artigos ([data-reading-root]) e revela ao subir. */
function useReadingDockHide(progress: number, menuOpen: boolean): boolean {
  const [hidden, setHidden] = useState(false);
  const progressRef = useRef(progress);
  const menuOpenRef = useRef(menuOpen);
  progressRef.current = progress;
  menuOpenRef.current = menuOpen;

  useEffect(() => {
    if (menuOpen) setHidden(false);
  }, [menuOpen]);

  useEffect(() => {
    let lastY = window.scrollY;
    let accumulated = 0;
    let lastDir = 0;
    let currentHidden = false;
    // O artigo só muda na troca de página: lê uma vez aqui e de novo no reset, não a cada frame.
    let isReadingArticle = document.querySelector("[data-reading-root]") !== null;

    const reset = () => {
      isReadingArticle = document.querySelector("[data-reading-root]") !== null;
      lastY = window.scrollY;
      accumulated = 0;
      lastDir = 0;
      if (currentHidden) {
        currentHidden = false;
        setHidden(false);
      }
    };

    const unsubscribe = subscribeFrames(() => {
      const y = window.scrollY;
      const delta = y - lastY;
      lastY = y;

      if (delta !== 0) {
        const dir = delta > 0 ? 1 : -1;
        accumulated = dir === lastDir ? accumulated + delta : delta;
        lastDir = dir;
      }

      const next = shouldHideDockForReading({
        isReadingArticle,
        menuOpen: menuOpenRef.current,
        scrollY: y,
        accumulatedDelta: accumulated,
        progress: progressRef.current,
        currentlyHidden: currentHidden,
      });

      if (next !== currentHidden) {
        currentHidden = next;
        accumulated = 0;
        setHidden(next);
      }
    });

    // after-swap lê o artigo novo; page-load roda depois de o ClientRouter restaurar o scroll,
    // para o primeiro frame não ver o salto do voltar como rolagem para baixo.
    document.addEventListener("astro:after-swap", reset);
    document.addEventListener("astro:page-load", reset);
    return () => {
      unsubscribe();
      document.removeEventListener("astro:after-swap", reset);
      document.removeEventListener("astro:page-load", reset);
    };
  }, []);

  return hidden && !menuOpen;
}

/** Trilho ligado à página: 4 abas, Giro central como botão do menu e auto-hide em artigos. */
export function Dock() {
  const locale = useLocale();
  const reducedMotion = useReducedMotion();
  const scroll = useScrollState(SECTION_IDS);
  const navigating = useNavigating();
  const { asleep, celebrating } = useGiroEggs();
  const pageGiro = useSyncExternalStore(subscribePageGiro, getPageGiro, () => null);
  const moment = useDirectedMoment();
  const onStage = useGiroOnStage();
  const coverRef = useRef<HTMLSpanElement>(null);
  const mountedAt = useRef(performance.now());
  const [tag, setTag] = useState<DockTag | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);

  const closeMenu = useCallback(() => setMenuOpen(false), []);
  useMenuDismiss(menuOpen, closeMenu, DOCK_TOGGLE_ID, DOCK_MENU_ID);

  const hidden = useReadingDockHide(scroll.progress, menuOpen);
  const activeIndex = dockIndexFor(scroll.pathname, scroll.activeId);
  const tone = dockToneFor(scroll.pathname, scroll.activeId);
  const label = islandLabel(locale, scroll.activeId, scroll.pathname);
  const activeSheetId: "scripts" | "contato" | null =
    routeSectionId(scroll.pathname) === "scripts"
      ? "scripts"
      : scroll.pathname === "/" && scroll.activeId === "contato"
        ? "contato"
        : null;

  // Espiando só em repouso, visível e com o rosto à vista.
  const peek = usePeek(
    peekKey(scroll.pathname, scroll.activeId),
    !onStage &&
      !menuOpen &&
      !hidden &&
      !reducedMotion &&
      moment === undefined &&
      !navigating &&
      !asleep &&
      !celebrating &&
      pageGiro === null &&
      scroll.progress < 100
  );

  const lastLabel = useRef(label);
  useEffect(() => {
    if (lastLabel.current === label) return;
    lastLabel.current = label;
    if (label === "" || performance.now() - mountedAt.current < SETTLE_MS) return;
    setTag(previous => ({ text: label, key: (previous?.key ?? 0) + 1 }));
  }, [label]);

  const onItemClick = (event: MouseEvent<HTMLAnchorElement>, item: DockItem) => {
    setMenuOpen(false);
    // Fora da home é navegação normal, a cargo do ClientRouter.
    if (scroll.pathname !== "/" || item.opensPage) return;
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    const cover = coverRef.current;
    if (reducedMotion || !cover || typeof cover.animate !== "function") {
      jumpToSection(item.sectionId);
      return;
    }
    // Se o ClientRouter trocar de página durante o disco, o salto não rola a página nova.
    playCover(cover, event.currentTarget, item.cover, () => {
      if (window.location.pathname === "/") jumpToSection(item.sectionId);
    });
  };

  const onContactClick = (event: MouseEvent<HTMLAnchorElement>) => {
    if (scroll.pathname !== "/") return;
    if (event.defaultPrevented || event.button !== 0) return;
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    jumpToSection("contato");
  };

  return (
    <DockView
      activeIndex={activeIndex}
      tone={tone}
      progress={scroll.progress}
      tag={tag}
      onStage={onStage}
      navigating={navigating}
      asleep={asleep}
      celebrating={celebrating}
      moment={moment}
      pageGiro={pageGiro}
      peek={peek}
      menuOpen={menuOpen}
      activeSheetId={activeSheetId}
      hidden={hidden}
      reducedMotion={reducedMotion}
      coverRef={coverRef}
      onItemClick={onItemClick}
      onToggleMenu={() => setMenuOpen(open => !open)}
      onCloseMenu={closeMenu}
      onContactClick={onContactClick}
    />
  );
}
