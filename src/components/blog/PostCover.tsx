import { Pause, Play, RotateCcw } from "lucide-react";
import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";
import { Giro } from "@/components/brand/Giro";
import { useLocale } from "@/hooks/useLocale";
import { useReducedMotion } from "@/hooks/useReducedMotion";
import { coverTone, coverWord } from "@/lib/blog/cover";
import { t } from "@/lib/i18n";
import type { BlogCover } from "@/types/blog";

/**
 * Onde a capa aparece. `hero` e `inline` tocam mídia de verdade; nas outras o vídeo é só o pôster,
 * porque a capa inteira é um link para o post.
 */
export type CoverVariant = "hero" | "feature" | "row" | "thumb" | "inline";

type MediaState = "idle" | "loading" | "playing" | "paused" | "error";

interface PostCoverProps {
  slug: string;
  cover?: BlogCover;
  word: { coverWord?: string; tags: readonly string[] };
  variant: CoverVariant;
  /** Capa que é o LCP da página: sem lazy load e com fetchpriority alta. */
  priority?: boolean;
  /** Selo por cima da capa (ex.: "em destaque"). */
  badge?: ReactNode;
  className?: string;
}

const PLAYS_INLINE: ReadonlySet<CoverVariant> = new Set(["hero", "inline"]);

/** Capa do post: mídia quando houver, capa tipográfica quando não. */
export function PostCover({
  slug,
  cover,
  word,
  variant,
  priority = false,
  badge,
  className,
}: PostCoverProps) {
  const classes = ["b-cover", className].filter(Boolean).join(" ");
  if (!cover) {
    const text = coverWord(word);
    // O CSS encolhe a palavra pelo número de letras, para "React" caber na miniatura como "IA".
    const style = { "--b-letters": text.length } as CSSProperties;
    return (
      <div
        className={classes}
        data-variant={variant}
        data-type="type"
        data-tone={coverTone(slug)}
        style={style}
      >
        <span className="b-cover__word" aria-hidden="true">
          {text}
        </span>
        {badge}
      </div>
    );
  }
  return (
    <div className={classes} data-variant={variant} data-type={cover.type}>
      <CoverMedia cover={cover} variant={variant} priority={priority} />
      {badge}
    </div>
  );
}

function CoverMedia({
  cover,
  variant,
  priority,
}: {
  cover: BlogCover;
  variant: CoverVariant;
  priority: boolean;
}) {
  const poster = cover.type === "image" ? cover.src : cover.poster;

  if (cover.type === "image" || (cover.type === "video" && !PLAYS_INLINE.has(variant))) {
    return (
      <>
        {poster ? (
          <PosterImage
            cover={cover}
            src={poster}
            alt={variant === "thumb" ? "" : cover.alt}
            priority={priority}
          />
        ) : null}
        {cover.type === "video" ? (
          <span className="b-cover__play-badge" aria-hidden="true">
            <Play className="g-icon" />
          </span>
        ) : null}
      </>
    );
  }

  if (cover.type === "gif") {
    return <LoopVideo cover={cover} interactive={variant !== "thumb"} />;
  }

  return <PlayableVideo cover={cover} priority={priority} />;
}

function PosterImage({
  cover,
  src,
  alt,
  priority,
}: {
  cover: BlogCover;
  src: string;
  alt: string;
  priority: boolean;
}) {
  const [failed, setFailed] = useState(false);
  // Trocar a key remonta o <img> e pede o arquivo de novo.
  const [attempt, setAttempt] = useState(0);
  if (failed) {
    return (
      <MediaError
        cover={cover}
        onRetry={() => {
          setFailed(false);
          setAttempt(value => value + 1);
        }}
      />
    );
  }
  return (
    <img
      key={attempt}
      className="b-cover__media"
      src={src}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      fetchPriority={priority ? "high" : "auto"}
      decoding="async"
      style={cover.focus ? { objectPosition: cover.focus } : undefined}
      onError={() => setFailed(true)}
    />
  );
}

