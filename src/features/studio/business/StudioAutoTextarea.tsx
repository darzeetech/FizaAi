import { useCallback, useEffect, useRef } from 'react';

type Props = {
  value: string;
  onChange: (value: string) => void;
  id?: string;
  placeholder?: string;
  maxLength?: number;
  minHeight?: number;
  rows?: number;
  className?: string;
};

/** Keep restored drafts and newly typed multi-line instructions readable. */
export default function StudioAutoTextarea({
  value,
  onChange,
  id,
  placeholder,
  maxLength = 1200,
  minHeight = 112,
  rows = 3,
  className = '',
}: Props) {
  const input = useRef<HTMLTextAreaElement>(null);
  const resize = useCallback(() => {
    const node = input.current;

    if (!node) {
      return;
    }
    node.style.height = 'auto';
    node.style.height = `${Math.max(minHeight, node.scrollHeight)}px`;
  }, [minHeight]);

  useEffect(() => {
    resize();
  }, [resize, value]);

  return (
    <textarea
      ref={input}
      id={id}
      value={value}
      rows={rows}
      maxLength={maxLength}
      placeholder={placeholder}
      onChange={(event) => {
        onChange(event.target.value.slice(0, maxLength));
        resize();
      }}
      style={{ minHeight, maxHeight: '320px', overflowY: 'auto', resize: 'vertical' }}
      className={`w-full rounded-xl border border-[#E6DEEA] bg-white px-3 py-3 text-sm leading-6 ${className}`}
    />
  );
}
