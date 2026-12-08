import { useEffect, useState } from 'react';

type Props = { url?: string; name: string };

export default function FizaMeasurementReference({ url = '', name }: Props) {
  const [broken, setBroken] = useState(false);
  const [open, setOpen] = useState(false);
  const image = String(url || '').trim();
  useEffect(() => {
    setBroken(false);
    setOpen(false);
  }, [url]);

  if (!image || broken) {
    return null;
  }

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`View ${name} measurement diagram`}
        className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#E5DFE7] bg-[#FAF9FC]"
      >
        <img
          src={image}
          alt=""
          loading="lazy"
          onError={() => setBroken(true)}
          className="h-full w-full object-contain"
        />
      </button>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${name} measurement reference`}
          className="fixed inset-0 z-[250] flex items-center justify-center bg-black/75 px-4"
        >
          <div className="relative w-full max-w-lg overflow-hidden rounded-2xl bg-white p-4">
            <div className="mb-3 flex items-center justify-between gap-2">
              <strong className="text-base text-[#25223A]">{name}</strong>
              <button
                type="button"
                onClick={() => setOpen(false)}
                aria-label="Close measurement diagram"
                className="grid h-10 w-10 place-items-center rounded-full bg-[#F5F2F6] text-xl"
              >
                ×
              </button>
            </div>
            <img
              src={image}
              alt={`${name} measurement diagram`}
              onError={() => {
                setBroken(true);
                setOpen(false);
              }}
              className="max-h-[65dvh] w-full object-contain"
            />
          </div>
        </div>
      )}
    </>
  );
}
