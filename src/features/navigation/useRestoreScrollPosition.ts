import { RefObject, useLayoutEffect, useRef } from 'react';

type RestoreScrollOptions = {
  scrollRef: RefObject<HTMLElement | null>;
  savedScrollTop: number;
  onScrollTopChange?: (scrollTop: number) => void;
  contentKey?: string | number;
  keepDocumentAtTop?: boolean;
};

export function useRestoreScrollPosition({
  scrollRef,
  savedScrollTop,
  onScrollTopChange,
  contentKey = 0,
  keepDocumentAtTop = true,
}: RestoreScrollOptions) {
  const restorePendingRef = useRef(true);

  useLayoutEffect(() => {
    const element = scrollRef.current;

    // Loaded page counts can change repeatedly while infinite-scrolling.
    // Once restoration is done, never reset document/viewport scroll again.
    if (!element || !restorePendingRef.current) {
      return;
    }

    if (keepDocumentAtTop && typeof window !== 'undefined') {
      const root = document.scrollingElement || document.documentElement;

      if (root) {
        root.scrollTop = 0;
      }
      window.scrollTo(0, 0);
    }

    const maxScroll = Math.max(0, element.scrollHeight - element.clientHeight);
    const target = Math.min(savedScrollTop, maxScroll);

    element.scrollTop = target;
    onScrollTopChange?.(target);

    if (savedScrollTop <= maxScroll + 2) {
      restorePendingRef.current = false;
    }
  }, [contentKey, keepDocumentAtTop, onScrollTopChange, savedScrollTop, scrollRef]);

  return restorePendingRef;
}
