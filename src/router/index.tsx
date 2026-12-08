import { lazy, Suspense, type ReactNode } from 'react';
import { createBrowserRouter } from 'react-router-dom';

import PublicWrapper from './PublicWrapper';
import RootLayout from './RootLayout';
import { FizaCartProvider } from '../features/commerce';
import { currentCartOwner } from '../features/commerce/checkout/checkoutOwner';

const PrivateWrapper = lazy(() => import('./PrivateWrapper'));
const CreateOrder = lazy(() => import('../pages/Order/CreateOrder'));
const FizaAI = lazy(() => import('../pages/Fizaai/FizaApp'));
const PublicVerifiedReview = lazy(
  () => import('../pages/Fizaai/CollectivePublicVerifiedReviewPage')
);
const ShareFizaai = lazy(() => import('../pages/Fizaai/StudioPublicShareEntry'));
const FizaaiPublicLayout = lazy(() => import('../pages/Fizaai/publicShare/maine'));
const CollectivePage = lazy(() => import('../pages/Fizaai/publicShare/collec'));
const ExplorePage = lazy(() => import('../pages/Fizaai/publicShare/design'));
const PublicBusinessProfilePage = lazy(() => import('../pages/Fizaai/PublicBusinessProfilePage'));
const SingleCollectiveCardPage = lazy(
  () => import('../pages/Fizaai/singlepublicCollective/collective')
);

const FizaCartSurface = lazy(() => import('../features/commerce/cart/FizaCartSurface'));

const FizaOrderTrackingPage = lazy(() => import('../pages/Fizaai/FizaOrderTrackingPage'));

const RouteFallback = () => (
  <div className="grid min-h-[100dvh] w-full place-items-center bg-[#F8F9FB]">
    <div className="h-10 w-10 animate-spin rounded-full border-2 border-[#E5DDE7] border-t-[#5F3055]" />
  </div>
);

const withRouteSuspense = (content: ReactNode) => (
  <Suspense fallback={<RouteFallback />}>{content}</Suspense>
);

const CreateOrderRoute = () => withRouteSuspense(<CreateOrder />);
const FizaAIRoute = () => withRouteSuspense(<FizaAI />);
const ShareFizaaiRoute = () => withRouteSuspense(<ShareFizaai />);
/** docs/fiza-public-scroll-modern-share-qa-20261118.md:
 * Public commerce pages reuse the existing owner-isolated Fiza cart and sheet.
 */
const PublicCommerceRoute = ({ children }: { children: ReactNode }) =>
  withRouteSuspense(
    <FizaCartProvider owner={currentCartOwner()}>
      {children}
      <Suspense fallback={null}>
        <FizaCartSurface />
      </Suspense>
    </FizaCartProvider>
  );
const SinglePortfolioRoute = () => (
  <PublicCommerceRoute>
    <PublicBusinessProfilePage />
  </PublicCommerceRoute>
);
const PublicExploreRoute = () => (
  <PublicCommerceRoute>
    <ExplorePage />
  </PublicCommerceRoute>
);
const SingleCollectiveCardRoute = () => withRouteSuspense(<SingleCollectiveCardPage />);

/** docs/fiza-public-share-navigation-qa-20261118.md: review item sheet uses useFizaCart. */
const PublicVerifiedReviewRoute = () =>
  withRouteSuspense(
    <FizaCartProvider owner={currentCartOwner()}>
      <PublicVerifiedReview />
      <Suspense fallback={null}>
        <FizaCartSurface />
      </Suspense>
    </FizaCartProvider>
  );

const allRoutes = [
  {
    path: '/',
    element: <RootLayout />,
    children: [
      {
        path: 'select-outfit',
        element: withRouteSuspense(<PrivateWrapper Content={CreateOrderRoute} />),
      },
      {
        path: '',
        element: <PublicWrapper Content={FizaAIRoute} showHeader={false} />,
      },
      {
        path: '/:idd/:id',
        element: <PublicWrapper Content={ShareFizaaiRoute} showHeader={false} />,
      },
      {
        path: '/designer/:username',
        element: <PublicWrapper Content={SinglePortfolioRoute} showHeader={false} />,
      },
      {
        path: 'order_tracking/:trackingId',
        element: withRouteSuspense(<FizaOrderTrackingPage />),
      },
      {
        path: '/reviews/:reviewId',
        element: <PublicWrapper Content={PublicVerifiedReviewRoute} showHeader={false} />,
      },
      {
        path: '/collective/:hashedId',
        element: <PublicWrapper Content={SingleCollectiveCardRoute} showHeader={false} />,
      },
      {
        path: '/',
        element: withRouteSuspense(<FizaaiPublicLayout />),
        children: [
          {
            path: 'collective',
            element: withRouteSuspense(<CollectivePage />),
          },
          {
            path: 'explore',
            element: <PublicExploreRoute />,
          },
        ],
      },
    ],
  },
];

const routes = createBrowserRouter(allRoutes);

export default routes;
