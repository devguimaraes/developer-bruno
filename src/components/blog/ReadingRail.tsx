import { Giro } from "@/components/brand/Giro";
import { useLocale } from "@/hooks/useLocale";
import { t } from "@/lib/i18n";
import { TEXT_SIZES, type TextSize } from "./reading-rail";

interface ReadingRailProps {
  /** 0 a 100. */
  progress: number;
  /** "18% lido" ou "lido até o fim". */
  progressText: string;
  /** Minutos restantes; nulo quando o tempo de leitura não é um número ou já acabou. */
  remaining: number | null;
  size: TextSize;
  onSmaller: () => void;
  onBigger: () => void;
}

/** Trilho ao lado do texto: Giro com o progresso, minutos restantes e o tamanho do texto. */
export function ReadingRail({
  progress,
  progressText,
  remaining,
  size,
  onSmaller,
  onBigger,
}: ReadingRailProps) {
  const locale = useLocale();
  const smallest = size === TEXT_SIZES[0];
  const biggest = size === TEXT_SIZES[TEXT_SIZES.length - 1];

  return (
    <aside className="post-reading" aria-label={t(locale, "post.reading_label")}>
      <div className="post-reading__status">
        <Giro state="loading" progress={progress} size={32} />
        <p className="micro">{progressText}</p>
      </div>
      <div className="post-reading__bar" aria-hidden="true">
        <span style={{ width: `${progress}%` }} />
      </div>
      {remaining ? (
        <p className="micro post-reading__left">
          {t(locale, "post.minutes_left", { n: remaining })}
        </p>
      ) : null}
      <fieldset className="post-reading__size" aria-label={t(locale, "post.text_size")}>
        <button
          type="button"
          className="post-reading__step post-reading__step--down"
          aria-label={t(locale, "post.text_smaller")}
          disabled={smallest}
          onClick={onSmaller}
        >
          A−
        </button>
        <span className="micro" aria-live="polite">
          {`${size}px`}
        </span>
        <button
          type="button"
          className="post-reading__step post-reading__step--up"
          aria-label={t(locale, "post.text_bigger")}
          disabled={biggest}
          onClick={onBigger}
        >
          A+
        </button>
      </fieldset>
    </aside>
  );
}
