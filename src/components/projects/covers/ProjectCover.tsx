import { type ComponentType, useEffect, useRef, useState } from "react";
import type { Project } from "@/data/projects";
import type { Locale } from "@/lib/i18n";
import { COVER_GESTURE, type CoverFrame, type CoverMode } from "./cover-frame";
import { coverCopy } from "./copy";
import { CoverLabels } from "./CoverParts";
import { AtlasScene, DanilaScene, EntreScene, MoviesScene, MultiScene } from "./scenes";

type Slug = Project["slug"];

/** Cena e superfície de cada case. Um slug sem capa quebra o tipo. */
type CoverSurface = "azul" | "tinta" | "papel";

const COVERS: Record<Slug, { surface: CoverSurface; Scene: ComponentType<{ locale: Locale }> }> = {
  "estudio-entre": { surface: "azul", Scene: EntreScene },
  "agencia-multi-br": { surface: "papel", Scene: MultiScene },
  "atlas-marine-solutions": { surface: "tinta", Scene: AtlasScene },
  "movies-bremen": { surface: "azul", Scene: MoviesScene },
  "danila-rizo-palmieri": { surface: "tinta", Scene: DanilaScene },
};

interface ProjectCoverProps {
  slug: Slug;
  locale: Locale;
  /** Ver coverMode: quem decide é a cena da home ou a página do case. */
  mode: CoverMode;
}

/**
 * Capa em SVG de um case (#141). O quadro fica em data-frame e o CSS (giro-capas.css) põe cada
 * peça no lugar, com transição. O gesto toca uma vez: depois a capa fica no quadro final.
 */
export function ProjectCover({ slug, locale, mode }: ProjectCoverProps) {
  const { surface, Scene } = COVERS[slug];
  const [frame, setFrame] = useState<CoverFrame>("intro");
  const played = useRef(false);

  useEffect(() => {
    if (mode === "intro") return;
    if (mode === "done" || played.current) {
      if (mode !== "rest") setFrame("3");
      return;
    }
    if (mode === "rest") {
      setFrame("1");
      return;
    }
    played.current = true;
    setFrame("1");
    const toGesture = window.setTimeout(() => setFrame("2"), COVER_GESTURE.start);
    const toDone = window.setTimeout(() => setFrame("3"), COVER_GESTURE.start + COVER_GESTURE.hold);
    return () => {
      window.clearTimeout(toGesture);
      window.clearTimeout(toDone);
    };
  }, [mode]);

  const copy = coverCopy[slug];
  // O viewBox enquadra só o conteúdo (painel e Giro, com respiro) em meet: ele cabe inteiro em
  // qualquer caixa, e o resto do quadro 1600 × 1000 aparece nas sobras (overflow visível).
  return (
    <div className={`capa-frame capa-frame--${surface}`}>
      <svg
        className={`capa capa--${slug}`}
        viewBox="150 30 1300 870"
        preserveAspectRatio="xMidYMid meet"
        role="img"
        aria-label={copy.aria[locale]}
        data-frame={frame}
      >
        <Scene locale={locale} />
      </svg>
      <CoverLabels
        top={copy.top[locale]}
        caption={copy.caption[locale]}
        bottom={copy.bottom[locale]}
      />
    </div>
  );
}
