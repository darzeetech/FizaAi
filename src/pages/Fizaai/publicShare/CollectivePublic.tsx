import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import CollectiveCard, { type CollectiveItem } from '../CollectiveCard';
import { api } from '../../../utils/apiRequest';

/**
 * docs/fiza-public-scroll-modern-share-qa-20261118.md:
 * Public Collective reuses the current live feed card, its image carousel
 * and detail drawer. Only anonymous public-feed reads are made here.
 */
export default function CollectivePublic() {
  const navigate = useNavigate();
  const listRef = useRef<HTMLDivElement | null>(null);
  const loadingRef = useRef(false);
  const [items, setItems] = useState<CollectiveItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(0);
  const [lastPage, setLastPage] = useState(false);
  const [failed, setFailed] = useState(false);

  const loadPage = async (number: number, append: boolean) => {
    if (loadingRef.current) {
      return;
    }
    loadingRef.current = true;
    setLoading(true);
    setFailed(false);
    try {
      const response = await api.getRequest(
        `fiza/collective/public_feed?pageNo=${number}&pageSize=8&sortBy=likeCount&sortDir=DESC`
      );

      if (!response?.status || !Array.isArray(response.data?.content)) {
        throw new Error('Public feed unavailable');
      }
      const rows = response.data.content as CollectiveItem[];
      setItems((current) =>
        append
          ? [...current, ...rows.filter((row) => !current.some((entry) => entry.id === row.id))]
          : rows
      );
      setPage(number);
      setLastPage(Boolean(response.data.lastPage) || rows.length === 0);
    } catch {
      setFailed(true);
    } finally {
      loadingRef.current = false;
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadPage(0, false);
    // Load the initial public feed once, not on each pagination state change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <section
      ref={listRef}
      onScroll={(event) => {
        const element = event.currentTarget;

        if (
          !loadingRef.current &&
          !lastPage &&
          element.scrollTop + element.clientHeight >= element.scrollHeight - 240
        ) {
          void loadPage(page + 1, true);
        }
      }}
      className="h-[calc(100dvh-72px)] w-full overflow-y-auto overscroll-y-contain bg-[#F8F9FB] px-3 py-6 pb-24 custom-scrollbar md:px-6"
      aria-label="Public Fiza AI Collective feed"
    >
      <div className="mx-auto flex w-full max-w-[920px] flex-col items-center gap-6">
        <div className="w-full rounded-[24px] border border-[#ECE5EF] bg-white p-5 shadow-sm">
          <p className="text-[11px] font-extrabold uppercase tracking-wider text-[#8D7C91]">
            Fiza AI Collective
          </p>
          <h1 className="mt-2 text-2xl font-black text-[#251D27]">
            Discover designs from our community
          </h1>
          <p className="mt-2 text-sm text-[#756978]">
            Explore shared creations. Open any design to see the images and details.
          </p>
        </div>
        {!loading && items.length === 0 && !failed && (
          <p role="status" className="rounded-2xl bg-white p-8 text-[#766D79]">
            No public designs available yet.
          </p>
        )}
        {items.map((item) => (
          <CollectiveCard
            key={item.id}
            item={item}
            onOpenDesigner={(username) => {
              if (/^[a-zA-Z0-9_-]{1,60}$/.test(username)) {
                navigate(`/designer/${encodeURIComponent(username)}`);
              }
            }}
          />
        ))}
        {loading && (
          <p role="status" className="p-4 text-sm text-[#807487]">
            Loading designs…
          </p>
        )}
        {failed && (
          <div
            role="alert"
            className="flex flex-col items-center gap-3 rounded-2xl border bg-white p-6"
          >
            <p>Unable to load public designs.</p>
            <button
              type="button"
              onClick={() => void loadPage(page, page > 0)}
              className="rounded-xl bg-[#5F3055] px-4 py-2 text-sm font-bold text-white"
            >
              Try again
            </button>
          </div>
        )}
        {!loading && !lastPage && !failed && (
          <button
            type="button"
            onClick={() => void loadPage(page + 1, true)}
            className="rounded-xl border border-[#DCD2DE] bg-white px-5 py-3 text-sm font-bold text-[#5F3055]"
          >
            Load more designs
          </button>
        )}
      </div>
    </section>
  );
}
