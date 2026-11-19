import CollectivePublic from './CollectivePublic';

/** docs/fiza-public-share-navigation-qa-20261118.md: never redirect signed-in viewers away. */
export default function CollectivePage() {
  return (
    <div className="flex min-h-screen w-full flex-col bg-[#F8F9FB]">
      <CollectivePublic />
    </div>
  );
}
