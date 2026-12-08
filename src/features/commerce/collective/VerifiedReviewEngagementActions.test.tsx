import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import VerifiedReviewEngagementActions, {
  reviewPublicLink,
} from './VerifiedReviewEngagementActions';

const review = { id: 123, itemName: 'Blazer' };
const empty = { likes: 0, favorites: 0, comments: 0, liked: false, favorited: false };
const liked = { ...empty, likes: 1, liked: true };

describe('Shared verified review engagement', () => {
  const existing = global.fetch;
  beforeEach(() => {
    window.localStorage.setItem('userToken', JSON.stringify('test-only-fiza-token'));
    (global as any).fetch = jest.fn(async (_url: string, config?: any) => ({
      ok: true,
      json: async () => (config?.method === 'PUT' ? liked : empty),
    }));
  });
  afterEach(() => {
    global.fetch = existing;
    window.localStorage.removeItem('userToken');
    jest.restoreAllMocks();
  });
  it('builds a stable public review permalink', () => {
    expect(reviewPublicLink(123)).toBe(`${window.location.origin}/reviews/123`);
  });
  it('propagates one review like to other photo/video instances', async () => {
    render(
      <>
        <VerifiedReviewEngagementActions review={review} />
        <VerifiedReviewEngagementActions review={review} />
      </>
    );
    await waitFor(() =>
      expect(
        screen
          .getAllByRole('button', { name: 'Like post' })
          .every((button) => !(button as HTMLButtonElement).disabled)
      ).toBe(true)
    );
    fireEvent.click(screen.getAllByRole('button', { name: 'Like post' })[0]);
    await waitFor(() =>
      expect(screen.getAllByRole('button', { name: 'Unlike post' })).toHaveLength(2)
    );
    expect(
      (global.fetch as jest.Mock).mock.calls.some(
        (call: any[]) =>
          String(call[0]).includes('/api/collective/reviews/123/likes') &&
          call[1]?.method === 'PUT' &&
          call[1]?.headers?.Authorization === 'Bearer test-only-fiza-token'
      )
    ).toBe(true);
  });
});
