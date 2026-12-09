import { Copy } from "lucide-react";
import { useEffect, useState } from "react";
import { Giro } from "../brand/Giro";
import { Button } from "./Button";

/** Tempo que o estado copiado fica na tela antes de voltar ao repouso. */
export const COPIED_FEEDBACK_MS = 1800;

type CopyStatus = "idle" | "copied" | "error";

export interface CopyButtonProps {
  /**
   * Texto que vai para a área de transferência, ou uma função que o busca no clique
   * (ex.: o arquivo de um script), para não carregar o texto antes da hora.
   */
  value: string | (() => Promise<string>);
  copyLabel: string;
  copiedLabel: string;
  /** Texto curto no próprio botão, como "Não deu para copiar". */
  errorLabel: string;
  /** Instrução de correção. Fica embaixo do botão, nunca dentro dele (decisão 57). */
  errorHint: string;
  /** Nome acessível quando o texto visível não distingue o botão, como "Copiar o código de tsx". */
  accessibleName?: string;
}

/** Botão que copia um texto e responde no próprio lugar, sem toast. */
export function CopyButton({
  value,
  copyLabel,
  copiedLabel,
  errorLabel,
  errorHint,
  accessibleName,
}: CopyButtonProps) {
  const [status, setStatus] = useState<CopyStatus>("idle");

  useEffect(() => {
    if (status !== "copied") return;
    const timer = window.setTimeout(() => setStatus("idle"), COPIED_FEEDBACK_MS);
    return () => window.clearTimeout(timer);
  }, [status]);

  async function handleClick() {
    try {
      if (typeof value === "string") {
        await navigator.clipboard.writeText(value);
      } else if (
        typeof ClipboardItem === "function" &&
        typeof navigator.clipboard.write === "function"
      ) {
        // A promessa vai dentro do ClipboardItem porque o Safari perde o gesto do clique
        // depois de um await, e aí writeText falha.
        const blob = value().then(text => new Blob([text], { type: "text/plain" }));
        await navigator.clipboard.write([new ClipboardItem({ "text/plain": blob })]);
      } else {
        await navigator.clipboard.writeText(await value());
      }
      setStatus("copied");
    } catch (error) {
      console.error("Failed to copy text:", error);
      setStatus("error");
    }
  }

  const visibleLabel =
    status === "copied" ? copiedLabel : status === "error" ? errorLabel : copyLabel;
  // No repouso, o nome longo distingue blocos. Nos outros estados, o anúncio é o que mudou.
  const accessibleLabel = accessibleName && status === "idle" ? accessibleName : visibleLabel;

  return (
    <div className="flex flex-col items-start gap-2" aria-live="polite">
      <Button
        variant="secondary"
        size="sm"
        onClick={handleClick}
        aria-label={accessibleName ? accessibleLabel : undefined}
        lead={
          status === "error" ? (
            <Giro state="error" />
          ) : status === "copied" ? (
            // Sucesso pequeno, reação pequena: piscadela em vez do pronto inteiro.
            <Giro moment="wink" />
          ) : (
            <Copy className="g-icon" aria-hidden="true" />
          )
        }
      >
        {visibleLabel}
      </Button>
      {status === "error" && <p className="micro text-s-muted">{errorHint}</p>}
    </div>
  );
}
