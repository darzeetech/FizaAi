import { exactProductPrecision, validCartQuantity } from './createFizaCartDraft';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useLayoutEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { getFizaMerchantKey } from '../checkout/groupCartByMerchant';
import { currentCartOwner } from '../checkout/checkoutOwner';
import type { FizaCartDraft } from './types';
import { materialIdentity, validStudioBundle } from './studioBundleSelection';

export type FizaCartLine = FizaCartDraft & {
  lineId: string;
  addedAt: number;
  /** A material purchased together with this saved Studio service. */
  bundleOwnerId?: string;
};

export type FizaCartViewGroup = {
  key: string;
  boutiqueId: number | null;
  portfolioId: number | null;
  username: string;
  items: FizaCartLine[];
};

type FizaCartContextValue = {
  items: FizaCartLine[];
  itemCount: number;
  merchantGroups: FizaCartViewGroup[];
  isOpen: boolean;
  quickCheckout: FizaCartLine[] | null;
  startQuickCheckout: (draft: FizaCartDraft, materials?: FizaCartDraft[]) => void;
  closeQuickCheckout: () => void;
  addItem: (draft: FizaCartDraft) => string;
  addStudioBundle: (
    service: FizaCartDraft,
    materials: FizaCartDraft[],
    serviceLineId?: string
  ) => string;
  replaceItem: (lineId: string, draft: FizaCartDraft) => void;
  removeItem: (lineId: string) => void;
  removeItems: (lineIds: string[]) => void;
  setQuantity: (lineId: string, quantity: number) => void;
  clearCart: () => void;
  clearMerchant: (merchantKey: string) => void;
  openCart: () => void;
  closeCart: () => void;
};

const FizaCartContext = createContext<FizaCartContextValue | null>(null);

let fallbackLineCounter = 0;

function createLineId() {
  const cryptoApi =
    typeof window !== 'undefined'
      ? (window.crypto as Crypto & { randomUUID?: () => string })
      : null;

  if (typeof cryptoApi?.randomUUID === 'function') {
    return cryptoApi.randomUUID();
  }

  fallbackLineCounter += 1;

  return `fiza-cart-${Date.now()}-${fallbackLineCounter}`;
}

/**
 * Session-only cart recovery lets Fiza keep selected items through OTP and a
 * page refresh. Sensitive customer measurements are not persisted long-term.
 * A different verified identity must not inherit another customer's cart.
 */
const CART_STORAGE_PREFIX = 'fiza:cart:v2:';
function cartStorageKey(owner: string) {
  return `${CART_STORAGE_PREFIX}${encodeURIComponent(owner)}`;
}
function restoreSessionCart(owner: string): FizaCartLine[] {
  if (typeof window === 'undefined') {
    return [];
  }
  try {
    const stored = window.sessionStorage.getItem(cartStorageKey(owner));

    if (!stored) {
      return [];
    }
    const parsed = JSON.parse(stored);

    if (parsed.owner !== owner || !Array.isArray(parsed.items)) {
      return [];
    }

    return parsed.items.filter(
      (item: any) =>
        item?.version === 1 &&
        item?.channel === 'fiza' &&
        typeof item?.lineId === 'string' &&
        typeof item?.merchant?.username === 'string' &&
        item?.item?.id != null &&
        Number(item?.quantity) > 0
    );
  } catch {
    return [];
  }
}

