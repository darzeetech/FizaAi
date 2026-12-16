import { act, renderHook } from '@testing-library/react';

import {
  businessBackTarget,
  clearBusinessHistory,
  markBusinessHistory,
  useBusinessBackNavigation,
} from './businessBackNavigation';

describe('Explore business history', () => {
  const originalState = window.history.state;
  const originalHref = window.location.href;

  afterEach(() => {
    jest.restoreAllMocks();
    window.history.replaceState(originalState, '', originalHref);
  });

  test('one entry for the business, including selection changes', () => {
    window.history.replaceState({ idx: 7, usr: { source: 'explore' } }, '', originalHref);
    const push = jest.spyOn(window.history, 'pushState');

    markBusinessHistory(window.history, originalHref);
    markBusinessHistory(window.history, originalHref);

    expect(push).toHaveBeenCalledTimes(1);
    expect(window.history.state).toEqual({
      idx: 7,
      usr: { source: 'explore' },
      fizaBusinessOpen: true,
    });
  });

  test('clearing a business marker does not clear other navigation state', () => {
    window.history.replaceState(
      { fizaBusinessOpen: true, fizaProfileOpen: true, idx: 4 },
      '',
      originalHref
    );

    clearBusinessHistory(window.history, originalHref);

    expect(window.history.state).toEqual({ fizaProfileOpen: true, idx: 4 });
    expect(businessBackTarget(window.history.state)).toBe('close');
    expect(businessBackTarget({ fizaBusinessOpen: true })).toBe('history');
  });

  test('visible Back and phone Back share the same close without closing Profile twice', () => {
    window.history.replaceState({}, '', originalHref);
    const close = jest.fn();
    const back = jest.spyOn(window.history, 'back').mockImplementation(() => undefined);
    const { result, rerender } = renderHook(
      ({ open }) => useBusinessBackNavigation(open, close),
      { initialProps: { open: true } }
    );

    act(() => {
      window.dispatchEvent(
        new PopStateEvent('popstate', { state: { fizaBusinessOpen: true } })
      );
    });
    expect(close).not.toHaveBeenCalled();

    act(() => {
      result.current();
      result.current();
    });
    expect(back).toHaveBeenCalledTimes(1);
    expect(close).not.toHaveBeenCalled();

    act(() => {
      window.history.replaceState({}, '', originalHref);
      window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    });
    expect(close).toHaveBeenCalledTimes(1);

    rerender({ open: false });
    act(() => {
      window.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
    });
    expect(close).toHaveBeenCalledTimes(1);
  });

  test('direct entry without a history marker closes locally', () => {
    window.history.replaceState({}, '', originalHref);
    const close = jest.fn();
    const { result } = renderHook(() => useBusinessBackNavigation(false, close));

    act(() => result.current());

    expect(close).toHaveBeenCalledTimes(1);
  });
});
