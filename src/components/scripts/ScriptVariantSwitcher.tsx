export interface ScriptVariantSwitcherProps {
  variants: readonly { extension: string }[];
  selectedIndex: number;
  onSelect: (index: number) => void;
  groupLabel: string;
}

/** Controle segmentado de extensão (.ps1, .bat, .ts, .sh). Só aparece com 2+ variantes. */
export function ScriptVariantSwitcher({
  variants,
  selectedIndex,
  onSelect,
  groupLabel,
}: ScriptVariantSwitcherProps) {
  if (variants.length <= 1) return null;

  return (
    <fieldset className="script-switcher">
      <legend className="g-sr">{groupLabel}</legend>
      {variants.map((variant, index) => (
        <button
          key={variant.extension}
          type="button"
          className="script-switcher__option"
          aria-pressed={index === selectedIndex}
          onClick={() => onSelect(index)}
        >
          {variant.extension}
        </button>
      ))}
    </fieldset>
  );
}
