import { useState } from 'react';

import StudioAutoTextarea from './StudioAutoTextarea';
import type { ViewRequest } from './studioGeneratedViews';

/**
 * STUDIO_RESULT_MULTIVIEW_QA.md: consent for up to four sequential existing
 * Fiza paid image edits. Billing is backend-owned; no retries or local debit.
 */
export default function StudioViewGenerationDialog({
  request,
  coinCost,
  coinsAvailable,
  feedback = '',
  onClose,
  onGenerate,
}: {
  request: ViewRequest;
  coinCost: number;
  coinsAvailable: number;
  feedback?: string;
  onClose: () => void;
  onGenerate: (request: ViewRequest, count: number) => Promise<boolean>;
}) {
  const [count, setCount] = useState(1);
  const [notes, setNotes] = useState('');
  const [pieceName, setPieceName] = useState('');
  const [busy, setBusy] = useState(false);
  const custom = request.key === 'piece:custom';
  const valid = !custom || Boolean(pieceName.trim());
  const estimate = count * Math.max(0, coinCost);
  const affordable = Number.isFinite(coinsAvailable) && coinsAvailable >= estimate;

  const submit = async () => {
    if (busy || !valid || !affordable) {
      return;
    }
    const name = pieceName.trim().slice(0, 80);
    // Stable ASCII metadata key for localized component names too.
    const pieceKey = Array.from(name).reduce(
      (hash, char) => Math.imul(hash ^ char.charCodeAt(0), 16777619),
      2166136261
    );
    const key = 'piece:custom-' + (pieceKey >>> 0).toString(36);
    const resolved: ViewRequest = custom
      ? {
          key,
          label: name,
          pieceId: name,
          instruction: 'Show only this named component from the original design.',
          userInstructions: notes.trim(),
        }
      : { ...request, userInstructions: notes.trim() };

    if (custom && key === 'piece:') {
      return;
    }
    setBusy(true);
    try {
      if (await onGenerate(resolved, count)) {
        onClose();
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      role="presentation"
      className="fixed inset-0 z-[450] flex items-end justify-center bg-[#211725]/70 p-2 sm:items-center"
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Generate image variations"
        className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-5 shadow-xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h3 className="text-base font-extrabold text-[#332436]">
            Generate {custom ? 'piece' : request.label} variations
          </h3>
          <button
            type="button"
            disabled={busy}
            onClick={onClose}
            aria-label="Close generation dialog"
            className="rounded-xl border border-[#E1D8E3] px-3 py-2 text-sm font-bold disabled:opacity-40"
          >
            Close
          </button>
        </div>
        {custom && (
          <div className="mt-4">
            <label htmlFor="studio-piece-name" className="text-xs font-bold">
              Component or piece name
            </label>
            <input
              id="studio-piece-name"
              value={pieceName}
              maxLength={80}
              placeholder="e.g. tabletop, pendant, trouser, headboard"
              onChange={(event) => setPieceName(event.target.value)}
              className="mt-2 w-full rounded-xl border border-[#E1D7E4] p-3 text-sm"
            />
          </div>
        )}
        <label htmlFor="studio-view-count" className="mt-4 block text-xs font-bold">
          How many variations?
        </label>
        <select
          id="studio-view-count"
          value={count}
          disabled={busy}
          onChange={(event) => setCount(Number(event.target.value))}
          className="mt-2 w-full rounded-xl border border-[#E1D7E4] bg-white p-3 text-sm"
        >
          {[1, 2, 3, 4].map((n) => (
            <option key={n} value={n}>
              {n} {n === 1 ? 'image' : 'images'}
            </option>
          ))}
        </select>
        <label htmlFor="studio-view-notes" className="mt-4 block text-xs font-bold">
          Additional instructions (optional)
        </label>
        <StudioAutoTextarea
          id="studio-view-notes"
          value={notes}
          onChange={setNotes}
          maxLength={600}
          minHeight={88}
          rows={2}
          placeholder="Keep the walnut finish; show a true 90-degree profile."
          className="mt-2"
        />
        <p className="mt-2 text-xs text-[#7F7281]">
          Fiza keeps the original subject and uses a specific viewpoint or component instruction.
          Generated views are visual proposals, not manufacturing specs.
        </p>
        <div className="mt-4 rounded-xl bg-[#F8F3F8] p-3 text-xs text-[#59455C]">
          Up to <strong>{estimate} Fiza Coins</strong> for {count} sequential requests. Balance:{' '}
          {coinsAvailable}. The backend determines charges; partially completed batches may be
          charged for successful requests.
        </div>
        {!affordable && (
          <p role="alert" className="mt-2 text-xs text-[#985166]">
            Insufficient coins for this quantity. Select fewer images.
          </p>
        )}
        {feedback && (
          <p role="alert" className="mt-2 text-xs text-[#985166]">
            {feedback}
          </p>
        )}
        <p className="mt-2 text-[11px] text-[#807486]">
          Avoid personal information in instructions: saved image metadata may retain this text.
          Failed calls are not automatically retried.
        </p>
        <button
          type="button"
          onClick={() => void submit()}
          disabled={busy || !valid || !affordable}
          className="mt-4 w-full rounded-xl bg-[#5F3055] px-4 py-3 text-sm font-extrabold text-white disabled:opacity-40"
        >
          {busy
            ? 'Generating images one by one…'
            : 'Generate ' + count + (count === 1 ? ' image' : ' images')}
        </button>
      </section>
    </div>
  );
}
