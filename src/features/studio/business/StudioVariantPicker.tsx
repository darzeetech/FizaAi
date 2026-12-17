import { useState } from 'react';

type Variant = Record<string, any>;
type Attributes = Record<string, string>;

function attributes(variant: Variant): Attributes {
  return Object.fromEntries(
    Object.entries(variant.variant_attributes || variant.variantAttributes || {})
      .filter(([, value]) => value != null && String(value).trim())
      .map(([key, value]) => [key, String(value)])
  );
}

/** docs/fiza-studio-variant-picker-v1.md — never guess an exact variant ID. */
export function matchingStudioVariants(variants: Variant[], selections: Attributes) {
  return variants.filter((variant) =>
    Object.entries(selections).every(([key, value]) => attributes(variant)[key] === value)
  );
}

export function studioVariantPhoto(variant: Variant | null, fallback: string): string {
  return (
    [variant?.image_url, variant?.imageUrl, variant?.image_urls?.[0]].find(
      (value) => typeof value === 'string' && value.trim()
    ) || fallback
  );
}

export default function StudioVariantPicker({
  variants,
  selectedId,
  required,
  onSelect,
}: {
  variants: Variant[];
  selectedId: number | null;
  required: boolean;
  onSelect: (id: number | null) => void;
}) {
  const selected = variants.find((variant) => Number(variant.id) === selectedId);
  const [partial, setPartial] = useState<Attributes>({});
  const choices = selected ? attributes(selected) : partial;
  const keys = Array.from(new Set(variants.flatMap((variant) => Object.keys(attributes(variant)))));
  const matches = matchingStudioVariants(variants, choices);

  return (
    <div id="studio-product-variant" className="space-y-3">
      <div className="text-sm font-bold">Select variant {required ? '' : '(optional)'}</div>
      {keys.map((key, index) => {
        const prefix = Object.fromEntries(
          Object.entries(choices).filter(([name]) => keys.indexOf(name) < index)
        );
        const values = Array.from(
          new Set(variants.map((variant) => attributes(variant)[key]).filter(Boolean))
        );

        return (
          <fieldset key={key}>
            <legend className="text-xs font-bold">{key}</legend>
            <div className="mt-2 flex flex-wrap gap-2">
              {values.map((value) => {
                const next = { ...prefix, [key]: value };
                const candidates = matchingStudioVariants(variants, next);

                return (
                  <button
                    key={value}
                    type="button"
                    disabled={!candidates.length}
                    aria-pressed={choices[key] === value}
                    onClick={() => {
                      setPartial(next);
                      onSelect(candidates.length === 1 ? Number(candidates[0].id) : null);
                    }}
                    className={`rounded-xl border px-3 py-2 text-xs disabled:opacity-30 ${
                      choices[key] === value ? 'border-[#5F3055] bg-[#F7EEF6]' : 'border-[#DED4E0]'
                    }`}
                  >
                    {value}
                  </button>
                );
              })}
            </div>
          </fieldset>
        );
      })}
      {(!keys.length || (matches.length > 1 && keys.every((key) => choices[key]))) &&
        matches.map((variant) => (
          <button
            key={variant.id}
            type="button"
            aria-pressed={Number(variant.id) === selectedId}
            onClick={() => onSelect(Number(variant.id))}
            className="mr-2 rounded-xl border border-[#DED4E0] px-3 py-2 text-xs"
          >
            {variant.name || variant.sku || `Variant #${variant.id}`}
          </button>
        ))}
      {selectedId && (
        <button
          type="button"
          onClick={() => {
            setPartial({});
            onSelect(null);
          }}
          className="text-xs font-bold text-[#5F3055]"
        >
          Clear variant
        </button>
      )}
    </div>
  );
}
