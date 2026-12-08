import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import { api } from '../../../utils/apiRequest';
import CollectiveCard, { type CollectiveItem } from '../CollectiveCard';
import PublicShareHeader from '../PublicShareHeader';

/**
 * docs/fiza-public-scroll-modern-share-qa-20261118.md:
 * Decode existing permanent Collective share IDs without changing the backend
 * contract and render the same card/media/details UI as the live Collective.
 */
export default function SinglePublicCollectivePost() {
  const { hashedId = '' } = useParams<{ hashedId: string }>();
  const navigate = useNavigate();
  const [item, setItem] = useState<CollectiveItem | null>(null);
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');

  useEffect(() => {
    let alive = true;
    setItem(null);
    setStatus('loading');

    if (!/^[a-zA-Z0-9_-]{1,100}$/.test(hashedId)) {
      setStatus('error');

      return;
    }

    void api
      .getRequest(`collective_link_share/decode?hashedId=${encodeURIComponent(hashedId)}`)
      .then((response) => {
        if (!alive) {
          return;
        }
        const decoded = response?.data;

        if (!response?.status || !decoded || !Array.isArray(decoded.images) || !decoded.id) {
          setStatus('error');

          return;
        }
        setItem(decoded as CollectiveItem);
        setStatus('ready');
        console.debug('FIZA_PUBLIC_COLLECTIVE_POST_READY');
      })
      .catch(() => {
        if (alive) {
          setStatus('error');
        }
      });

    return () => {
      alive = false;
    };
  }, [hashedId]);

  return (
    <main className="min-h-full w-full bg-[#F8F9FB] text-[#2D2530]">
      <PublicShareHeader section="Shared Collective design" />
      <div className="mx-auto flex w-full max-w-[940px] flex-col items-center gap-5 px-3 py-6 pb-24 md:px-6">
        {status === 'loading' && (
          <p role="status" className="rounded-2xl bg-white p-6 text-sm text-[#766D79]">
            Loading shared design…
          </p>
        )}
        {status === 'error' && (
          <div role="alert" className="w-full rounded-[24px] border bg-white p-8 text-center">
            <h1 className="text-xl font-bold">This shared design is unavailable</h1>
            <p className="mt-2 text-sm text-[#817785]">The link may no longer be active.</p>
            <button
              type="button"
              onClick={() => navigate('/collective')}
              className="mt-5 rounded-xl bg-[#5F3055] px-5 py-3 font-bold text-white"
            >
              Explore Collective
            </button>
          </div>
        )}
        {status === 'ready' && item && (
          <CollectiveCard
            item={item}
            priority
            onOpenDesigner={(username) => {
              if (/^[a-zA-Z0-9_-]{1,60}$/.test(username)) {
                navigate(`/designer/${encodeURIComponent(username)}`);
              }
            }}
          />
        )}
      </div>
    </main>
  );
}