export function FizaCartProvider({
  children,
  owner = currentCartOwner(),
}: {
  children: ReactNode;
  owner?: string;
}) {
  const [ownerOfItems, setOwnerOfItems] = useState(owner);
  const [items, setItems] = useState<FizaCartLine[]>(() => restoreSessionCart(owner));
  const visibleItems = ownerOfItems === owner ? items : [];
  const [isOpen, setIsOpen] = useState(false);
  const [quickCheckout, setQuickCheckout] = useState<FizaCartLine[] | null>(null);

  const startQuickCheckout = useCallback(
    (draft: FizaCartDraft, materials: FizaCartDraft[] = []) => {
      const now = Date.now();
      const selection = validStudioBundle(draft, materials);
      setIsOpen(false);
      setQuickCheckout(
        selection.map((item) => ({
          ...item,
          lineId: createLineId(),
          addedAt: now,
        }))
      );
    },
    []
  );
  const closeQuickCheckout = useCallback(() => setQuickCheckout(null), []);

  // Same-tab account switch: no stale in-memory items, quick checkout or cart.
  useLayoutEffect(() => {
    if (ownerOfItems === owner) {
      return;
    }
    setItems(restoreSessionCart(owner));
    setOwnerOfItems(owner);
    setIsOpen(false);
    setQuickCheckout(null);
  }, [owner, ownerOfItems]);

  // Do not overwrite B's snapshot with A's items during React transition.
  useEffect(() => {
    if (ownerOfItems !== owner) {
      return;
    }
    try {
      window.sessionStorage.setItem(cartStorageKey(owner), JSON.stringify({ owner, items }));
    } catch {
      // Session storage optional; in-memory cart remains.
    }
  }, [owner, ownerOfItems, items]);

  const addItem = useCallback((draft: FizaCartDraft) => {
    const lineId = createLineId();

    setItems((current) => [
      ...current,
      {
        ...draft,
        lineId,
        addedAt: Date.now(),
      },
    ]);

    return lineId;
  }, []);

  const addStudioBundle = useCallback(
    (service: FizaCartDraft, materials: FizaCartDraft[], serviceLineId?: string) => {
      const selection = validStudioBundle(service, materials);
      const lineId = serviceLineId || createLineId();
      const now = Date.now();
      setItems((current) => {
        // One atomic cart change. On Update, replace only previously linked
        // materials; never remove a separately selected merchant product.
        const remaining = current.filter(
          (line) => line.lineId !== lineId && line.bundleOwnerId !== lineId
        );
        const previous = current.find((line) => line.lineId === lineId);
        const known = new Set(
          remaining.filter((line) => line.item.type === 'product').map(materialIdentity)
        );
        const newMaterials: FizaCartLine[] = [];
        for (const material of selection.slice(1)) {
          const identity = materialIdentity(material);

          if (known.has(identity)) {
            continue;
          }
          known.add(identity);
          newMaterials.push({
            ...material,
            lineId: createLineId(),
            addedAt: now,
            bundleOwnerId: lineId,
          });
        }

        return [
          ...remaining,
          { ...selection[0], lineId, addedAt: previous?.addedAt || now },
          ...newMaterials,
        ];
      });

      return lineId;
    },
    []
  );

  const replaceItem = useCallback((lineId: string, draft: FizaCartDraft) => {
    setItems((current) =>
      current.map((item) =>
        item.lineId === lineId
          ? {
              ...draft,
              lineId,
              addedAt: item.addedAt,
            }
          : item
      )
    );
  }, []);

  const removeItem = useCallback((lineId: string) => {
    setItems((current) =>
      current.filter((line) => line.lineId !== lineId && line.bundleOwnerId !== lineId)
    );
  }, []);

  const removeItems = useCallback((lineIds: string[]) => {
    const purchased = new Set(lineIds);
    setItems((current) => current.filter((item) => !purchased.has(item.lineId)));
  }, []);

  const setQuantity = useCallback((lineId: string, quantity: number) => {
    setItems((current) =>
      current.map((item) => {
        if (item.lineId !== lineId) {
          return item;
        }

        const precision = exactProductPrecision(item);
        const factor = 10 ** precision;
        const nextQuantity = Math.max(1 / factor, Number(quantity));

        return validCartQuantity(item, nextQuantity)
          ? { ...item, quantity: Math.round(nextQuantity * factor) / factor }
          : item;
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    setItems([]);
    setIsOpen(false);
  }, []);

  const merchantGroups = useMemo(() => {
    const groups = new Map<string, FizaCartViewGroup>();

    visibleItems.forEach((item) => {
      const key = getFizaMerchantKey(item);
      const current = groups.get(key);

      if (current) {
        current.items.push(item);

        return;
      }

      groups.set(key, {
        key,
        boutiqueId: item.merchant.boutiqueId,
        portfolioId: item.merchant.portfolioId,
        username: item.merchant.username,
        items: [item],
      });
    });

    return Array.from(groups.values());
  }, [visibleItems]);

  const clearMerchant = useCallback((merchantKey: string) => {
    setItems((current) => current.filter((item) => getFizaMerchantKey(item) !== merchantKey));
  }, []);

  const value = useMemo<FizaCartContextValue>(
    () => ({
      items: visibleItems,
      itemCount: visibleItems.reduce((total, item) => total + item.quantity, 0),
      merchantGroups,
      isOpen: ownerOfItems === owner && isOpen,
      quickCheckout: ownerOfItems === owner ? quickCheckout : null,
      startQuickCheckout,
      closeQuickCheckout,
      addItem,
      addStudioBundle,
      replaceItem,
      removeItem,
      removeItems,
      setQuantity,
      clearCart,
      clearMerchant,
      openCart: () => setIsOpen(true),
      closeCart: () => setIsOpen(false),
    }),
    [
      visibleItems,
      owner,
      ownerOfItems,
      merchantGroups,
      isOpen,
      quickCheckout,
      startQuickCheckout,
      closeQuickCheckout,
      addItem,
      addStudioBundle,
      replaceItem,
      removeItem,
      removeItems,
      setQuantity,
      clearCart,
      clearMerchant,
    ]
  );

  return <FizaCartContext.Provider value={value}>{children}</FizaCartContext.Provider>;
}

export function useFizaCart() {
  const value = useContext(FizaCartContext);

  if (!value) {
    throw new Error('useFizaCart must be used inside FizaCartProvider');
  }

  return value;
}
