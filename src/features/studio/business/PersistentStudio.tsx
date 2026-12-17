import { useEffect, useState, type ReactNode } from 'react';

/** docs/fiza-studio-tab-persistence-v1.md — retain an opened Studio only for this session. */
export default function PersistentStudio({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  const [visited, setVisited] = useState(active);

  useEffect(() => {
    if (active) {
      setVisited(true);
    }
  }, [active]);

  if (!active && !visited) {
    return null;
  }

  return (
    <div hidden={!active} className={active ? 'contents' : 'hidden'}>
      {children}
    </div>
  );
}
