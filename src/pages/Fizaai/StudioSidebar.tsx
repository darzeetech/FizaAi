'use client';

import React, { useEffect, useMemo, useState, useRef } from 'react';
import { format, isToday } from 'date-fns';
import explore from '../../assets/images/Frame 1000010742.png';
import collective from '../../assets/images/collective.png';
// import clothes from '../../assets/images/clothes.png';
// import art from '../../assets/images/art.png';
import star from '../../assets/images/star.png';
// import tree from '../../assets/images/tree.png';
// import pending from '../../assets/images/pending.png';
import './sidebar.css';
import { FaChevronDown } from 'react-icons/fa';
import { FiPlus, FiSearch, FiSidebar, FiX } from 'react-icons/fi';
import {
  readStudioExtraViews,
  saveStudioExtraView,
} from '../../features/studio/business/studioGeneratedViews';
import { splitStudioHistoryChildren } from '../../features/studio/business/studioHistoryGroups';
import type { StudioViewVersion } from '../../features/studio/business/studioViewVersionModel';
import { useStudioHistoryApprovals } from '../../features/studio/versionHistory/useStudioHistoryApprovals';

interface StudioSidebarProps {
  setShowStudio: (val: boolean) => void;
  generatedImageUrl: string | null;
  onVersionSelect: (entry: VersionData, focus?: { viewKey: string; imageId: string }) => void;
  items: VersionData[];
  onNewOutfit: () => void;
  selectedTab: 'studio' | 'lookbook';
  selectlookbook: string;
  setSelectlookbook: (value: string) => void;
  loadingVersions?: boolean;
  hasOlderVersions?: boolean;
  loadingOlderVersions?: boolean;
  onLoadOlderVersions?: () => void;
}

interface VersionData {
  id: number;
  data: string;
  version: number;
  parentId: number | null;
  createdAt: string;
  imageUrl: string;
  userId: number;
  children?: number | null;
  collective: boolean;
  likeCount: number | null;
  likedByCurrentUser: boolean;
  prof_pic: string | null;
}

function groupVersionsByDateAndParent(data: VersionData[]) {
  const parentMap: Record<number, VersionData[]> = {};
  const roots = data.filter((entry) => entry.parentId === null);
  const children = data.filter((entry) => entry.parentId !== null);

  roots.forEach((parent) => {
    parentMap[parent.id] = [parent];
  });

  children.forEach((child) => {
    if (child.parentId && parentMap[child.parentId]) {
      parentMap[child.parentId].push(child);
    }
  });

  const groupedByDate: Record<string, VersionData[][]> = {};

  roots.forEach((parent) => {
    const group = parentMap[parent.id];
    group.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());

    const createdAt = new Date(group[0].createdAt);
    const label = isToday(createdAt) ? 'Today' : format(createdAt, 'dd MMM, yyyy');

    if (!groupedByDate[label]) {
      groupedByDate[label] = [];
    }

    groupedByDate[label].push(group);
  });

  return groupedByDate;
}

let studioHistoryScrollTop = 0;

function formatOutfit(outfit: string): string {
  if (!outfit) {
    return '';
  }

  return outfit
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ');
}

