import React, { useMemo, useState } from 'react';
import { FaCheckCircle, FaSearch } from 'react-icons/fa';
import StudioCategoryIcon from './StudioCategoryIcon';
import {
  GENERIC_STUDIO_ITEMS,
  STUDIO_CATEGORIES,
  type StudioCategoryFilter,
  type StudioCategoryId,
} from './catalog';

export type StudioBackendItem = {
  outfit_index: number;
  outfit_name: string;
  outfit_details_title: string;
  outfit_link: string;
  pieces: number;
  stitch_options_exist: boolean;
  outfit_type: string;
  portfolio_eligible: boolean;
};

export type StudioItemSelection = {
  label: string;
  displayLabel: string;
  category: StudioCategoryId;
  source: 'backend-outfit' | 'generic-item' | 'custom-search';
  backendIndex?: number;
};

type Props = {
  backendItems: StudioBackendItem[];
  selectedLabel: string | null;
  loading?: boolean;
  error?: string | null;
  onSelect: (selection: StudioItemSelection) => void;
};

const normalize = (value: string) => value.trim().toLowerCase();

export default function StudioItemPicker({
  backendItems,
  selectedLabel,
  loading = false,
  error,
  onSelect,
}: Props) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<StudioCategoryFilter>('all');
  const normalizedQuery = normalize(query);

  const backendMatches = useMemo(() => {
    if (category !== 'all' && category !== 'fashion') {
      return [];
    }

    return backendItems.filter((item) => {
      if (!normalizedQuery) {
        return true;
      }

      return [item.outfit_name, item.outfit_details_title]
        .filter(Boolean)
        .some((value) => normalize(value).includes(normalizedQuery));
    });
  }, [backendItems, category, normalizedQuery]);

  const genericMatches = useMemo(() => {
    return GENERIC_STUDIO_ITEMS.filter((item) => {
      if (category !== 'all' && category !== item.category) {
        return false;
      }

      if (!normalizedQuery) {
        return category === 'all' ? item.featured : true;
      }

      return [item.label, ...item.aliases].some((value) =>
        normalize(value).includes(normalizedQuery)
      );
    });
  }, [category, normalizedQuery]);

  const exactMatch = [
    ...backendMatches.map((item) => item.outfit_details_title),
    ...genericMatches.map((item) => item.label),
  ].some((value) => normalize(value || '') === normalizedQuery);

  const showCustomSearch =
    normalizedQuery.length >= 2 && !exactMatch && (category === 'all' || category === 'custom');

  return (
    <>
      <div className="relative mb-3">
        <input
          type="text"
          placeholder="Search anything — vase, chair, ring, dress..."
          className="w-full rounded-2xl border border-[#E6DEE9] bg-white px-4 py-3.5 pl-10 text-sm outline-none transition focus:border-[#8D6A86] focus:ring-2 focus:ring-[#5F3055]/10"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        <FaSearch className="absolute left-3 top-3.5 text-[#7A707D]" size={16} />
      </div>

      <div className="mb-4 flex gap-2 overflow-x-auto pb-1 scrollbar-hide">
        {STUDIO_CATEGORIES.map((item) => {
          const active = category === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setCategory(item.id)}
              className={
                active
                  ? 'flex shrink-0 items-center gap-1.5 rounded-full border border-[#5F3055] bg-[#5F3055] px-3 py-2 text-[11px] font-extrabold text-white'
                  : 'flex shrink-0 items-center gap-1.5 rounded-full border border-[#E6DEE9] bg-white px-3 py-2 text-[11px] font-extrabold text-[#625866]'
              }
            >
              <StudioCategoryIcon iconKey={item.iconKey} size={13} />
              {item.label}
            </button>
          );
        })}
      </div>

      {category === 'custom' && !normalizedQuery && (
        <div className="mb-4 rounded-[18px] border border-[#E7E1EA] bg-[#FBF8FC] px-4 py-3">
          <div className="text-[12px] font-extrabold text-[#4D3E4B]">Create anything</div>
          <p className="mt-1 text-[11px] leading-4 text-[#7A707D]">
            Type the item you want in search — for example bicycle basket, wooden toy or custom
            display stand.
          </p>
        </div>
      )}

      {loading && backendMatches.length === 0 && category !== 'custom' ? (
        <div className="flex h-40 items-center justify-center">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E4DCE6] border-t-[#5F3055]" />
        </div>
      ) : error && category === 'fashion' ? (
        <div className="p-4 text-center text-sm text-red-500">{error}</div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3 pb-2 sm:grid-cols-3 md:grid-cols-3 md:gap-5">
            {showCustomSearch && (
              <button
                type="button"
                onClick={() =>
                  onSelect({
                    label: query.trim(),
                    displayLabel: query.trim(),
                    category: 'custom',
                    source: 'custom-search',
                  })
                }
                className="min-h-[138px] rounded-[20px] border border-dashed border-[#BFA8BB] bg-[#FBF8FC] p-3.5 text-left transition hover:border-[#8D6A86]"
              >
                <div className="mb-3 grid h-14 w-14 place-items-center rounded-2xl bg-[#F1E8F0] text-[#5F3055]">
                  <StudioCategoryIcon iconKey="custom" size={23} />
                </div>
                <div className="text-[13px] font-extrabold leading-4 text-[#2A222C]">
                  Create “{query.trim()}”
                </div>
                <div className="mt-1 text-[10px] font-medium text-[#8B7F8E]">Custom item</div>
              </button>
            )}

            {backendMatches.map((item) => {
              const selected = selectedLabel === item.outfit_name;

              return (
                <button
                  key={`backend-${item.outfit_index}`}
                  type="button"
                  onClick={() =>
                    onSelect({
                      label: item.outfit_name,
                      displayLabel: item.outfit_details_title || item.outfit_name,
                      category: 'fashion',
                      source: 'backend-outfit',
                      backendIndex: item.outfit_index,
                    })
                  }
                  className={`min-h-[138px] rounded-[20px] border bg-white p-3.5 text-center transition-all duration-150 ${
                    selected
                      ? 'border-[#8D6A86] ring-2 ring-[#5F3055]/10 shadow-[0_10px_24px_rgba(41,20,35,0.08)]'
                      : 'border-[#E6DEE9] shadow-[0_6px_18px_rgba(41,20,35,0.04)]'
                  }`}
                >
                  <div className="relative mx-auto mb-3 h-16 w-16">
                    <img src={item.outfit_link} alt="" className="h-full w-full object-contain" />
                    {selected && (
                      <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-[#5F3055] text-white shadow-md">
                        <FaCheckCircle size={15} />
                      </span>
                    )}
                  </div>
                  <span className="text-[13px] font-bold leading-4 text-[#2A222C]">
                    {item.outfit_details_title || item.outfit_name}
                  </span>
                </button>
              );
            })}

            {genericMatches.map((item) => {
              const selected = selectedLabel === item.label;

              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() =>
                    onSelect({
                      label: item.label,
                      displayLabel: item.label,
                      category: item.category,
                      source: 'generic-item',
                    })
                  }
                  className={`min-h-[138px] rounded-[20px] border bg-white p-3.5 text-left transition-all duration-150 ${
                    selected
                      ? 'border-[#8D6A86] ring-2 ring-[#5F3055]/10 shadow-[0_10px_24px_rgba(41,20,35,0.08)]'
                      : 'border-[#E6DEE9] shadow-[0_6px_18px_rgba(41,20,35,0.04)]'
                  }`}
                >
                  <div className="relative mb-3 grid h-16 w-16 place-items-center rounded-2xl bg-[#F4EEF5] text-[#5F3055]">
                    <StudioCategoryIcon iconKey={item.iconKey} size={27} />
                    {selected && (
                      <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-[#5F3055] text-white shadow-md">
                        <FaCheckCircle size={15} />
                      </span>
                    )}
                  </div>
                  <span className="text-[13px] font-extrabold leading-4 text-[#2A222C]">
                    {item.label}
                  </span>
                  <span className="mt-1 block text-[10px] font-medium capitalize text-[#8B7F8E]">
                    {item.category.replace('-', ' ')}
                  </span>
                </button>
              );
            })}
          </div>

          {!loading &&
            !showCustomSearch &&
            backendMatches.length === 0 &&
            genericMatches.length === 0 && (
              <div className="py-8 text-center text-sm text-[#7A707D]">
                No matching items yet. Try another search or choose Custom.
              </div>
            )}
        </>
      )}
    </>
  );
}
