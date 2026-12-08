import { useMemo } from 'react';
import { useNavigate, useParams } from 'react-router-dom';

import Lookbook, { type Portfolio } from './Lookbook';
import PublicShareHeader from './PublicShareHeader';

/**
 * docs/fiza-public-scroll-modern-share-qa-20261118.md:
 * Public profile uses the exact modern business/Shop/Work component from Fiza.
 * It fetches the approved merchant profile through Lookbook's existing API.
 */
export default function PublicBusinessProfilePage() {
  const { username = '' } = useParams<{ username: string }>();
  const navigate = useNavigate();
  const valid = /^[a-zA-Z0-9_-]{1,60}$/.test(username);

  const portfolio = useMemo<Portfolio | null>(
    () =>
      valid
        ? {
            id: 0,
            userName: username,
            tailorName: username,
            genders: [],
          }
        : null,
    [username, valid]
  );

  if (!portfolio) {
    return (
      <main className="min-h-full w-full bg-[#F8F9FB]">
        <PublicShareHeader section="Business profile" />
        <p role="alert" className="mx-auto max-w-xl p-8 text-center text-[#5F3055]">
          This business link is invalid.
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-full w-full bg-[#F8F9FB]">
      <PublicShareHeader section="Business profile" />
      <Lookbook
        portfolios={[portfolio]}
        selected={portfolio}
        onSelect={() => undefined}
        initialOpenSelected
        onMarketplaceBack={() => navigate('/explore')}
        marketplaceBackLabel="Businesses"
      />
    </main>
  );
}
