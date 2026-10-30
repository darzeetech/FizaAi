import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { FaArrowLeft, FaMapMarkerAlt, FaSyncAlt } from 'react-icons/fa';

import { loadConsumerAddresses, type ConsumerAddress } from './api';
import { addressDisplayLines, uniqueDisplayAddresses } from './addressPresentation';

type Props = { open: boolean; onClose: () => void };

function businessLabel(address: ConsumerAddress) {
  return address.business?.name || address.business?.username || 'Darzee business';
}

export default function FizaAddressesPanel({ open, onClose }: Props) {
  const [addresses, setAddresses] = useState<ConsumerAddress[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const refresh = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setAddresses(await loadConsumerAddresses());
    } catch (error: any) {
      setError(error?.message || 'Could not load your saved addresses');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open) {
      void refresh();
    }
  }, [open, refresh]);

  const groups = useMemo(() => {
    const grouped = new Map<string, { name: string; addresses: ConsumerAddress[] }>();
    for (const address of uniqueDisplayAddresses(addresses)) {
      const businessId = address.business?.boutique_id;
      const key = String(businessId ?? address.business?.username ?? 'unknown');
      const previous = grouped.get(key);

      if (previous) {
        previous.addresses.push(address);
      } else {
        grouped.set(key, { name: businessLabel(address), addresses: [address] });
      }
    }

    return Array.from(grouped.entries()).map(([key, group]) => ({ key, ...group }));
  }, [addresses]);

  if (!open) {
    return null;
  }

  return (
    <div className="fixed inset-0 z-[155] flex flex-col bg-[#F8F9FB] text-[#25223A]">
      <header className="flex items-center gap-3 border-b border-[#ECE9F8] bg-white px-4 py-4">
        <button
          type="button"
          aria-label="Back to profile"
          onClick={onClose}
          className="grid h-10 w-10 place-items-center rounded-xl border border-[#ECE9F8] text-[#5F5B6F]"
        >
          <FaArrowLeft size={18} />
        </button>
        <div className="min-w-0 flex-1">
          <h2 className="text-[17px] font-extrabold">My addresses</h2>
          <p className="text-[11px] font-semibold text-[#8B7F8E]">
            {loading
              ? 'Loading…'
              : `${groups.reduce(
                  (count, group) => count + group.addresses.length,
                  0
                )} addresses across ${groups.length} businesses`}
          </p>
        </div>
        <button
          type="button"
          disabled={loading}
          aria-label="Refresh addresses"
          onClick={() => void refresh()}
          className="grid h-10 w-10 place-items-center rounded-xl border border-[#ECE9F8] disabled:opacity-40"
        >
          <FaSyncAlt size={14} className={loading ? 'animate-spin' : ''} />
        </button>
      </header>
      <main className="flex-1 overflow-y-auto px-4 py-4 pb-[calc(1rem+env(safe-area-inset-bottom))]">
        {error && (
          <div
            role="alert"
            className="mx-auto mb-4 max-w-md rounded-2xl border border-[#F0D8DE] bg-[#FFF5F7] p-4 text-sm text-[#9A4353]"
          >
            {error}
          </div>
        )}
        {loading && addresses.length === 0 && (
          <div className="mx-auto max-w-md space-y-3">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-28 animate-pulse rounded-2xl bg-white" />
            ))}
          </div>
        )}
        {!loading && !error && !addresses.length && (
          <div className="mx-auto mt-16 max-w-sm text-center">
            <div className="mx-auto mb-4 grid h-16 w-16 place-items-center rounded-3xl bg-[#ECEBFF] text-[#5B5FEC]">
              <FaMapMarkerAlt size={23} />
            </div>
            <h3 className="text-lg font-extrabold">No addresses yet</h3>
            <p className="mt-2 text-sm leading-6 text-[#817C8D]">
              Addresses saved by your Darzee businesses or at Storefront/Fiza checkout will appear
              here when associated with your verified account.
            </p>
          </div>
        )}
        <div className="mx-auto max-w-md space-y-5">
          {groups.map((group) => (
            <section key={group.key} className="space-y-2">
              <h3 className="px-1 text-sm font-extrabold">{group.name}</h3>
              {group.addresses.map((address, i) => (
                <article
                  key={`${group.key}:${address.id || 'profile'}:${i}`}
                  className="rounded-3xl border border-[#E8E4EC] bg-white p-4"
                >
                  <div className="flex items-center gap-2">
                    <FaMapMarkerAlt className="text-[#5B5FEC]" />
                    <strong className="text-sm">{address.label || 'Saved address'}</strong>
                    {address.is_default && (
                      <span className="rounded-full bg-[#F0EEFF] px-2 py-1 text-[10px] font-bold text-[#5B5FEC]">
                        Default
                      </span>
                    )}
                  </div>
                  {address.contact_name && (
                    <p className="mt-2 text-sm font-semibold">{address.contact_name}</p>
                  )}
                  <div className="mt-2 space-y-1 text-sm leading-5 text-[#686078]">
                    {addressDisplayLines(address).map((part, index) => (
                      <p key={index}>{part}</p>
                    ))}
                  </div>
                  <p className="mt-3 border-t border-[#F1ECF3] pt-2 text-[11px] text-[#857B8D]">
                    {address.source === 'darzee_customer_profile'
                      ? 'Added by the business · Customer profile'
                      : 'Saved delivery address'}
                    {!address.usable_for_checkout &&
                      ' · Add or confirm at merchant checkout before delivery'}
                  </p>
                </article>
              ))}
            </section>
          ))}
        </div>
        {!!addresses.length && (
          <p className="mx-auto mt-5 max-w-md text-xs leading-5 text-[#817C8D]">
            Your addresses are displayed together in Fiza. Checkout verifies address ownership
            separately for each business; a saved address from one business is not automatically
            usable at another.
          </p>
        )}
      </main>
    </div>
  );
}
