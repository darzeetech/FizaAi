import { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';

import { api } from '../../utils/apiRequest';
import StudioDesignGallery, {
  type DesignView,
} from '../../features/studio/business/StudioDesignGallery';
import LegacyShareFizaai from './shareFizaai';

type PublicGallery = {
  title: string;
  designSource: 'BUSINESS' | 'FREE' | 'UNKNOWN' | string;
  images: Array<{key: string; label: string; imageUrl: string}>;
};

/**
 * STUDIO_FINALIZED_PUBLIC_GALLERY_QA.md
 * Public route shows only finalized allowlisted images, never raw saved recipe
 * JSON, private history, tokens, prompts or merchant-authenticated endpoints.
 * Legacy designs retain the older preview page when no Studio metadata exists.
 */
export default function StudioPublicShareEntry() {
  const { id } = useParams<{id: string}>();
  const [gallery, setGallery] = useState<PublicGallery | null>(null);
  const [status, setStatus] = useState<'loading' | 'gallery' | 'legacy' | 'error'>('loading');

  useEffect(() => {
    let alive = true;

    const load = async () => {
      if (!id || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
        if (alive) setStatus('error');

        return;
      }

      const response = await api.getRequest(
        'link_share/decode_gallery?hashedId=' + encodeURIComponent(id)
      );

      if (!alive) return;
      if (!response?.status) {
        // If the new backend contract is not yet staged, preserve old links.
        setStatus('legacy');

        return;
      }

      const data = response.data as PublicGallery;
      const images = Array.isArray(data?.images)
        ? data.images.filter((item) =>
          typeof item?.imageUrl === 'string' &&
          /^https:\/\//i.test(item.imageUrl) &&
          typeof item?.label === 'string' &&
          typeof item?.key === 'string'
        ).slice(0, 25)
        : [];

      const isStudio = data?.designSource === 'BUSINESS' ||
        data?.designSource === 'FREE' || images.length > 1;

      if (!images.length) {
        setStatus('error');
      } else if (!isStudio) {
        setStatus('legacy');
      } else {
        setGallery({...data, images});
        setStatus('gallery');
      }
    };

    void load();
    return () => { alive = false; };
  }, [id]);

  if (status === 'legacy') return <LegacyShareFizaai/>;

  if (status === 'loading') {
    return (
      <div className="grid min-h-[100dvh] place-items-center bg-[#FAF8FB]">
        <p role="status" className="text-sm font-semibold text-[#5F3055]">
          Loading shared Fiza design…
        </p>
      </div>
    );
  }

  if (status === 'error' || !gallery) {
    return (
      <div className="mx-auto flex min-h-[100dvh] max-w-md flex-col items-center justify-center gap-4 px-5">
        <h1 className="text-lg font-bold">This design link is unavailable</h1>
        <p className="text-sm text-[#766D79]">
          The link may have expired or the design may no longer be available.
        </p>
        <a href="/" className="rounded-xl bg-[#5F3055] px-4 py-3 text-sm font-bold text-white">
          Open Fiza AI
        </a>
      </div>
    );
  }

  const views: DesignView[] = gallery.images.map((item, index) => ({
    id: String(index),
    viewKey: item.key,
    label: item.label,
    imageUrl: item.imageUrl,
  }));

  return (
    <main className="min-h-[100dvh] bg-[#FAF8FB] text-[#241C29]">
      <header className="sticky top-0 z-10 flex items-center justify-between border-b border-[#EAE2EA] bg-white px-4 py-4">
        <a href="/" className="text-lg font-extrabold text-[#5F3055]">
          ✧ Fiza Studio
        </a>
        <a href="/" className="rounded-xl bg-[#5F3055] px-4 py-2 text-xs font-bold text-white">
          Sign Up
        </a>
      </header>
      <div className="mx-auto w-full max-w-2xl px-3 py-5 md:px-6">
        <div className="rounded-3xl border border-[#E8DFE8] bg-white p-3 md:p-5">
          <h1 className="mb-3 text-lg font-extrabold">{gallery.title}</h1>
          <StudioDesignGallery views={views} title={gallery.title}/>
          <p className="mt-3 text-xs text-[#817685]">
            AI-generated visual reference. Swipe to see finalized views and individual pieces.
          </p>
        </div>
        <a href="/"
          className="mt-4 block rounded-2xl bg-[#5F3055] px-5 py-3.5 text-center text-sm font-extrabold text-white">
          Create with Fiza AI
        </a>
      </div>
    </main>
  );
}
