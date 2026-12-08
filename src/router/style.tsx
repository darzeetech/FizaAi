import styled from 'styled-components';

export const PrivateContainer = styled.div<{ sidebarRequired: boolean }>`
  width: 100vw;
  height: 100vh;
  display: flex;

  flex-direction: ${({ sidebarRequired = true }) => (sidebarRequired ? 'row' : 'column')};
`;

export const RightContainer = styled.div`
  flex: 1;
`;

export const ContentContainer = styled.div<{ hasHeader?: boolean }>`
  height: calc(100vh - 60px);
`;

export const PublicWrapperContent = styled.div`
  /* docs/fiza-public-scroll-modern-share-qa-20261118.md:
     #root is globally overflow:hidden; its route viewport must own scrolling.
     min-height alone made both Explore and business-detail wheels inert. */
  display: flex;
  width: 100%;
  min-width: 0;
  height: 100dvh;
  min-height: 0;
  overflow-x: hidden;
  overflow-y: auto;
  overscroll-behavior-y: contain;
`;
