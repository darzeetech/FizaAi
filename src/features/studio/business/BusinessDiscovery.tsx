import { useEffect, useRef, useState } from 'react';
import {
  FaArrowUp,
  FaMagic,
  FaMapMarkerAlt,
  FaSearch,
  FaStore,
  FaTimes,
  FaImage,
} from 'react-icons/fa';

import { api } from '../../../utils/apiRequest';
import { commerceApiPaths } from '../../commerce/api/paths';
import { getPublicCommerce } from '../../commerce/api/publicCommerceRead';
import { normalizeCommerceCatalogResponse } from '../../commerce/catalog/normalizeCatalogResponse';
import { catalogPriceLabel } from '../../commerce/pricing/catalogPrice';
import { catalogItemDescription } from '../../commerce/catalog/itemDescription';
import { clearStudioDiscoveryCache, loadGroupedStudioServices } from './studioDiscoveryBatch';
import { loadGlobalStudioServicePage } from './studioGlobalServiceSearch';
import type { FreeDesignReference } from './collectiveDesignRouting';
import type { StudioInspirationChoice } from './StudioDiscoveryInspiration';
import {
  classifyDiscoveryServices,
  discoveryServiceName,
  discoveryServiceSearchTerms,
  DISCOVERY_CATEGORIES,
  type DiscoveryBusiness,
  type DiscoveryCategory,
  type DiscoveryPreferences,
  type DiscoveryResult,
  type DiscoveryService,
  normalizeDiscoveryBusiness,
  suggestDiscoveryFilters,
} from './studioDiscovery';

type Props = {
  onChooseBusiness: (username: string) => void;
  onChooseService: (username: string, service: DiscoveryService, idea: string) => void;
  busy?: boolean;
  initialFreeReference?: FreeDesignReference | null;
  inspirationChoice?: StudioInspirationChoice | null;
  onEditInspiration?: () => void;
};

type Coordinate = { lat: number; lon: number };

const BUSINESS_PAGE_SIZE = 8;
const CATALOG_PAGE_SIZE = 24;
const MAX_CATALOG_PAGES = 3;
const SERVICES_VISIBLE_PER_SECTION = 8;
const OTHER_BUSINESSES_VISIBLE = 4;
const MAX_CONCURRENT_READS = 3;
// A typed service search checks up to four directory pages before asking to expand.
const SEARCH_SCAN_PAGES = 8;
const formatCity = (business: DiscoveryBusiness) =>
  [business.city, business.country].filter(Boolean).join(', ') || 'Location not listed';

const startingPrice = (row: DiscoveryResult) => {
  if (!row.service) {
    return 'Price not listed';
  }
  // Keep the full catalog record's available base/range prices.
  const label = catalogPriceLabel(
    { ...row.service, ...(row.price != null ? { price: row.price } : {}) },
    row.currency
  );

  return label === 'Price unavailable' || label === 'Currency unavailable'
    ? 'Price on request'
    : label;
};

function serviceImage(service: DiscoveryService): string {
  const pieces = service?.outfit_pieces || service?.outfitPieces || service?.pieces || [];

  return (
    [
      service?.image_url,
      service?.imageUrl,
      service?.icon_url,
      service?.iconUrl,
      ...(Array.isArray(service?.image_urls) ? service.image_urls : []),
      ...(Array.isArray(pieces)
        ? pieces.flatMap((piece: any) => [piece?.image_url, piece?.imageUrl, piece?.outfit_link])
        : []),
    ].find((value) => typeof value === 'string' && value.trim()) || ''
  ).trim();
}

function ServicePreviewPhoto({
  detail,
  summary,
  failedImage,
  onFailure,
}: {
  detail: DiscoveryService | null;
  summary: DiscoveryService;
  failedImage: string;
  onFailure: (url: string) => void;
}) {
  const image = (detail && serviceImage(detail)) || serviceImage(summary);

  return image && image !== failedImage ? (
    <img
      src={image}
      alt=""
      decoding="async"
      onError={() => onFailure(image)}
      className="h-full w-full object-contain"
    />
  ) : (
    <FaImage className="text-3xl text-[#A699A8]" />
  );
}

function DiscoveryServiceCard({
  result,
  onPreview,
}: {
  result: DiscoveryResult;
  onPreview: (result: DiscoveryResult) => void;
}) {
  const { business, service } = result;
  const [imageFailed, setImageFailed] = useState(false);

  if (!service) {
    return null;
  }
  const image = serviceImage(service);

  return (
    <button
      type="button"
      onClick={() => onPreview(result)}
      className="min-w-0 overflow-hidden rounded-xl border border-[#E7E0E8] bg-white text-left shadow-sm transition hover:border-[#C7ADCA] hover:shadow-md active:scale-[0.99]"
    >
      <div className="relative grid aspect-[16/10] place-items-center overflow-hidden bg-[#F7F4F8]">
        {image && !imageFailed ? (
          <img
            src={image}
            alt=""
            loading="lazy"
            onError={() => setImageFailed(true)}
            className="h-full w-full object-contain"
          />
        ) : (
          <div
            className="flex flex-col items-center gap-1.5 text-[#B2A4B5]"
            aria-label="Service photo not available"
          >
            <FaImage aria-hidden="true" className="text-xl" />
            <span className="text-[10px] font-medium">No photo</span>
          </div>
        )}
        {result.level === 'related' && (
          <span className="absolute left-2 top-2 rounded-lg bg-white/95 px-2 py-1 text-[10px] font-bold text-[#5F3055]">
            Related
          </span>
        )}
      </div>
      <div className="space-y-1 p-2.5">
        <p className="line-clamp-2 min-h-[2.5em] text-[13px] font-bold leading-[17px] text-[#302439]">
          {discoveryServiceName(service)}
        </p>
        <p className="truncate text-xs text-[#736574]">{business.tailorName}</p>
        <p className="flex items-center gap-1 truncate text-[11px] text-[#8B7E8B]">
          <FaMapMarkerAlt className="shrink-0" />
          {formatCity(business)}
        </p>
        <p className="text-xs font-bold text-[#5F3055]">{startingPrice(result)}</p>
        <span className="inline-block pt-0.5 text-[11px] font-bold text-[#5F3055]">
          View service →
        </span>
      </div>
    </button>
  );
}