const StudioSidebar: React.FC<StudioSidebarProps> = ({
  setShowStudio,
  generatedImageUrl,
  onVersionSelect,
  items,
  onNewOutfit,
  selectedTab,
  selectlookbook,
  setSelectlookbook,
  loadingVersions = false,
  hasOlderVersions = false,
  loadingOlderVersions = false,
  onLoadOlderVersions,
}) => {
  const [searchMode, setSearchMode] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [expandedHistory, setExpandedHistory] = useState<Record<string, boolean>>({});
  const historyScrollRef = useRef<HTMLDivElement>(null);

  const groupedItems = useMemo(() => groupVersionsByDateAndParent(items), [items]);
  const approvalStatuses = useStudioHistoryApprovals(items);

  const openMainVersion = (parent: VersionData) => {
    onVersionSelect(parent);

    if (window.innerWidth < 768) {
      setShowStudio(false);
    }
  };
  const openSubversion = (parent: VersionData, version: StudioViewVersion) => {
    // Keep view image under its real root; never grant ownership from public data.
    saveStudioExtraView(parent.id, {
      id: version.id,
      viewKey: version.viewKey,
      label: version.label,
      imageUrl: version.imageUrl,
      backendVersion: version.backendVersion,
    });
    onVersionSelect(parent, { viewKey: version.viewKey, imageId: version.id });

    if (window.innerWidth < 768) {
      setShowStudio(false);
    }
  };

  const filteredGroupedItems = useMemo(() => {
    const normalizedQuery = searchQuery.trim().toLowerCase();

    return Object.entries(groupedItems).reduce(
      (acc, [dateLabel, groups]) => {
        const filteredGroups = groups.filter((group) => {
          const parent = group[0];
          let selectedOutfit = '';

          try {
            selectedOutfit = JSON.parse(parent.data)?.selectedOutfit || '';
          } catch {
            selectedOutfit = '';
          }

          const outfit = formatOutfit(selectedOutfit);

          return !normalizedQuery || outfit.toLowerCase().includes(normalizedQuery);
        });

        if (filteredGroups.length > 0) {
          acc[dateLabel] = filteredGroups;
        }

        return acc;
      },
      {} as Record<string, VersionData[][]>
    );
  }, [groupedItems, searchQuery]);

  const handleLookbookTabChange = (tab: string) => {
    if (window.innerWidth < 768) {
      setShowStudio(false);
    }
    setSelectlookbook(tab);
    localStorage.setItem('selectlookbook', tab);
  };

  useEffect(() => {
    if (selectedTab !== 'studio') {
      return;
    }

    const frame = window.requestAnimationFrame(() => {
      if (historyScrollRef.current) {
        historyScrollRef.current.scrollTop = studioHistoryScrollTop;
      }
    });

    return () => window.cancelAnimationFrame(frame);
  }, [selectedTab]);

  return (
    <div className="w-full min-w-0 h-[100dvh] bg-white/95 backdrop-blur-xl border-r border-[#ECE9F8] shadow-[0_18px_60px_rgba(31,24,61,0.12)] fixed left-0 top-0 z-40 flex flex-col">
      {/* FIZA_PDP_CONTEXT_AI_FINAL_QA.md: shared, icon-based history header. */}
      {
        <div className="sticky top-0 z-10 border-b border-[#ECE5EE] bg-white/95 px-3 py-3 backdrop-blur-xl">
          <div className="flex min-w-0 items-center gap-1.5">
            {searchMode ? (
              <div className="flex min-w-0 flex-1 items-center gap-2 rounded-xl border border-[#DCD2DF] bg-[#FAF8FB] px-2.5 py-2 focus-within:ring-2 focus-within:ring-[#DEC6DD]">
                <FiSearch aria-hidden="true" className="h-4 w-4 shrink-0 text-[#6A586C]" />
                <input
                  ref={searchInputRef}
                  autoFocus
                  type="search"
                  aria-label="Search saved designs"
                  placeholder="Search designs"
                  value={searchQuery}
                  onChange={(event) => setSearchQuery(event.target.value)}
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setSearchMode(false);
                      setSearchQuery('');
                    }
                  }}
                  className="w-full min-w-0 flex-1 bg-transparent text-sm text-[#33283C] outline-none placeholder:text-[#988D9B]"
                />
                <button
                  type="button"
                  aria-label="Close search"
                  onClick={() => {
                    setSearchMode(false);
                    setSearchQuery('');
                  }}
                  className="rounded-md p-1 text-[#716176] hover:bg-[#EEE7EF]"
                >
                  <FiX aria-hidden="true" size={16} />
                </button>
              </div>
            ) : (
              <h2 className="min-w-0 flex-1 truncate px-1 text-sm font-extrabold text-[#33263D]">
                Design history
              </h2>
            )}
            {!searchMode && (
              <button
                type="button"
                aria-label="Search saved designs"
                title="Search saved designs"
                onClick={() => setSearchMode(true)}
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#6D5871] transition hover:bg-[#F1EBF3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055]"
              >
                <FiSearch aria-hidden="true" size={19} />
              </button>
            )}
            <button
              type="button"
              aria-label="Start new design"
              title="Start new design"
              onClick={() => {
                onNewOutfit();
                setShowStudio(false);
              }}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#6D5871] transition hover:bg-[#F1EBF3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055]"
            >
              <FiPlus aria-hidden="true" size={20} />
            </button>
            <button
              type="button"
              aria-label="Close design panel"
              title="Close panel"
              onClick={() => setShowStudio(false)}
              className="grid h-9 w-9 shrink-0 place-items-center rounded-xl text-[#6D5871] transition hover:bg-[#F1EBF3] focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#5F3055]"
            >
              <FiSidebar aria-hidden="true" size={20} />
            </button>
          </div>
        </div>
      }

      {/* Body */}

      {selectedTab === 'studio' ? (
        <div
          ref={historyScrollRef}
          onScroll={(event) => {
            studioHistoryScrollTop = event.currentTarget.scrollTop;
          }}
          className="flex-1 overflow-y-auto px-5 custom-scrollbar py-5 pb-8"
        >
          <div className="md:hidden mb-4">
            <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#8B7F8E]">
              Studio
            </p>
            <h2 className="text-[22px] leading-7 font-extrabold text-[#18111C]">Version history</h2>
          </div>
          <div className="space-y-4">
            {loadingVersions && items.length === 0 && (
              <div className="space-y-2.5" aria-live="polite">
                {[0, 1, 2].map((index) => (
                  <div
                    key={index}
                    className="flex h-[82px] items-center gap-3 rounded-[18px] border border-[#EEEAF7] bg-white px-3.5"
                  >
                    <div className="h-12 w-11 shrink-0 rounded-xl bg-[#F2EEF4] animate-pulse" />
                    <div className="flex-1 space-y-2">
                      <div className="h-3 w-2/3 rounded-full bg-[#F0ECF2] animate-pulse" />
                      <div className="h-2.5 w-1/3 rounded-full bg-[#F5F2F6] animate-pulse" />
                    </div>
                  </div>
                ))}
                <p className="pt-1 text-center text-[11px] font-semibold text-[#8B7F8E]">
                  Opening your history…
                </p>
              </div>
            )}

            {!loadingVersions && items.length === 0 && (
              <div className="rounded-[24px] border border-[#EEEAF7] bg-[#FBF9FC] px-5 py-8 text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-2xl bg-[#F1EAF3] text-xl">
                  ✦
                </div>
                <h3 className="mt-3 text-base font-extrabold text-[#251D27]">No designs yet</h3>
                <p className="mt-1 text-xs leading-5 text-[#837886]">
                  Create your first look and its versions will appear here.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onNewOutfit();
                    setShowStudio(false);
                  }}
                  className="mt-4 rounded-2xl bg-[#5F3055] px-4 py-2.5 text-xs font-extrabold text-white"
                >
                  Create a design
                </button>
              </div>
            )}

            {!loadingVersions &&
              items.length > 0 &&
              Object.keys(filteredGroupedItems).length === 0 && (
                <div className="rounded-[20px] border border-[#EEEAF7] bg-[#FBF9FC] p-5 text-center text-xs font-semibold text-[#837886]">
                  No designs match “{searchQuery}”.
                </div>
              )}

            {items.length > 0 &&
              Object.entries(filteredGroupedItems).map(([dateLabel, versionGroups]) => (
                <div key={dateLabel}>
                  {versionGroups.map((group) => {
                    const parent = group[0];
                    let parentData: Record<string, any> = {};
                    try {
                      parentData = JSON.parse(parent.data || '{}') || {};
                    } catch {
                      // Older invalid data must still allow opening the root image.
                    }
                    const outfit =
                      parentData?.businessStudio?.serviceName ||
                      parentData?.selectedOutfit ||
                      'Saved design';
                    const { viewGroups, legacyChildren } = splitStudioHistoryChildren(
                      parent.id,
                      group.slice(1)
                    );
                    const selectedImages = readStudioExtraViews(parent.id);
                    const approval = approvalStatuses[parent.id];

                    return (
                      <div
                        key={parent.id}
                        className="mb-3 rounded-[20px] border border-[#EEEAF7] bg-white p-3.5 shadow-[0_8px_24px_rgba(31,24,61,0.05)]"
                      >
                        <div className="flex items-center gap-3 mb-3">
                          <div className="h-14 w-12 shrink-0 overflow-hidden rounded-xl bg-[#F3EFF5]">
                            {parent.imageUrl ? (
                              <img
                                loading="lazy"
                                decoding="async"
                                src={parent.imageUrl}
                                alt=""
                                className="h-full w-full object-cover"
                                onError={(event) => {
                                  event.currentTarget.style.display = 'none';
                                }}
                              />
                            ) : null}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-extrabold text-[#25223A]">
                              {formatOutfit(outfit)}
                            </p>
                            <p className="mt-1 text-[11px] font-semibold text-[#8B7F8E]">
                              {dateLabel}
                            </p>
                          </div>
                          <div className="shrink-0 text-right">
                            <p className="text-[11px] font-extrabold text-[#5F3055]">
                              {group.length} {group.length === 1 ? 'image' : 'images'}
                            </p>
                            <p className="mt-1 text-[10px] font-semibold text-[#918694]">
                              {viewGroups.length} {viewGroups.length === 1 ? 'view' : 'views'}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => openMainVersion(parent)}
                          className={`flex w-full items-center justify-between rounded-xl px-3 py-2 text-left text-xs font-bold ${
                            generatedImageUrl === parent.imageUrl
                              ? 'bg-[#F1E8F1] text-[#5F3055]'
                              : 'bg-[#FAF8FB] text-[#514256]'
                          }`}
                        >
                          <span>Main design · V{parent.version || 1}</span>
                          <span className="text-[10px] font-medium text-[#8B7E8B]">
                            Original image
                          </span>
                        </button>
                        {approval && (
                          <div className="mt-2 rounded-xl border border-[#E7DCE8] bg-[#FAF7FA] p-3">
                            <p className="text-xs font-bold text-[#5F3055]">{approval.label}</p>
                            {approval.requestId && (
                              <p className="mt-1 text-[11px] text-[#776578]">
                                Request #{approval.requestId}
                              </p>
                            )}
                            {approval.action && (
                              <button
                                type="button"
                                onClick={() => openMainVersion(parent)}
                                className="mt-2 text-xs font-bold text-[#5F3055] underline"
                              >
                                {approval.action}
                              </button>
                            )}
                          </div>
                        )}
                        {viewGroups.map((viewGroup) => {
                          const expandKey = parent.id + ':' + viewGroup.key;
                          const expanded = expandedHistory[expandKey] ?? true;

                          return (
                            <div
                              key={viewGroup.key}
                              className="mt-2 rounded-xl border border-[#EEE6EF] p-2"
                            >
                              <button
                                type="button"
                                aria-expanded={expanded}
                                onClick={() =>
                                  setExpandedHistory((current) => ({
                                    ...current,
                                    [expandKey]: !expanded,
                                  }))
                                }
                                className="flex w-full items-center justify-between gap-2 px-1 py-1 text-left text-xs font-bold text-[#604C63]"
                              >
                                <span>{viewGroup.label}</span>
                                <span className="flex items-center gap-2 text-[10px] text-[#897B8B]">
                                  {viewGroup.versions.length} versions
                                  <FaChevronDown className={expanded ? 'rotate-180' : ''} />
                                </span>
                              </button>
                              {expanded && (
                                <div
                                  role="group"
                                  aria-label={viewGroup.label + ' subversions'}
                                  className="mt-2 grid grid-cols-2 gap-2"
                                >
                                  {viewGroup.versions.map((version) => {
                                    const selected = selectedImages.some(
                                      (image) =>
                                        image.id === version.id && image.viewKey === viewGroup.key
                                    );

                                    return (
                                      <button
                                        type="button"
                                        key={version.id}
                                        aria-pressed={selected}
                                        onClick={() => openSubversion(parent, version)}
                                        className={`flex min-w-0 items-center gap-2 rounded-xl border px-2 py-1.5 text-left text-[11px] font-bold ${
                                          selected
                                            ? 'border-[#785174] bg-[#F1E8F1] text-[#5F3055]'
                                            : 'border-[#EAE2EB] bg-white text-[#66586A]'
                                        }`}
                                      >
                                        <img
                                          src={version.imageUrl}
                                          alt=""
                                          loading="lazy"
                                          decoding="async"
                                          className="h-10 w-8 shrink-0 rounded-md object-contain"
                                        />
                                        <span className="truncate">
                                          V{version.ordinal}
                                          {selected ? ' ✓' : ''}
                                        </span>
                                      </button>
                                    );
                                  })}
                                </div>
                              )}
                            </div>
                          );
                        })}
                        {legacyChildren.length > 0 && (
                          <details className="mt-2 rounded-xl border border-[#EEE6EF] p-2">
                            <summary className="cursor-pointer text-xs font-bold text-[#604C63]">
                              Earlier edits · {legacyChildren.length}
                            </summary>
                            {legacyChildren.map((entry, index) => (
                              <button
                                key={entry.id}
                                type="button"
                                onClick={() => onVersionSelect(entry)}
                                className="mt-2 block w-full rounded-lg px-3 py-2 text-left text-xs text-[#64546A] hover:bg-[#F8F3F8]"
                              >
                                Previous image {index + 1}
                              </button>
                            ))}
                          </details>
                        )}
                      </div>
                    );
                  })}
                </div>
              ))}
            {hasOlderVersions && onLoadOlderVersions && (
              <button
                type="button"
                disabled={loadingOlderVersions}
                onClick={onLoadOlderVersions}
                className="mt-3 w-full rounded-xl border border-[#E6D8E6] bg-white px-3 py-2 text-xs font-bold text-[#5F3055] disabled:opacity-50"
              >
                {loadingOlderVersions ? 'Loading older designs…' : 'Load older designs'}
              </button>
            )}
          </div>
        </div>
      ) : selectedTab === 'lookbook' ? (
        <div className="flex flex-col h-full justify-between w-full">
          <div className="flex flex-col">
            {/* Explore Designers */}
            <div
              onClick={() => {
                handleLookbookTabChange('Explore Designers');

                if (window.innerWidth < 768) {
                  setShowStudio(false);
                }
              }}
              className={`mx-3 my-1 w-auto py-3 px-4 rounded-2xl cursor-pointer flex items-center gap-3 transition-all duration-200 ${
                selectlookbook === 'Explore Designers'
                  ? 'bg-[#F0EEFF] text-[#4E46B4] shadow-sm'
                  : 'hover:bg-[#F8F7FC]'
              }`}
            >
              <img src={explore} alt="Address" className="w-[4rem] rounded-xl h-8 ml-2" />
              <span className="ml-3 text-[.9rem]  font-semibold ">Explore Designers</span>
            </div>
            {/* Outfits */}
            {/* <div
              onClick={() => handleLookbookTabChange('Outfits')}
              className={`mx-3 my-1 w-auto py-3 px-4 rounded-2xl cursor-pointer flex items-center gap-3 transition-all duration-200 ${
                selectlookbook === 'Outfits' ? 'bg-[#F0EEFF] text-[#4E46B4] shadow-sm' : 'hover:bg-[#F8F7FC]'
              }`}
            >
              <img
                src={clothes}
                alt="Address"
                className="w-[1.2rem] aspect-auto rounded-xl  ml-6"
              />
              <span className="ml-3 text-[.9rem]  font-semibold">Outfits</span>
            </div> */}

            {/* Collective */}
            <div
              onClick={() => handleLookbookTabChange('Collective')}
              className={`mx-3 my-1 w-auto py-3 px-4 rounded-2xl cursor-pointer flex items-center gap-3 transition-all duration-200 ${
                selectlookbook === 'Collective'
                  ? 'bg-[#F0EEFF] text-[#4E46B4] shadow-sm'
                  : 'hover:bg-[#F8F7FC]'
              }`}
            >
              <img
                src={collective}
                alt="Address"
                className="w-[1.2rem] aspect-auto rounded-xl  ml-6"
              />
              <span className="ml-3 text-[.9rem]  font-semibold">Collective</span>
            </div>

            {/* My Designs */}
            {/* <div
              onClick={() => handleLookbookTabChange('My Designs')}
              className={`mx-3 my-1 w-auto py-3 px-4 rounded-2xl cursor-pointer flex items-center gap-3 transition-all duration-200 ${
                selectlookbook === 'My Designs' ? 'bg-[#F0EEFF] text-[#4E46B4] shadow-sm' : 'hover:bg-[#F8F7FC]'
              }`}
            >
              <img src={art} alt="Address" className="w-[1.2rem] aspect-auto rounded-xl  ml-6" />
              <span className="ml-3 text-[.9rem]  font-semibold">My Designs</span>
            </div> */}

            {/* Favorites */}
            <div
              onClick={() => handleLookbookTabChange('Favorites')}
              className={`mx-3 my-1 w-auto py-3 px-4 rounded-2xl cursor-pointer flex items-center gap-3 transition-all duration-200 ${
                selectlookbook === 'Favorites'
                  ? 'bg-[#F0EEFF] text-[#4E46B4] shadow-sm'
                  : 'hover:bg-[#F8F7FC]'
              }`}
            >
              <img src={star} alt="Address" className="w-[1.2rem] aspect-auto rounded-xl  ml-6" />
              <span className="ml-3 text-[.9rem]  font-semibold">Saved</span>
            </div>

            {/* Brought to life */}
            {/* <div
              onClick={() => handleLookbookTabChange('Brought to life')}
              className={`mx-3 my-1 w-auto py-3 px-4 rounded-2xl cursor-pointer flex items-center gap-3 transition-all duration-200 ${
                selectlookbook === 'Brought to life' ? 'bg-[#F0EEFF] text-[#4E46B4] shadow-sm' : 'hover:bg-[#F8F7FC]'
              }`}
            >
              <img src={tree} alt="Address" className="w-[1.2rem] aspect-auto rounded-xl  ml-6" />
              <span className="ml-3 text-[.9rem]  font-semibold">Brought to life</span>
            </div> */}

            {/* Awaiting Artisan */}
            {/* <div
              onClick={() => setSelectlookbook('Awaiting Artisan')}
              className={`mx-3 my-1 w-auto py-3 px-4 rounded-2xl cursor-pointer flex items-center gap-3 transition-all duration-200 ${
                selectlookbook === 'Awaiting Artisan' ? 'bg-[#F0EEFF] text-[#4E46B4] shadow-sm' : 'hover:bg-[#F8F7FC]'
              }`}
            >
              <img
                src={pending}
                alt="Address"
                className="w-[1.2rem] aspect-auto rounded-xl  ml-6"
              />
              <span className="ml-3 text-[.9rem]  font-semibold">Awaiting Artisan</span>
            </div> */}
          </div>
        </div>
      ) : null}
    </div>
  );
};

export default StudioSidebar;
