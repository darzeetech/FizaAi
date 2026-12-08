import { useEffect, useRef, useState, type TouchEvent } from 'react';
import { FaExpand, FaTimes } from 'react-icons/fa';
import type { StudioViewGroup } from './studioViewVersionModel';
import StudioGenerationLoading from './StudioGenerationLoading';

export type ViewGenerationProgress = {
  key: string;
  label: string;
  completed: number;
  total: number;
};

/**
 * One design version, multiple perspectives. Today the generator returns one
 * image; extra views are rendered only when a real image exists.
 * Never synthesize URLs or imply we have generated reverse/piece views.
 */
export type DesignView = {
  id: string;
  label: string;
  imageUrl: string;
  viewKey?: string;
  backendVersion?: number;
};

export default function StudioDesignGallery({
  views,
  title,
  viewHistories = [],
  onSelectVersion,
  focusViewKey,
  focusVersionId,
  generating = null,
  desktopCompact = false,
}: {
  views: DesignView[];
  title: string;
  viewHistories?: StudioViewGroup[];
  onSelectVersion?: (viewKey: string, imageId: string) => void;
  focusViewKey?: string;
  focusVersionId?: string;
  generating?: ViewGenerationProgress | null;
  desktopCompact?: boolean;
}) {
  const [activeKey, setActiveKey] = useState('main');
  const [expanded, setExpanded] = useState(false);
  const touchX = useRef<number | null>(null);
  const lastGeneratingKey = useRef<string | null>(null);
  const [waitingLong, setWaitingLong] = useState(false);
  const available = views.filter((view) => /^https:\/\//i.test(view.imageUrl));
  const viewId = (view: DesignView) => view.viewKey || view.id;
  const active = Math.max(
    0,
    available.findIndex((view) => viewId(view) === activeKey)
  );
  const chosen = available[active] || available[0];
  const showingLoader = Boolean(generating && activeKey === `loading:${generating.key}`);
  const versionGroups = viewHistories.filter(
    (group) => group.versions.length > 1 && available.some((view) => view.viewKey === group.key)
  );
  useEffect(() => {
    setActiveKey('main');
    setExpanded(false);
  }, [views[0]?.imageUrl]);
  // STUDIO_RESULT_MULTIVIEW_QA.md: in-gallery pending view and real selected child result.
  useEffect(() => {
    if (generating) {
      lastGeneratingKey.current = generating.key;
      setActiveKey(`loading:${generating.key}`);
    } else if (lastGeneratingKey.current) {
      setActiveKey(lastGeneratingKey.current);
      lastGeneratingKey.current = null;
    }
  }, [generating?.key]);
  useEffect(() => {
    setWaitingLong(false);

    if (!generating) {
      return;
    }
    const timer = window.setTimeout(() => setWaitingLong(true), 45000);

    return () => window.clearTimeout(timer);
  }, [generating?.key, generating?.completed]);
  useEffect(() => {
    if (focusViewKey) {
      setActiveKey(focusViewKey);
    }
  }, [focusViewKey, focusVersionId, views[0]?.imageUrl]);
  useEffect(() => {
    if (!expanded) {
      return;
    }
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setExpanded(false);
      }

      if (event.key === 'ArrowRight') {
        setActiveKey(viewId(available[Math.min(active + 1, available.length - 1)]));
      }

      if (event.key === 'ArrowLeft') {
        setActiveKey(viewId(available[Math.max(active - 1, 0)]));
      }
    };
    window.addEventListener('keydown', onKeyDown);

    return () => window.removeEventListener('keydown', onKeyDown);
  }, [expanded, available.length]);

  if (!chosen) {
    return null;
  }

  const swipeStart = (event: TouchEvent) => {
    touchX.current = event.touches[0]?.clientX ?? null;
  };
  const swipeEnd = (event: TouchEvent) => {
    if (touchX.current === null) {
      return;
    }
    const delta = event.changedTouches[0]?.clientX - touchX.current;
    touchX.current = null;

    if (!Number.isFinite(delta) || Math.abs(delta) < 45) {
      return;
    }
    setActiveKey(
      viewId(
        available[delta < 0 ? Math.min(active + 1, available.length - 1) : Math.max(active - 1, 0)]
      )
    );
  };

  return (
    <div className="min-w-0">
      {showingLoader && generating ? (
        <div
          className="relative overflow-hidden rounded-2xl"
          aria-label={`Generating ${generating.label}`}
        >
          <StudioGenerationLoading itemName={generating.label} />
          <div className="absolute inset-x-3 bottom-3 rounded-xl bg-white/95 px-3 py-2 text-center shadow-sm">
            <p role="status" className="text-xs font-bold text-[#5F3055]">
              Generating image {Math.min(generating.completed + 1, generating.total)} of{' '}
              {generating.total}
              {generating.completed > 0 ? ` · ${generating.completed} saved` : ''}
            </p>
            <p className="mt-1 text-[11px] text-[#7A6B7B]">
              {waitingLong
                ? 'The AI provider is taking longer than usual. Please wait; do not submit again.'
                : 'Your new view will appear here when Fiza finishes.'}
            </p>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => setExpanded(true)}
          onTouchStart={swipeStart}
          onTouchEnd={swipeEnd}
          aria-label={`View ${chosen.label} image full screen`}
          className="relative block w-full overflow-hidden rounded-2xl bg-[#F7F3F7]"
        >
          <img
            src={chosen.imageUrl}
            alt={`${title} — ${chosen.label}`}
            className={`mx-auto max-h-[72dvh] min-h-[260px] w-full object-contain ${
              desktopCompact ? 'lg:max-h-[62dvh] lg:min-h-0' : ''
            }`}
            loading="eager"
            decoding="async"
          />
          <span className="absolute bottom-3 right-3 rounded-full bg-white/90 p-2 text-[#5F3055] shadow">
            <FaExpand aria-hidden="true" />
          </span>
        </button>
      )}
      <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[#786A7B]">
        <span className="font-bold">
          {showingLoader && generating ? `Creating ${generating.label}` : chosen.label}
        </span>
        <span>
          {showingLoader && generating
            ? `${Math.min(generating.completed + 1, generating.total)} / ${generating.total}`
            : `${active + 1} / ${available.length}`}
        </span>
      </div>
      {available.length > 1 || generating ? (
        <div
          className="mt-3 flex gap-2 overflow-x-auto pb-1"
          role="group"
          aria-label="Views in this design version"
        >
          {available.map((view, index) => (
            <button
              key={view.id}
              type="button"
              onClick={() => setActiveKey(viewId(view))}
              aria-pressed={active === index}
              className={`flex shrink-0 items-center gap-2 rounded-xl border p-1.5 text-left text-xs ${
                active === index ? 'border-[#5F3055] bg-[#F5EDF5]' : 'border-[#E8DFE8]'
              }`}
            >
              <img
                src={view.imageUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-12 w-10 rounded-lg object-contain"
              />
              <span>{view.label}</span>
            </button>
          ))}
          {generating && (
            <button
              type="button"
              onClick={() => setActiveKey(`loading:${generating.key}`)}
              aria-pressed={showingLoader}
              className={`flex shrink-0 items-center gap-2 rounded-xl border p-2 text-left text-xs ${
                showingLoader ? 'border-[#5F3055] bg-[#F5EDF5]' : 'border-[#E8DFE8] bg-white'
              }`}
            >
              <span
                aria-hidden="true"
                className="inline-block h-5 w-5 animate-spin rounded-full border-2 border-[#5F3055]/20 border-t-[#5F3055]"
              />
              <span>Creating {generating.label}</span>
            </button>
          )}
        </div>
      ) : null}
      {onSelectVersion && versionGroups.length > 0 && (
        <div
          role="group"
          aria-label="Independent versions for each view"
          className="mt-3 space-y-3 rounded-2xl bg-[#F9F5FA] p-3"
        >
          <p className="text-xs font-bold text-[#6E5B72]">Choose a version for each view</p>
          {versionGroups.map((group) => {
            const visibleVersion = available.find((view) => view.viewKey === group.key);

            return (
              <div key={group.key}>
                <p className="mb-2 text-xs font-bold text-[#77657B]">{group.label}</p>
                <div
                  role="group"
                  aria-label={group.label + ' independent version history'}
                  className="flex gap-2 overflow-x-auto pb-1"
                >
                  {group.versions.map((version) => (
                    <button
                      type="button"
                      key={version.id}
                      aria-pressed={visibleVersion?.id === version.id}
                      onClick={() => {
                        onSelectVersion(group.key, version.id);
                        setActiveKey(group.key);
                      }}
                      className={`flex shrink-0 items-center gap-2 rounded-xl border px-2 py-1.5 text-xs font-bold ${
                        visibleVersion?.id === version.id
                          ? 'border-[#5F3055] bg-[#EEE3EE] text-[#5F3055]'
                          : 'border-[#E1D7E1] bg-white text-[#706174]'
                      }`}
                    >
                      <img
                        src={version.imageUrl}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-10 w-8 rounded-md object-contain"
                      />
                      <span>
                        {group.label} V{version.ordinal}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
      {expanded && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${title} image viewer`}
          className="fixed inset-0 z-[300] flex flex-col bg-[#18131B]"
        >
          <div className="flex items-center justify-between px-4 py-3 text-sm text-white">
            <span className="truncate font-bold">
              {title} · {chosen.label}
            </span>
            <button
              type="button"
              onClick={() => setExpanded(false)}
              aria-label="Close full-screen image"
              className="rounded-full p-3"
            >
              <FaTimes />
            </button>
          </div>
          <div
            onTouchStart={swipeStart}
            onTouchEnd={swipeEnd}
            className="flex min-h-0 flex-1 items-center justify-center p-2"
          >
            <img
              decoding="async"
              src={chosen.imageUrl}
              alt={chosen.label}
              className="max-h-full max-w-full object-contain"
            />
          </div>
          <p className="pb-[calc(1rem+env(safe-area-inset-bottom))] text-center text-xs text-white/80">
            {active + 1} / {available.length}
            {available.length > 1 ? ' · Swipe for more views' : ''}
          </p>
        </div>
      )}
    </div>
  );
}