function UnverifiedBusinessCard({
  result,
  onChooseBusiness,
  busy,
}: {
  result: DiscoveryResult;
  onChooseBusiness: (username: string) => void;
  busy: boolean;
}) {
  const { business } = result;

  return (
    <article className="flex min-w-0 items-center gap-2.5 rounded-xl border border-[#EBE3EB] bg-white p-2.5">
      <div className="grid h-12 w-12 shrink-0 place-items-center overflow-hidden rounded-lg bg-[#F7F3F7]">
        {business.profilePictureUrl ? (
          <img
            src={business.profilePictureUrl}
            alt=""
            loading="lazy"
            className="h-full w-full object-cover"
          />
        ) : (
          <FaStore className="text-[#927E91]" />
        )}
      </div>
      <div className="min-w-0 flex-1">
        <h4 className="truncate text-sm font-bold">{business.tailorName}</h4>
        <p className="truncate text-xs text-[#837487]">@{business.userName}</p>
        <p className="truncate text-[11px] text-[#827688]">{formatCity(business)}</p>
      </div>
      <button
        type="button"
        disabled={busy}
        onClick={() => onChooseBusiness(business.userName)}
        className="shrink-0 rounded-xl border border-[#DDCEDF] px-3 py-2 text-xs font-bold text-[#5F3055] disabled:opacity-40"
      >
        Services
      </button>
    </article>
  );
}

