import React, { Suspense, useEffect, useState } from 'react';
import type { CollectiveItem } from '../CollectiveCard';
import { api } from '../../../utils/apiRequest';
import { commerceApiPaths } from '../../../features/commerce/api/paths';
import { getPublicCommerce } from '../../../features/commerce/api/publicCommerceRead';
import {
  resolveCommerceBusiness,
  type CommerceBusinessResolution,
} from '../../../features/commerce/business/resolveCommerceBusiness';
import { normalizeCustomerCommerceDetail } from '../../../features/commerce/item/normalizeCustomerCommerceDetail';

const CommerceItemSheet = React.lazy(
  () => import('../../../features/commerce/item/FizaCommerceItemSheet')
);

type SavedItem = {
  item: Record<string, any>;
  merchant: CommerceBusinessResolution;
  businessName: string;
};

export default function SavedCatalogItemSheet({
  post,
  onClose,
}: {
  post: CollectiveItem;
  onClose: () => void;
}) {
  const [resolved, setResolved] = useState<SavedItem | null>(null);
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);

  useEffect(() => {
    let active = true;
    const load = async () => {
      setResolved(null);
      setError('');
      const username = String(post.portfolioUserName || '').trim();
      const itemId = Number(post.catalogItemId);

      if (!/^[a-zA-Z0-9_-]{1,60}$/.test(username) || !Number.isSafeInteger(itemId) || itemId < 1) {
        setError('This saved listing is no longer available to open.');

        return;
      }

      const type = post.postKind === 'CATALOG_PRODUCT' ? 'product' : 'service';
      try {
        const [profileResult, detailResult] = await Promise.all([
          api.getRequest(
            `portfolio/fetch-by-username?username=${encodeURIComponent(username)}`,
            {},
            { silent: true }
          ),
          getPublicCommerce(
            type === 'product'
              ? commerceApiPaths.customerProductDetails(username, itemId, 'COLLECTIVE')
              : commerceApiPaths.customerServiceDetails(username, itemId, 'COLLECTIVE')
          ),
        ]);

        if (!profileResult?.status) {
          throw new Error('Business is not available.');
        }

        const profile = profileResult.data || {};
        const merchant = resolveCommerceBusiness(profile, username);
        const normalized = normalizeCustomerCommerceDetail(
          {
            id: itemId,
            name: post.catalogName || 'Saved shop item',
            type,
          },
          detailResult.data,
          type
        );

        if (active) {
          setResolved({
            item: { ...normalized, currency: merchant.currency || post.catalogCurrency || '' },
            merchant,
            businessName: String(profile?.base_info?.tailor_name || username),
          });
          console.debug('FIZA_SAVED_CATALOG_OPEN', { kind: type });
        }
      } catch (reason: any) {
        if (active) {
          setError(reason?.message || 'Could not open this saved shop item.');
          console.warn('FIZA_SAVED_CATALOG_UNAVAILABLE', { kind: type });
        }
      }
    };
    void load();

    return () => {
      active = false;
    };
  }, [
    post.id,
    post.postKind,
    post.catalogItemId,
    post.portfolioUserName,
    post.catalogName,
    post.catalogCurrency,
    retry,
  ]);

  if (resolved) {
    return (
      <Suspense
        fallback={
          <div className="fixed inset-0 z-[280] grid place-items-center bg-black/50 text-white">
            Opening saved item…
          </div>
        }
      >
        <CommerceItemSheet
          item={resolved.item}
          businessName={resolved.businessName}
          previewEnabled={false}
          presentation="collective"
          merchant={{
            boutiqueId: resolved.merchant.boutiqueId,
            portfolioId: resolved.merchant.portfolioId,
            username: resolved.merchant.username,
            customerSafe: resolved.merchant.customerSafe && resolved.merchant.commerceEnabled,
          }}
          onClose={onClose}
        />
      </Suspense>
    );
  }

  return (
    <div
      className="fixed inset-0 z-[280] flex items-end justify-center bg-black/50 p-3 md:items-center"
      role="presentation"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Saved item details"
        className="w-full max-w-lg rounded-3xl bg-white p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-4 flex items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-[#271D2A]">Saved shop item</h3>
          <button
            aria-label="Close item"
            onClick={onClose}
            type="button"
            className="rounded-full bg-[#F4EEF5] px-3 py-1.5 text-lg"
          >
            ×
          </button>
        </div>
        {error ? (
          <>
            <p role="alert" className="mb-4 text-sm text-[#AA465B]">
              {error}
            </p>
            <button
              type="button"
              className="rounded-xl bg-[#5F3055] px-4 py-2 text-sm font-bold text-white"
              onClick={() => setRetry((value) => value + 1)}
            >
              Retry
            </button>
          </>
        ) : (
          <p role="status" className="text-sm text-[#756877]">
            Loading current product details and options…
          </p>
        )}
      </div>
    </div>
  );
}
