// pages/ExplorePage.tsx
import React, { useEffect, useState, useRef } from 'react';
import MarketplaceExplore from '../MarketplaceExplore';
import { clearBusinessHistory } from '../businessBackNavigation';
import type { Portfolio } from '../Lookbook';
import { api } from '../../../utils/apiRequest';
import { useNavigate } from 'react-router-dom';

// import { getTime } from 'date-fns';

const ExplorePage: React.FC = () => {
  const [portfolios, setPortfolios] = useState<Portfolio[]>([]);
  const [loadingPortfolios, setLoadingPortfolios] = useState(false);
  const [loadingPortfoliosMore, setLoadingPortfoliosMore] = useState(false);
  const [portfoliosPage, setPortfoliosPage] = useState<number>(0);
  const [portfoliosTotalPages, setPortfoliosTotalPages] = useState<number>(1);
  const [portfoliosLastPage, setPortfoliosLastPage] = useState<boolean>(false);
  const [selectedPortfolio, setSelectedPortfolio] = useState<Portfolio | null>(null);
  const [openBusinessUsername, setOpenBusinessUsername] = useState<string | null>(null);
  const navigate = useNavigate();
  const [locationData] = useState<{ lat?: number; lon?: number }>({});
  const [searchTerm, setSearchTerm] = useState('');

  const fetchLocation = async () => {
    try {
      const ipRes = await fetch('https://ipapi.co/json/');

      if (ipRes.ok) {
        const ipData = await ipRes.json();

        // Save full response or just coordinates to localStorage
        localStorage.setItem('ipapidata', JSON.stringify(ipData));
      }
    } catch (e) {
      // eslint-disable-next-line no-console
      console.error('Failed to fetch location', e);
    }
  };

  useEffect(() => {
    fetchLocation();
  }, []);

  const searchDebounceRef = useRef<NodeJS.Timeout | null>(null);

  const fetchPortfolios = async (pageNo = 0, append = false, query = '') => {
    try {
      if (append) {
        setLoadingPortfoliosMore(true);
      } else {
        setLoadingPortfolios(true);
      }

      // Get lat/lon
      let lat = locationData?.lat;
      let lon = locationData?.lon;

      if (lat === undefined || lon === undefined) {
        const ipapiRaw = localStorage.getItem('ipapidata');
        try {
          const ipapiData = ipapiRaw ? JSON.parse(ipapiRaw) : undefined;

          if (ipapiData?.latitude && ipapiData?.longitude) {
            lat = ipapiData.latitude;
            lon = ipapiData.longitude;
          }
        } catch {
          // eslint-disable-next-line no-console
          console.error('Failed to parse location data');
        }
      }

      // Compose URL dynamically
      let url = `portfolio/fetch-all?pageNo=${pageNo}&pageSize=10`;

      if (lat && lon) {
        url += `&lat=${lat}&lon=${lon}`;
      }

      if (query) {
        url += `&query=${encodeURIComponent(query)}`;
      }

      // API call
      const res = await api.getRequest(url);

      if (res?.status && Array.isArray(res.data?.content)) {
        const content = res.data.content;
        const lastPage = Boolean(res.data.lastPage);
        const currentPage =
          typeof res.data.currentPage === 'number' ? res.data.currentPage : pageNo;
        const totalPages = typeof res.data.totalPages === 'number' ? res.data.totalPages : 1;

        if (append) {
          setPortfolios((prev) => [...prev, ...content]);
        } else {
          setPortfolios(content);
        }

        // docs/fiza-public-scroll-modern-share-qa-20261118.md:
        // Pagination and searches must not reset the business currently open.
        if (!append) {
          setSelectedPortfolio((current) =>
            current && content.some((entry: Portfolio) => entry.userName === current.userName)
              ? current
              : content.length > 0
                ? content[0]
                : null
          );
        }
        setPortfoliosPage(currentPage);
        setPortfoliosTotalPages(totalPages);
        setPortfoliosLastPage(lastPage);
      } else if (!append) {
        setPortfolios([]);
        setSelectedPortfolio(null);
      }
    } catch (err) {
      // eslint-disable-next-line no-console
      console.error('Failed to fetch portfolios:', err);

      if (!append) {
        setPortfolios([]);
        setSelectedPortfolio(null);
      }
    } finally {
      setLoadingPortfolios(false);
      setLoadingPortfoliosMore(false);
    }
  };

  useEffect(() => {
    fetchPortfolios(0, false);
  }, []);

  //const drawerOpen = localStorage.getItem('drawerOpen');

  const handleLoadMore = () => {
    if (loadingPortfolios || loadingPortfoliosMore || portfoliosLastPage) {
      return;
    }
    fetchPortfolios(portfoliosPage + 1, true, searchTerm);
  };

  //const drawerOpen = true;

  // docs/fiza-public-scroll-modern-share-qa-20261118.md:
  // Use the same real MarketplaceExplore/Lookbook components as current Fiza AI.
  // Public users can browse products, services and portfolio without legacy UI.
  return (
    <div className="w-full min-w-0 bg-[#F8F9FB]">
      <MarketplaceExplore
        publicScrollRoot
        portfolios={portfolios}
        loading={loadingPortfolios}
        loadingMore={loadingPortfoliosMore}
        selected={selectedPortfolio}
        onSelect={setSelectedPortfolio}
        openBusinessUsername={openBusinessUsername}
        onBusinessOpenChange={(open, username) => {
          setOpenBusinessUsername(open ? username || selectedPortfolio?.userName || null : null);

          if (!open) {
            clearBusinessHistory(window.history, window.location.href);
          }
        }}
        onRefresh={() => fetchPortfolios(0, false, searchTerm)}
        onLoadMore={handleLoadMore}
        onOpenCollective={() => navigate('/collective')}
        onAskFiza={() => navigate('/')}
        searchTerm={searchTerm}
        onSearchChange={(value) => {
          setSearchTerm(value);

          if (searchDebounceRef.current) {
            clearTimeout(searchDebounceRef.current);
          }
          searchDebounceRef.current = setTimeout(() => {
            void fetchPortfolios(0, false, value);
          }, 300);
        }}
        pageInfo={{
          currentPage: portfoliosPage,
          totalPages: portfoliosTotalPages,
          totalItems: portfolios.length,
          lastPage: portfoliosLastPage,
        }}
      />
    </div>
  );
};

export default ExplorePage;