function MediaError({ cover, onRetry }: { cover: BlogCover; onRetry: () => void }) {
  const locale = useLocale();
  return (
    <div className="b-cover__error g-tinta" role="status">
      <Giro state="error" size={44} />
      <p>{t(locale, cover.type === "image" ? "media.error_image" : "media.error_video")}</p>
      <button type="button" className="b-cover__retry" onClick={onRetry}>
        <RotateCcw className="g-icon" aria-hidden="true" />
        {t(locale, "media.retry")}
      </button>
    </div>
  );
}

function MediaLoading() {
  const locale = useLocale();
  return (
    <div className="b-cover__loading" role="status" aria-label={t(locale, "media.loading")}>
      <Giro state="loading" size={44} />
    </div>
  );
}

/**
 * GIF servido como vídeo curto, mudo e em loop. Não leva `autoplay` no HTML: tocaria antes da
 * hidratação, sem respeitar o movimento reduzido. Com ele ligado, quem lê dá o play.
 */
function LoopVideo({ cover, interactive }: { cover: BlogCover; interactive: boolean }) {
  const locale = useLocale();
  const reducedMotion = useReducedMotion();
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<MediaState>("idle");
  const [userPaused, setUserPaused] = useState(false);

  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (reducedMotion || userPaused) {
      video.pause();
      return;
    }
    // Navegador que bloqueia o play automático deixa o loop parado, com o botão de tocar.
    video.play().catch(() => setState("paused"));
  }, [reducedMotion, userPaused]);

  const paused = state !== "playing";

  function toggle() {
    const video = ref.current;
    if (!video) return;
    if (paused) {
      setUserPaused(false);
      video.play().catch(() => setState("paused"));
    } else {
      setUserPaused(true);
      video.pause();
    }
  }

  function retry() {
    setState("idle");
    ref.current?.load();
  }

  return (
    <>
      <video
        ref={ref}
        className="b-cover__media"
        src={cover.src}
        poster={cover.poster}
        muted
        loop
        playsInline
        preload="metadata"
        aria-label={cover.alt}
        style={cover.focus ? { objectPosition: cover.focus } : undefined}
        onPlaying={() => setState("playing")}
        onPause={() => setState("paused")}
        onError={() => setState("error")}
      />
      <span className="b-cover__pill">{t(locale, "media.gif_badge")}</span>
      {interactive && state !== "error" ? (
        <button
          type="button"
          className="b-cover__toggle"
          aria-label={t(locale, paused ? "media.play_animation" : "media.pause_animation")}
          onClick={toggle}
        >
          {paused ? (
            <Play className="g-icon" aria-hidden="true" />
          ) : (
            <Pause className="g-icon" aria-hidden="true" />
          )}
        </button>
      ) : null}
      {state === "error" ? <MediaError cover={cover} onRetry={retry} /> : null}
    </>
  );
}

/** Vídeo com pôster e play em lima. Os controles nativos entram depois do primeiro play. */
function PlayableVideo({ cover, priority }: { cover: BlogCover; priority: boolean }) {
  const locale = useLocale();
  const ref = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<MediaState>("idle");

  function start() {
    const video = ref.current;
    if (!video) return;
    setState("loading");
    // Falha de carga chega pelo onError. Aqui só sobra recusa do navegador: volta ao pôster.
    video.play().catch(() => setState(current => (current === "error" ? current : "idle")));
  }

  function retry() {
    setState("idle");
    ref.current?.load();
  }

  return (
    <>
      <video
        ref={ref}
        className="b-cover__media"
        src={cover.src}
        poster={cover.poster}
        playsInline
        preload={priority ? "metadata" : "none"}
        controls={state === "playing" || state === "paused"}
        aria-label={cover.alt}
        style={cover.focus ? { objectPosition: cover.focus } : undefined}
        onWaiting={() => setState("loading")}
        onPlaying={() => setState("playing")}
        onPause={() => setState(current => (current === "error" ? current : "paused"))}
        onError={() => setState("error")}
      >
        <track kind="captions" src={cover.captions} srcLang="pt" label="Português" default />
      </video>
      {state === "idle" ? (
        <button
          type="button"
          className="b-cover__play"
          aria-label={t(locale, "media.play_video")}
          onClick={start}
        >
          <Play className="g-icon" aria-hidden="true" />
        </button>
      ) : null}
      {state === "loading" ? <MediaLoading /> : null}
      {state === "error" ? <MediaError cover={cover} onRetry={retry} /> : null}
    </>
  );
}
