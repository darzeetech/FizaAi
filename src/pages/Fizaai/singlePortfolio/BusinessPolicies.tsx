import { useEffect, useState } from 'react';

import { api } from '../../../utils/apiRequest';

const fields = [
  { key: 'shipping_policy', title: 'Shipping & Delivery' },
  { key: 'return_policy', title: 'Returns & Refunds' },
  { key: 'cancellation_policy', title: 'Cancellation' },
  { key: 'terms_and_conditions', title: 'Terms & Conditions' },
] as const;

export const publishedPolicySections = (data: Record<string, unknown> | null) => {
  if (data?.published !== true) {
    return [];
  }

  return fields.flatMap(({ key, title }) => {
    const raw = data[key];
    const paragraphs = (Array.isArray(raw) ? raw : [raw]).filter(
      (value): value is string => typeof value === 'string' && Boolean(value.trim())
    );

    return paragraphs.length ? [{ key, title, paragraphs }] : [];
  });
};

// docs/shared-business-policies-v1.md: consume only published customer-safe policies.
const BusinessPolicies = ({ username }: { username: string }) => {
  const [snapshot, setSnapshot] = useState<{
    username: string;
    data: Record<string, unknown>;
  } | null>(null);

  useEffect(() => {
    let active = true;

    setSnapshot(null);

    if (username) {
      void api
        .getRequest('public/commerce/' + encodeURIComponent(username) + '/policies')
        .then((response) => {
          if (active && response.status && response.data?.published === true) {
            setSnapshot({ username, data: response.data });
          }
        })
        .catch(() => {
          if (active && process.env.NODE_ENV !== 'production') {
            // eslint-disable-next-line no-console
            console.warn('[BusinessPolicies] Published policies unavailable.');
          }
        });
    }

    return () => {
      active = false;
    };
  }, [username]);

  const sections = publishedPolicySections(snapshot?.username === username ? snapshot.data : null);

  if (!sections.length) {
    return null;
  }

  return (
    <section className="space-y-2 rounded-xl border border-gray-200 p-3">
      <h3 className="text-sm font-semibold text-[#41423C]">Business policies</h3>
      {sections.map(({ key, title, paragraphs }) => (
        <details key={key} className="border-t border-gray-100 pt-2">
          <summary className="cursor-pointer text-sm font-medium">{title}</summary>
          {paragraphs.map((paragraph, index) => (
            <p key={index} className="mt-2 whitespace-pre-wrap break-words text-sm text-gray-600">
              {paragraph}
            </p>
          ))}
        </details>
      ))}
    </section>
  );
};

export default BusinessPolicies;
