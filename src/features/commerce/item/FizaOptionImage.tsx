import { useEffect, useState } from 'react';

type Props = { url: string; label: string };

export default function FizaOptionImage({ url, label }: Props) {
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    setFailed(false);
  }, [url]);

  if (!url || failed) {
    return null;
  }

  return (
    <img
      src={url}
      alt={label}
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
      className="mb-2 h-[94px] w-full rounded-lg bg-[#F8F6FA] object-contain sm:h-[112px]"
    />
  );
}
