import { useCallback, useLayoutEffect, useRef } from 'react';

type HistoryState = Record<string, unknown> | null;

function businessEntry(state: HistoryState): boolean {
  return state?.fizaBusinessOpen === true;
}

/** docs/fiza-explore-back-navigation-v1.md: preserve router and Profile history state. */
export function markBusinessHistory(history: History, href: string): void {
  if (!businessEntry(history.state)) {
    history.pushState({ ...history.state, fizaBusinessOpen: true }, '', href);
  }
}

/** Discard an entry marker when a tab/search intentionally leaves the business. */
export function clearBusinessHistory(history: History, href: string): void {
  if (businessEntry(history.state)) {
    const state = { ...history.state };
    delete state.fizaBusinessOpen;
    history.replaceState(state, '', href);
  }
}

export function businessBackTarget(state: HistoryState): 'history' | 'close' {
  return businessEntry(state) && !state?.fizaProfileOpen ? 'history' : 'close';
}

/**
 * docs/fiza-explore-back-navigation-v1.md: one business entry, even when swiping
 * between businesses. Popstate and the visible Back button use the same close.
 * Profile's own history entry carries the business marker, so closing Profile
 * does not also close the underlying business.
 */
export function useBusinessBackNavigation(open: boolean, onClose: () => void) {
  const closeRef = useRef(onClose);
  const pendingRef = useRef(false);

  closeRef.current = onClose;

  useLayoutEffect(() => {
    if (!open) {
      pendingRef.current = false;

      return;
    }

    markBusinessHistory(window.history, window.location.href);

    const onPopState = (event: PopStateEvent) => {
      if (!businessEntry(event.state)) {
        pendingRef.current = false;
        closeRef.current();
      }
    };

    window.addEventListener('popstate', onPopState);

    return () => window.removeEventListener('popstate', onPopState);
  }, [open]);

  return useCallback(() => {
    if (pendingRef.current) {
      return;
    }

    if (businessBackTarget(window.history.state) === 'history') {
      pendingRef.current = true;
      window.history.back();
    } else {
      closeRef.current();
    }
  }, []);
}
