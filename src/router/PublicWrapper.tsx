import { lazy, Suspense, type ComponentType } from 'react';

import { PublicWrapperContent } from './style';

const Header = lazy(() => import('../pages/signin/components/Header'));

type WrapperProps = {
  Content: ComponentType<any>;
  showHeader?: boolean;
};

/**
 * docs/fiza-public-share-navigation-qa-20261118.md:
 * Public permalinks remain visible to logged-in and anonymous visitors.
 * The previous global redirect destroyed share/deep links after sign-in.
 */
const PublicWrapper = ({ Content, showHeader = true }: WrapperProps) => (
  <>
    {showHeader && (
      <Suspense fallback={null}>
        <Header />
      </Suspense>
    )}
    <PublicWrapperContent>
      <Content />
    </PublicWrapperContent>
  </>
);

export default PublicWrapper;