export default function BusinessDiscovery({
  onChooseBusiness,
  onChooseService,
  busy = false,
  initialFreeReference,
  inspirationChoice,
  onEditInspiration,
}: Props) {
  const [idea, setIdea] = useState(initialFreeReference?.title || '');
  const ideaRef = useRef<HTMLInputElement | null>(null);
  const [category, setCategory] = useState<DiscoveryCategory>('all');
  const [city, setCity] = useState('');
  const [budget, setBudget] = useState('');
  const [budgetCurrency, setBudgetCurrency] = useState('INR');
  const [coordinates, setCoordinates] = useState<Coordinate | null>(null);
  const [locationStatus, setLocationStatus] = useState('');
  const [submitted, setSubmitted] = useState<DiscoveryPreferences | null>(null);
  const [results, setResults] = useState<DiscoveryResult[]>([]);
  const [page, setPage] = useState(0);
  const [lastPage, setLastPage] = useState(true);
  const [busySearch, setBusySearch] = useState(false);
  const [searchAttempted, setSearchAttempted] = useState(false);
  const [checkedCount, setCheckedCount] = useState(0);
  const [catalogErrors, setCatalogErrors] = useState(0);
  const [error, setError] = useState('');
  const [sorting, setSorting] = useState<'relevance' | 'price'>('relevance');
  const [preview, setPreview] = useState<DiscoveryResult | null>(null);
  const [previewDetails, setPreviewDetails] = useState<any>(null);
  const [failedPreviewImage, setFailedPreviewImage] = useState('');
  const [previewLoading, setPreviewLoading] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [showAllServices, setShowAllServices] = useState(false);
  const [showAllOtherBusinesses, setShowAllOtherBusinesses] = useState(false);
  const [catalogPagesChecked, setCatalogPagesChecked] = useState(0);
  const [groupedDiscovery, setGroupedDiscovery] = useState(false);
  const [globalSearch, setGlobalSearch] = useState(false);
  const globalIndexUsed = useRef(false);
  const [searchRevision, setSearchRevision] = useState(0);
  const requestId = useRef(0);
  const resultsAnchorRef = useRef<HTMLDivElement | null>(null);
  const pendingScrollRef = useRef(false);

  // Inspiration cards are genuine preset filters, never unrelated catalog links.
  useEffect(() => {
    if (!inspirationChoice) {
      return;
    }
    setIdea(inspirationChoice.idea);
    setCategory(inspirationChoice.category);
    // Don't show stale service matches after switching to another idea.
    setSubmitted(null);
    setResults([]);
    setGlobalSearch(false);
    globalIndexUsed.current = false;
    setPage(0);
    setLastPage(true);
    setShowAllServices(false);
    setShowAllOtherBusinesses(false);
    setError('');
    ideaRef.current?.focus();
  }, [inspirationChoice]);
  const initializedReferenceRef = useRef<number | null>(null);
  useEffect(() => {
    if (!initialFreeReference || initializedReferenceRef.current === initialFreeReference.feedId) {
      return;
    }
    initializedReferenceRef.current = initialFreeReference.feedId;
    const title = initialFreeReference.title.slice(0, 300);
    const suggestedCategory = suggestDiscoveryFilters(title).category || 'all';
    setIdea(title);
    setCategory(suggestedCategory);
    setSubmitted({
      idea: title,
      category: suggestedCategory,
      city: '',
      maxBudget: null,
      budgetCurrency: 'INR',
    });
    setResults([]);
    setGlobalSearch(false);
    globalIndexUsed.current = false;
    setPage(0);
    setLastPage(true);
    setError('');
    setSearchRevision((revision) => revision + 1);
  }, [initialFreeReference?.feedId, initialFreeReference?.title]);
  const suggestions = suggestDiscoveryFilters(idea);
  const suggestedFiltersAvailable = Boolean(
    (suggestions.category && suggestions.category !== category) ||
      (suggestions.maxBudget &&
        (String(suggestions.maxBudget) !== budget ||
          (suggestions.budgetCurrency && suggestions.budgetCurrency !== budgetCurrency)))
  );

  useEffect(() => {
    if (!preview?.service) {
      setPreviewDetails(null);
      setPreviewError('');

      return;
    }
    let cancelled = false;
    const { business, service } = preview;
    setPreviewDetails(null);
    setPreviewError('');
    setPreviewLoading(true);
    const run = async () => {
      try {
        const id = Number(service.id);

        if (!Number.isSafeInteger(id) || id <= 0) {
          throw new Error('This service has no valid public ID.');
        }
        const details = await getPublicCommerce(
          commerceApiPaths.customerServiceDetails(business.userName, id, 'COLLECTIVE')
        );

        if (!cancelled) {
          setPreviewDetails(details.data || {});
        }
      } catch {
        if (!cancelled) {
          setPreviewError(
            'Service details cannot be verified right now. You can view the merchant catalog instead.'
          );
        }
      } finally {
        if (!cancelled) {
          setPreviewLoading(false);
        }
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
  }, [preview]);

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setLocationStatus('Location permission is unavailable in this browser.');

      return;
    }
    setLocationStatus('Requesting location permission…');
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setCoordinates({ lat: position.coords.latitude, lon: position.coords.longitude });
        setLocationStatus(
          'Location supplied to discovery on your next search. Distance is not verified.'
        );
      },
      () => {
        setCoordinates(null);
        setLocationStatus('Location unavailable. Enter a city instead.');
      },
      { enableHighAccuracy: false, maximumAge: 60000, timeout: 9000 }
    );
  };

  const doSearch = () => {
    pendingScrollRef.current = true;
    setSearchAttempted(false);
    // Refresh public service summaries after an explicit new search.
    clearStudioDiscoveryCache();
    const maxBudget = Number(budget);
    setSubmitted({
      idea: idea.trim().slice(0, 300),
      category,
      city: city.trim().slice(0, 100),
      maxBudget: Number.isFinite(maxBudget) && maxBudget > 0 ? maxBudget : null,
      budgetCurrency,
    });
    setResults([]);
    setCheckedCount(0);
    setCatalogErrors(0);
    setCatalogPagesChecked(0);
    setGroupedDiscovery(false);
    setGlobalSearch(false);
    globalIndexUsed.current = false;
    setShowAllServices(false);
    setShowAllOtherBusinesses(false);
    setPreview(null);
    setLastPage(true);
    setPage(0);
    setError('');
    setSearchRevision((current) => current + 1);
  };

  useEffect(() => {
    if (!submitted || !pendingScrollRef.current || !searchAttempted) {
      return;
    }
    pendingScrollRef.current = false;
    window.requestAnimationFrame(() => {
      resultsAnchorRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    });
  }, [submitted, searchAttempted]);

  useEffect(() => {
    if (!submitted) {
      return;
    }
    const filters: DiscoveryPreferences = submitted;
    let cancelled = false;
    const sequence = ++requestId.current;
    const run = async () => {
      setBusySearch(true);
      setError('');
      try {
        // docs/fiza-studio-global-service-search-v1.md:
        // Use the public service-name index across ALL eligible merchants,
        // not the arbitrary first page of business profiles. The old grouped
        // directory scan below remains a fallback while backend deploys.
        const terms = discoveryServiceSearchTerms(filters.idea);

        if (terms.length > 0) {
          let indexed: Awaited<ReturnType<typeof loadGlobalStudioServicePage>> | null = null;
          try {
            indexed = await loadGlobalStudioServicePage(terms, page);
          } catch {
            // Retain the grouped public-directory fallback when the index
            // is not deployed. Never mix directory pages with an active index.
            if (globalIndexUsed.current) {
              throw new Error('Unable to continue service search. Please retry.');
            }
          }

          if (indexed) {
            if (cancelled || requestId.current !== sequence) {
              return;
            }
            const rows = indexed.hits;
            const next: DiscoveryResult[] = rows.flatMap(({ business, service }) =>
              classifyDiscoveryServices(business, [service], filters)
            );
            setResults((previous) =>
              page === 0
                ? next
                : Array.from(
                    new Map(
                      [...previous, ...next].map(
                        (row) =>
                          [`${row.business.userName}:${row.service?.id ?? 'none'}`, row] as const
                      )
                    ).values()
                  )
            );
            const uniqueBusinesses = new Set(rows.map((row) => row.business.userName)).size;
            setCheckedCount((count) => (page === 0 ? uniqueBusinesses : count + uniqueBusinesses));
            setCatalogErrors(0);
            setCatalogPagesChecked(0);
            setGroupedDiscovery(true);
            setGlobalSearch(true);
            globalIndexUsed.current = true;
            const finished = indexed.lastPage;
            setLastPage(finished);
            console.debug('FIZA_STUDIO_GLOBAL_SEARCH_PAGE', {
              page,
              services: rows.length,
              relevant: next.length,
              hasMore: !finished,
            });

            if (
              next.filter((row) => row.level === 'matching').length < 6 &&
              !finished &&
              page + 1 < SEARCH_SCAN_PAGES
            ) {
              setPage((current) => (current === page ? current + 1 : current));
            }

            return;
          }
        }

        // Public discovery is a bounded snapshot. Item queries are deliberately
        // NOT sent to the business-name endpoint as if it indexed services.
        const baseUrl = `portfolio/fetch-all?pageNo=${page}&pageSize=${BUSINESS_PAGE_SIZE}`;
        let portfolio: any;

        if (coordinates) {
          const coordinateUrl =
            baseUrl +
            `&lat=${encodeURIComponent(String(coordinates.lat))}&lon=${encodeURIComponent(
              String(coordinates.lon)
            )}`;
          try {
            portfolio = await api.getRequest(coordinateUrl, {}, { silent: true });
          } catch {
            // Nearby ordering is not yet a stable customer-safe contract.
            // Fallback to the regular directory without claiming proximity.
            portfolio = await api.getRequest(baseUrl, {}, { silent: true });

            if (!cancelled && requestId.current === sequence) {
              setLocationStatus(
                'Nearby discovery was unavailable. Showing the general business directory.'
              );
            }
          }
        } else {
          portfolio = await api.getRequest(baseUrl, {}, { silent: true });
        }

        if (coordinates && (!portfolio?.status || !Array.isArray(portfolio.data?.content))) {
          // Some legacy API versions return a nonthrowing status:false for
          // unsupported lat/lon instead of a transport error.
          portfolio = await api.getRequest(baseUrl, {}, { silent: true });

          if (!cancelled && requestId.current === sequence) {
            setLocationStatus(
              'Nearby discovery was unavailable. Showing the general business directory.'
            );
          }
        }

        if (!portfolio?.status || !Array.isArray(portfolio.data?.content)) {
          throw new Error('Unable to load Fiza businesses right now.');
        }
        const businesses: DiscoveryBusiness[] = (portfolio.data.content as unknown[])
          .map(normalizeDiscoveryBusiness)
          .filter((business: DiscoveryBusiness | null): business is DiscoveryBusiness =>
            Boolean(business)
          );
        const next: DiscoveryResult[] = [];
        let unreadable = 0;
        let checkedServicePages = 0;
        // docs/fiza-studio-discovery-batch-qa-v1.md
        // Never fetch catalogs for merchants excluded by the selected city.
        const compatible = businesses.filter(
          (business) =>
            !filters.city ||
            (business.city || '').toLowerCase().includes(filters.city.toLowerCase())
        );
        let grouped: Record<string, DiscoveryService[]> | null = null;

        if (compatible.length > 0) {
          try {
            grouped = await loadGroupedStudioServices(
              compatible.map((business) => business.userName)
            );

            if (!cancelled && requestId.current === sequence) {
              setGroupedDiscovery(true);
              setGlobalSearch(false);
            }
          } catch {
            // Old staging backend: keep the existing public catalog query flow.
            if (!cancelled && requestId.current === sequence) {
              setGroupedDiscovery(false);
            }
          }
        }
        for (let offset = 0; offset < compatible.length; offset += MAX_CONCURRENT_READS) {
          const batch = compatible.slice(offset, offset + MAX_CONCURRENT_READS);
          const inspected = grouped
            ? batch.map((business) => ({
                business,
                services: grouped?.[business.userName] || [],
                failed: false,
                pagesChecked: 0,
              }))
            : await Promise.all(
                batch.map(async (business) => {
                  const services: DiscoveryService[] = [];
                  const seen = new Set<string>();
                  let pagesChecked = 0;
                  let failed = false;
                  try {
                    for (
                      let servicePageNumber = 1;
                      servicePageNumber <= MAX_CATALOG_PAGES;
                      servicePageNumber++
                    ) {
                      const response = await getPublicCommerce(
                        commerceApiPaths.customerCatalog(
                          business.userName,
                          servicePageNumber,
                          CATALOG_PAGE_SIZE,
                          'COLLECTIVE'
                        )
                      );
                      pagesChecked++;
                      const parsed = normalizeCommerceCatalogResponse(response.data).filter(
                        (item) => item.type === 'service'
                      ) as DiscoveryService[];
                      parsed.forEach((service) => {
                        const id = Number(service.id);

                        if (!Number.isSafeInteger(id) || id <= 0) {
                          return;
                        }
                        const key = String(id);

                        if (!seen.has(key)) {
                          seen.add(key);
                          services.push(service);
                        }
                      });
                      const source = response.data?.data || response.data || {};
                      const servicePage = source.services || {};
                      const returned = Array.isArray(servicePage.content)
                        ? servicePage.content.length
                        : parsed.length;
                      const explicitLast =
                        servicePage.lastPage === true ||
                        servicePage.last === true ||
                        (Number.isFinite(Number(servicePage.totalPages)) &&
                          Number(servicePage.totalPages) > 0 &&
                          servicePageNumber >= Number(servicePage.totalPages));

                      if (explicitLast || returned < CATALOG_PAGE_SIZE) {
                        break;
                      }
                    }
                  } catch {
                    failed = true;
                  }

                  return { business, services, failed, pagesChecked };
                })
              );

          if (cancelled || requestId.current !== sequence) {
            return;
          }
          inspected.forEach(({ business, services, failed, pagesChecked }) => {
            if (failed) {
              unreadable++;
            }
            // Any matched catalog service gets its own search result.
            // For a business with no matching listed services, retain one
            // unverified merchant card, not an invented service offer.
            const discovered = classifyDiscoveryServices(business, services, filters);

            if (discovered.length) {
              next.push(...discovered);
            } else {
              next.push({
                business,
                service: null,
                price: null,
                currency: null,
                category: 'Other',
                level: 'unverified',
                reason: failed
                  ? 'Public catalog unavailable or incomplete'
                  : 'No matching public service in the checked pages',
              });
            }
            checkedServicePages += pagesChecked;
          });
        }

        if (cancelled || requestId.current !== sequence) {
          return;
        }
        setResults((current) =>
          page === 0
            ? next
            : Array.from(
                new Map(
                  [...current, ...next].map(
                    (row) => [`${row.business.userName}:${row.service?.id ?? 'none'}`, row] as const
                  )
                ).values()
              )
        );
        setCheckedCount((count) => (page === 0 ? businesses.length : count + businesses.length));
        setCatalogErrors((count) => (page === 0 ? unreadable : count + unreadable));
        setCatalogPagesChecked((count) =>
          page === 0 ? checkedServicePages : count + checkedServicePages
        );
        const isLast =
          Boolean(portfolio.data.lastPage) ||
          (Number.isFinite(Number(portfolio.data.totalPages)) &&
            Number(portfolio.data.totalPages) > 0 &&
            page + 1 >= Number(portfolio.data.totalPages)) ||
          businesses.length < BUSINESS_PAGE_SIZE;
        setLastPage(isLast);
        console.debug('FIZA_STUDIO_SEARCH_PAGE', {
          page,
          businessesChecked: businesses.length,
          serviceMatches: next.filter((result) => result.level === 'matching').length,
          hasMore: !isLast,
        });
        // docs/fiza-studio-search-open-ux-qa-v1.md:
        // A relevance search must not stop after the first eight arbitrary
        // businesses. Continue progressively up to 32 businesses when the
        // current page has too few verified matches. Explicit Load More remains.
        const seekingServices = Boolean(filters.idea.trim()) || filters.category !== 'all';
        const currentMatches = next.filter((result) => result.level === 'matching').length;

        if (
          seekingServices &&
          currentMatches < 6 &&
          !isLast &&
          page + 1 < SEARCH_SCAN_PAGES &&
          !cancelled &&
          requestId.current === sequence
        ) {
          setPage((current) => (current === page ? current + 1 : current));
        }
      } catch (reason: any) {
        if (!cancelled && requestId.current === sequence) {
          setError(reason?.message || 'Unable to check public business catalogs.');
        }
      } finally {
        if (!cancelled && requestId.current === sequence) {
          setSearchAttempted(true);
          setBusySearch(false);
        }
      }
    };
    void run();

    return () => {
      cancelled = true;
    };
    // Coordinate changes require the user to explicitly search again.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, page, searchRevision]);

  const filtersDirty = Boolean(
    submitted &&
      (submitted.idea !== idea.trim() ||
        submitted.category !== category ||
        submitted.city !== city.trim() ||
        submitted.maxBudget !== (Number(budget) > 0 ? Number(budget) : null) ||
        submitted.budgetCurrency !== budgetCurrency)
  );

  const cityCompatible = (row: DiscoveryResult) =>
    !submitted?.city ||
    (row.business.city || '').toLowerCase().includes(submitted.city.toLowerCase());

  const visible = results.filter(cityCompatible);
  const ordered = [...visible].sort((a, b) => {
    if (sorting === 'price') {
      const sortPrice = (item: DiscoveryResult) =>
        item.currency === submitted?.budgetCurrency && item.price != null ? item.price : Infinity;

      return sortPrice(a) - sortPrice(b);
    }

    return 0;
  });
  const matching = ordered.filter((item) => item.level === 'matching');
  const related = ordered.filter((item) => item.level === 'related');
  const unverified = ordered.filter((item) => item.level === 'unverified');

  const renderServices = (items: DiscoveryResult[], key: string) => {
    const visible = showAllServices ? items : items.slice(0, SERVICES_VISIBLE_PER_SECTION);

    return (
      <>
        <div className="mt-3 grid min-w-0 grid-cols-2 gap-2.5 md:grid-cols-3 xl:grid-cols-4">
          {visible.map((result) => (
            <DiscoveryServiceCard
              key={`${result.business.userName}:${result.service?.id}`}
              result={result}
              onPreview={setPreview}
            />
          ))}
        </div>
        {!showAllServices && items.length > SERVICES_VISIBLE_PER_SECTION && (
          <button
            type="button"
            onClick={() => setShowAllServices(true)}
            aria-label={`Show remaining ${key} services`}
            className="mt-3 w-full rounded-xl border border-[#DFD4E1] py-3 text-xs font-bold text-[#5F3055]"
          >
            Show {items.length - SERVICES_VISIBLE_PER_SECTION} more services
          </button>
        )}
      </>
    );
  };

  const renderUnverified = (items: DiscoveryResult[]) => {
    const visibleOther = showAllOtherBusinesses ? items : items.slice(0, OTHER_BUSINESSES_VISIBLE);

    return (
      <>
        <div className="mt-3 grid min-w-0 grid-cols-1 gap-2 sm:grid-cols-2">
          {visibleOther.map((result) => (
            <UnverifiedBusinessCard
              key={result.business.userName}
              result={result}
              busy={busy || busySearch}
              onChooseBusiness={onChooseBusiness}
            />
          ))}
        </div>
        {items.length > OTHER_BUSINESSES_VISIBLE && (
          <button
            type="button"
            onClick={() => setShowAllOtherBusinesses((open) => !open)}
            className="mt-3 w-full rounded-xl border border-[#E7DCE8] bg-white px-3 py-2.5 text-xs font-bold text-[#5F3055]"
          >
            {showAllOtherBusinesses
              ? 'Show fewer businesses'
              : `Show ${items.length - OTHER_BUSINESSES_VISIBLE} more businesses`}
          </button>
        )}
      </>
    );
  };

  return (
    <section
      aria-label="Discover businesses by service"
      className="mt-3 min-w-0 max-w-full overflow-x-hidden rounded-[24px] border border-[#EEE4EE] bg-white p-4 shadow-sm md:p-6"
    >
      {initialFreeReference && (
        <div className="mb-4 flex items-center gap-3 rounded-2xl border border-[#E5D9E6] bg-[#F7F2F8] p-3">
          <img
            src={initialFreeReference.imageUrl}
            alt="Your original freely created Fiza design"
            className="h-20 w-16 shrink-0 rounded-xl object-contain"
          />
          <div className="min-w-0 flex-1">
            <p className="text-[11px] font-bold text-[#88728B]">Using your original design</p>
            <p className="truncate text-sm font-extrabold text-[#36243A]">
              {initialFreeReference.title}
            </p>
            <p className="mt-1 text-[11px] text-[#716474]">
              This image stays a visual reference; merchants have not approved its exact design.
            </p>
          </div>
        </div>
      )}
      <h2 className="flex items-center gap-3 text-xl font-extrabold text-[#302439]">
        <span
          aria-hidden="true"
          className="grid h-10 w-10 place-items-center rounded-full bg-[#F8F1F8] text-[#7E4C76]"
        >
          <FaMagic />
        </span>
        {initialFreeReference ? 'Find a business for this design' : 'What are you imagining?'}
      </h2>
      <p className="mt-1 text-sm text-[#867888]">
        {initialFreeReference
          ? 'Find a real service to bring your saved design to life.'
          : 'Describe an idea, find a real business, then visualize it with Fiza AI.'}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          doSearch();
        }}
        className="mt-4 min-w-0 space-y-3"
      >
        <label className="sr-only" htmlFor="studio-discovery-item">
          What are you imagining? Describe your item or idea
        </label>
        <div className="flex min-w-0 items-center gap-2 rounded-2xl border border-[#DDCDDF] bg-[#FCF9FC] p-2 shadow-[0_4px_18px_rgba(97,50,86,0.04)] focus-within:border-[#9C7198] focus-within:ring-2 focus-within:ring-[#EAD7E8]">
          <FaMagic aria-hidden="true" className="ml-2 shrink-0 text-[#9A7C98]" />
          <input
            ref={ideaRef}
            id="studio-discovery-item"
            type="search"
            value={idea}
            maxLength={300}
            onChange={(event) => {
              setIdea(event.target.value);
              onEditInspiration?.();
            }}
            placeholder="A minimalist wooden bed, a custom wedding dress, a modern sofa…"
            className="min-w-0 flex-1 border-0 bg-transparent px-2 py-2.5 text-sm text-[#392A3C] outline-none placeholder:text-[#938899]"
          />
          <button
            type="submit"
            disabled={busySearch || busy}
            aria-label="Find services for this idea"
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full bg-[#5F3055] text-white disabled:opacity-50"
          >
            <FaArrowUp aria-hidden="true" />
          </button>
        </div>
        <p className="-mt-1 text-[11px] leading-5 text-[#938595]">
          Tell us the style, material, size or color you have in mind. We'll look for relevant
          listed services.
        </p>
        {suggestedFiltersAvailable && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#EBDFED] bg-[#FAF5FA] p-3">
            <div className="text-xs text-[#725C75]">
              <p className="font-bold">Suggested filters from your idea</p>
              <p className="mt-1">
                {suggestions.category ? `Category: ${suggestions.category}` : ''}
                {suggestions.maxBudget
                  ? ` · Budget: ${suggestions.maxBudget.toLocaleString('en-IN')}
                  ${suggestions.budgetCurrency || '(confirm currency)'}`
                  : ''}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                if (suggestions.category) {
                  setCategory(suggestions.category);
                  onEditInspiration?.();
                }

                if (suggestions.maxBudget) {
                  setBudget(String(suggestions.maxBudget));
                }

                if (suggestions.budgetCurrency) {
                  setBudgetCurrency(suggestions.budgetCurrency);
                }
              }}
              className="rounded-lg border border-[#D9C4D8] bg-white px-3 py-2 text-xs font-bold text-[#5F3055]"
            >
              Use suggestions
            </button>
          </div>
        )}
        <fieldset className="min-w-0 max-w-full overflow-hidden">
          <legend className="text-xs font-bold text-[#665569]">Category</legend>
          <div className="mt-2 flex max-w-full gap-2 overflow-x-auto overscroll-x-contain pb-2">
            {DISCOVERY_CATEGORIES.map((option) => (
              <button
                type="button"
                key={option}
                aria-pressed={category === option}
                onClick={() => {
                  setCategory(option);
                  onEditInspiration?.();
                }}
                className={`shrink-0 rounded-xl border px-3 py-2.5 text-xs font-bold ${
                  category === option
                    ? 'border-[#5F3055] bg-[#5F3055] text-white'
                    : 'border-[#E6DFE8] bg-white text-[#66586B]'
                }`}
              >
                {option === 'all' ? 'All' : option}
              </button>
            ))}
          </div>
        </fieldset>
        <div className="grid min-w-0 grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="min-w-0">
            <label htmlFor="studio-discovery-city" className="block text-xs font-bold">
              City
            </label>
            <input
              id="studio-discovery-city"
              value={city}
              maxLength={100}
              onChange={(event) => setCity(event.target.value)}
              placeholder="City (optional)"
              className="mt-1 w-full min-w-0 rounded-xl border border-[#DDD3E0] bg-white p-2.5 text-sm"
            />
          </div>
          <div className="min-w-0">
            <label htmlFor="studio-discovery-budget" className="block text-xs font-bold">
              Starting-price budget
            </label>
            <div className="mt-1 flex min-w-0 gap-1">
              <input
                id="studio-discovery-budget"
                type="number"
                min="0"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="Max"
                className="w-full min-w-0 flex-1 rounded-xl border border-[#DDD3E0] bg-white px-2 py-2.5 text-sm"
              />
              <select
                aria-label="Budget currency"
                value={budgetCurrency}
                onChange={(event) => setBudgetCurrency(event.target.value)}
                className="w-[76px] shrink-0 rounded-xl border border-[#DDD3E0] bg-white px-1 text-xs"
              >
                {['INR', 'USD', 'AED', 'EUR', 'GBP'].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
          </div>
        </div>
        <section className="min-w-0 rounded-xl border border-[#EBE3EC] bg-[#FBF9FB] p-3">
          <h3 className="text-xs font-bold text-[#5F3055]">
            More filters · Location permission and price details
          </h3>
          <div className="mt-3 space-y-3">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={requestLocation}
                className="rounded-xl border border-[#DDD3E0] bg-white px-3 py-2 text-xs font-bold text-[#5F3055]"
              >
                Use my location
              </button>
              {coordinates && (
                <button
                  type="button"
                  onClick={() => {
                    setCoordinates(null);
                    setLocationStatus('Location removed.');
                  }}
                  className="text-xs font-bold text-[#886B84] underline"
                >
                  Clear
                </button>
              )}
            </div>
            {locationStatus && (
              <p role="status" className="text-[11px] text-[#8B7F8A]">
                {locationStatus}
              </p>
            )}
            <p className="text-[11px] text-[#8B7F8A]">
              Only with your permission. Location may influence the business directory, but exact
              distance or nearest-first sorting is not verified.
            </p>
            <p className="text-[11px] text-[#8B7F8A]">
              Only prices in your selected currency can be checked; no FX conversion. Options,
              materials, tax and delivery can cost extra.
            </p>
          </div>
        </section>
        <button
          type="submit"
          disabled={busySearch || busy}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#5F3055] px-4 py-3.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-[#713F68] disabled:opacity-50"
        >
          <FaSearch /> {busySearch ? 'Checking listed services…' : 'Explore services'}
        </button>
      </form>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-[#FFF5F6] p-3 text-sm text-[#93465A]">
          {error}
        </p>
      )}
      {submitted && (
        <div ref={resultsAnchorRef} className="mt-5 scroll-mt-24 border-t border-[#ECE5ED] pt-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-extrabold">
                {globalSearch
                  ? 'Public service search results'
                  : 'Results from checked public catalogs'}
              </h3>
              <p className="mt-1 text-[11px] text-[#807586]">
                {busySearch ? 'Searching… ' : ''}
                {checkedCount}{' '}
                {globalSearch ? 'businesses represented in loaded results' : 'businesses inspected'}
                {catalogErrors > 0 ? ` · ${catalogErrors} catalogs unavailable` : ''}
                {groupedDiscovery ? (
                  <>
                    {' '}
                    · {globalSearch ? 'Across public businesses' : 'Grouped public service search'}
                  </>
                ) : (
                  <>
                    {' · '}
                    {catalogPagesChecked} public catalog pages checked
                    {' · '}Up to {MAX_CATALOG_PAGES} pages per business
                  </>
                )}
              </p>
            </div>
            <select
              aria-label="Sort checked results"
              value={sorting}
              onChange={(event) => setSorting(event.target.value as 'relevance' | 'price')}
              className="rounded-lg border border-[#E9DFE9] px-2 py-2 text-xs"
            >
              <option value="relevance">Relevance</option>
              <option value="price">Listed price (same currency)</option>
            </select>
          </div>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              doSearch();
            }}
            className="mt-3 space-y-2 rounded-xl border border-[#E8DFE9] bg-[#FBF9FC] p-3"
          >
            <label
              htmlFor="studio-results-search"
              className="block text-xs font-bold text-[#554456]"
            >
              Refine your service search
            </label>
            <input
              id="studio-results-search"
              type="search"
              value={idea}
              onChange={(event) => setIdea(event.target.value)}
              placeholder="e.g. 3 piece men's suit"
              className="w-full rounded-xl border border-[#DED5E0] bg-white px-3 py-2.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              <select
                aria-label="Filter service category"
                value={category}
                onChange={(event) => setCategory(event.target.value as DiscoveryCategory)}
                className="min-w-0 rounded-xl border border-[#DED5E0] bg-white px-2 py-2 text-xs"
              >
                {DISCOVERY_CATEGORIES.map((value) => (
                  <option key={value} value={value}>
                    {value === 'all' ? 'All categories' : value}
                  </option>
                ))}
              </select>
              <input
                aria-label="Filter business city"
                value={city}
                onChange={(event) => setCity(event.target.value)}
                placeholder="City (optional)"
                className="min-w-0 rounded-xl border border-[#DED5E0] bg-white px-2 py-2 text-xs"
              />
              <input
                aria-label="Maximum starting price"
                type="number"
                min="0"
                value={budget}
                onChange={(event) => setBudget(event.target.value)}
                placeholder="Max price"
                className="min-w-0 rounded-xl border border-[#DED5E0] bg-white px-2 py-2 text-xs"
              />
              <select
                aria-label="Filter price currency"
                value={budgetCurrency}
                onChange={(event) => setBudgetCurrency(event.target.value)}
                className="min-w-0 rounded-xl border border-[#DED5E0] bg-white px-2 py-2 text-xs"
              >
                {['INR', 'USD', 'AED', 'EUR', 'GBP'].map((value) => (
                  <option key={value} value={value}>
                    {value}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              disabled={busySearch || busy}
              className="w-full rounded-xl bg-[#5F3055] px-3 py-2.5 text-xs font-bold text-white disabled:opacity-40"
            >
              {filtersDirty ? 'Update results with these filters' : 'Search again'}
            </button>
            {filtersDirty && (
              <p className="text-xs text-[#806F83]">
                Filters changed. Update results to search public listings again.
              </p>
            )}
          </form>
          <p className="mt-2 text-xs leading-5 text-[#857787]">
            {globalSearch
              ? 'Searching published service names across public businesses. Open a result to verify current price and options.'
              : 'Search checks listed services across business pages. Load more businesses to continue.'}
          </p>
          {matching.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-extrabold text-[#412C43]">
                {submitted.idea.trim()
                  ? 'Matching services'
                  : submitted.category !== 'all'
                    ? `Available ${submitted.category} services`
                    : 'Available services'}{' '}
                ({matching.length})
              </h3>
              {renderServices(matching, 'matching')}
            </div>
          )}
          {related.length > 0 && (
            <div className="mt-5">
              <h3 className="text-sm font-extrabold text-[#412C43]">
                Related services ({related.length})
              </h3>
              <p className="mt-1 text-xs text-[#877A89]">
                These offer related services; the exact item, price or location may need
                confirmation.
              </p>
              {renderServices(related, 'related')}
            </div>
          )}
          {unverified.length > 0 && (
            <details
              open={matching.length === 0 && related.length === 0}
              className="mt-5 rounded-xl border border-[#ECE3EC] p-3"
            >
              <summary className="cursor-pointer text-sm font-extrabold text-[#412C43]">
                Other businesses to explore ({unverified.length})
              </summary>
              <p className="mt-2 text-xs text-[#877A89]">
                No matching listed service found for these businesses yet. You can open a business
                to see all its current services.
              </p>
              {renderUnverified(unverified)}
            </details>
          )}
          {!busySearch && globalSearch && matching.length === 0 && related.length === 0 && (
            <p className="mt-4 rounded-xl bg-[#F9F6FA] p-3 text-sm text-[#817486]">
              No relevant services in these results. Try a simpler item name
              {lastPage ? '.' : ' or load more matches.'}
            </p>
          )}
          {!busySearch && checkedCount > 0 && !visible.length && (
            <p className="mt-4 rounded-xl bg-[#F9F6FA] p-3 text-sm text-[#817486]">
              No businesses from the checked sample match your city filter. Try clearing the city or
              loading more results.
            </p>
          )}
          {!busySearch && checkedCount === 0 && !error && (
            <p className="mt-4 text-sm text-[#837588]">
              {globalSearch
                ? 'No matching public services found. Try a broader item name or fewer filters.'
                : 'No public businesses in this directory page.'}
            </p>
          )}
          {!lastPage && (
            <button
              type="button"
              disabled={busySearch}
              onClick={() => setPage((current) => current + 1)}
              className="mt-4 w-full rounded-xl border border-[#D9CDDD] px-4 py-3 text-xs font-bold text-[#5F3055] disabled:opacity-40"
            >
              {busySearch
                ? 'Searching more…'
                : globalSearch
                  ? 'Load more matching services'
                  : 'Search more businesses'}
            </button>
          )}
        </div>
      )}
      {preview && preview.service && (
        <div
          className="fixed inset-0 z-[250] flex items-end justify-center bg-black/55 md:items-center md:p-6"
          role="presentation"
        >
          <button
            type="button"
            aria-label="Close service preview"
            onClick={() => setPreview(null)}
            className="absolute inset-0 cursor-default"
          />
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`Preview ${discoveryServiceName(preview.service)}`}
            className="relative z-10 flex max-h-[88dvh] w-full max-w-xl flex-col overflow-hidden rounded-t-[26px] bg-white shadow-2xl md:rounded-[26px]"
          >
            <header className="flex shrink-0 items-center justify-between gap-3 border-b border-[#EEE6EF] p-4">
              <div className="min-w-0">
                <h3 className="truncate text-lg font-extrabold text-[#36263B]">
                  {discoveryServiceName(preview.service)}
                </h3>
                <p className="truncate text-xs text-[#867888]">
                  {preview.business.tailorName} · @{preview.business.userName}
                </p>
              </div>
              <button
                type="button"
                aria-label="Close"
                onClick={() => setPreview(null)}
                className="shrink-0 rounded-full border border-[#E6DCE7] p-3"
              >
                <FaTimes />
              </button>
            </header>
            <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
              <div className="grid aspect-[5/3] place-items-center overflow-hidden rounded-2xl bg-[#F7F3F8]">
                <ServicePreviewPhoto
                  detail={previewDetails?.item || previewDetails}
                  summary={preview.service}
                  failedImage={failedPreviewImage}
                  onFailure={setFailedPreviewImage}
                />
              </div>
              <div className="flex min-w-0 items-center gap-3">
                {preview.business.profilePictureUrl ? (
                  <img
                    src={preview.business.profilePictureUrl}
                    alt=""
                    className="h-12 w-12 shrink-0 rounded-xl object-cover"
                  />
                ) : (
                  <FaStore className="text-[#907A91]" />
                )}
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold">{preview.business.tailorName}</p>
                  <p className="truncate text-xs text-[#837589]">{formatCity(preview.business)}</p>
                </div>
              </div>
              <div className="rounded-xl bg-[#F8F5F9] p-3">
                <p className="text-xs font-bold text-[#5F3055]">
                  {previewDetails
                    ? (() => {
                        const detail = previewDetails.item || previewDetails;
                        const label = catalogPriceLabel(
                          detail,
                          detail?.currency || preview.currency
                        );

                        return label === 'Price unavailable' || label === 'Currency unavailable'
                          ? startingPrice(preview)
                          : label;
                      })()
                    : startingPrice(preview)}
                </p>
                <p className="mt-2 text-xs leading-5 text-[#7F7284]">
                  {preview.reason}. Options, selected materials, delivery and taxes may change the
                  final price. Business feasibility is not guaranteed.
                </p>
              </div>
              {previewLoading && (
                <p role="status" className="text-sm text-[#756879]">
                  Checking public service details…
                </p>
              )}
              {previewError && (
                <p role="alert" className="text-sm text-[#995969]">
                  {previewError}
                </p>
              )}
              {previewDetails &&
                (() => {
                  const detail = previewDetails.item || previewDetails;
                  const parts: any[] = Array.isArray(detail?.outfit_pieces)
                    ? detail.outfit_pieces
                    : Array.isArray(detail?.outfitPieces)
                      ? detail.outfitPieces
                      : [];

                  return (
                    <div>
                      {catalogItemDescription(detail) && (
                        <section
                          className="mb-3 rounded-xl bg-[#FAF7FA] p-3"
                          aria-label="Service description"
                        >
                          <p className="text-xs font-bold text-[#5F3055]">Description</p>
                          <p className="mt-1 whitespace-pre-line break-words text-sm leading-5 text-[#665A68]">
                            {catalogItemDescription(detail)}
                          </p>
                        </section>
                      )}
                      <p className="text-sm font-bold">Service configuration</p>
                      {parts.length ? (
                        <div className="mt-2 flex flex-wrap gap-2">
                          {parts.map((piece: any, index: number) => (
                            <span
                              key={String(piece?.id || index)}
                              className="rounded-xl border border-[#E8DFE9] px-3 py-2 text-xs"
                            >
                              {String(piece?.name || piece?.label || `Piece ${index + 1}`)}
                            </span>
                          ))}
                        </div>
                      ) : (
                        <p className="mt-2 text-xs text-[#827689]">
                          Service details are available. Review its configured options and
                          measurements in Business Studio.
                        </p>
                      )}
                    </div>
                  );
                })()}
              <p className="text-xs text-[#918394]">
                This is an AI design entry point. The business has not approved an AI-created item
                or committed to its exact fulfillment.
              </p>
            </div>
            <footer className="flex shrink-0 gap-2 border-t border-[#EAE2EA] bg-white p-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
              <button
                type="button"
                onClick={() => {
                  onChooseBusiness(preview.business.userName);
                  setPreview(null);
                }}
                disabled={busy}
                className="rounded-xl border border-[#DCD0DF] px-3 py-3 text-xs font-bold text-[#5F3055]"
              >
                All services
              </button>
              <button
                type="button"
                disabled={busy || previewLoading || Boolean(previewError) || !previewDetails}
                onClick={() => {
                  onChooseService(
                    preview.business.userName,
                    preview.service!,
                    submitted?.idea || ''
                  );
                  setPreview(null);
                }}
                className="min-w-0 flex-1 rounded-xl bg-[#5F3055] px-3 py-3 text-sm font-bold text-white disabled:opacity-40"
              >
                Create my design
              </button>
            </footer>
          </section>
        </div>
      )}
    </section>
  );
}
