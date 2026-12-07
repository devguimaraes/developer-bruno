import type { ScriptOs } from "@/lib/scripts/schema";

const OS_NAMES: Readonly<Record<ScriptOs, string>> = {
  linux: "Linux",
  macos: "macOS",
  windows: "Windows",
};

function OsGlyph({ os }: { os: ScriptOs }) {
  if (os === "linux") {
    // Ícone de terminal minimalista (representa Linux/Unix CLI).
    return (
      <svg
        className="script-os__icon"
        viewBox="0 0 16 16"
        width="14"
        height="14"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M3 4.5 6.5 8 3 11.5" />
        <path d="M8.5 11.5H13" />
      </svg>
    );
  }

  if (os === "macos") {
    return (
      <svg
        className="script-os__icon"
        viewBox="0 0 16 16"
        width="14"
        height="14"
        fill="currentColor"
        aria-hidden="true"
      >
        <path d="M11.6 8.4c0-1.6 1.3-2.4 1.4-2.5-.8-1.1-2-1.3-2.4-1.3-1-.1-2 .6-2.5.6-.5 0-1.3-.6-2.2-.6-1.1 0-2.2.7-2.8 1.7-1.2 2.1-.3 5.2.8 6.9.6.8 1.2 1.7 2.1 1.7.8 0 1.2-.5 2.2-.5 1 0 1.3.5 2.2.5.9 0 1.5-.8 2.1-1.7.6-.9.9-1.8.9-1.9-.1 0-1.8-.7-1.8-2.9ZM9.9 3.6c.5-.6.8-1.4.7-2.2-.7 0-1.5.5-2 1.1-.4.5-.8 1.3-.7 2.1.8.1 1.5-.4 2-1Z" />
      </svg>
    );
  }

  return (
    <svg
      className="script-os__icon"
      viewBox="0 0 16 16"
      width="14"
      height="14"
      fill="currentColor"
      aria-hidden="true"
    >
      <path d="M2 3.4 7.4 2.6v4.9H2V3.4Zm6.3-.9L14 1.7v5.8H8.3V2.5ZM2 8.5h5.4v4.9L2 12.6V8.5Zm6.3 0H14v5.8l-5.7-.8V8.5Z" />
    </svg>
  );
}

export interface OsBadgeProps {
  osList: readonly ScriptOs[];
  accessiblePrefix: string;
}

/** Pill de sistemas suportados com ícones nítidos e lista falada por leitor de tela. */
export function OsBadge({ osList, accessiblePrefix }: OsBadgeProps) {
  const names = osList.map(os => OS_NAMES[os]).join(", ");

  return (
    <span className="script-meta__pill script-os" title={names}>
      <span className="g-sr">{`${accessiblePrefix}: ${names}`}</span>
      {osList.map((os, index) => (
        <span key={os} className="script-os__entry" aria-hidden="true">
          {index > 0 && <span className="script-os__dot">·</span>}
          <OsGlyph os={os} />
        </span>
      ))}
    </span>
  );
}
